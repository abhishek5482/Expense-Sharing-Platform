const pool = require('../database/connection');

class LedgerService {
  /**
   * Record a transaction in the ledger
   */
  async recordTransaction(connection, groupId, transactionType, transactionId, userId, amount, description, metadata = null) {
    // Get current balance for the user in this group
    const [balance] = await connection.execute(
      `SELECT COALESCE(SUM(CASE 
        WHEN user_id = ? THEN amount 
        WHEN owes_to_user_id = ? THEN -amount 
        ELSE 0 
      END), 0) as balance
      FROM balance_sheet 
      WHERE group_id = ? AND (user_id = ? OR owes_to_user_id = ?)`,
      [userId, userId, groupId, userId, userId]
    );

    const balanceBefore = parseFloat(balance[0]?.balance || 0);
    const balanceAfter = balanceBefore + parseFloat(amount);

    await connection.execute(
      `INSERT INTO ledger (group_id, transaction_type, transaction_id, user_id, amount, 
                          balance_before, balance_after, description, metadata)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        groupId,
        transactionType,
        transactionId,
        userId,
        amount,
        balanceBefore,
        balanceAfter,
        description,
        metadata ? JSON.stringify(metadata) : null
      ]
    );
  }

  /**
   * Get ledger entries for a user
   */
  async getUserLedger(userId, groupId = null) {
    let query = `
      SELECT l.id, l.group_id, l.transaction_type, l.transaction_id, l.user_id, l.amount,
             l.balance_before, l.balance_after, l.description, l.metadata, l.created_at,
             g.name as group_name, u.name as user_name
      FROM ledger l
      LEFT JOIN \`groups\` g ON l.group_id = g.id
      INNER JOIN users u ON l.user_id = u.id
      WHERE l.user_id = ?
    `;

    const params = [userId];

    if (groupId) {
      query += ' AND l.group_id = ?';
      params.push(groupId);
    }

    query += ' ORDER BY l.created_at DESC';

    const [entries] = await pool.execute(query, params);

    return entries.map(entry => ({
      ...entry,
      metadata: entry.metadata ? JSON.parse(entry.metadata) : null
    }));
  }

  /**
   * Get ledger entries for a group
   */
  async getGroupLedger(groupId) {
    const [entries] = await pool.execute(
      `SELECT l.id, l.group_id, l.transaction_type, l.transaction_id, l.user_id, l.amount,
              l.balance_before, l.balance_after, l.description, l.metadata, l.created_at,
              g.name as group_name, u.name as user_name, u.email as user_email
       FROM ledger l
       INNER JOIN \`groups\` g ON l.group_id = g.id
       INNER JOIN users u ON l.user_id = u.id
       WHERE l.group_id = ?
       ORDER BY l.created_at DESC`,
      [groupId]
    );

    return entries.map(entry => ({
      ...entry,
      metadata: entry.metadata ? JSON.parse(entry.metadata) : null
    }));
  }
}

module.exports = new LedgerService();

