const express = require('express');
const router = express.Router();
const balanceEngine = require('../services/balanceEngine');
const { authenticate } = require('../middleware/auth');

/**
 * @swagger
 * /balances/me:
 *   get:
 *     summary: Get balances for the authenticated user
 *     tags: [Balances]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User balances
 */
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const balances = await balanceEngine.getUserBalances(req.user.id);
    res.json({
      success: true,
      data: balances
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /groups/{groupId}/balances:
 *   get:
 *     summary: Get balances for a group
 *     tags: [Balances]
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
 *         description: Group balances
 */
router.get('/:groupId/balances', authenticate, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const balances = await balanceEngine.getGroupBalances(groupId);
    res.json({
      success: true,
      data: balances
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

