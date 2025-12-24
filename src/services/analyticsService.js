const pool = require('../database/connection');

class AnalyticsService {
  /**
   * Get user analytics
   */
  async getUserAnalytics(userId) {
    // Total expenses paid
    const [expensesPaid] = await pool.execute(
      `SELECT COALESCE(SUM(amount), 0) as total_paid, COUNT(*) as expense_count
       FROM expenses WHERE paid_by = ?`,
      [userId]
    );

    // Total expenses owed
    const [expensesOwed] = await pool.execute(
      `SELECT COALESCE(SUM(es.amount), 0) as total_owed, COUNT(DISTINCT es.expense_id) as expense_count
       FROM expense_splits es
       INNER JOIN expenses e ON es.expense_id = e.id
       WHERE es.user_id = ? AND es.user_id != e.paid_by`,
      [userId]
    );

    // Total settlements made
    const [settlementsMade] = await pool.execute(
      `SELECT COALESCE(SUM(amount), 0) as total_settled, COUNT(*) as settlement_count
       FROM settlements WHERE paid_by = ?`,
      [userId]
    );

    // Total settlements received
    const [settlementsReceived] = await pool.execute(
      `SELECT COALESCE(SUM(amount), 0) as total_received, COUNT(*) as settlement_count
       FROM settlements WHERE paid_to = ?`,
      [userId]
    );

    // Current net balance (total owed - total to receive)
    const [netBalance] = await pool.execute(
      `SELECT 
        COALESCE(SUM(CASE WHEN user_id = ? THEN amount ELSE 0 END), 0) as total_owed,
        COALESCE(SUM(CASE WHEN owes_to_user_id = ? THEN amount ELSE 0 END), 0) as total_to_receive
       FROM balance_sheet
       WHERE user_id = ? OR owes_to_user_id = ?`,
      [userId, userId, userId, userId]
    );

    const totalOwed = parseFloat(netBalance[0].total_owed);
    const totalToReceive = parseFloat(netBalance[0].total_to_receive);
    const netBalanceAmount = totalToReceive - totalOwed;

    // Group participation
    const [groups] = await pool.execute(
      `SELECT COUNT(*) as group_count FROM group_members WHERE user_id = ?`,
      [userId]
    );

    return {
      expenses: {
        total_paid: parseFloat(expensesPaid[0].total_paid),
        expense_count: expensesPaid[0].expense_count,
        total_owed: parseFloat(expensesOwed[0].total_owed),
        expense_owed_count: expensesOwed[0].expense_count
      },
      settlements: {
        total_settled: parseFloat(settlementsMade[0].total_settled),
        settlement_count: settlementsMade[0].settlement_count,
        total_received: parseFloat(settlementsReceived[0].total_received),
        received_count: settlementsReceived[0].settlement_count
      },
      balance: {
        total_owed: totalOwed,
        total_to_receive: totalToReceive,
        net_balance: netBalanceAmount
      },
      groups: {
        group_count: groups[0].group_count
      }
    };
  }

  /**
   * Get group analytics
   */
  async getGroupAnalytics(groupId) {
    // Total expenses
    const [expenses] = await pool.execute(
      `SELECT COALESCE(SUM(amount), 0) as total_expenses, COUNT(*) as expense_count
       FROM expenses WHERE group_id = ?`,
      [groupId]
    );

    // Total settlements
    const [settlements] = await pool.execute(
      `SELECT COALESCE(SUM(amount), 0) as total_settled, COUNT(*) as settlement_count
       FROM settlements WHERE group_id = ?`,
      [groupId]
    );

    // Member count
    const [members] = await pool.execute(
      `SELECT COUNT(*) as member_count FROM group_members WHERE group_id = ?`,
      [groupId]
    );

    // Outstanding balances
    const [balances] = await pool.execute(
      `SELECT COALESCE(SUM(amount), 0) as total_outstanding
       FROM balance_sheet WHERE group_id = ?`,
      [groupId]
    );

    // Top spenders
    const [topSpenders] = await pool.execute(
      `SELECT e.paid_by, u.name, u.email, 
              COALESCE(SUM(e.amount), 0) as total_spent, COUNT(*) as expense_count
       FROM expenses e
       INNER JOIN users u ON e.paid_by = u.id
       WHERE e.group_id = ?
       GROUP BY e.paid_by, u.name, u.email
       ORDER BY total_spent DESC
       LIMIT 5`,
      [groupId]
    );

    return {
      expenses: {
        total_expenses: parseFloat(expenses[0].total_expenses),
        expense_count: expenses[0].expense_count
      },
      settlements: {
        total_settled: parseFloat(settlements[0].total_settled),
        settlement_count: settlements[0].settlement_count
      },
      members: {
        member_count: members[0].member_count
      },
      balances: {
        total_outstanding: parseFloat(balances[0].total_outstanding)
      },
      top_spenders: topSpenders.map(s => ({
        user_id: s.paid_by,
        name: s.name,
        email: s.email,
        total_spent: parseFloat(s.total_spent),
        expense_count: s.expense_count
      }))
    };
  }

  /**
   * Get monthly analytics
   */
  async getMonthlyAnalytics(userId, year = null, month = null) {
    const currentDate = new Date();
    const targetYear = year || currentDate.getFullYear();
    const targetMonth = month || (currentDate.getMonth() + 1);

    // Expenses paid this month
    const [expensesPaid] = await pool.execute(
      `SELECT COALESCE(SUM(amount), 0) as total_paid, COUNT(*) as expense_count
       FROM expenses
       WHERE paid_by = ? AND YEAR(created_at) = ? AND MONTH(created_at) = ?`,
      [userId, targetYear, targetMonth]
    );

    // Expenses owed this month
    const [expensesOwed] = await pool.execute(
      `SELECT COALESCE(SUM(es.amount), 0) as total_owed, COUNT(DISTINCT es.expense_id) as expense_count
       FROM expense_splits es
       INNER JOIN expenses e ON es.expense_id = e.id
       WHERE es.user_id = ? AND es.user_id != e.paid_by
       AND YEAR(e.created_at) = ? AND MONTH(e.created_at) = ?`,
      [userId, targetYear, targetMonth]
    );

    // Settlements this month
    const [settlements] = await pool.execute(
      `SELECT 
        COALESCE(SUM(CASE WHEN paid_by = ? THEN amount ELSE 0 END), 0) as total_settled,
        COALESCE(SUM(CASE WHEN paid_to = ? THEN amount ELSE 0 END), 0) as total_received,
        COUNT(*) as settlement_count
       FROM settlements
       WHERE (paid_by = ? OR paid_to = ?)
       AND YEAR(created_at) = ? AND MONTH(created_at) = ?`,
      [userId, userId, userId, userId, targetYear, targetMonth]
    );

    return {
      month: targetMonth,
      year: targetYear,
      expenses: {
        total_paid: parseFloat(expensesPaid[0].total_paid),
        expense_count: expensesPaid[0].expense_count,
        total_owed: parseFloat(expensesOwed[0].total_owed),
        expense_owed_count: expensesOwed[0].expense_count
      },
      settlements: {
        total_settled: parseFloat(settlements[0].total_settled),
        total_received: parseFloat(settlements[0].total_received),
        settlement_count: settlements[0].settlement_count
      }
    };
  }
}

module.exports = new AnalyticsService();

