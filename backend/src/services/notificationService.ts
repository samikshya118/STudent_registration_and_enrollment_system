import { NotificationType } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { getSocket } from "../realtime/socket.js";
import { sendEmail } from "../utils/email.js";

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type?: NotificationType;
  sendEmailAlert?: boolean;
  email?: string;
}) {
  const notification = await prisma.notification.create({
    data: {
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type ?? NotificationType.SYSTEM
    }
  });

  const io = getSocket();
  if (io) {
    io.to(`user:${params.userId}`).emit("notification:new", notification);
  }

  if (params.sendEmailAlert && params.email) {
    await sendEmail(params.email, params.title, params.message);
  }

  return notification;
}
