import { prisma } from "../src/lib/prisma";
import { ensureDemoProjectsSeeded } from "../src/lib/seed-data";

async function main() {
  const seeded = await ensureDemoProjectsSeeded();
  if (seeded) {
    console.log("Seeded demo projects into PostgreSQL.");
  } else {
    console.log("Database already has projects; skipping seed.");
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
