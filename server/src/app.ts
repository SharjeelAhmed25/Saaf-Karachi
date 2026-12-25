import cors from "cors";
import express from "express";
import type { Server } from "socket.io";
import mongoose from "mongoose";
import { authRouter } from "./modules/auth/auth.routes";
import { complaintRouter } from "./modules/complaints/complaint.routes";
import { adminRouter } from "./modules/admin/admin.routes";
import { workerRouter } from "./modules/worker/worker.routes";

export function createApp(io: Server) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? "http://localhost:3000" }));
  app.use(express.json());
  app.use("/api/auth", authRouter);
  app.use("/api/complaints", complaintRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/worker", workerRouter);

  app.get("/api/health", (_request, response) => {
    response.json({
      status: "ok",
      service: "saaf-karachi-api",
      database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
      realtime: io.engine.clientsCount >= 0 ? "ready" : "unavailable",
    });
  });

  return app;
}
