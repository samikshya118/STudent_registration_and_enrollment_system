import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = "demo.student@sres.local";
  const registrationNumber = "DEMO2026";
  const password = "Demo@123";
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name: "Demo Student",
      registrationNumber,
      passwordHash,
      role: Role.STUDENT,
      isActive: true
    },
    create: {
      name: "Demo Student",
      email,
      registrationNumber,
      passwordHash,
      role: Role.STUDENT,
      isActive: true,
      studentProfile: {
        create: {
          department: "Computer Science",
          year: 2
        }
      }
    }
  });

  await prisma.studentProfile.upsert({
    where: { userId: user.id },
    update: {
      department: "Computer Science",
      year: 2
    },
    create: {
      userId: user.id,
      department: "Computer Science",
      year: 2
    }
  });

  console.log("Dummy login ready");
  console.log(`Email: ${email}`);
  console.log(`Registration Number: ${registrationNumber}`);
  console.log(`Password: ${password}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
