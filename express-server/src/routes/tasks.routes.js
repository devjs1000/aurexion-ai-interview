import { Router } from "express";
import {
  listTasks,
  createTask,
  updateTaskStatus,
  deleteTask,
} from "../controllers/tasks.controller.js";
import {
  validateCreateTask,
  validateUpdateStatus,
} from "../middleware/validate-task.js";

// Express 5 forwards rejected promises from async handlers to next(err),
// so controllers can just throw.
const router = Router();

router.get("/", listTasks);
router.post("/", validateCreateTask, createTask);
router.patch("/:id", validateUpdateStatus, updateTaskStatus);
router.delete("/:id", deleteTask);

export default router;
