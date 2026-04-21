import { EnrollmentStatus, NotificationType, Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { createNotification } from "./notificationService.js";

export async function createEnrollmentRequest(userId: string, courseId: string) {
  const existing = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId } }
  });

  if (existing) {
    throw new Error("Enrollment request already exists for this course");
  }

  const enrollment = await prisma.enrollment.create({
    data: {
      userId,
      courseId,
      status: EnrollmentStatus.PENDING
    },
    include: { course: { include: { prerequisites: { include: { prerequisiteCourse: true } } } } }
  });

  return enrollment;
}

async function ensureEnrollmentEligible(
  tx: Prisma.TransactionClient,
  userId: string,
  courseId: string
) {
  const course = await tx.course.findUnique({
    where: { id: courseId },
    include: { prerequisites: true }
  });

  if (!course || !course.isActive) {
    throw new Error("Course is not available");
  }

  const approvedCount = await tx.enrollment.count({
    where: { courseId, status: EnrollmentStatus.APPROVED }
  });

  if (approvedCount >= course.capacity) {
    throw new Error("Course capacity has been reached");
  }

  if (course.prerequisites.length > 0) {
    const prerequisiteIds = course.prerequisites.map((item) => item.prerequisiteCourseId);
    const completedPrereqs = await tx.enrollment.findMany({
      where: {
        userId,
        courseId: { in: prerequisiteIds },
        status: EnrollmentStatus.APPROVED
      },
      select: { courseId: true }
    });

    const completedSet = new Set(completedPrereqs.map((item) => item.courseId));
    const missing = prerequisiteIds.filter((id) => !completedSet.has(id));
    if (missing.length > 0) {
      throw new Error("Student does not satisfy course prerequisites");
    }
  }
}

export async function reviewEnrollment(params: {
  enrollmentId: string;
  adminId: string;
  decision: "APPROVED" | "REJECTED";
  remark?: string;
}) {
  const enrollment = await prisma.enrollment.findUnique({
    where: { id: params.enrollmentId },
    include: {
      user: true,
      course: {
        include: {
          prerequisites: { include: { prerequisiteCourse: true } }
        }
      }
    }
  });

  if (!enrollment) {
    throw new Error("Enrollment request not found");
  }

  if (enrollment.status !== EnrollmentStatus.PENDING) {
    throw new Error("Only pending requests can be reviewed");
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (params.decision === "APPROVED") {
      await ensureEnrollmentEligible(tx, enrollment.userId, enrollment.courseId);
    }

    return tx.enrollment.update({
      where: { id: params.enrollmentId },
      data: {
        status: params.decision,
        remark: params.remark,
        reviewedAt: new Date(),
        reviewedById: params.adminId
      },
      include: {
        course: true,
        user: true
      }
    });
  });

  await createNotification({
    userId: updated.userId,
    title: `Enrollment ${updated.status.toLowerCase()}`,
    message: `Your enrollment request for ${updated.course.name} has been ${updated.status.toLowerCase()}.`,
    type: NotificationType.ENROLLMENT_STATUS,
    sendEmailAlert: true,
    email: updated.user.email
  });

  return updated;
}
