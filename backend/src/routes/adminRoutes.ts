import { Role } from "@prisma/client";
import { Router } from "express";
import {
  capacityReport,
  createCourse,
  createCourseSchema,
  deleteCourse,
  enrollmentsReport,
  listAuditLogs,
  listCourses,
  listEnrollments,
  listStudents,
  registrationsReport,
  reviewEnrollmentRequest,
  reviewEnrollmentSchema,
  updateCourse,
  updateCourseSchema,
  updateStudent,
  updateStudentSchema
} from "../controllers/adminController.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const adminRouter = Router();

adminRouter.use(authenticate, authorize(Role.ADMIN));

adminRouter.get("/students", listStudents);
adminRouter.put("/students/:id", validate(updateStudentSchema), updateStudent);

adminRouter.get("/courses", listCourses);
adminRouter.post("/courses", validate(createCourseSchema), createCourse);
adminRouter.put("/courses/:id", validate(updateCourseSchema), updateCourse);
adminRouter.delete("/courses/:id", deleteCourse);

adminRouter.get("/enrollments", listEnrollments);
adminRouter.patch("/enrollments/:id/review", validate(reviewEnrollmentSchema), reviewEnrollmentRequest);

adminRouter.get("/reports/registrations", registrationsReport);
adminRouter.get("/reports/enrollments", enrollmentsReport);
adminRouter.get("/reports/capacity", capacityReport);
adminRouter.get("/audit-logs", listAuditLogs);
