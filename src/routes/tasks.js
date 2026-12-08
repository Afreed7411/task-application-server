import { Router } from "express";
import mongoose from "mongoose";
import { Task } from "../models/Task.js";

const router = Router();

/** Guard routes cleanly if MongoDB Atlas is temporarily unreachable. */
function requireDatabase(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      error: "Database not connected. Check MONGODB_URI and Atlas Network Access.",
    });
    return false;
  }
  return true;
}

// GET /api/tasks - Fetch all tasks (optionally filtered by status or priority)
router.get("/", async (req, res, next) => {
  if (!requireDatabase(res)) return;
  try {
    const { status, priority, search } = req.query;
    const filter = {};

    if (status === "completed") filter.completed = true;
    if (status === "active") filter.completed = false;
    if (priority && ["low", "medium", "high"].includes(priority)) {
      filter.priority = priority;
    }
    if (search && typeof search === "string" && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { title: { $regex: escaped, $options: "i" } },
        { course: { $regex: escaped, $options: "i" } },
      ];
    }

    const tasks = await Task.find(filter).sort({ completed: 1, createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    next(err);
  }
});

// POST /api/tasks - Create a new task
router.post("/", async (req, res, next) => {
  if (!requireDatabase(res)) return;
  try {
    const { title, course, priority, dueDate } = req.body;
    const task = await Task.create({
      title,
      course: course || "General",
      priority: priority || "medium",
      dueDate: dueDate || "",
    });
    res.status(201).json(task);
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
});

// PATCH /api/tasks/:id - Update task fields or toggle completion
router.patch("/:id", async (req, res, next) => {
  if (!requireDatabase(res)) return;
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid task ID" });
    }

    const allowedUpdates = {};
    for (const field of ["title", "course", "priority", "completed", "dueDate"]) {
      if (req.body[field] !== undefined) {
        allowedUpdates[field] = req.body[field];
      }
    }

    const updated = await Task.findByIdAndUpdate(id, allowedUpdates, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({ error: "Task not found" });
    }
    res.json(updated);
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
});

// DELETE /api/tasks/:id - Delete a task
router.delete("/:id", async (req, res, next) => {
  if (!requireDatabase(res)) return;
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid task ID" });
    }

    const deleted = await Task.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: "Task not found" });
    }
    res.json({ message: "Task deleted", id: deleted._id });
  } catch (err) {
    next(err);
  }
});

export default router;
