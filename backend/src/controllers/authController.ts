import { Role } from "@prisma/client";
import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { comparePassword, hashPassword } from "../utils/password.js";
import { signToken } from "../utils/jwt.js";

export const studentRegisterSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  registrationNumber: z.string().min(4).max(30),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/, "Password must include at least one uppercase letter")
    .regex(/[a-z]/, "Password must include at least one lowercase letter")
    .regex(/[0-9]/, "Password must include at least one number")
});

export const loginSchema = z.object({
  identifier: z.string().min(3),
  password: z.string().min(8)
});

export async function registerStudent(req: Request, res: Response) {
  const body = req.body as z.infer<typeof studentRegisterSchema>;

  const existingByEmail = await prisma.user.findUnique({ where: { email: body.email } });
  if (existingByEmail) {
    return res.status(409).json({ message: "Email already in use" });
  }

  const existingByRegNo = await prisma.user.findUnique({
    where: { registrationNumber: body.registrationNumber }
  });
  if (existingByRegNo) {
    return res.status(409).json({ message: "Registration number already in use" });
  }

  const passwordHash = await hashPassword(body.password);
  const user = await prisma.user.create({
    data: {
      name: body.name,
      email: body.email,
      registrationNumber: body.registrationNumber,
      passwordHash,
      role: Role.STUDENT,
      studentProfile: {
        create: {}
      }
    }
  });

  const token = signToken(user.id, user.role);

  return res.status(201).json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      registrationNumber: user.registrationNumber,
      role: user.role
    }
  });
}

export async function login(req: Request, res: Response) {
  const body = req.body as z.infer<typeof loginSchema>;
  const isEmail = body.identifier.includes("@");

  const user = await prisma.user.findFirst({
    where: isEmail
      ? { email: body.identifier }
      : {
          registrationNumber: body.identifier
        }
  });

  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  if (user.role === Role.ADMIN && !isEmail) {
    return res.status(401).json({ message: "Admin must login with email" });
  }

  const passwordValid = await comparePassword(body.password, user.passwordHash);
  if (!passwordValid) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  if (!user.isActive) {
    return res.status(403).json({ message: "Account is inactive" });
  }

  const token = signToken(user.id, user.role);

  return res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      registrationNumber: user.registrationNumber,
      role: user.role
    }
  });
}

export async function me(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { studentProfile: true }
  });

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  return res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    registrationNumber: user.registrationNumber,
    role: user.role,
    studentProfile: user.studentProfile
  });
}
