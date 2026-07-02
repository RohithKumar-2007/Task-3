// public/app.js

import { renderTaskList } from './modules/render.js';
import { validateTaskInput, clearError } from './modules/validation.js';

// Application State
let tasks = [];
let currentFilter = 'all';
let editingTaskId = null;

// Undo/Redo Stacks (stores snapshots of the tasks array as JSON strings)
const undoStack = [];
const redoStack = [];

// Base API URL (Relative to support both localhost and Render production URLs)
const API_URL = '/api/tasks';

// Fetch all tasks from backend on load
async function fetchTasks() {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error('Failed to fetch tasks');
    tasks = await res.json();
    render();
  } catch (err) {
    console.error('Error fetching tasks:', err);
  }
}

// Helper to push current state to local undo stack
function pushState() {
  undoStack.push(JSON.stringify(tasks));
  if (undoStack.length > 50) {
    undoStack.shift();
  }
  redoStack.length = 0;
  updateUndoRedoButtons();
}

// Synchronize a full tasks array state with the backend by comparing changes
async function syncStateWithBackend(targetTasks) {
  try {
    // 1. Identify deleted tasks: in current tasks but not in targetTasks
    const toDelete = tasks.filter(t => !targetTasks.some(nt => nt.id === t.id));
    for (const t of toDelete) {
      await fetch(`${API_URL}/${t.id}`, { method: 'DELETE' });
    }

    // 2. Identify added tasks: in targetTasks but not in current tasks
    const toAdd = targetTasks.filter(nt => !tasks.some(t => t.id === nt.id));
    for (const t of toAdd) {
      await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: t.text })
      });
      // Note: The backend will auto-assign a new ID, but in-memory IDs will align on load
    }

    // 3. Identify modified tasks: text or completed status changed
    const toUpdate = targetTasks.filter(nt => {
      const match = tasks.find(t => t.id === nt.id);
      return match && (match.text !== nt.text || match.completed !== nt.completed);
    });
    for (const t of toUpdate) {
      await fetch(`${API_URL}/${t.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: t.text, completed: t.completed })
      });
    }

    // Reload tasks from server to ensure perfect synchronization
    await fetchTasks();
  } catch (err) {
    console.error('Error syncing state with backend:', err);
  }
}

// Undo Action
async function undo() {
  if (undoStack.length === 0) return;
  redoStack.push(JSON.stringify(tasks));
  const previousState = JSON.parse(undoStack.pop());
  updateUndoRedoButtons();
  await syncStateWithBackend(previousState);
}

// Redo Action
async function redo() {
  if (redoStack.length === 0) return;
  undoStack.push(JSON.stringify(tasks));
  const nextState = JSON.parse(redoStack.pop());
  updateUndoRedoButtons();
  await syncStateWithBackend(nextState);
}

// Update Undo/Redo Button disabled states
function updateUndoRedoButtons() {
  const undoBtn = document.getElementById('undo-btn');
  const redoBtn = document.getElementById('redo-btn');
  if (undoBtn) undoBtn.disabled = undoStack.length === 0;
  if (redoBtn) redoBtn.disabled = redoStack.length === 0;
}

// Render the list based on current active filter
function render() {
  let filteredTasks = tasks;
  if (currentFilter === 'active') {
    filteredTasks = tasks.filter(t => !t.completed);
  } else if (currentFilter === 'completed') {
    filteredTasks = tasks.filter(t => t.completed);
  }
  
  const taskListEl = document.getElementById('task-list');
  renderTaskList(taskListEl, filteredTasks, editingTaskId);
  updateCounter();
}

// Update active tasks counter
function updateCounter() {
  const activeCount = tasks.filter(t => !t.completed).length;
  const counterEl = document.getElementById('task-counter');
  if (counterEl) {
    counterEl.textContent = `${activeCount} active task${activeCount === 1 ? '' : 's'} left`;
  }
}

// Add a new task to backend
async function addTask(text) {
  try {
    pushState();
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    if (!res.ok) throw new Error('Failed to create task');
    const newTask = await res.json();
    tasks.push(newTask);
    render();
  } catch (err) {
    console.error('Error adding task:', err);
  }
}

// Save Inline Edit changes
async function saveInlineEdit(li, id) {
  const editInput = li.querySelector('.edit-input');
  const val = editInput.value.trim();
  const errorEl = li.querySelector('.edit-error-msg');
  
  if (!val) {
    if (errorEl) {
      errorEl.textContent = 'Task cannot be empty!';
      errorEl.style.display = 'block';
    }
    editInput.setAttribute('aria-invalid', 'true');
    return;
  }
  if (val.length > 200) {
    if (errorEl) {
      errorEl.textContent = 'Task must be under 200 characters.';
      errorEl.style.display = 'block';
    }
    editInput.setAttribute('aria-invalid', 'true');
    return;
  }
  
  try {
    pushState();
    const idx = tasks.findIndex(t => t.id === id);
    const res = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: val, completed: tasks[idx].completed })
    });
    if (!res.ok) throw new Error('Failed to update task');
    const updatedTask = await res.json();
    tasks[idx] = updatedTask;
    editingTaskId = null;
    render();
  } catch (err) {
    console.error('Error updating task text:', err);
  }
}

// Toggle task completed state
async function toggleTaskCompleted(id, completed) {
  try {
    pushState();
    const idx = tasks.findIndex(t => t.id === id);
    const res = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: tasks[idx].text, completed })
    });
    if (!res.ok) throw new Error('Failed to toggle task');
    const updatedTask = await res.json();
    tasks[idx] = updatedTask;
    updateCounter();
  } catch (err) {
    console.error('Error toggling task:', err);
  }
}

// Delete task from backend
async function deleteTask(id) {
  try {
    pushState();
    const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete task');
    tasks = tasks.filter(t => t.id !== id);
    render();
  } catch (err) {
    console.error('Error deleting task:', err);
  }
}

// Initialize Application and Event Handlers
document.addEventListener('DOMContentLoaded', () => {
  const taskForm = document.getElementById('task-form');
  const taskInput = document.getElementById('task-input');
  const errorMsg = document.getElementById('error-msg');
  const taskList = document.getElementById('task-list');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const clearCompletedBtn = document.getElementById('clear-completed');
  const themeToggle = document.getElementById('theme-toggle');
  const undoBtn = document.getElementById('undo-btn');
  const redoBtn = document.getElementById('redo-btn');
  
  // Theme Toggle Logic
  const sunIcon = themeToggle.querySelector('.sun-icon');
  const moonIcon = themeToggle.querySelector('.moon-icon');
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcons(savedTheme);
  
  themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcons(newTheme);
  });
  
  function updateThemeIcons(theme) {
    if (theme === 'dark') {
      sunIcon.style.display = 'none';
      moonIcon.style.display = 'block';
    } else {
      sunIcon.style.display = 'block';
      moonIcon.style.display = 'none';
    }
  }

  // Form Submit Handler
  taskForm.addEventListener('submit', async e => {
    e.preventDefault();
    const val = taskInput.value;
    if (validateTaskInput(val)) {
      await addTask(val);
      taskInput.value = '';
      clearError(errorMsg);
    }
  });

  // Debounced input validation
  let validationTimeout;
  taskInput.addEventListener('input', e => {
    clearTimeout(validationTimeout);
    validationTimeout = setTimeout(() => {
      validateTaskInput(e.target.value);
    }, 300);
  });

  // Task List Event Delegation
  taskList.addEventListener('click', async e => {
    const li = e.target.closest('.task');
    if (!li) return;
    const id = Number(li.dataset.id);
    
    // Checkbox toggling
    if (e.target.classList.contains('task-checkbox')) {
      const completed = e.target.checked;
      await toggleTaskCompleted(id, completed);
      li.classList.toggle('completed', completed);
      if (currentFilter !== 'all') {
        setTimeout(render, 150); // small transition delay
      }
    }
    
    // Inline Edit Button clicked
    if (e.target.closest('.edit-btn')) {
      editingTaskId = id;
      render();
      // Auto focus and place cursor at end
      const activeLi = taskList.querySelector(`[data-id="${id}"]`);
      if (activeLi) {
        const input = activeLi.querySelector('.edit-input');
        if (input) {
          input.focus();
          const len = input.value.length;
          input.setSelectionRange(len, len);
        }
      }
    }
    
    // Delete Button clicked
    if (e.target.closest('.delete-btn')) {
      if (confirm('Delete this task?')) {
        await deleteTask(id);
      }
    }
    
    // Save Inline Edit action
    if (e.target.closest('.save-btn')) {
      await saveInlineEdit(li, id);
    }
    
    // Cancel Inline Edit action
    if (e.target.closest('.cancel-btn')) {
      editingTaskId = null;
      render();
    }
  });

  // Double click task to enter edit mode inline
  taskList.addEventListener('dblclick', e => {
    const li = e.target.closest('.task');
    if (!li) return;
    if (e.target.closest('.task-actions') || e.target.closest('.checkbox-container') || li.classList.contains('editing')) {
      return;
    }
    const id = Number(li.dataset.id);
    editingTaskId = id;
    render();
    
    // Auto focus edit input and place cursor at the end
    const activeLi = taskList.querySelector(`[data-id="${id}"]`);
    if (activeLi) {
      const input = activeLi.querySelector('.edit-input');
      if (input) {
        input.focus();
        const len = input.value.length;
        input.setSelectionRange(len, len);
      }
    }
  });

  // Keypress event handler inside inline edit input fields
  taskList.addEventListener('keydown', async e => {
    if (e.target.classList.contains('edit-input')) {
      const li = e.target.closest('.task');
      if (!li) return;
      const id = Number(li.dataset.id);
      
      if (e.key === 'Enter') {
        e.preventDefault();
        await saveInlineEdit(li, id);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        editingTaskId = null;
        render();
      }
    }
  });

  // Filter selection tabs
  filterBtns.forEach(btn => {
    btn.addEventListener('click', e => {
      filterBtns.forEach(b => {
        b.classList.remove('active');
        b.removeAttribute('aria-current');
      });
      e.target.classList.add('active');
      e.target.setAttribute('aria-current', 'page');
      currentFilter = e.target.dataset.filter;
      editingTaskId = null;
      render();
    });
  });

  // Clear completed tasks
  clearCompletedBtn.addEventListener('click', async () => {
    const completedTasks = tasks.filter(t => t.completed);
    if (completedTasks.length === 0) return;
    
    if (confirm(`Clear all ${completedTasks.length} completed task(s)?`)) {
      pushState();
      for (const t of completedTasks) {
        await fetch(`${API_URL}/${t.id}`, { method: 'DELETE' });
      }
      tasks = tasks.filter(t => !t.completed);
      render();
    }
  });

  // Undo/Redo click event handlers
  undoBtn.addEventListener('click', undo);
  redoBtn.addEventListener('click', redo);

  // Global Keyboard shortcuts for Undo (Ctrl+Z) and Redo (Ctrl+Y)
  document.addEventListener('keydown', e => {
    const activeTag = document.activeElement.tagName.toLowerCase();
    const isEditingText = activeTag === 'input' || activeTag === 'textarea';
    
    if (!isEditingText) {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    }
  });

  // Initial Load tasks from backend
  fetchTasks();
});
