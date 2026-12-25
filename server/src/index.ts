import "dotenv/config";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { createApp } from "./app";
import { connectDatabase } from "./config/database";

const port = Number(process.env.PORT ?? 4000);
const clientOrigin = process.env.CLIENT_ORIGIN ?? "http://localhost:3000";
const httpServer = createServer();
const io = new Server(httpServer, { cors: { origin: clientOrigin } });
const app = createApp(io);
httpServer.on("request", app);

io.on("connection", (socket) => {
  socket.emit("connection:ready", { status: "ready" });
});

async function start() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.warn("MONGODB_URI is not set; API will start with database disconnected.");
  } else {
    try {
      await connectDatabase(mongoUri);
      console.info("MongoDB connected.");
    } catch {
      console.error("MongoDB connection failed. Check MONGODB_URI and Atlas network access.");
    }
  }

  httpServer.listen(port, () => {
    console.info(`Saaf Karachi API listening on port ${port}.`);
  });
}

void start();
