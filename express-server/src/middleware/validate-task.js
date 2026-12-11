import { HttpError } from "../utils/http-error.js";

export const TASK_STATUSES = ["todo", "in-progress", "done"];

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

// POST /tasks: title required, description optional string, status optional (defaults to "todo").
export const validateCreateTask = (req, _res, next) => {
  const { title, description, status } = req.body ?? {};
  const errors = [];

  if (!isNonEmptyString(title)) errors.push("title is required");
  if (description !== undefined && typeof description !== "string")
    errors.push("description must be a string");
  if (status !== undefined && !TASK_STATUSES.includes(status))
    errors.push(`status must be one of: ${TASK_STATUSES.join(", ")}`);

  if (errors.length) return next(new HttpError(400, errors.join("; ")));
  next();
};

// PATCH /tasks/:id: only status can be updated.
export const validateUpdateStatus = (req, _res, next) => {
  const { status } = req.body ?? {};
  if (!TASK_STATUSES.includes(status)) {
    return next(
      new HttpError(400, `status must be one of: ${TASK_STATUSES.join(", ")}`),
    );
  }
  next();
};
