/**
 * Create (or update) a platform-admin account WITHOUT wiping any data.
 *
 * Usage:
 *   node src/utils/make-platform-admin.js
 *   node src/utils/make-platform-admin.js someone@hackflow.com "Secret123" "Jane Ops"
 *
 * Defaults: owner@hackflow.com / password123 / "Platform Owner"
 * Grants roleKey=SUPER_ADMIN → all platform:* permissions → access to /platform.
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connectDB, mongoose } = require('../config/db');
const { User } = require('../models');

async function run() {
  const email = (process.argv[2] || 'owner@hackflow.com').toLowerCase();
  const password = process.argv[3] || 'password123';
  const name = process.argv[4] || 'Platform Owner';

  await connectDB();
  const hashed = await bcrypt.hash(password, 12);

  const user = await User.findOneAndUpdate(
    { email },
    {
      $set: { name, password: hashed, role: 'ADMIN', roleKey: 'SUPER_ADMIN', isVerified: true },
      $setOnInsert: { email },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  console.log('\n✅ Platform admin ready (roleKey=SUPER_ADMIN)');
  console.log(`   Email:    ${user.email}`);
  console.log(`   Password: ${password}`);
  console.log('   Sign in at /platform-login → lands on /platform\n');
  await mongoose.disconnect();
}

run().catch((err) => { console.error('Failed:', err); process.exit(1); });
