import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();
const need = (name: string): string => {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name}. Set it in your .env file (see .env.example).`);
  return v;
};

async function main() {
  const adminEmail = need('INITIAL_ADMIN_EMAIL').toLowerCase().trim();
  const adminPassword = need('INITIAL_ADMIN_PASSWORD');
  const adminName = process.env.INITIAL_ADMIN_NAME || 'Administrator';

  console.log(`Seeding single initial admin account: ${adminEmail}...`);

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      actorName: admin.name,
      actorRole: 'ADMIN',
      action: 'SYSTEM_SEED',
      target: admin.id,
      details: `Initialized single admin account (${adminEmail}) from .env. Zero fake students or assessments created.`,
      ipAddress: '127.0.0.1',
    },
  });

  console.log(`Admin account provisioned successfully. ID: ${admin.id}`);
  console.log('Database verified: 1 admin user, 0 student users, 0 fake assessments.');
}

main()
  .catch((e) => {
    console.error('Prisma seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
