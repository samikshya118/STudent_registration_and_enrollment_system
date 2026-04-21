import { EnrollmentStatus, Prisma } from "@prisma/client";
import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { createEnrollmentRequest } from "../services/enrollmentService.js";
import { getPagination } from "../utils/pagination.js";

export const updateStudentProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().max(20).optional().nullable(),
  address: z.string().max(200).optional().nullable(),
  department: z.string().max(80).optional().nullable(),
  year: z.number().int().min(1).max(8).optional().nullable(),
  avatarUrl: z.string().url().optional().nullable(),
  dateOfBirth: z.string().datetime().optional().nullable(),
  additionalDetails: z.record(z.any()).optional().nullable()
});

export const requestEnrollmentSchema = z.object({
  courseId: z.string().uuid()
});

const listCoursesSchema = z.object({
  search: z.string().optional(),
  page: z.string().optional(),
  pageSize: z.string().optional()
});

export async function getMyProfile(req: Request, res: Response) {
  const profile = await prisma.user.findUnique({
    where: { id: req.user!.id },
    include: { studentProfile: true }
  });

  return res.json(profile);
}

export async function updateMyProfile(req: Request, res: Response) {
  const body = req.body as z.infer<typeof updateStudentProfileSchema>;

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: req.user!.id },
      data: body.name ? { name: body.name } : {},
      select: { id: true }
    });

    const profile = await tx.studentProfile.upsert({
      where: { userId: req.user!.id },
      update: {
        phone: body.phone,
        address: body.address,
        department: body.department,
        year: body.year,
        avatarUrl: body.avatarUrl,
        dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : null,
        additionalDetails: body.additionalDetails ?? undefined
      },
      create: {
        userId: req.user!.id,
        phone: body.phone,
        address: body.address,
        department: body.department,
        year: body.year,
        avatarUrl: body.avatarUrl,
        dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : null,
        additionalDetails: body.additionalDetails ?? undefined
      }
    });

    return { user, profile };
  });

  return res.json(updated);
}

export async function listAvailableCourses(req: Request, res: Response) {
  const query = listCoursesSchema.parse(req.query);
  const { skip, take, page, pageSize } = getPagination(query);

  const where: Prisma.CourseWhereInput = {
    isActive: true,
    OR: query.search
      ? [
          { name: { contains: query.search, mode: "insensitive" } },
          { code: { contains: query.search, mode: "insensitive" } }
        ]
      : undefined
  };

  const [courses, total] = await Promise.all([
    prisma.course.findMany({
      where,
      skip,
      take,
      orderBy: { code: "asc" },
      include: {
        prerequisites: {
          include: { prerequisiteCourse: true }
        },
        _count: {
          select: {
            enrollments: {
              where: {
                status: EnrollmentStatus.APPROVED
              }
            }
          }
        }
      }
    }),
    prisma.course.count({ where })
  ]);

  return res.json({
    data: courses.map((course) => ({
      ...course,
      approvedEnrollmentCount: course._count.enrollments
    })),
    meta: { page, pageSize, total }
  });
}

export async function requestEnrollment(req: Request, res: Response) {
  const body = req.body as z.infer<typeof requestEnrollmentSchema>;

  try {
    const enrollment = await createEnrollmentRequest(req.user!.id, body.courseId);
    return res.status(201).json(enrollment);
  } catch (error) {
    return res.status(400).json({ message: (error as Error).message });
  }
}

export async function listMyEnrollments(req: Request, res: Response) {
  const enrollments = await prisma.enrollment.findMany({
    where: { userId: req.user!.id },
    include: {
      course: {
        include: {
          prerequisites: {
            include: { prerequisiteCourse: true }
          }
        }
      }
    },
    orderBy: { requestedAt: "desc" }
  });

  return res.json(enrollments);
}

export async function listMyNotifications(req: Request, res: Response) {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: "desc" },
    take: 100
  });

  return res.json(notifications);
}

export async function markNotificationRead(req: Request, res: Response) {
  const params = z.object({ id: z.string().uuid() }).parse(req.params);

  const notification = await prisma.notification.findFirst({
    where: {
      id: params.id,
      userId: req.user!.id
    }
  });

  if (!notification) {
    return res.status(404).json({ message: "Notification not found" });
  }

  const updated = await prisma.notification.update({
    where: { id: params.id },
    data: { readAt: new Date() }
  });

  return res.json(updated);
}

export async function listMyFeeTransactions(req: Request, res: Response) {
  const query = z
    .object({
      page: z.string().optional(),
      pageSize: z.string().optional(),
      semester: z.string().optional()
    })
    .parse(req.query);
  const { skip, take, page, pageSize } = getPagination(query);
  const semester = query.semester ? Number(query.semester) : undefined;

  const where: Prisma.FeeTransactionWhereInput = {
    userId: req.user!.id,
    semester: Number.isFinite(semester) ? semester : undefined
  };

  const [rows, total] = await Promise.all([
    prisma.feeTransaction.findMany({
      where,
      skip,
      take,
      orderBy: { transactionDate: "desc" }
    }),
    prisma.feeTransaction.count({ where })
  ]);

  return res.json({ data: rows, meta: { page, pageSize, total } });
}

export async function listMyMiscFees(req: Request, res: Response) {
  const query = z
    .object({
      page: z.string().optional(),
      pageSize: z.string().optional()
    })
    .parse(req.query);
  const { skip, take, page, pageSize } = getPagination(query);

  const where: Prisma.MiscellaneousFeeWhereInput = {
    userId: req.user!.id
  };

  const [rows, total] = await Promise.all([
    prisma.miscellaneousFee.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: "desc" }
    }),
    prisma.miscellaneousFee.count({ where })
  ]);

  return res.json({ data: rows, meta: { page, pageSize, total } });
}

export async function listMyAttendance(req: Request, res: Response) {
  const query = z
    .object({
      page: z.string().optional(),
      pageSize: z.string().optional()
    })
    .parse(req.query);
  const { skip, take, page, pageSize } = getPagination(query);

  const where: Prisma.AttendanceWhereInput = {
    userId: req.user!.id
  };

  const [rows, total] = await Promise.all([
    prisma.attendance.findMany({
      where,
      skip,
      take,
      orderBy: { attendanceDate: "desc" }
    }),
    prisma.attendance.count({ where })
  ]);

  return res.json({ data: rows, meta: { page, pageSize, total } });
}
