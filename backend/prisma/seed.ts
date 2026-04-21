import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash("Admin@123", 12);
  const studentPasswordHash = await bcrypt.hash("Student@123", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@university.edu" },
    update: {},
    create: {
      name: "System Admin",
      email: "admin@university.edu",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN
    }
  });

  const students = [
    {
      name: "Aarav Sharma",
      email: "aarav.sharma@university.edu",
      registrationNumber: "REG2026001",
      department: "Computer Science",
      year: 2
    },
    {
      name: "Diya Patel",
      email: "diya.patel@university.edu",
      registrationNumber: "REG2026002",
      department: "Electronics",
      year: 1
    }
  ];

  for (const student of students) {
    const user = await prisma.user.upsert({
      where: { email: student.email },
      update: {},
      create: {
        name: student.name,
        email: student.email,
        registrationNumber: student.registrationNumber,
        passwordHash: studentPasswordHash,
        role: Role.STUDENT,
        studentProfile: {
          create: {
            department: student.department,
            year: student.year
          }
        }
      }
    });

    await prisma.studentProfile.upsert({
      where: { userId: user.id },
      update: {
        department: student.department,
        year: student.year
      },
      create: {
        userId: user.id,
        department: student.department,
        year: student.year
      }
    });
  }

  const introProgramming = await prisma.course.upsert({
    where: { code: "CSE101" },
    update: {},
    create: {
      code: "CSE101",
      name: "Introduction to Programming",
      description: "Foundational programming concepts using problem-solving approaches.",
      credits: 4,
      capacity: 120
    }
  });

  const dataStructures = await prisma.course.upsert({
    where: { code: "CSE201" },
    update: {},
    create: {
      code: "CSE201",
      name: "Data Structures and Algorithms",
      description: "Core data structures, algorithm analysis, and practical implementation.",
      credits: 4,
      capacity: 80
    }
  });

  await prisma.course.upsert({
    where: { code: "ECE110" },
    update: {},
    create: {
      code: "ECE110",
      name: "Digital Logic Design",
      description: "Boolean algebra, logic circuits, and combinational/sequential systems.",
      credits: 3,
      capacity: 100
    }
  });

  await prisma.coursePrerequisite.upsert({
    where: {
      courseId_prerequisiteCourseId: {
        courseId: dataStructures.id,
        prerequisiteCourseId: introProgramming.id
      }
    },
    update: {},
    create: {
      courseId: dataStructures.id,
      prerequisiteCourseId: introProgramming.id
    }
  });

  console.log("Seed completed successfully");
  console.log(`Admin login: ${admin.email} / Admin@123`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
