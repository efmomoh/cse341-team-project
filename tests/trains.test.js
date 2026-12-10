import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';

describe('GET /api/trains', () => {
  test('returns a successful JSON response with pagination and filter metadata', async () => {
    const response = await request(app).get('/api/trains');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toHaveProperty('trains');
    expect(response.body.trains).toBeInstanceOf(Array);
    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 10,
      totalItems: 4,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
    expect(response.body.filters).toEqual({
      search: null,
      powerSource: null,
      type: null,
      sort: 'name_asc',
    });
  });

  test('returns the trains from the starter data', async () => {
    const response = await request(app).get('/api/trains');

    expect(response.status).toBe(200);
    expect(response.body.trains).toHaveLength(4);
    expect(response.body.trains).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'series-e353',
          name: 'Series E353 Limited Express',
          powerSource: 'Electric',
        }),
      ])
    );
  });

  test('returns a train added to the test database', async () => {
    await getDb().collection('trains').insertOne({
      id: 'test-express',
      name: 'Test Express',
      operator: 'Test Railway',
    });

    const response = await request(app).get('/api/trains');

    expect(response.status).toBe(200);
    expect(response.body.trains).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'test-express',
          name: 'Test Express',
        }),
      ])
    );
  });

  test('paginates results 10 at a time when more than 10 trains exist', async () => {
    const extraTrains = Array.from({ length: 12 }, (_, index) => ({
      id: `extra-train-${String(index + 1).padStart(2, '0')}`,
      name: `Extra Express ${String(index + 1).padStart(2, '0')}`,
      operator: 'Kizuna Rail',
      type: 'Scenic Express',
      maxSpeedKmh: 120,
      capacity: 300,
      powerSource: 'Electric',
    }));

    await getDb().collection('trains').insertMany(extraTrains);

    const page1 = await request(app).get('/api/trains?page=1&limit=10');
    expect(page1.status).toBe(200);
    expect(page1.body.trains).toHaveLength(10);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 10,
      totalItems: 16,
      totalPages: 2,
      hasNextPage: true,
      hasPrevPage: false,
    });

    const page2 = await request(app).get('/api/trains?page=2&limit=10');
    expect(page2.status).toBe(200);
    expect(page2.body.trains).toHaveLength(6);
    expect(page2.body.pagination).toEqual({
      page: 2,
      limit: 10,
      totalItems: 16,
      totalPages: 2,
      hasNextPage: false,
      hasPrevPage: true,
    });
  });

  test('filters trains by keyword search, powerSource, and type', async () => {
    const searchRes = await request(app).get('/api/trains?search=coastal');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.trains).toHaveLength(1);
    expect(searchRes.body.trains[0].id).toBe('series-287');
    expect(searchRes.body.filters).toEqual({
      search: 'coastal',
      powerSource: null,
      type: null,
      sort: 'name_asc',
    });

    const powerRes = await request(app).get('/api/trains?powerSource=Electric');
    expect(powerRes.status).toBe(200);
    expect(powerRes.body.trains).toHaveLength(2);
    expect(powerRes.body.filters.powerSource).toBe('electric');

    const typeRes = await request(app).get('/api/trains?type=Steam%20Excursion');
    expect(typeRes.status).toBe(200);
    expect(typeRes.body.trains).toHaveLength(1);
    expect(typeRes.body.trains[0].id).toBe('steam-c11');
  });

  test('sorts trains by capacity and top speed', async () => {
    const capacityRes = await request(app).get('/api/trains?sort=capacity_desc');
    expect(capacityRes.status).toBe(200);
    expect(capacityRes.body.trains[0].id).toBe('series-e353');
    expect(capacityRes.body.trains[capacityRes.body.trains.length - 1].id).toBe('steam-c11');
    expect(capacityRes.body.filters.sort).toBe('capacity_desc');

    const speedRes = await request(app).get('/api/trains?sort=speed_asc');
    expect(speedRes.status).toBe(200);
    expect(speedRes.body.trains[0].id).toBe('steam-c11');
  });

  test('combines search, filtering, sorting, and pagination accurately', async () => {
    const extraElectric = Array.from({ length: 11 }, (_, index) => ({
      id: `bolt-express-${String(index + 1).padStart(2, '0')}`,
      name: `Bolt Express ${String(index + 1).padStart(2, '0')}`,
      operator: 'Kizuna Rail',
      type: 'Limited Express',
      maxSpeedKmh: 200 + index,
      capacity: 400 + index,
      powerSource: 'Electric',
    }));

    await getDb().collection('trains').insertMany(extraElectric);

    const res = await request(app).get(
      '/api/trains?search=bolt&powerSource=electric&sort=speed_desc&page=2&limit=10'
    );

    expect(res.status).toBe(200);
    expect(res.body.trains).toHaveLength(1);
    expect(res.body.trains[0].id).toBe('bolt-express-01');
    expect(res.body.pagination).toEqual({
      page: 2,
      limit: 10,
      totalItems: 11,
      totalPages: 2,
      hasNextPage: false,
      hasPrevPage: true,
    });
    expect(res.body.filters).toEqual({
      search: 'bolt',
      powerSource: 'electric',
      type: null,
      sort: 'speed_desc',
    });
  });

  test('returns 400 when pagination, filter, or sort parameters are invalid', async () => {
    const badPage = await request(app).get('/api/trains?page=0');
    expect(badPage.status).toBe(400);
    expect(badPage.body).toHaveProperty('error', 'Invalid query parameters');
    expect(badPage.body.details).toContain('page must be a positive integer.');

    const badLimit = await request(app).get('/api/trains?limit=100');
    expect(badLimit.status).toBe(400);
    expect(badLimit.body.details).toContain('limit must be an integer between 1 and 50.');

    const badFilterAndSort = await request(app).get(
      '/api/trains?powerSource=nuclear&sort=fastest'
    );
    expect(badFilterAndSort.status).toBe(400);
    expect(badFilterAndSort.body.details).toHaveLength(2);

const longSearch = await request(app).get(`/api/trains?search=${'a'.repeat(101)}`);
    expect(longSearch.status).toBe(400);
    expect(longSearch.body.details).toContain('search must be 100 characters or fewer.');

    const badType = await request(app).get('/api/trains?type=Steam%24Excursion!');
    expect(badType.status).toBe(400);
    expect(badType.body.details).toContain(
      'type must be 60 characters or fewer and contain only letters, numbers, spaces, or hyphens.'
    );

    const longType = await request(app).get(`/api/trains?type=${'a'.repeat(61)}`);
    expect(longType.status).toBe(400);
    expect(longType.body.details).toContain(
      'type must be 60 characters or fewer and contain only letters, numbers, spaces, or hyphens.'
    );
  });
});