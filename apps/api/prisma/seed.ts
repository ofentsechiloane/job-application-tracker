import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@example.com";
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      passwordHash: await bcrypt.hash("demo1234", 10),
      applications: {
        create: {
          company: "Acme",
          position: "Junior Developer",
          status: "APPLIED",
          appliedAt: new Date(),
          history: { create: { toStatus: "APPLIED" } },
        },
      },
    },
  });
}

main().finally(() => prisma.$disconnect());
