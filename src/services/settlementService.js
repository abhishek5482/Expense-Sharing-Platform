const pool = require('../database/connection');
const balanceEngine = require('./balanceEngine');

class SettlementService {
  /**
   * Create a settlement
   */
  async createSettlement(groupId, paidBy, paidTo, amount, description) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Verify both users are group members
      const [members] = await connection.execute(
        `SELECT user_id FROM group_members WHERE group_id = ? AND user_id IN (?, ?)`,
        [groupId, paidBy, paidTo]
      );

      const memberIds = members.map(m => m.user_id);
      if (!memberIds.includes(paidBy) || !memberIds.includes(paidTo)) {
        throw new Error('Both users must be members of the group');
      }

      if (paidBy === paidTo) {
        throw new Error('Cannot settle with yourself');
      }

      // Check if there's actually a debt
      const [balance] = await connection.execute(
        `SELECT amount FROM balance_sheet
         WHERE group_id = ? AND user_id = ? AND owes_to_user_id = ? AND amount > 0`,
        [groupId, paidBy, paidTo]
      );

      if (balance.length === 0 || balance[0].amount <= 0) {
        throw new Error('No outstanding balance to settle');
      }

      const outstandingBalance = parseFloat(balance[0].amount);
      if (amount > outstandingBalance) {
        throw new Error(`Settlement amount (${amount}) exceeds outstanding balance (${outstandingBalance})`);
      }

      // Create settlement
      const [result] = await connection.execute(
        'INSERT INTO settlements (group_id, paid_by, paid_to, amount, description) VALUES (?, ?, ?, ?, ?)',
        [groupId, paidBy, paidTo, amount, description]
      );

      const settlementId = result.insertId;

      // Update balances within the same transaction
      await balanceEngine.updateBalancesForSettlementInTransaction(
        connection,
        groupId,
        paidBy,
        paidTo,
        amount,
        settlementId
      );

      await connection.commit();

      // Simplify and clean up balances (outside transaction)
      await balanceEngine.simplifyBalances(groupId);
      await balanceEngine.cleanupZeroBalances(groupId);

      return await this.getSettlementById(settlementId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Get settlement by ID
   */
  async getSettlementById(settlementId) {
    const [settlements] = await pool.execute(
      `SELECT s.id, s.group_id, s.paid_by, s.paid_to, s.amount, s.description, s.created_at,
              u1.name as paid_by_name, u1.email as paid_by_email,
              u2.name as paid_to_name, u2.email as paid_to_email,
              g.name as group_name
       FROM settlements s
       INNER JOIN users u1 ON s.paid_by = u1.id
       INNER JOIN users u2 ON s.paid_to = u2.id
       INNER JOIN \`groups\` g ON s.group_id = g.id
       WHERE s.id = ?`,
      [settlementId]
    );

    if (settlements.length === 0) {
      throw new Error('Settlement not found');
    }

    return settlements[0];
  }

  /**
   * Get settlement history for a user
   */
  async getSettlementHistory(userId, groupId = null) {
    let query = `
      SELECT s.id, s.group_id, s.paid_by, s.paid_to, s.amount, s.description, s.created_at,
             u1.name as paid_by_name, u1.email as paid_by_email,
             u2.name as paid_to_name, u2.email as paid_to_email,
             g.name as group_name
      FROM settlements s
      INNER JOIN users u1 ON s.paid_by = u1.id
      INNER JOIN users u2 ON s.paid_to = u2.id
      INNER JOIN \`groups\` g ON s.group_id = g.id
      WHERE (s.paid_by = ? OR s.paid_to = ?)
    `;

    const params = [userId, userId];

    if (groupId) {
      query += ' AND s.group_id = ?';
      params.push(groupId);
    }

    query += ' ORDER BY s.created_at DESC';

    const [settlements] = await pool.execute(query, params);

    return settlements;
  }
}

module.exports = new SettlementService();

