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

const seedCustomers = async (count) => {
  const customerRole = await ensureRole('customer');
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const docs = Array.from({ length: count }, (_, index) => {
    const num = String(index + 1).padStart(2, '0');
    return {
        name: `Customer ${num}`,
        username: `customer${num}`,
        email: `customer${num}@example.com`,
        passwordHash,
        role: customerRole._id
    };
  });

  await User.insertMany(docs);
};

describe('GET /api/users', () => {
  test('returns 401 when unauthenticated', async () => {
    const response = await request(app).get('/api/users');

    expect(response.status).toBe(401);
  });

  test('returns only the logged-in customer with pagination metadata', async () => {
    await seedCustomers(3);
    const { agent } = await createAndLoginAgent({
      roleName: 'customer',
      username: 'solo_customer',
      email: 'solo@example.com',
      name: 'Solo Customer'
    });

    const response = await agent.get('/api/users');

    expect(response.status).toBe(200);
    expect(response.body.users).toHaveLength(1);
    expect(response.body.users[0].username).toBe('solo_customer');
    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 10,
      totalItems: 1,
      totalPages: 1
    });
  });

  test('returns default paginated list (10 per page, sorted by username asc) for admin', async () => {
    await seedCustomers(14);
    const { agent } = await createAndLoginAgent({
      roleName: 'admin',
      username: 'admin00',
      email: 'admin00@example.com',
      name: 'Admin User'
    });

    const response = await agent.get('/api/users');

    expect(response.status).toBe(200);
    expect(response.body.users).toHaveLength(10);
    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 10,
      totalItems: 15,
      totalPages: 2
    });

    const usernames = response.body.users.map((u) => u.username);
    const sorted = [...usernames].sort((a, b) => a.localeCompare(b));
    expect(usernames).toEqual(sorted);
  });

  test('returns page 2 and supports custom limit', async () => {
    await seedCustomers(14);
    const { agent } = await createAndLoginAgent({
      roleName: 'admin',
      username: 'admin00',
      email: 'admin00@example.com',
      name: 'Admin User'
    });

    const response = await agent.get('/api/users?page=2&limit=5');

    expect(response.status).toBe(200);
    expect(response.body.users).toHaveLength(5);
    expect(response.body.pagination).toEqual({
      page: 2,
      limit: 5,
      totalItems: 15,
      totalPages: 3
    });
  });

  test('supports sorting by username descending', async () => {
    await seedCustomers(4);
    const { agent } = await createAndLoginAgent({
      roleName: 'admin',
      username: 'admin00',
      email: 'admin00@example.com',
      name: 'Admin User'
    });

    const response = await agent.get('/api/users?sort=username&order=desc');

    expect(response.status).toBe(200);
    const usernames = response.body.users.map((u) => u.username);
    const sortedDesc = [...usernames].sort((a, b) => b.localeCompare(a));
    expect(usernames).toEqual(sortedDesc);
  });

  test.each([
    'page=0',
    'page=-1',
    'page=abc',
    'limit=0',
    'limit=abc',
    'sort=invalidField',
    'order=sideways'
  ])('returns 400 for invalid query parameter: %s', async (query) => {
    const { agent } = await createAndLoginAgent({
      roleName: 'admin',
      username: 'admin00',
      email: 'admin00@example.com',
      name: 'Admin User'
    });

    const response = await agent.get(`/api/users?${query}`);

    expect(response.status).toBe(400);
  });
});

export {ensureRole,createAndLoginAgent}