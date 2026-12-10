import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('Stations API (GET /api/stations)', () => {
  test('GET /api/stations returns 200 and all 12 seeded stations with required fields', async () => {
    const response = await request(app).get('/api/stations');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');
    expect(Array.isArray(response.body.stations)).toBe(true);
    expect(response.body.stations).toHaveLength(12);

    const stationNames = response.body.stations.map((station) => station.name);
    const sortedNames = [...stationNames].sort((a, b) => a.localeCompare(b));
    expect(stationNames).toEqual(sortedNames);

    const nagoya = response.body.stations.find((station) => station.id === 'nagoya');
    expect(nagoya).toEqual(
      expect.objectContaining({
        id: 'nagoya',
        name: 'Nagoya Station',
        prefecture: 'Aichi',
        region: 'central',
        facilities: expect.arrayContaining(['restaurant', 'shop', 'restroom']),
        description: expect.any(String),
      })
    );
  });

  test('GET /api/stations/:id returns 200 and full details for a known seeded station', async () => {
    const response = await request(app).get('/api/stations/arashiyama');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toEqual(
      expect.objectContaining({
        id: 'arashiyama',
        name: 'Arashiyama Station',
        prefecture: 'Kyoto',
        region: 'kansai',
        facilities: ['restaurant', 'shop', 'restroom', 'tourist_info'],
        description: 'Historic district with bamboo groves and temples.',
      })
    );
  });

  test('GET /api/stations/:id returns 404 when the station id does not exist', async () => {
    const response = await request(app).get('/api/stations/nonexistent-station');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toEqual({
      error: 'Station not found',
    });
  });
});