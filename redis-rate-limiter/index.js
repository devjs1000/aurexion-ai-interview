import express from "express";
import { rateLimit } from "./src/rate-limiter.js";

const app = express();

// Stand-in for real auth: pass the user id in a header for the demo.
app.use((req, _res, next) => {
  const userId = req.get("x-user-id");
  if (userId) req.user = { id: userId };
  next();
});

app.get("/api/data", rateLimit({ limit: 100, windowSec: 60 }), (_req, res) => {
  res.json({ ok: true });
});

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => console.log(`Listening on ${PORT}`));
