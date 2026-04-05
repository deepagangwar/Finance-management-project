const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '.env') });

const mongoose = require('mongoose');
const { connectDatabase } = require('../config/database');
const User = require('../models/User');
const FinancialRecord = require('../models/FinancialRecord');
const { ROLES } = require('../constants/roles');

const MONGODB_URI = process.env.MONGODB_URI;

async function run() {
  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI missing in .env');
  }
  await connectDatabase(MONGODB_URI);

  await FinancialRecord.deleteMany({});
  await User.deleteMany({});

  const admin = await User.create({
    email: 'admin@example.com',
    passwordHash: await User.hashPassword('Admin1234!'),
    name: 'Admin User',
    role: ROLES.ADMIN,
  });
  await User.create({
    email: 'analyst@example.com',
    passwordHash: await User.hashPassword('Analyst1234!'),
    name: 'Analyst User',
    role: ROLES.ANALYST,
  });
  await User.create({
    email: 'viewer@example.com',
    passwordHash: await User.hashPassword('Viewer1234!'),
    name: 'Viewer User',
    role: ROLES.VIEWER,
  });

  const now = new Date();
  const records = [
    { amount: 5000, type: 'income', category: 'Salary', date: monthAgo(now, 0), notes: 'Monthly salary' },
    { amount: 1200, type: 'expense', category: 'Rent', date: monthAgo(now, 0), notes: '' },
    { amount: 350, type: 'expense', category: 'Utilities', date: monthAgo(now, 0), notes: 'Electric' },
    { amount: 800, type: 'income', category: 'Freelance', date: monthAgo(now, 1), notes: 'Project A' },
    { amount: 200, type: 'expense', category: 'Food', date: monthAgo(now, 1), notes: '' },
    { amount: 4500, type: 'income', category: 'Salary', date: monthAgo(now, 1), notes: '' },
    { amount: 150, type: 'expense', category: 'Food', date: monthAgo(now, 2), notes: '' },
    { amount: 90, type: 'expense', category: 'Transport', date: monthAgo(now, 2), notes: 'Transit pass' },
  ];

  for (const r of records) {
    await FinancialRecord.create({ ...r, createdBy: admin._id });
  }

  console.log('done — admin@example.com / Admin1234!, analyst@example.com / Analyst1234!, viewer@example.com / Viewer1234!');

  await mongoose.disconnect();
}

function monthAgo(base, monthsBack) {
  const d = new Date(base);
  d.setMonth(d.getMonth() - monthsBack);
  return d;
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
