const pool = require('../database/connection');

class GroupService {
  async createGroup(name, description, createdBy) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Create group
      const [groupResult] = await connection.execute(
        'INSERT INTO `groups` (name, description, created_by) VALUES (?, ?, ?)',
        [name, description, createdBy]
      );

      const groupId = groupResult.insertId;

      // Add creator as owner
      await connection.execute(
        'INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, ?)',
        [groupId, createdBy, 'owner']
      );

      await connection.commit();

      return await this.getGroupById(groupId, createdBy);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async getGroups(userId) {
    const [groups] = await pool.execute(
      `SELECT g.id, g.name, g.description, g.created_by, g.created_at, g.updated_at,
              gm.role, u.name as creator_name
       FROM \`groups\` g
       INNER JOIN group_members gm ON g.id = gm.group_id
       LEFT JOIN users u ON g.created_by = u.id
       WHERE gm.user_id = ?
       ORDER BY g.updated_at DESC`,
      [userId]
    );

    return groups;
  }

  async getGroupById(groupId, userId) {
    // Verify user is member
    const [members] = await pool.execute(
      'SELECT role FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, userId]
    );

    if (members.length === 0) {
      throw new Error('Group not found or access denied');
    }

    // Get group details
    const [groups] = await pool.execute(
      `SELECT g.id, g.name, g.description, g.created_by, g.created_at, g.updated_at,
              u.name as creator_name
       FROM \`groups\` g
       LEFT JOIN users u ON g.created_by = u.id
       WHERE g.id = ?`,
      [groupId]
    );

    if (groups.length === 0) {
      throw new Error('Group not found');
    }

    const group = groups[0];

    // Get members
    const [groupMembers] = await pool.execute(
      `SELECT gm.id, gm.user_id, gm.role, gm.joined_at,
              u.name, u.email
       FROM group_members gm
       INNER JOIN users u ON gm.user_id = u.id
       WHERE gm.group_id = ?
       ORDER BY gm.joined_at ASC`,
      [groupId]
    );

    group.members = groupMembers;
    group.userRole = members[0].role;

    return group;
  }

  async addMember(groupId, userId, addedBy) {
    // Verify adder has permission (owner or admin)
    const [adder] = await pool.execute(
      'SELECT role FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, addedBy]
    );

    if (adder.length === 0 || !['owner', 'admin'].includes(adder[0].role)) {
      throw new Error('Permission denied. Only owners and admins can add members.');
    }

    // Check if user exists
    const [users] = await pool.execute('SELECT id FROM users WHERE id = ?', [userId]);
    if (users.length === 0) {
      throw new Error('User not found');
    }

    // Check if already a member
    const [existing] = await pool.execute(
      'SELECT id FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, userId]
    );

    if (existing.length > 0) {
      throw new Error('User is already a member of this group');
    }

    // Add member
    await pool.execute(
      'INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, ?)',
      [groupId, userId, 'member']
    );

    return await this.getGroupById(groupId, addedBy);
  }

  async removeMember(groupId, userId, removedBy) {
    // Verify remover has permission
    const [remover] = await pool.execute(
      'SELECT role FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, removedBy]
    );

    if (remover.length === 0 || !['owner', 'admin'].includes(remover[0].role)) {
      throw new Error('Permission denied. Only owners and admins can remove members.');
    }

    // Cannot remove owner
    const [target] = await pool.execute(
      'SELECT role FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, userId]
    );

    if (target.length === 0) {
      throw new Error('User is not a member of this group');
    }

    if (target[0].role === 'owner') {
      throw new Error('Cannot remove the group owner');
    }

    // Remove member
    await pool.execute(
      'DELETE FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, userId]
    );

    return { success: true, message: 'Member removed successfully' };
  }

  async leaveGroup(groupId, userId) {
    // Check if user is member
    const [member] = await pool.execute(
      'SELECT role FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, userId]
    );

    if (member.length === 0) {
      throw new Error('You are not a member of this group');
    }

    // Cannot leave if owner
    if (member[0].role === 'owner') {
      throw new Error('Group owner cannot leave. Transfer ownership first or delete the group.');
    }

    // Leave group
    await pool.execute(
      'DELETE FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, userId]
    );

    return { success: true, message: 'Left group successfully' };
  }
}

module.exports = new GroupService();

