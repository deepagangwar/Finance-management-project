const User = require('../models/User');
const { NotFoundError, AppError } = require('../utils/errors');
const { ROLES } = require('../constants/roles');

async function createUser({ email, password, name, role = ROLES.VIEWER }) {
  const passwordHash = await User.hashPassword(password);
  const user = await User.create({ email, passwordHash, name, role });
  const obj = user.toObject({ versionKey: false });
  delete obj.passwordHash;
  return obj;
}

async function listUsers() {
  return User.find().sort({ createdAt: -1 }).lean();
}

async function getUserById(id) {
  const user = await User.findById(id).lean();
  if (!user) throw new NotFoundError('User not found');
  const { passwordHash, ...rest } = user;
  return rest;
}

async function updateUser(id, { name, role, isActive, password }) {
  const user = await User.findById(id);
  if (!user) throw new NotFoundError('User not found');
  if (name !== undefined) user.name = name;
  if (role !== undefined) {
    if (!Object.values(ROLES).includes(role)) {
      throw new AppError('Invalid role', 422, 'VALIDATION_ERROR');
    }
    user.role = role;
  }
  if (isActive !== undefined) user.isActive = isActive;
  if (password) user.passwordHash = await User.hashPassword(password);
  await user.save();
  const obj = user.toObject({ versionKey: false });
  delete obj.passwordHash;
  return obj;
}

async function countUsers() {
  return User.countDocuments();
}

module.exports = { createUser, listUsers, getUserById, updateUser, countUsers };
