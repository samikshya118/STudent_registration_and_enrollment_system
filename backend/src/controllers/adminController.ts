import { EnrollmentStatus, Prisma, Role } from "@prisma/client";
import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { logAudit } from "../services/auditService.js";
import { createNotification } from "../services/notificationService.js";
import { reviewEnrollment } from "../services/enrollmentService.js";
import { getPagination } from "../utils/pagination.js";

const listStudentsSchema = z.object({
  search: z.string().optional(),
  page: z.string().optional(),
  pageSize: z.string().optional()
});

export const updateStudentSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  isActive: z.boolean().optional(),
  phone: z.string().max(20).optional().nullable(),
  address: z.string().max(200).optional().nullable(),
  department: z.string().max(80).optional().nullable(),
  year: z.number().int().min(1).max(8).optional().nullable(),
  avatarUrl: z.string().url().optional().nullable(),
  dateOfBirth: z.string().datetime().optional().nullable()
});

export const createCourseSchema = z.object({
  code: z.string().min(3).max(16),
  name: z.string().min(2).max(120),
  description: z.string().max(500).optional().nullable(),
  credits: z.number().int().min(1).max(10),
  capacity: z.number().int().min(1).max(5000),
  isActive: z.boolean().optional(),
  prerequisiteCourseIds: z.array(z.string().uuid()).default([])
});

export const updateCourseSchema = createCourseSchema.partial();

export const reviewEnrollmentSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
  remark: z.string().max(300).optional()
});

export async function listStudents(req: Request, res: Response) {
  const query = listStudentsSchema.parse(req.query);
  const { skip, take, page, pageSize } = getPagination(query);

  const where: Prisma.UserWhereInput = {
    role: Role.STUDENT,
    OR: query.search
      ? [
          { name: { contains: query.search, mode: "insensitive" } },
          { email: { contains: query.search, mode: "insensitive" } },
          { registrationNumber: { contains: query.search, mode: "insensitive" } }
        ]
      : undefined
  };

  const [students, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: "desc" },
      include: { studentProfile: true }
    }),
    prisma.user.count({ where })
  ]);

  return res.json({ data: students, meta: { page, pageSize, total } });
}

export async function updateStudent(req: Request, res: Response) {
  const studentId = z.object({ id: z.string().uuid() }).parse(req.params).id;
  const body = req.body as z.infer<typeof updateStudentSchema>;

  const student = await prisma.user.findFirst({ where: { id: studentId, role: Role.STUDENT } });
  if (!student) {
    return res.status(404).json({ message: "Student not found" });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: studentId },
      data: {
        name: body.name,
        isActive: body.isActive
      },
      include: { studentProfile: true }
    });

    await tx.studentProfile.upsert({
      where: { userId: studentId },
      update: {
        phone: body.phone,
        address: body.address,
        department: body.department,
        year: body.year,
        avatarUrl: body.avatarUrl,
        dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined
      },
      create: {
        userId: studentId,
        phone: body.phone,
        address: body.address,
        department: body.department,
        year: body.year,
        avatarUrl: body.avatarUrl,
        dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined
      }
    });

    return user;
  });

  await logAudit({
    adminId: req.user!.id,
    action: "UPDATE_STUDENT",
    entity: "USER",
    entityId: studentId,
    metadata: body
  });

  return res.json(updated);
}

export async function listCourses(_req: Request, res: Response) {
  const courses = await prisma.course.findMany({
    orderBy: { code: "asc" },
    include: {
      prerequisites: {
        include: { prerequisiteCourse: true }
      },
      _count: {
        select: {
          enrollments: {
            where: { status: EnrollmentStatus.APPROVED }
          }
        }
      }
    }
  });

  return res.json(
    courses.map((course) => ({
      ...course,
      approvedEnrollmentCount: course._count.enrollments
    }))
  );
}

export async function createCourse(req: Request, res: Response) {
  const body = req.body as z.infer<typeof createCourseSchema>;

  const course = await prisma.$transaction(async (tx) => {
    const created = await tx.course.create({
      data: {
        code: body.code,
        name: body.name,
        description: body.description,
        credits: body.credits,
        capacity: body.capacity
      }
    });

    if (body.prerequisiteCourseIds.length > 0) {
      await tx.coursePrerequisite.createMany({
        data: body.prerequisiteCourseIds.map((prereqId) => ({
          courseId: created.id,
          prerequisiteCourseId: prereqId
        }))
      });
    }

    return tx.course.findUnique({
      where: { id: created.id },
      include: {
        prerequisites: {
          include: { prerequisiteCourse: true }
        }
      }
    });
  });

  await logAudit({
    adminId: req.user!.id,
    action: "CREATE_COURSE",
    entity: "COURSE",
    entityId: course!.id,
    metadata: body
  });

  return res.status(201).json(course);
}

export async function updateCourse(req: Request, res: Response) {
  const courseId = z.object({ id: z.string().uuid() }).parse(req.params).id;
  const body = req.body as z.infer<typeof updateCourseSchema>;

  const existing = await prisma.course.findUnique({ where: { id: courseId } });
  if (!existing) {
    return res.status(404).json({ message: "Course not found" });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const course = await tx.course.update({
      where: { id: courseId },
      data: {
        code: body.code,
        name: body.name,
        description: body.description,
        credits: body.credits,
        capacity: body.capacity,
        isActive: body.isActive
      }
    });

    if (body.prerequisiteCourseIds) {
      await tx.coursePrerequisite.deleteMany({ where: { courseId } });
      if (body.prerequisiteCourseIds.length > 0) {
        await tx.coursePrerequisite.createMany({
          data: body.prerequisiteCourseIds.map((prereqId) => ({
            courseId,
            prerequisiteCourseId: prereqId
          }))
        });
      }
    }

    return tx.course.findUnique({
      where: { id: course.id },
      include: {
        prerequisites: { include: { prerequisiteCourse: true } }
      }
    });
  });

  await createNotification({
    userId: req.user!.id,
    title: "Course updated",
    message: `${updated!.code} was updated successfully.`
  });

  await logAudit({
    adminId: req.user!.id,
    action: "UPDATE_COURSE",
    entity: "COURSE",
    entityId: courseId,
    metadata: body
  });

  return res.json(updated);
}

export async function deleteCourse(req: Request, res: Response) {
  const courseId = z.object({ id: z.string().uuid() }).parse(req.params).id;

  await prisma.course.delete({ where: { id: courseId } });
  await logAudit({
    adminId: req.user!.id,
    action: "DELETE_COURSE",
    entity: "COURSE",
    entityId: courseId
  });

  return res.status(204).send();
}

export async function listEnrollments(req: Request, res: Response) {
  const query = z
    .object({
      status: z.nativeEnum(EnrollmentStatus).optional(),
      page: z.string().optional(),
      pageSize: z.string().optional()
    })
    .parse(req.query);
  const { skip, take, page, pageSize } = getPagination(query);

  const where: Prisma.EnrollmentWhereInput = {
    status: query.status
  };

  const [enrollments, total] = await Promise.all([
    prisma.enrollment.findMany({
      where,
      skip,
      take,
      orderBy: { requestedAt: "desc" },
      include: {
        user: {
          select: { id: true, name: true, email: true, registrationNumber: true }
        },
        course: true,
        reviewedBy: {
          select: { id: true, name: true, email: true }
        }
      }
    }),
    prisma.enrollment.count({ where })
  ]);

  return res.json({ data: enrollments, meta: { page, pageSize, total } });
}

export async function reviewEnrollmentRequest(req: Request, res: Response) {
  const enrollmentId = z.object({ id: z.string().uuid() }).parse(req.params).id;
  const body = req.body as z.infer<typeof reviewEnrollmentSchema>;

  try {
    const updated = await reviewEnrollment({
      enrollmentId,
      adminId: req.user!.id,
      decision: body.decision,
      remark: body.remark
    });

    await logAudit({
      adminId: req.user!.id,
      action: `ENROLLMENT_${body.decision}`,
      entity: "ENROLLMENT",
      entityId: enrollmentId,
      metadata: { remark: body.remark }
    });

    return res.json(updated);
  } catch (error) {
    return res.status(400).json({ message: (error as Error).message });
  }
}

export async function registrationsReport(_req: Request, res: Response) {
  const rows = await prisma.user.groupBy({
    by: ["createdAt"],
    _count: { _all: true },
    where: { role: Role.STUDENT }
  });

  return res.json(rows);
}

export async function enrollmentsReport(req: Request, res: Response) {
  const rows = await prisma.enrollment.groupBy({
    by: ["status"],
    _count: { _all: true }
  });

  if (req.query.format === "csv") {
    const csv = ["status,count", ...rows.map((row) => `${row.status},${row._count._all}`)].join("\n");
    res.setHeader("Content-Type", "text/csv");
    return res.send(csv);
  }

  return res.json(rows);
}

export async function capacityReport(_req: Request, res: Response) {
  const rows = await prisma.course.findMany({
    orderBy: { code: "asc" },
    include: {
      _count: {
        select: {
          enrollments: {
            where: { status: EnrollmentStatus.APPROVED }
          }
        }
      }
    }
  });

  return res.json(
    rows.map((course) => ({
      courseId: course.id,
      code: course.code,
      name: course.name,
      capacity: course.capacity,
      approvedEnrollments: course._count.enrollments,
      utilizationPercent: Number(((course._count.enrollments / course.capacity) * 100).toFixed(2))
    }))
  );
}

export async function listAuditLogs(req: Request, res: Response) {
  const query = z
    .object({
      page: z.string().optional(),
      pageSize: z.string().optional()
    })
    .parse(req.query);
  const { skip, take, page, pageSize } = getPagination(query);

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      skip,
      take,
      orderBy: { createdAt: "desc" },
      include: {
        admin: {
          select: { id: true, name: true, email: true }
        }
      }
    }),
    prisma.auditLog.count()
  ]);

  return res.json({ data: logs, meta: { page, pageSize, total } });
}
