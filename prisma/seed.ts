import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client.js";

import { industries } from "./seed/industries.js";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const adapter = new PrismaPg({
  connectionString: databaseUrl,
});

const prisma = new PrismaClient({
  adapter,
});

const main = async (): Promise<void> => {
  await prisma.$transaction(
    industries.map((industry) =>
      prisma.industry.upsert({
        where: {
          slug: industry.slug,
        },
        update: {
          name: industry.name,
          description: industry.description,
          icon: industry.icon,
          sortOrder: industry.sortOrder,
        },
        create: industry,
      }),
    ),
  );

  console.log(`${industries.length} industries seeded successfully`);
};

main()
  .catch((error) => {
    console.error("Industry seeding failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
