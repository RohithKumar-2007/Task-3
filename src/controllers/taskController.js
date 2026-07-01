// src/controllers/taskController.js

let tasks = [];
let currentId = 1;

const findIdx = (id) => tasks.findIndex(t => t.id === id);

// GET /api/tasks
export const getTasks = (req, res) => {
  res.status(200).json(tasks);
};

// GET /api/tasks/:id
export const getTaskById = (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid task ID' });
  }

  const task = tasks.find(t => t.id === id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  res.status(200).json(task);
};

// POST /api/tasks
export const createTask = (req, res) => {
  const { text } = req.body;
  
  // Handled by validation middleware, but as a secondary guard:
  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Task text is required' });
  }

  const newTask = {
    id: currentId++,
    text: text.trim(),
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.push(newTask);
  res.status(201).json(newTask);
};

// PUT /api/tasks/:id
export const updateTask = (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid task ID' });
  }

  const idx = findIdx(id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const { text, completed } = req.body;

  tasks[idx] = {
    ...tasks[idx],
    text: text !== undefined ? text.trim() : tasks[idx].text,
    completed: completed !== undefined ? completed : tasks[idx].completed
  };

  res.status(200).json(tasks[idx]);
};

// DELETE /api/tasks/:id
export const deleteTask = (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid task ID' });
  }

  const before = tasks.length;
  tasks = tasks.filter(t => t.id !== id);

  if (tasks.length === before) {
    return res.status(404).json({ error: 'Task not found' });
  }

  res.status(204).end();
};
