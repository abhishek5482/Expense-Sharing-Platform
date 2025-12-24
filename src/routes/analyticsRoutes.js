const express = require('express');
const router = express.Router();
const analyticsService = require('../services/analyticsService');
const { authenticate } = require('../middleware/auth');

/**
 * @swagger
 * /analytics/me:
 *   get:
 *     summary: Get analytics for the authenticated user
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User analytics
 */
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const analytics = await analyticsService.getUserAnalytics(req.user.id);
    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /analytics/group/{groupId}:
 *   get:
 *     summary: Get analytics for a group
 *     tags: [Analytics]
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
 *         description: Group analytics
 */
router.get('/group/:groupId', authenticate, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const analytics = await analyticsService.getGroupAnalytics(groupId);
    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /analytics/monthly:
 *   get:
 *     summary: Get monthly analytics
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *         description: Year (default: current year)
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *         description: Month (1-12, default: current month)
 *     responses:
 *       200:
 *         description: Monthly analytics
 */
router.get('/monthly', authenticate, async (req, res, next) => {
  try {
    const year = req.query.year ? parseInt(req.query.year) : null;
    const month = req.query.month ? parseInt(req.query.month) : null;
    const analytics = await analyticsService.getMonthlyAnalytics(req.user.id, year, month);
    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

