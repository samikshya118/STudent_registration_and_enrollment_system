import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();
const users = await p.user.findMany({
  where: { role: "ADMIN" },
  select: { email: true, name: true, isActive: true }
});

console.log(JSON.stringify(users, null, 2));
await p.$disconnect();
