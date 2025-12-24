const express = require('express');
const router = express.Router();
const groupService = require('../services/groupService');
const { authenticate } = require('../middleware/auth');
const { validate, schemas } = require('../utils/validation');

/**
 * @swagger
 * /groups:
 *   post:
 *     summary: Create a new group
 *     tags: [Groups]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Group created successfully
 */
router.post('/', authenticate, validate(schemas.createGroup), async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const group = await groupService.createGroup(name, description, req.user.id);
    res.status(201).json({
      success: true,
      message: 'Group created successfully',
      data: group
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /groups:
 *   get:
 *     summary: Get all groups for the authenticated user
 *     tags: [Groups]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of groups
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const groups = await groupService.getGroups(req.user.id);
    res.json({
      success: true,
      data: groups
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /groups/{groupId}:
 *   get:
 *     summary: Get group by ID
 *     tags: [Groups]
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
 *         description: Group details
 */
router.get('/:groupId', authenticate, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const group = await groupService.getGroupById(groupId, req.user.id);
    res.json({
      success: true,
      data: group
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /groups/{groupId}/members:
 *   post:
 *     summary: Add a member to the group
 *     tags: [Groups]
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
 *               - userId
 *             properties:
 *               userId:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Member added successfully
 */
router.post('/:groupId/members', authenticate, validate(schemas.addMember), async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const { userId } = req.body;
    const group = await groupService.addMember(groupId, userId, req.user.id);
    res.json({
      success: true,
      message: 'Member added successfully',
      data: group
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /groups/{groupId}/members/{userId}:
 *   delete:
 *     summary: Remove a member from the group
 *     tags: [Groups]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Member removed successfully
 */
router.delete('/:groupId/members/:userId', authenticate, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const userId = parseInt(req.params.userId);
    const result = await groupService.removeMember(groupId, userId, req.user.id);
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /groups/{groupId}/leave:
 *   post:
 *     summary: Leave a group
 *     tags: [Groups]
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
 *         description: Left group successfully
 */
router.post('/:groupId/leave', authenticate, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const result = await groupService.leaveGroup(groupId, req.user.id);
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

