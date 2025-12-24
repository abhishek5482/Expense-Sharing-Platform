const express = require('express');
const router = express.Router();
const expenseService = require('../services/expenseService');
const { authenticate } = require('../middleware/auth');
const { validate, schemas } = require('../utils/validation');

/**
 * @swagger
 * /groups/{groupId}/expenses:
 *   post:
 *     summary: Create a new expense
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *               - splitType
 *               - splits
 *             properties:
 *               amount:
 *                 type: number
 *                 format: decimal
 *               description:
 *                 type: string
 *               splitType:
 *                 type: string
 *                 enum: [equal, exact, percentage]
 *               splits:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     userId:
 *                       type: integer
 *                     amount:
 *                       type: number
 *                     percentage:
 *                       type: number
 *     responses:
 *       201:
 *         description: Expense created successfully
 */
router.post('/:groupId/expenses', authenticate, validate(schemas.createExpense), async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const { amount, description, splitType, splits } = req.body;
    
    // Process splits based on type
    let processedSplits;
    if (splitType === 'equal') {
      // For equal splits, calculate amounts
      const userIds = splits.map(s => s.userId || s);
      processedSplits = expenseService.calculateSplits(amount, splitType, userIds);
    } else if (splitType === 'exact') {
      // For exact splits, use provided amounts
      processedSplits = splits.map(s => ({
        userId: s.userId,
        amount: parseFloat(s.amount)
      }));
    } else if (splitType === 'percentage') {
      // For percentage splits, calculate amounts from percentages
      processedSplits = splits.map(s => {
        const splitAmount = (amount * parseFloat(s.percentage)) / 100;
        return {
          userId: s.userId,
          amount: parseFloat(splitAmount.toFixed(2)),
          percentage: parseFloat(parseFloat(s.percentage).toFixed(2))
        };
      });
    }
    
    const expense = await expenseService.createExpense(
      groupId,
      req.user.id,
      amount,
      description,
      splitType,
      processedSplits
    );
    
    res.status(201).json({
      success: true,
      message: 'Expense created successfully',
      data: expense
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /groups/{groupId}/expenses:
 *   get:
 *     summary: Get all expenses for a group
 *     tags: [Expenses]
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
 *         description: List of expenses
 */
router.get('/:groupId/expenses', authenticate, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const expenses = await expenseService.getGroupExpenses(groupId, req.user.id);
    res.json({
      success: true,
      data: expenses
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /expenses/{expenseId}:
 *   get:
 *     summary: Get expense by ID
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: expenseId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Expense details
 */
router.get('/:expenseId', authenticate, async (req, res, next) => {
  try {
    const expenseId = parseInt(req.params.expenseId);
    const expense = await expenseService.getExpenseById(expenseId);
    res.json({
      success: true,
      data: expense
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /expenses/{expenseId}:
 *   delete:
 *     summary: Delete an expense
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: expenseId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Expense deleted successfully
 */
router.delete('/:expenseId', authenticate, async (req, res, next) => {
  try {
    const expenseId = parseInt(req.params.expenseId);
    const result = await expenseService.deleteExpense(expenseId, req.user.id);
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

