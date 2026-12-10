
// tests/trips.read.test.js
// Tests for retrieving all trips and retrieving an individual trip
// through the Trips API.
import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('Trips API - Read operations', () => {
    describe('GET /api/trips', () => {
        test('should return 200 and a JSON response containing all trips', async () => {
            const response = await request(app)
                .get('/api/trips')
                .expect(200)
                .expect('Content-Type', /json/);

            expect(response.body).toHaveProperty('data');
            expect(response.body).toHaveProperty('pagination');

            expect(Array.isArray(response.body.data)).toBe(true);
            expect(response.body.data.length).toBeGreaterThan(0);
        });

        test('should return seeded trips with their important fields', async () => {
            const response = await request(app)
                .get('/api/trips')
                .expect(200);

            const trip = response.body.data[0];

            expect(trip).toBeDefined();

            expect(trip).toHaveProperty('id');
            expect(trip).toHaveProperty('name');
            expect(trip).toHaveProperty('description');
            expect(trip).toHaveProperty('region');
            expect(trip).toHaveProperty('startStation');
            expect(trip).toHaveProperty('endStation');

            expect(typeof trip.id).toBe('string');
            expect(typeof trip.name).toBe('string');
            expect(trip.id.length).toBeGreaterThan(0);
            expect(trip.name.length).toBeGreaterThan(0);
        });
    });

    describe('GET /api/trips/:id', () => {
        test('should return 200 and the requested trip by its custom string ID', async () => {
            // Retrieve the seeded trips first so the test can use a real trip ID.
            const tripsResponse = await request(app)
                .get('/api/trips')
                .expect(200);

            const expectedTrip = tripsResponse.body.data[0];

            expect(expectedTrip).toBeDefined();
            expect(expectedTrip.id).toBeDefined();

            // Retrieve the individual trip using its custom string ID.
            const response = await request(app)
                .get(`/api/trips/${expectedTrip.id}`)
                .expect(200)
                .expect('Content-Type', /json/);

            expect(response.body).toHaveProperty('id', expectedTrip.id);
            expect(response.body).toHaveProperty('name', expectedTrip.name);
            expect(response.body).toHaveProperty(
                'description',
                expectedTrip.description
            );
            expect(response.body).toHaveProperty('region', expectedTrip.region);
        });

        test('should return 404 when the requested trip does not exist', async () => {
            const response = await request(app)
                .get('/api/trips/nonexistent-trip-id')
                .expect(404)
                .expect('Content-Type', /json/);

            expect(response.body).toHaveProperty('error', 'Trip not found');
        });
    });
});
