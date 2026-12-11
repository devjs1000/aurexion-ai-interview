import { randomUUID } from "node:crypto";
import { HttpError } from "../utils/http-error.js";

/**
 * In-memory store.
 * @type {{ id: string, title: string, description: string, status: "todo" | "in-progress" | "done", createdAt: string, updatedAt: string }[]}
 */
const tasks = [];

const findTask = (id) => {
  const task = tasks.find((t) => t.id === id);
  if (!task) throw new HttpError(404, "Task not found");
  return task;
};

// Handlers are async to mirror a real DB call; errors go to next(err).
export const listTasks = async (_req, res) => {
  res.status(200).json(tasks);
};

export const createTask = async (req, res) => {
  const { title, description = "", status = "todo" } = req.body;
  const now = new Date().toISOString();
  const task = {
    id: randomUUID(),
    title: title.trim(),
    description,
    status,
    createdAt: now,
    updatedAt: now,
  };
  tasks.push(task);
  res.status(201).json(task);
};

export const updateTaskStatus = async (req, res) => {
  const task = findTask(req.params.id);
  task.status = req.body.status;
  task.updatedAt = new Date().toISOString();
  res.status(200).json(task);
};

export const deleteTask = async (req, res) => {
  const index = tasks.findIndex((t) => t.id === req.params.id);
  if (index === -1) throw new HttpError(404, "Task not found");
  tasks.splice(index, 1);
  res.status(204).end();
};
