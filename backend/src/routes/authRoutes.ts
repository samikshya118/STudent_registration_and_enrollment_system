import { Router } from "express";
import { login, loginSchema, me, registerStudent, studentRegisterSchema } from "../controllers/authController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const authRouter = Router();

authRouter.post("/student/register", validate(studentRegisterSchema), registerStudent);
authRouter.post("/login", validate(loginSchema), login);
authRouter.get("/me", authenticate, me);
