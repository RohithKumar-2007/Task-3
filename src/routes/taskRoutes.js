// src/routes/taskRoutes.js
import { Router } from 'express';
import {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask
} from '../controllers/taskController.js';
import { validate, taskSchema, updateTaskSchema } from '../utils/validators.js';

const router = Router();

/**
 * @swagger
 * /api/tasks:
 *   get:
 *     summary: Returns all tasks
 *     responses:
 *       200:
 *         description: Array of task objects
 *   post:
 *     summary: Create a new task
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - text
 *             properties:
 *               text:
 *                 type: string
 *                 example: "Buy milk"
 *     responses:
 *       201:
 *         description: Created task object
 *       400:
 *         description: Validation failed
 */
router.route('/')
  .get(getTasks)
  .post(validate(taskSchema), createTask);

/**
 * @swagger
 * /api/tasks/{id}:
 *   get:
 *     summary: Get single task by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Task ID
 *     responses:
 *       200:
 *         description: Task object
 *       404:
 *         description: Task not found
 *   put:
 *     summary: Update existing task
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Task ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               text:
 *                 type: string
 *                 example: "Buy organic milk"
 *               completed:
 *                 type: boolean
 *                 example: true
 *     responses:
 *       200:
 *         description: Updated task object
 *       400:
 *         description: Validation failed
 *       404:
 *         description: Task not found
 *   delete:
 *     summary: Delete task permanently
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Task ID
 *     responses:
 *       204:
 *         description: No Content
 *       404:
 *         description: Task not found
 */
router.route('/:id')
  .get(getTaskById)
  .put(validate(updateTaskSchema), updateTask);

// We can also support DELETE validation or just wire it:
router.route('/:id')
  .delete(deleteTask);

export default router;
