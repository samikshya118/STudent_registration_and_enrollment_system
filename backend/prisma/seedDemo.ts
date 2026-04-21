import {
  EnrollmentStatus,
  NotificationType,
  PrismaClient,
  Role,
  TransactionStatus
} from "@prisma/client";

const prisma = new PrismaClient();

async function upsertCourse(input: {
  code: string;
  name: string;
  description: string;
  credits: number;
  capacity: number;
}) {
  return prisma.course.upsert({
    where: { code: input.code },
    update: {
      name: input.name,
      description: input.description,
      credits: input.credits,
      capacity: input.capacity,
      isActive: true
    },
    create: {
      code: input.code,
      name: input.name,
      description: input.description,
      credits: input.credits,
      capacity: input.capacity,
      isActive: true
    }
  });
}

async function main() {
  const targetEmail = "samikhya018@gmail.com";
  const targetRegNo = "23110300";

  let student = await prisma.user.findFirst({
    where: {
      OR: [{ email: targetEmail }, { registrationNumber: targetRegNo }],
      role: Role.STUDENT
    }
  });

  if (!student) {
    throw new Error(`Student not found for ${targetEmail} / ${targetRegNo}`);
  }

  const courseA = await upsertCourse({
    code: "CSE101",
    name: "Introduction to Programming",
    description: "Programming basics and problem solving.",
    credits: 4,
    capacity: 120
  });

  const courseB = await upsertCourse({
    code: "MAT201",
    name: "Discrete Mathematics",
    description: "Logic, sets, relations, and graph theory.",
    credits: 3,
    capacity: 100
  });

  const courseC = await upsertCourse({
    code: "CSE220",
    name: "Database Systems",
    description: "Relational modeling, SQL, indexing, and transactions.",
    credits: 4,
    capacity: 80
  });

  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: student.id, courseId: courseA.id } },
    update: {
      status: EnrollmentStatus.APPROVED,
      remark: "Approved for current semester",
      reviewedAt: new Date()
    },
    create: {
      userId: student.id,
      courseId: courseA.id,
      status: EnrollmentStatus.APPROVED,
      remark: "Approved for current semester",
      reviewedAt: new Date()
    }
  });

  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: student.id, courseId: courseB.id } },
    update: {
      status: EnrollmentStatus.PENDING,
      remark: "Awaiting advisor review"
    },
    create: {
      userId: student.id,
      courseId: courseB.id,
      status: EnrollmentStatus.PENDING,
      remark: "Awaiting advisor review"
    }
  });

  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: student.id, courseId: courseC.id } },
    update: {
      status: EnrollmentStatus.REJECTED,
      remark: "Prerequisite not completed",
      reviewedAt: new Date()
    },
    create: {
      userId: student.id,
      courseId: courseC.id,
      status: EnrollmentStatus.REJECTED,
      remark: "Prerequisite not completed",
      reviewedAt: new Date()
    }
  });

  const notifications = [
    {
      title: "Enrollment approved",
      message: `Your enrollment request for ${courseA.code} has been approved.`,
      type: NotificationType.ENROLLMENT_STATUS
    },
    {
      title: "Enrollment pending",
      message: `Your enrollment request for ${courseB.code} is under review.`,
      type: NotificationType.ENROLLMENT_STATUS
    },
    {
      title: "Enrollment rejected",
      message: `Your enrollment request for ${courseC.code} was rejected due to missing prerequisite.`,
      type: NotificationType.ENROLLMENT_STATUS
    }
  ];

  for (const item of notifications) {
    await prisma.notification.create({
      data: {
        userId: student.id,
        title: item.title,
        message: item.message,
        type: item.type
      }
    });
  }

  await prisma.feeTransaction.deleteMany({ where: { userId: student.id } });
  await prisma.miscellaneousFee.deleteMany({ where: { userId: student.id } });
  await prisma.attendance.deleteMany({ where: { userId: student.id } });

  await prisma.feeTransaction.create({
    data: {
      userId: student.id,
      semester: 6,
      registrationFee: 0,
      hostelFee: 0,
      fine: 0,
      totalAmount: 0,
      transactionAmount: 0,
      status: TransactionStatus.SUCCESS,
      message: "Success",
      transactionDate: new Date("2026-02-26T19:32:03.000Z")
    }
  });

  await prisma.miscellaneousFee.createMany({
    data: [
      {
        userId: student.id,
        feeType: "Library Late Fee",
        amount: 250,
        dueDate: new Date("2026-05-20T00:00:00.000Z"),
        status: TransactionStatus.PENDING,
        description: "Overdue library return charges"
      },
      {
        userId: student.id,
        feeType: "Laboratory Maintenance",
        amount: 400,
        dueDate: new Date("2026-04-10T00:00:00.000Z"),
        paidAt: new Date("2026-04-02T10:00:00.000Z"),
        status: TransactionStatus.SUCCESS,
        description: "Semester lab maintenance charges"
      }
    ]
  });

  await prisma.attendance.createMany({
    data: [
      {
        userId: student.id,
        courseId: courseA.id,
        subjectCode: "CSE101",
        subjectName: "Introduction to Programming",
        totalClasses: 42,
        attendedClasses: 38,
        attendanceDate: new Date("2026-04-20T00:00:00.000Z")
      },
      {
        userId: student.id,
        courseId: courseB.id,
        subjectCode: "MAT201",
        subjectName: "Discrete Mathematics",
        totalClasses: 36,
        attendedClasses: 30,
        attendanceDate: new Date("2026-04-20T00:00:00.000Z")
      },
      {
        userId: student.id,
        courseId: courseC.id,
        subjectCode: "CSE220",
        subjectName: "Database Systems",
        totalClasses: 40,
        attendedClasses: 35,
        attendanceDate: new Date("2026-04-20T00:00:00.000Z")
      }
    ]
  });

  await prisma.studentProfile.upsert({
    where: { userId: student.id },
    update: {
      phone: "9337367540",
      address: "Jagannath colony, Gumuda",
      department: "Computer Science and Engineering",
      year: 6,
      avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80",
      additionalDetails: {
        applicationNumber: "23110300",
        joiningYear: "2023",
        batch: "23",
        semesterLabel: "6th Semester",
        programme: "B. Tech.",
        programmeType: "SSP",
        branch: "Computer Science and Engineering",
        rank: "23110300",
        admissionStatus: "Admission Complete",
        admissionType: "SSP",
        feeType: "General",
        seatCategory: "Gen",
        category: "GEN",
        caste: "Brahmin",
        ojeeRank: "N/A",
        isLateral: "N",
        gender: "F",
        fatherName: "Santosh Kumar Panigrahi",
        fatherOccupation: "Teacher",
        fatherAadhar: "858871557084",
        motherName: "Manjula Panigrahi",
        motherOccupation: "Teacher",
        motherAadhar: "758386300532",
        annualIncome: "0",
        bloodGroup: "O+",
        motherTongue: "Odia",
        religion: "Hinduism",
        parentMobile: "9348843743",
        studentMobile: "9337367540",
        studentEmail: student.email,
        parentEmail: "samikshya738@gmail.com",
        guardian: "Santosh Kumar Panigrahi",
        doorNo: "23",
        street: "Jagannath colony",
        city: "Gumuda",
        state: "Odisha",
        district: "Rayagada"
      }
    },
    create: {
      userId: student.id,
      phone: "9337367540",
      address: "Jagannath colony, Gumuda",
      department: "Computer Science and Engineering",
      year: 6,
      avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80",
      additionalDetails: {
        applicationNumber: "23110300",
        joiningYear: "2023",
        batch: "23",
        semesterLabel: "6th Semester",
        programme: "B. Tech.",
        programmeType: "SSP",
        branch: "Computer Science and Engineering",
        rank: "23110300",
        admissionStatus: "Admission Complete",
        admissionType: "SSP",
        feeType: "General",
        seatCategory: "Gen",
        category: "GEN",
        caste: "Brahmin",
        ojeeRank: "N/A",
        isLateral: "N",
        gender: "F",
        fatherName: "Santosh Kumar Panigrahi",
        fatherOccupation: "Teacher",
        fatherAadhar: "858871557084",
        motherName: "Manjula Panigrahi",
        motherOccupation: "Teacher",
        motherAadhar: "758386300532",
        annualIncome: "0",
        bloodGroup: "O+",
        motherTongue: "Odia",
        religion: "Hinduism",
        parentMobile: "9348843743",
        studentMobile: "9337367540",
        studentEmail: student.email,
        parentEmail: "samikshya738@gmail.com",
        guardian: "Santosh Kumar Panigrahi",
        doorNo: "23",
        street: "Jagannath colony",
        city: "Gumuda",
        state: "Odisha",
        district: "Rayagada"
      }
    }
  });

  console.log("Demo data inserted for", student.email);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
