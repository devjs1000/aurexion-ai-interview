import express from "express";
import dotenv from "dotenv";
import cors from "cors";
dotenv.config();
/**
 * tasks - array of objects with properties: { id: string, title: string, completed: boolean }
 */
const tasks = [];

const app = express();

app.use(express.json({ limit: "16kb" }));
app.use(
  cors({
    methods: "*",
  }),
);

const taskFieldsValidation = (req, res, next) => {
  try {
    const method = req.method;
    if (["POST", "PATCH"].includes(method)) {
      const { id, title, completed } = req.body;

      if (method === "PATCH") {
        if (!id || !title || completed == undefined) {
          res.status(400).json({ error: "Invalid task fields" });
          return;
        }
      } else if (method === "POST") {
        if (!title || completed == undefined) {
          res.status(400).json({ error: "Invalid task fields" });
          return;
        }
      }
    }
    next();
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
};

app.use(taskFieldsValidation);

app.post("/tasks", (req, res, next) => {
  try {
    const { id, title, completed } = req.body;
    tasks.push({ id, title, completed });
    res.status(201).json({ message: "Task created successfully" });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/tasks", (req, res, next) => {
  try {
    // throw new Error("test");
    res.status(200).json(tasks);
  } catch (error) {
    next(error);
  }
});

app.patch("/tasks", (req, res, next) => {
  try {
    const { id, title, completed } = req.body;
    const index = tasks.findIndex((task) => task.id === id);
    if (index === -1) {
      res.status(404).json({ error: "Task not found" });
      return;
    }
    tasks[index] = { id, title, completed };
    res.status(200).json({ message: "Task updated successfully" });
  } catch (error) {
    next(error);
  }
});

app.delete("/tasks/:id", (req, res, next) => {
  try {
    const { id } = req.params;
    const index = tasks.findIndex((task) => task.id === id);
    if (index === -1) {
      res.status(404).json({ error: "Task not found" });
      return;
    }
    tasks.splice(index, 1);
    res.status(200).json({ message: "Task deleted successfully" });
  } catch (error) {
    next(error);
  }
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
});

app.listen(process.env.PORT, () => {
  console.log("Server started on port ", process.env.PORT);
});
