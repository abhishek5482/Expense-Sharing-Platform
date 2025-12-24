const express = require('express');
const router = express.Router();
const settlementService = require('../services/settlementService');
const { authenticate } = require('../middleware/auth');
const { validate, schemas } = require('../utils/validation');

/**
 * @swagger
 * /settlements:
 *   post:
 *     summary: Create a settlement
 *     tags: [Settlements]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - groupId
 *               - paidTo
 *               - amount
 *             properties:
 *               groupId:
 *                 type: integer
 *               paidTo:
 *                 type: integer
 *               amount:
 *                 type: number
 *                 format: decimal
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Settlement created successfully
 */
router.post('/', authenticate, validate(schemas.createSettlement), async (req, res, next) => {
  try {
    const { groupId, paidTo, amount, description } = req.body;
    const settlement = await settlementService.createSettlement(
      groupId,
      req.user.id,
      paidTo,
      amount,
      description
    );
    res.status(201).json({
      success: true,
      message: 'Settlement created successfully',
      data: settlement
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /settlements/history:
 *   get:
 *     summary: Get settlement history
 *     tags: [Settlements]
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
 *         description: Settlement history
 */
router.get('/history', authenticate, async (req, res, next) => {
  try {
    const groupId = req.query.groupId ? parseInt(req.query.groupId) : null;
    const settlements = await settlementService.getSettlementHistory(req.user.id, groupId);
    res.json({
      success: true,
      data: settlements
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

