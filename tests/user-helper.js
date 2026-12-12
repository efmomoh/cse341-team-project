import Role from '../src/models/schemas/roles.js';
import bcrypt from 'bcrypt';
import User from '../src/models/schemas/users.js';
import request from 'supertest';
import { expect } from 'vitest';
import app from '../app.js';

const ensureRole = async (roleName) => {
  let role = await Role.findOne({ name: roleName });
  if (!role) {
    role = await Role.create({ name: roleName });
  }
  return role;
};

const createAndLoginAgent = async ({
  roleName = 'customer',
  username = 'testuser',
  email = 'testuser@example.com',
  name = 'Test User',
  password = 'Password123!'
} = {}) => {
  const role = await ensureRole(roleName);
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    username,
    email,
    passwordHash,
    role: role._id
});
  const agent = request.agent(app);
  const loginRes = await agent
    .post('/api/auth/login')
    .send({ email, password });

  expect([200, 302, 303]).toContain(loginRes.status);

  return { agent, user, role };
};


export {createAndLoginAgent,ensureRole}