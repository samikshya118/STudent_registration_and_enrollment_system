import { Role } from "@prisma/client";
import { Router } from "express";
import {
  getMyProfile,
  listAvailableCourses,
  listMyAttendance,
  listMyEnrollments,
  listMyFeeTransactions,
  listMyMiscFees,
  listMyNotifications,
  markNotificationRead,
  requestEnrollment,
  requestEnrollmentSchema,
  updateMyProfile,
  updateStudentProfileSchema
} from "../controllers/studentController.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const studentRouter = Router();

studentRouter.use(authenticate, authorize(Role.STUDENT));

studentRouter.get("/me", getMyProfile);
studentRouter.put("/me", validate(updateStudentProfileSchema), updateMyProfile);
studentRouter.get("/courses", listAvailableCourses);
studentRouter.post("/enrollments", validate(requestEnrollmentSchema), requestEnrollment);
studentRouter.get("/enrollments", listMyEnrollments);
studentRouter.get("/notifications", listMyNotifications);
studentRouter.patch("/notifications/:id/read", markNotificationRead);
studentRouter.get("/transactions", listMyFeeTransactions);
studentRouter.get("/misc-fees", listMyMiscFees);
studentRouter.get("/attendance", listMyAttendance);
