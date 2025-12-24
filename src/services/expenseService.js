const pool = require('../database/connection');
const balanceEngine = require('./balanceEngine');

class ExpenseService {
  /**
   * Create an expense with splits
   */
  async createExpense(groupId, paidBy, amount, description, splitType, splits) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Validate splits sum equals expense amount
      const totalSplit = splits.reduce((sum, split) => sum + parseFloat(split.amount), 0);
      if (Math.abs(totalSplit - amount) > 0.01) {
        throw new Error(`Split total (${totalSplit}) does not match expense amount (${amount})`);
      }

      // Verify paidBy is a group member
      const [paidByMember] = await connection.execute(
        'SELECT user_id FROM group_members WHERE group_id = ? AND user_id = ?',
        [groupId, paidBy]
      );

      if (paidByMember.length === 0) {
        throw new Error('Payer must be a member of the group');
      }

      // Verify all split users are group members
      const splitUserIds = splits.map(s => s.userId);
      const placeholders = splitUserIds.map(() => '?').join(',');
      const [members] = await connection.execute(
        `SELECT user_id FROM group_members WHERE group_id = ? AND user_id IN (${placeholders})`,
        [groupId, ...splitUserIds]
      );

      const memberIds = members.map(m => m.user_id);
      const invalidUsers = splitUserIds.filter(id => !memberIds.includes(id));

      if (invalidUsers.length > 0) {
        throw new Error(`Users ${invalidUsers.join(', ')} are not members of this group`);
      }

      // Create expense
      const [expenseResult] = await connection.execute(
        'INSERT INTO expenses (group_id, paid_by, amount, description, split_type) VALUES (?, ?, ?, ?, ?)',
        [groupId, paidBy, amount, description, splitType]
      );

      const expenseId = expenseResult.insertId;

      // Create expense splits
      for (const split of splits) {
        await connection.execute(
          'INSERT INTO expense_splits (expense_id, user_id, amount, percentage) VALUES (?, ?, ?, ?)',
          [expenseId, split.userId, split.amount, split.percentage || null]
        );
      }

      await connection.commit();

      // Update balances (outside transaction to allow simplification)
      await balanceEngine.updateBalancesForExpense(expenseId, groupId, paidBy, splits);

      return await this.getExpenseById(expenseId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Get expenses for a group
   */
  async getGroupExpenses(groupId, userId) {
    // Verify user is member
    const [members] = await pool.execute(
      'SELECT user_id FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, userId]
    );

    if (members.length === 0) {
      throw new Error('Group not found or access denied');
    }

    const [expenses] = await pool.execute(
      `SELECT e.id, e.group_id, e.paid_by, e.amount, e.description, e.split_type,
              e.created_at, e.updated_at,
              u.name as paid_by_name, u.email as paid_by_email
       FROM expenses e
       INNER JOIN users u ON e.paid_by = u.id
       WHERE e.group_id = ?
       ORDER BY e.created_at DESC`,
      [groupId]
    );

    // Get splits for each expense
    for (const expense of expenses) {
      const [splits] = await pool.execute(
        `SELECT es.id, es.user_id, es.amount, es.percentage,
                u.name as user_name, u.email as user_email
         FROM expense_splits es
         INNER JOIN users u ON es.user_id = u.id
         WHERE es.expense_id = ?`,
        [expense.id]
      );
      expense.splits = splits;
    }

    return expenses;
  }

  /**
   * Get expense by ID
   */
  async getExpenseById(expenseId) {
    const [expenses] = await pool.execute(
      `SELECT e.id, e.group_id, e.paid_by, e.amount, e.description, e.split_type,
              e.created_at, e.updated_at,
              u.name as paid_by_name, u.email as paid_by_email
       FROM expenses e
       INNER JOIN users u ON e.paid_by = u.id
       WHERE e.id = ?`,
      [expenseId]
    );

    if (expenses.length === 0) {
      throw new Error('Expense not found');
    }

    const expense = expenses[0];

    // Get splits
    const [splits] = await pool.execute(
      `SELECT es.id, es.user_id, es.amount, es.percentage,
              u.name as user_name, u.email as user_email
       FROM expense_splits es
       INNER JOIN users u ON es.user_id = u.id
       WHERE es.expense_id = ?`,
      [expenseId]
    );

    expense.splits = splits;

    return expense;
  }

  /**
   * Delete expense (and reverse balances)
   */
  async deleteExpense(expenseId, userId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Get expense details
      const expense = await this.getExpenseById(expenseId);

      // Verify user has permission (must be payer or group admin/owner)
      const [permission] = await connection.execute(
        `SELECT gm.role FROM group_members gm
         WHERE gm.group_id = ? AND gm.user_id = ?`,
        [expense.group_id, userId]
      );

      if (permission.length === 0) {
        throw new Error('Access denied');
      }

      const isPayer = expense.paid_by === userId;
      const isAdmin = ['owner', 'admin'].includes(permission[0].role);

      if (!isPayer && !isAdmin) {
        throw new Error('Only the payer or group admins can delete expenses');
      }

      // Reverse balances
      const splits = expense.splits;
      for (const split of splits) {
        if (split.user_id === expense.paid_by) continue;

        const debtorId = split.user_id;
        const creditorId = expense.paid_by;
        const amount = parseFloat(split.amount);

        // Reverse the balance
        await connection.execute(
          `UPDATE balance_sheet
           SET amount = amount - ?
           WHERE group_id = ? AND user_id = ? AND owes_to_user_id = ?`,
          [amount, expense.group_id, debtorId, creditorId]
        );
      }

      // Delete expense splits
      await connection.execute('DELETE FROM expense_splits WHERE expense_id = ?', [expenseId]);

      // Delete expense
      await connection.execute('DELETE FROM expenses WHERE id = ?', [expenseId]);

      await connection.commit();

      // Cleanup and simplify
      await balanceEngine.cleanupZeroBalances(expense.group_id);
      await balanceEngine.simplifyBalances(expense.group_id);

      return { success: true, message: 'Expense deleted successfully' };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Calculate splits based on type
   */
  calculateSplits(amount, splitType, splitData) {
    const splits = [];

    if (splitType === 'equal') {
      const perPerson = amount / splitData.length;
      splitData.forEach(userId => {
        splits.push({
          userId,
          amount: parseFloat(perPerson.toFixed(2))
        });
      });
    } else if (splitType === 'exact') {
      splitData.forEach(({ userId, amount: exactAmount }) => {
        splits.push({
          userId,
          amount: parseFloat(parseFloat(exactAmount).toFixed(2))
        });
      });
    } else if (splitType === 'percentage') {
      splitData.forEach(({ userId, percentage }) => {
        const splitAmount = (amount * percentage) / 100;
        splits.push({
          userId,
          amount: parseFloat(splitAmount.toFixed(2)),
          percentage: parseFloat(percentage.toFixed(2))
        });
      });
    }

    return splits;
  }
}

module.exports = new ExpenseService();

