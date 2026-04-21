import { Server } from "socket.io";
import { verifyToken } from "../utils/jwt.js";

let io: Server;

export function initSocket(server: any) {
  io = new Server(server, {
    cors: { origin: process.env.CORS_ORIGIN ?? "http://localhost:5173" }
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error("Unauthorized"));
      }
      const payload = verifyToken(token);
      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.data.userId}`);
  });

  return io;
}

export function getSocket() {
  return io;
}
