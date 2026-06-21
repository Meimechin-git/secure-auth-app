require("dotenv").config();
const { PrismaClient } = require("../src/generated/prisma");
const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3");
const bcrypt = require("bcryptjs");

// 環境変数からデータベースURLを取得。無ければデフォルト値を使用
const databaseUrl = process.env.DATABASE_URL || "file:./prisma/dev.db";

const adapter = new PrismaBetterSqlite3({
  url: databaseUrl,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  // すべての既存セッションとユーザーを削除
  await prisma.session.deleteMany({});
  await prisma.user.deleteMany({});

  const saltRounds = 10;
  const adminPasswordHash = await bcrypt.hash("admin1234", saltRounds);
  const userPasswordHash = await bcrypt.hash("user1234", saltRounds);

  // 管理者ユーザーの作成
  const admin = await prisma.user.create({
    data: {
      email: "admin@example.com",
      password: adminPasswordHash,
      name: "Admin User",
      role: "ADMIN",
    },
  });

  // 一般ユーザーの作成
  const user = await prisma.user.create({
    data: {
      email: "user@example.com",
      password: userPasswordHash,
      name: "Regular User",
      role: "USER",
    },
  });

  console.log("Seed data created successfully:");
  console.log(`Admin User: ${admin.email}`);
  console.log(`Regular User: ${user.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
