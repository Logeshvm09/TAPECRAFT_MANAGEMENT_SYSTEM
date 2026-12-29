import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import mongoose from 'mongoose';
import env from '../config/env.js';
import { connectDatabase } from '../config/db.js';
import AdminUser from '../models/AdminUser.js';
import { isValidEmail, validateStrongPassword } from '../utils/validators.js';

/**
 * Interactive CLI script for creating an AdminUser without hardcoded credentials.
 * Usage: npm run create-admin
 */
async function run() {
  const rl = createInterface({ input, output });

  try {
    await connectDatabase(env.mongoUri);
    console.log(`[DB] Connected to ${mongoose.connection.name}`);

    const name = (await rl.question('Admin full name: ')).trim();
    if (name.length < 2) {
      throw new Error('Name must be at least 2 characters long.');
    }

    const email = (await rl.question('Admin email: ')).trim().toLowerCase();
    if (!isValidEmail(email)) {
      throw new Error('Invalid email address.');
    }

    const existing = await AdminUser.findOne({ email });
    if (existing) {
      throw new Error(`An admin account with email "${email}" already exists.`);
    }

    const password = await rl.question(
      'Admin password (min 10 chars, upper, lower, digit, special char): '
    );
    const passwordCheck = validateStrongPassword(password);
    if (!passwordCheck.valid) {
      throw new Error(passwordCheck.message);
    }

    const existingCount = await AdminUser.countDocuments();
    const role = existingCount === 0 ? 'super_admin' : 'admin';
    const passwordHash = await AdminUser.hashPassword(password);

    const admin = await AdminUser.create({
      name,
      email,
      passwordHash,
      role
    });

    console.log(`[Success] Created ${admin.role} account for ${admin.email} (id: ${admin._id})`);
  } finally {
    rl.close();
    await mongoose.connection.close();
  }
}

run().catch((err) => {
  console.error('[Error]', err.message);
  process.exit(1);
});
