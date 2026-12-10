
// tests/trips.query.test.js
// Tests for reading, pagination, searching, sorting,
// and filtering trips through the real Trips API.

import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Trip from '../src/models/schemas/trips.js';


// GET /api/trips
describe('GET /api/trips', () => {

    test('returns a successful JSON response with trips and pagination metadata', async () => {
        const response = await request(app)
            .get('/api/trips');

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('application/json');

        expect(response.body.data).toBeInstanceOf(Array);
        expect(response.body).toHaveProperty('query');

        expect(response.body.pagination).toEqual(
            expect.objectContaining({
                page: 1,
                limit: 10,
                totalItems: 6,
                totalPages: 1,
                hasNextPage: false,
                hasPreviousPage: false
            })
        );
    });

    test('returns all six seeded trips with the expected fields', async () => {
        const response = await request(app)
            .get('/api/trips');

        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(6);

        expect(response.body.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    id: 'alpine-panorama',
                    name: 'Alpine Panorama Express',
                    region: 'central',
                    bestSeason: 'autumn'
                }),
                expect.objectContaining({
                    id: 'coastal-breeze',
                    name: 'Coastal Breeze Line',
                    region: 'northern',
                    bestSeason: 'summer'
                })
            ])
        );

        for (const trip of response.body.data) {
            expect(trip).toEqual(
                expect.objectContaining({
                    id: expect.any(String),
                    name: expect.any(String),
                    description: expect.any(String),
                    region: expect.any(String),
                    startStation: expect.any(String),
                    endStation: expect.any(String),
                    duration: expect.any(String),
                    distance: expect.any(Number),
                    highlights: expect.any(Array),
                    bestSeason: expect.any(String),
                    operatingMonths: expect.any(Array)
                })
            );
        }
    });

    test('returns trips sorted by name in ascending order by default', async () => {
        const response = await request(app)
            .get('/api/trips');

        expect(response.status).toBe(200);

        const names = response.body.data.map(
            (trip) => trip.name
        );

        expect(names).toEqual(
            [...names].sort((a, b) => a.localeCompare(b))
        );
    });

    // PAGINATION

    test('supports pagination using page and limit parameters', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({
                page: 2,
                limit: 2
            });

        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(2);

        expect(response.body.pagination).toEqual(
            expect.objectContaining({
                page: 2,
                limit: 2,
                totalItems: 6,
                totalPages: 3,
                hasNextPage: true,
                hasPreviousPage: true
            })
        );
    });

    test('returns fewer results when the last page is not full', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({
                page: 3,
                limit: 4
            });

        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(0);

        // Six records with a limit of four means
        // page 2 is the final page with two records.
        const lastPage = await request(app)
            .get('/api/trips')
            .query({
                page: 2,
                limit: 4
            });

        expect(lastPage.status).toBe(200);
        expect(lastPage.body.data).toHaveLength(2);

        expect(lastPage.body.pagination).toEqual(
            expect.objectContaining({
                page: 2,
                limit: 4,
                totalItems: 6,
                totalPages: 2,
                hasNextPage: false,
                hasPreviousPage: true
            })
        );
    });

    test('returns 400 when page is not a positive integer', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({ page: 0 });

        expect(response.status).toBe(400);
        expect(response.body.errors[0].field).toBe('pagination');
    });

    test('returns 400 when limit is greater than 50', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({ limit: 51 });

        expect(response.status).toBe(400);
        expect(response.body.errors[0].field).toBe('pagination');
    });

    test('returns 400 when page is not a number', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({ page: 'abc' });

        expect(response.status).toBe(400);
        expect(response.body.errors[0].field).toBe('pagination');
    });

    // SORTING

    test('returns 400 when an unsupported sort field is requested', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({ sort: 'description' });

        expect(response.status).toBe(400);
        expect(response.body.errors[0].field).toBe('sort');
    });

    test('returns 400 when an unsupported sort order is requested', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({ order: 'sideways' });

        expect(response.status).toBe(400);
        expect(response.body.errors[0].field).toBe('order');
    });

    test('supports sorting trips by name in descending order', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({
                sort: 'name',
                order: 'desc'
            });

        expect(response.status).toBe(200);

        const names = response.body.data.map(
            (trip) => trip.name
        );

        expect(names).toEqual(
            [...names].sort((a, b) => b.localeCompare(a))
        );
    });

    // KEYWORD SEARCH

    test('supports keyword search across trip names and descriptions', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({ q: 'cherry blossom' });

        expect(response.status).toBe(200);
        expect(response.body.data.length).toBeGreaterThan(0);

        expect(response.body.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    id: 'sakura-valley'
                })
            ])
        );

        expect(response.body.query.q).toBe('cherry blossom');
    });

    test('returns 400 when keyword search text is empty', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({ q: '   ' });

        expect(response.status).toBe(400);
        expect(response.body.errors[0].field).toBe('q');
    });

    test('returns an empty result when keyword search has no matches', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({
                q: 'zzzznonexistentrailwayterm'
            });

        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(0);
        expect(response.body.pagination.totalItems).toBe(0);
        expect(response.body.pagination.totalPages).toBe(0);
    });

    // REGION FILTER

    test('supports filtering trips by region', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({ region: 'hokkaido' });

        expect(response.status).toBe(200);
        expect(response.body.data.length).toBeGreaterThan(0);

        expect(
            response.body.data.every(
                (trip) => trip.region === 'hokkaido'
            )
        ).toBe(true);

        expect(response.body.query.region).toBe('hokkaido');
    });

    test('returns 400 when an unsupported region is requested', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({ region: 'okinawa' });

        expect(response.status).toBe(400);
        expect(response.body.errors[0].field).toBe('region');
    });

    // SEASON FILTER

    test('supports filtering trips by best travel season', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({ season: 'spring' });

        expect(response.status).toBe(200);
        expect(response.body.data.length).toBeGreaterThan(0);

        expect(
            response.body.data.every(
                (trip) => trip.bestSeason === 'spring'
            )
        ).toBe(true);

        expect(response.body.query.season).toBe('spring');
    });

    test('returns 400 when an unsupported season is requested', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({ season: 'monsoon' });

        expect(response.status).toBe(400);
        expect(response.body.errors[0].field).toBe('season');
    });

    // COMBINED FILTERS

    test('supports combining region, season, and pagination filters', async () => {
        const response = await request(app)
            .get('/api/trips')
            .query({
                region: 'hokkaido',
                season: 'spring',
                page: 1,
                limit: 2
            });

        expect(response.status).toBe(200);

        expect(
            response.body.data.every(
                (trip) =>
                    trip.region === 'hokkaido' &&
                    trip.bestSeason === 'spring'
            )
        ).toBe(true);

        expect(response.body.query.region).toBe('hokkaido');
        expect(response.body.query.season).toBe('spring');

        expect(response.body.pagination.page).toBe(1);
        expect(response.body.pagination.limit).toBe(2);
    });
});

// GET /api/trips/:id

describe('GET /api/trips/:id', () => {

    test('returns a trip by its custom string ID', async () => {
        const response = await request(app)
            .get('/api/trips/alpine-panorama');

        expect(response.status).toBe(200);

        expect(response.headers['content-type'])
            .toContain('application/json');

        expect(response.body).toEqual(
            expect.objectContaining({
                id: 'alpine-panorama',
                name: 'Alpine Panorama Express',
                region: 'central',
                startStation: 'nagoya',
                endStation: 'toyama',
                bestSeason: 'autumn'
            })
        );
    });

    test('returns a trip inserted into the temporary test database', async () => {
        await Trip.create({
            id: 'test-read-trip',
            name: 'Test Read Trip',
            description: 'A trip created for the read API test.',
            region: 'central',
            startStation: 'nagoya',
            endStation: 'toyama',
            duration: '2 hours',
            distance: 80,
            highlights: ['Test scenery'],
            bestSeason: 'spring',
            operatingMonths: [3, 4, 5]
        });

        const response = await request(app)
            .get('/api/trips/test-read-trip');

        expect(response.status).toBe(200);

        expect(response.body).toEqual(
            expect.objectContaining({
                id: 'test-read-trip',
                name: 'Test Read Trip'
            })
        );
    });

    test('returns 404 when the requested trip ID does not exist', async () => {
        const response = await request(app)
            .get('/api/trips/trip-does-not-exist');

        expect(response.status).toBe(404);

        expect(response.body).toEqual({
            error: 'Trip not found'
        });
    });
});
