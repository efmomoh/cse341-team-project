
// tests/trips.write.test.js
// Tests for creating, updating, and deleting trips through the Trips API.

import { describe, expect, test } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../app.js';

import Trip from '../src/models/schemas/trips.js';
import User from '../src/models/schemas/users.js';
import Role from '../src/models/schemas/roles.js';

// Create a role if it does not already exist.
const ensureRole = async (roleName) => {
    let role = await Role.findOne({ name: roleName });

    if (!role) {
        role = await Role.create({ name: roleName });
    }

    return role;
};

// Create a user and authenticate using the real login endpoint.
const createAndLoginAgent = async (roleName) => {
    const role = await ensureRole(roleName);
    const password = 'Password123!';

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
        name: `${roleName} Trip Tester`,
        username: `${roleName}_trip_test`,
        email: `${roleName}_trip_test@example.com`,
        passwordHash,
        role: role._id
    });

    const agent = request.agent(app);

    const loginResponse = await agent
        .post('/api/auth/login')
        .send({
            email: user.email,
            password
        });

    expect(loginResponse.status).toBe(200);

    return agent;
};

// Valid trip data for write-operation tests.
const validTrip = {
    id: 'test-mountain-express',
    name: 'Test Mountain Express',
    description: 'A test railway journey through the mountains.',
    region: 'central',
    startStation: 'nagoya',
    endStation: 'toyama',
    duration: '3 hours',
    distance: 150,
    highlights: [
        'Mountain scenery',
        'Beautiful railway views'
    ],
    bestSeason: 'autumn',
    operatingMonths: [4, 5, 6, 7, 8, 9, 10],
    imageUrl: '/images/routes/test-mountain.png'
};

// Create a trip directly in the temporary database for update/delete tests.
const createTestTrip = async (id = 'test-mountain-express') => {
    return Trip.create({
        ...validTrip,
        id
    });
};

// --------------------------------------------------
// POST /api/trips
// --------------------------------------------------

describe('POST /api/trips', () => {

    test('returns 401 when an unauthenticated user creates a trip', async () => {

        // Arrange
        const trip = {
            ...validTrip,
            id: 'unauthorized-trip'
        };

        // Act
        const response = await request(app)
            .post('/api/trips')
            .send(trip);

        // Assert
        expect(response.status).toBe(401);

        const savedTrip = await Trip.findOne({
            id: trip.id
        });

        expect(savedTrip).toBeNull();
    });

    test('returns 403 when a customer attempts to create a trip', async () => {

        // Arrange
        const customer = await createAndLoginAgent('customer');

        const trip = {
            ...validTrip,
            id: 'customer-created-trip'
        };

        // Act
        const response = await customer
            .post('/api/trips')
            .send(trip);

        // Assert
        expect(response.status).toBe(403);

        const savedTrip = await Trip.findOne({
            id: trip.id
        });

        expect(savedTrip).toBeNull();
    });

    test('allows an administrator to create a trip', async () => {

        // Arrange
        const admin = await createAndLoginAgent('admin');

        const trip = {
            ...validTrip,
            id: 'admin-created-trip'
        };

        // Act
        const response = await admin
            .post('/api/trips')
            .send(trip);

        // Assert
        expect(response.status).toBe(201);

        expect(response.body.message).toBe(
            'Trip created successfully.'
        );

        expect(response.body.data).toEqual(
            expect.objectContaining({
                id: trip.id,
                name: trip.name,
                region: trip.region
            })
        );

        const savedTrip = await Trip.findOne({
            id: trip.id
        }).lean();

        expect(savedTrip).not.toBeNull();
        expect(savedTrip.name).toBe(trip.name);
        expect(savedTrip.distance).toBe(trip.distance);
    });

    test('returns 409 when an administrator creates a duplicate trip ID', async () => {

        // Arrange
        const admin = await createAndLoginAgent('admin');

        await createTestTrip('duplicate-trip');

        // Act
        const response = await admin
            .post('/api/trips')
            .send({
                ...validTrip,
                id: 'duplicate-trip'
            });

        // Assert
        expect(response.status).toBe(409);

        expect(response.body.error).toBe(
            'A trip with this ID already exists.'
        );

        const trips = await Trip.find({
            id: 'duplicate-trip'
        });

        expect(trips).toHaveLength(1);
    });

    test('returns 400 when an administrator submits invalid trip data', async () => {

        // Arrange
        const admin = await createAndLoginAgent('admin');

        // Act
        const response = await admin
            .post('/api/trips')
            .send({
                ...validTrip,
                id: 'invalid-trip',
                region: 'outside-japan'
            });

        // Assert
        expect(response.status).toBe(400);

        expect(response.body.error).toBe(
            'Invalid trip data.'
        );

        const savedTrip = await Trip.findOne({
            id: 'invalid-trip'
        });

        expect(savedTrip).toBeNull();
    });
});

// --------------------------------------------------
// PUT /api/trips/:id
// --------------------------------------------------

describe('PUT /api/trips/:id', () => {

    test('allows an administrator to update an existing trip', async () => {

        // Arrange
        const admin = await createAndLoginAgent('admin');

        await createTestTrip('trip-to-update');

        const updatedData = {
            name: 'Updated Mountain Express',
            description: 'An updated railway journey.',
            region: 'central',
            startStation: 'nagoya',
            endStation: 'toyama',
            duration: '5 hours',
            distance: 200,
            highlights: ['Updated mountain views'],
            bestSeason: 'autumn',
            operatingMonths: [4, 5, 6, 7, 8, 9],
            imageUrl: '/images/routes/updated-mountain.png'
        };

        // Act
        const response = await admin
            .put('/api/trips/trip-to-update')
            .send(updatedData);

        // Assert
        expect(response.status).toBe(200);

        expect(response.body.message).toBe(
            'Trip updated successfully.'
        );

        expect(response.body.data.name).toBe(
            updatedData.name
        );

        const updatedTrip = await Trip.findOne({
            id: 'trip-to-update'
        }).lean();

        expect(updatedTrip).not.toBeNull();
        expect(updatedTrip.name).toBe(updatedData.name);
        expect(updatedTrip.distance).toBe(200);
        expect(updatedTrip.duration).toBe('5 hours');
    });

    test('returns 404 when an administrator updates a trip that does not exist', async () => {

        // Arrange
        const admin = await createAndLoginAgent('admin');

        // Act
        const response = await admin
            .put('/api/trips/nonexistent-trip')
            .send({
                ...validTrip,
                name: 'Updated Trip'
            });

        // Assert
        expect(response.status).toBe(404);

        expect(response.body.error).toBe(
            'Trip not found'
        );
    });
});

// --------------------------------------------------
// DELETE /api/trips/:id
// --------------------------------------------------

describe('DELETE /api/trips/:id', () => {

    test('allows an administrator to delete an existing trip', async () => {

        // Arrange
        const admin = await createAndLoginAgent('admin');

        await createTestTrip('trip-to-delete');

        // Act
        const response = await admin
            .delete('/api/trips/trip-to-delete');

        // Assert
        expect(response.status).toBe(200);

        expect(response.body.message).toBe(
            'Trip deleted successfully.'
        );

        const deletedTrip = await Trip.findOne({
            id: 'trip-to-delete'
        });

        expect(deletedTrip).toBeNull();
    });

    test('returns 404 when an administrator deletes a trip that does not exist', async () => {

        // Arrange
        const admin = await createAndLoginAgent('admin');

        // Act
        const response = await admin
            .delete('/api/trips/nonexistent-trip');

        // Assert
        expect(response.status).toBe(404);

        expect(response.body.error).toBe(
            'Trip not found'
        );
    });
});
