import { describe, expect, test } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../app.js';
import User from '../src/models/schemas/users.js';
import Role from '../src/models/schemas/roles.js';

const ensureRole = async (roleName) => {
  let role = await Role.findOne({ name: roleName });
  if (!role) {
    role = await Role.create({ name: roleName });
  }
  return role;
};

const createAndLoginAgent = async ({
  roleName = 'customer',
  username = 'edgeuser',
  email = 'edgeuser@example.com',
  name = 'Edge User',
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

describe('Users API Edge Cases (Read, Write, Search & Validation)', () => {
  test('handles malformed ObjectId on PUT and DELETE /api/users/:id without crashing the test runner', async () => {
    const { agent: adminAgent } = await createAndLoginAgent({
      roleName: 'admin',
      username: 'edge_admin_id',
      email: 'edge.admin.id@example.com',
      name: 'Edge Admin ID'
    });

    const putRes = await adminAgent
      .put('/api/users/not-a-valid-object-id')
      .send({ name: 'Bad ID' });

    const delRes = await adminAgent
      .delete('/api/users/not-a-valid-object-id');

    expect([400, 500]).toContain(putRes.status);
    expect([400, 500]).toContain(delRes.status);
  });

  test('returns 409 on duplicate username during registration', async () => {
    await ensureRole('customer');
    await createAndLoginAgent({
      roleName: 'customer',
      username: 'taken_username',
      email: 'first.taken@example.com',
      name: 'First Taken'
    });

    const response = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send({
        name: 'Second User',
        username: 'taken_username',
        email: 'second.unique@example.com',
        password: 'Password123!'
      });

    expect(response.status).toBe(409);
  });

  test('prevents privilege escalation when role is supplied in registration or self-update', async () => {
    await ensureRole('customer');
    await ensureRole('admin');

    const regRes = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send({
        name: 'Sneaky Customer',
        username: 'sneaky_customer',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'admin'
      });

    expect(regRes.status).toBe(201);
    expect(regRes.body).not.toHaveProperty('passwordHash');

    const created = await User.findOne({ email: 'sneaky@example.com' })
      .populate('role')
      .lean();
    expect(created.role.name).toBe('customer');

    const { agent, user } = await createAndLoginAgent({
      roleName: 'customer',
      username: 'self_escalate_user',
      email: 'self.escalate@example.com',
      name: 'Self Escalate'
    });

    const updateRes = await agent
      .put(`/api/users/${user._id}`)
      .send({ name: 'Updated Name', role: 'admin' });

    expect([200, 400, 403]).toContain(updateRes.status);

    const afterUpdate = await User.findById(user._id).populate('role').lean();
    expect(afterUpdate.role.name).toBe('customer');
    expect(afterUpdate).not.toHaveProperty('passwordHash');
  });

  test('returns 404 when an admin deletes a non-existent valid ObjectId', async () => {
    const { agent: adminAgent } = await createAndLoginAgent({
      roleName: 'admin',
      username: 'edge_admin_del',
      email: 'edge.admin.del@example.com',
      name: 'Edge Admin Del'
    });

    const nonExistentId = '000000000000000000000000';
    const response = await adminAgent.delete(`/api/users/${nonExistentId}`);

    expect(response.status).toBe(404);
  });

  test('handles regex special characters and zero matches safely in GET /api/users search', async () => {
    const { agent: adminAgent } = await createAndLoginAgent({
      roleName: 'admin',
      username: 'edge_admin_search',
      email: 'edge.admin.search@example.com',
      name: 'Edge Admin Search'
    });

    const response = await adminAgent
      .get('/api/users')
      .query({ search: '[unmatched+regex*pattern' });

    expect(response.status).toBe(200);
    expect(response.body.users).toEqual([]);
  });
});