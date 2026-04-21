import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { authRouter } from "./routes/authRoutes.js";
import { studentRouter } from "./routes/studentRoutes.js";
import { adminRouter } from "./routes/adminRoutes.js";
import { authRateLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFound } from "./middleware/error.js";

export const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(morgan("combined"));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRateLimiter, authRouter);
app.use("/api/students", studentRouter);
app.use("/api/admin", adminRouter);

app.use(notFound);
app.use(errorHandler);
