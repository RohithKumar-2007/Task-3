// src/utils/validators.js
import { z } from 'zod';

export const taskSchema = z.object({
  text: z.string({
    required_error: 'Task text is required'
  }).min(3, 'Min 3 chars').max(255, 'Max 255 chars'),
  completed: z.boolean().optional()
});

// Update schema permits fields to be optional for partial updates (PUT / PATCH)
export const updateTaskSchema = z.object({
  text: z.string().min(3, 'Min 3 chars').max(255, 'Max 255 chars').optional(),
  completed: z.boolean().optional()
});

export const validate = (schema) => (req, res, next) => {
  if (!req.body || Object.keys(req.body).length === 0) {
    return res.status(400).json({ 
      error: 'Validation failed', 
      details: [{ field: 'body', message: 'Request body is empty or missing' }] 
    });
  }

  const result = schema.safeParse(req.body);
  if (!result.success) {
    const details = result.error.errors.map(e => ({
      field: e.path[0],
      message: e.message
    }));
    return res.status(400).json({ error: 'Validation failed', details });
  }
  
  req.body = result.data; // sanitised + typed data
  next();
};
