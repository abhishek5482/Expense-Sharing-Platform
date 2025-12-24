const express = require('express');
const router = express.Router();
const ledgerService = require('../services/ledgerService');
const { authenticate } = require('../middleware/auth');

/**
 * @swagger
 * /ledger/me:
 *   get:
 *     summary: Get ledger entries for the authenticated user
 *     tags: [Ledger]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: groupId
 *         schema:
 *           type: integer
 *         description: Filter by group ID
 *     responses:
 *       200:
 *         description: Ledger entries
 */
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const groupId = req.query.groupId ? parseInt(req.query.groupId) : null;
    const entries = await ledgerService.getUserLedger(req.user.id, groupId);
    res.json({
      success: true,
      data: entries
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /ledger/group/{groupId}:
 *   get:
 *     summary: Get ledger entries for a group
 *     tags: [Ledger]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Group ledger entries
 */
router.get('/group/:groupId', authenticate, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const entries = await ledgerService.getGroupLedger(groupId);
    res.json({
      success: true,
      data: entries
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

