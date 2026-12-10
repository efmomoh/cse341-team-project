import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';

describe('GET /api/trains', () => {
  test('returns a successful JSON response with pagination metadata', async () => {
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

  test('returns 400 when pagination parameters are invalid', async () => {
    const badPage = await request(app).get('/api/trains?page=0');
    expect(badPage.status).toBe(400);
    expect(badPage.body).toHaveProperty('error', 'Invalid query parameters');
    expect(badPage.body.details).toContain('page must be a positive integer.');

    const badLimit = await request(app).get('/api/trains?limit=100');
    expect(badLimit.status).toBe(400);
    expect(badLimit.body.details).toContain('limit must be an integer between 1 and 50.');

    const nonNumeric = await request(app).get('/api/trains?page=abc&limit=-5');
    expect(nonNumeric.status).toBe(400);
    expect(nonNumeric.body.details).toHaveLength(2);
  });
});