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

describe('POST /api/auth/register (User creation)', () => {
  test('creates a new customer account in the database and returns 201', async () => {
    await ensureRole('customer');

    const response = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send({
        name: 'New Rider',
        username: 'new_rider',
        email: 'newrider@example.com',
        password: 'Password123!'
      });

    expect(response.status).toBe(201);

    const created = await User.findOne({ email: 'newrider@example.com' })
      .select('+passwordHash')
      .populate('role')
      .lean();

    expect(created).not.toBeNull();
    expect(created.name).toBe('New Rider');
    expect(created.username).toBe('new_rider');
    expect(created.role.name).toBe('customer');
    expect(created.passwordHash).toBeDefined();
    expect(created.passwordHash).not.toBe('Password123!');
  });

  test('returns 409 when registering with a duplicate email', async () => {
    await ensureRole('customer');
    await createAndLoginAgent({
      roleName: 'customer',
      username: 'existing_user',
      email: 'existing@example.com',
      name: 'Existing User'
    });

    const response = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send({
        name: 'Duplicate Email User',
        username: 'another_username',
        email: 'existing@example.com',
        password: 'Password123!'
      });

    expect(response.status).toBe(409);
  });

  test('returns 400 when required registration fields are invalid', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send({
        name: '',
        username: 'ab',
        email: 'not-an-email',
        password: '123'
      });

    expect(response.status).toBe(400);
  });
});

describe('PUT /api/users/:id (Update user)', () => {
  test('returns 401 when unauthenticated', async () => {
    const { user } = await createAndLoginAgent({
      roleName: 'customer',
      username: 'target_user',
      email: 'target@example.com',
      name: 'Target User'
    });

    const response = await request(app)
      .put(`/api/users/${user._id}`)
      .send({ name: 'Unauth Update' });

    expect(response.status).toBe(401);
  });

  test('allows a signed-in user to update their own profile and persists in DB', async () => {
    const { agent, user } = await createAndLoginAgent({
      roleName: 'customer',
      username: 'self_user',
      email: 'self@example.com',
      name: 'Original Name'
    });

    const response = await agent
      .put(`/api/users/${user._id}`)
      .send({ name: 'Updated Self Name' });

    expect(response.status).toBe(200);
    expect(response.body.name).toBe('Updated Self Name');
    expect(response.body).not.toHaveProperty('passwordHash');

    const dbUser = await User.findById(user._id).lean();
    expect(dbUser.name).toBe('Updated Self Name');
  });

  test('returns 403 when a standard customer tries to update another user', async () => {
    const { agent } = await createAndLoginAgent({
      roleName: 'customer',
      username: 'actor_customer',
      email: 'actor@example.com',
      name: 'Actor Customer'
    });

    const { user: victim } = await createAndLoginAgent({
      roleName: 'customer',
      username: 'victim_customer',
      email: 'victim@example.com',
      name: 'Victim Customer'
    });

    const response = await agent
      .put(`/api/users/${victim._id}`)
      .send({ name: 'Hacked Name' });

    expect(response.status).toBe(403);

    const dbVictim = await User.findById(victim._id).lean();
    expect(dbVictim.name).toBe('Victim Customer');
  });

  test('allows an admin to update another user and returns 404 for unknown ID', async () => {
    const { agent: adminAgent } = await createAndLoginAgent({
      roleName: 'admin',
      username: 'admin_updater',
      email: 'admin.updater@example.com',
      name: 'Admin Updater'
    });

    const { user: target } = await createAndLoginAgent({
      roleName: 'customer',
      username: 'updatable_user',
      email: 'updatable@example.com',
      name: 'Before Admin Update'
    });

    const okRes = await adminAgent
      .put(`/api/users/${target._id}`)
      .send({ name: 'After Admin Update' });

    expect(okRes.status).toBe(200);
    expect(okRes.body.name).toBe('After Admin Update');

    const missingId = '000000000000000000000000';
    const notFoundRes = await adminAgent
      .put(`/api/users/${missingId}`)
      .send({ name: 'Ghost' });

    expect(notFoundRes.status).toBe(404);
  });
});

describe('DELETE /api/users/:id (Delete user)', () => {
  test('returns 401 when unauthenticated', async () => {
    const { user } = await createAndLoginAgent({
      roleName: 'customer',
      username: 'unauth_del',
      email: 'unauth.del@example.com',
      name: 'Unauth Del'
    });

    const response = await request(app).delete(`/api/users/${user._id}`);

    expect(response.status).toBe(401);
  });

  test('returns 403 when a standard customer tries to delete another user', async () => {
    const { agent: customerAgent } = await createAndLoginAgent({
      roleName: 'customer',
      username: 'del_actor',
      email: 'del.actor@example.com',
      name: 'Delete Actor'
    });

    const { user: otherUser } = await createAndLoginAgent({
      roleName: 'customer',
      username: 'del_target',
      email: 'del.target@example.com',
      name: 'Delete Target'
    });

    const response = await customerAgent.delete(`/api/users/${otherUser._id}`);

    expect(response.status).toBe(403);
    const stillExists = await User.findById(otherUser._id).lean();
    expect(stillExists).not.toBeNull();
  });

  test('allows an admin to delete a user and removes the record from the database', async () => {
    const { agent: adminAgent } = await createAndLoginAgent({
      roleName: 'admin',
      username: 'admin_deleter',
      email: 'admin.deleter@example.com',
      name: 'Admin Deleter'
    });

    const { user: target } = await createAndLoginAgent({
      roleName: 'customer',
      username: 'to_be_deleted',
      email: 'delete.me@example.com',
      name: 'Delete Me'
    });

    const response = await adminAgent.delete(`/api/users/${target._id}`);

    expect([200, 203, 204]).toContain(response.status);

    const dbUser = await User.findById(target._id).lean();
    expect(dbUser).toBeNull();
  });
});