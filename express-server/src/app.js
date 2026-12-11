import express from "express";
import cors from "cors";
import tasksRouter from "./routes/tasks.routes.js";
import { notFound, errorHandler } from "./middleware/error-handler.js";

export const app = express();

app.use(cors());
app.use(express.json({ limit: "16kb" }));

app.use("/tasks", tasksRouter);

// Order matters: 404 after all routes, error handler last.
app.use(notFound);
app.use(errorHandler);
