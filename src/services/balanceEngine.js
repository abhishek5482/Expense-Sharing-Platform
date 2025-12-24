const pool = require('../database/connection');

class BalanceEngine {
  /**
   * Update balances when an expense is created
   */
  async updateBalancesForExpense(expenseId, groupId, paidBy, splits) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      for (const split of splits) {
        const { userId, amount } = split;

        // Skip if user paid for themselves
        if (userId === paidBy) continue;

        // Determine who owes whom
        let debtorId, creditorId, balanceAmount;

        if (amount > 0) {
          // User owes the payer
          debtorId = userId;
          creditorId = paidBy;
          balanceAmount = amount;
        } else {
          // Payer owes the user (shouldn't happen in normal splits, but handle it)
          debtorId = paidBy;
          creditorId = userId;
          balanceAmount = Math.abs(amount);
        }

        // Get balance before update for ledger
        const [balanceBefore] = await connection.execute(
          `SELECT COALESCE(amount, 0) as amount
           FROM balance_sheet
           WHERE group_id = ? AND user_id = ? AND owes_to_user_id = ?`,
          [groupId, debtorId, creditorId]
        );

        const balanceBeforeAmount = parseFloat(balanceBefore[0]?.amount || 0);

        // Update or insert balance
        await connection.execute(
          `INSERT INTO balance_sheet (group_id, user_id, owes_to_user_id, amount)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
           amount = amount + VALUES(amount)`,
          [groupId, debtorId, creditorId, balanceAmount]
        );

        // Record in ledger with correct balance tracking
        await connection.execute(
          `INSERT INTO ledger (group_id, transaction_type, transaction_id, user_id, amount, 
                              balance_before, balance_after, description, metadata)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            groupId,
            'expense',
            expenseId,
            userId,
            amount,
            balanceBeforeAmount,
            balanceBeforeAmount + balanceAmount,
            `Expense split: ${amount}`,
            null
          ]
        );
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    // Simplify balances after update
    await this.simplifyBalances(groupId);
  }

  /**
   * Update balances when a settlement is made (within existing transaction)
   */
  async updateBalancesForSettlementInTransaction(connection, groupId, paidBy, paidTo, amount, settlementId) {
    // Get balance before update
    const [balanceBefore] = await connection.execute(
      `SELECT COALESCE(amount, 0) as amount
       FROM balance_sheet
       WHERE group_id = ? AND user_id = ? AND owes_to_user_id = ?`,
      [groupId, paidBy, paidTo]
    );

    const balanceBeforeAmount = parseFloat(balanceBefore[0]?.amount || 0);

    // Reduce the debt
    await connection.execute(
      `UPDATE balance_sheet
       SET amount = amount - ?
       WHERE group_id = ? AND user_id = ? AND owes_to_user_id = ? AND amount > 0`,
      [amount, groupId, paidBy, paidTo]
    );

    // Record in ledger
    await connection.execute(
      `INSERT INTO ledger (group_id, transaction_type, transaction_id, user_id, amount, 
                          balance_before, balance_after, description, metadata)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        groupId,
        'settlement',
        settlementId,
        paidBy,
        -amount,
        balanceBeforeAmount,
        Math.max(0, balanceBeforeAmount - amount),
        `Settlement: paid ${amount} to user ${paidTo}`,
        JSON.stringify({ paidTo })
      ]
    );
  }

  /**
   * Update balances when a settlement is made (standalone)
   */
  async updateBalancesForSettlement(groupId, paidBy, paidTo, amount, settlementId = null) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      await this.updateBalancesForSettlementInTransaction(connection, groupId, paidBy, paidTo, amount, settlementId);

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    // Simplify and clean up
    await this.simplifyBalances(groupId);
    await this.cleanupZeroBalances(groupId);
  }

  /**
   * Simplify balances using a basic algorithm
   * A owes B 100, B owes C 100 -> A owes C 100
   */
  async simplifyBalances(groupId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Get all balances for the group
      const [balances] = await connection.execute(
        'SELECT user_id, owes_to_user_id, amount FROM balance_sheet WHERE group_id = ? AND amount > 0',
        [groupId]
      );

      // Create a map for easier lookup
      const balanceMap = new Map();
      balances.forEach(b => {
        const key = `${b.user_id}-${b.owes_to_user_id}`;
        balanceMap.set(key, parseFloat(b.amount));
      });

      // Try to find simplification opportunities
      for (let i = 0; i < balances.length; i++) {
        const b1 = balances[i];
        const key1 = `${b1.user_id}-${b1.owes_to_user_id}`;
        const amount1 = balanceMap.get(key1);

        if (amount1 <= 0) continue;

        // Look for: A owes B, B owes C -> simplify to A owes C
        for (let j = 0; j < balances.length; j++) {
          if (i === j) continue;

          const b2 = balances[j];
          const key2 = `${b2.user_id}-${b2.owes_to_user_id}`;
          const amount2 = balanceMap.get(key2);

          if (amount2 <= 0) continue;

          // Check if b1's creditor is b2's debtor (B owes C, and A owes B)
          if (b1.owes_to_user_id === b2.user_id) {
            const simplifyAmount = Math.min(amount1, amount2);

            // Reduce both balances
            balanceMap.set(key1, amount1 - simplifyAmount);
            balanceMap.set(key2, amount2 - simplifyAmount);

            // Create or update A -> C balance
            const key3 = `${b1.user_id}-${b2.owes_to_user_id}`;
            const existing3 = balanceMap.get(key3) || 0;
            balanceMap.set(key3, existing3 + simplifyAmount);
          }
        }
      }

      // Update all balances in database
      for (const [key, amount] of balanceMap.entries()) {
        const [userId, owesToUserId] = key.split('-').map(Number);

        if (amount > 0) {
          await connection.execute(
            `INSERT INTO balance_sheet (group_id, user_id, owes_to_user_id, amount)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE amount = ?`,
            [groupId, userId, owesToUserId, amount, amount]
          );
        } else {
          await connection.execute(
            'DELETE FROM balance_sheet WHERE group_id = ? AND user_id = ? AND owes_to_user_id = ?',
            [groupId, userId, owesToUserId]
          );
        }
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Remove zero balances
   */
  async cleanupZeroBalances(groupId) {
    await pool.execute(
      'DELETE FROM balance_sheet WHERE group_id = ? AND amount <= 0',
      [groupId]
    );
  }

  /**
   * Get balances for a user across all groups
   */
  async getUserBalances(userId) {
    const [balances] = await pool.execute(
      `SELECT bs.group_id, bs.user_id, bs.owes_to_user_id, bs.amount,
              g.name as group_name,
              u.name as owes_to_name, u.email as owes_to_email
       FROM balance_sheet bs
       INNER JOIN \`groups\` g ON bs.group_id = g.id
       INNER JOIN users u ON bs.owes_to_user_id = u.id
       WHERE bs.user_id = ? AND bs.amount > 0
       ORDER BY bs.amount DESC`,
      [userId]
    );

    return balances;
  }

  /**
   * Get balances for a specific group
   */
  async getGroupBalances(groupId) {
    const [balances] = await pool.execute(
      `SELECT bs.user_id, bs.owes_to_user_id, bs.amount,
              u1.name as debtor_name, u1.email as debtor_email,
              u2.name as creditor_name, u2.email as creditor_email
       FROM balance_sheet bs
       INNER JOIN users u1 ON bs.user_id = u1.id
       INNER JOIN users u2 ON bs.owes_to_user_id = u2.id
       WHERE bs.group_id = ? AND bs.amount > 0
       ORDER BY bs.amount DESC`,
      [groupId]
    );

    return balances;
  }
}

module.exports = new BalanceEngine();

