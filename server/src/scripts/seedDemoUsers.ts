import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "../config/database";
import { UserModel, type UserRole } from "../modules/users/user.model";

const demoUsers: Array<{ name: string; email: string; role: UserRole; passwordVariable: string }> = [
  {
    name: "Demo Citizen",
    email: "citizen.demo@saafkarachi.local",
    role: "citizen",
    passwordVariable: "DEMO_CITIZEN_PASSWORD",
  },
  {
    name: "Demo Administrator",
    email: "admin.demo@saafkarachi.local",
    role: "admin",
    passwordVariable: "DEMO_ADMIN_PASSWORD",
  },
  {
    name: "Demo Worker One",
    email: "worker.one@saafkarachi.local",
    role: "worker",
    passwordVariable: "DEMO_WORKER_ONE_PASSWORD",
  },
  {
    name: "Demo Worker Two",
    email: "worker.two@saafkarachi.local",
    role: "worker",
    passwordVariable: "DEMO_WORKER_TWO_PASSWORD",
  },
];

async function seedDemoUsers() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error("MONGODB_URI is required to seed demo users");

  await connectDatabase(mongoUri);

  for (const demoUser of demoUsers) {
    const password = process.env[demoUser.passwordVariable];
    if (!password) throw new Error(`${demoUser.passwordVariable} is required to seed demo users`);

    const passwordHash = await bcrypt.hash(password, 12);
    const result = await UserModel.updateOne(
      { email: demoUser.email },
      { $setOnInsert: { name: demoUser.name, email: demoUser.email, role: demoUser.role, passwordHash } },
      { upsert: true },
    );

    console.info(`${result.upsertedCount ? "Created" : "Kept existing"} ${demoUser.role} demo user: ${demoUser.email}`);
  }
}

void seedDemoUsers()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Demo user seeding failed");
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
