import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('Station and Trip Relationships', () => {
  test('GET /api/trips/:id returns originStation and destinationStation matching real seeded stations', async () => {
    const tripResponse = await request(app).get('/api/trips/alpine-panorama');

    expect(tripResponse.status).toBe(200);
    expect(tripResponse.headers['content-type']).toContain('application/json');
    expect(tripResponse.body).toEqual(
      expect.objectContaining({
        id: 'alpine-panorama',
        name: 'Alpine Panorama Express',
        startStation: 'nagoya',
        endStation: 'toyama',
      })
    );

    const [originRes, destinationRes] = await Promise.all([
      request(app).get(`/api/stations/${tripResponse.body.startStation}`),
      request(app).get(`/api/stations/${tripResponse.body.endStation}`),
    ]);

    expect(originRes.status).toBe(200);
    expect(destinationRes.status).toBe(200);

    expect(tripResponse.body.originStation).toEqual(
      expect.objectContaining({
        id: originRes.body.id,
        name: 'Nagoya Station',
        prefecture: 'Aichi',
        region: 'central',
      })
    );

    expect(tripResponse.body.destinationStation).toEqual(
      expect.objectContaining({
        id: destinationRes.body.id,
        name: 'Toyama Station',
        prefecture: 'Toyama',
        region: 'central',
      })
    );
  });

  test('every seeded trip in GET /api/trips references valid, distinct origin and destination stations', async () => {
    const [tripsRes, stationsRes] = await Promise.all([
      request(app).get('/api/trips'),
      request(app).get('/api/stations'),
    ]);

    expect(tripsRes.status).toBe(200);
    expect(stationsRes.status).toBe(200);

    const stationMap = new Map(
      stationsRes.body.stations.map((station) => [station.id, station])
    );

    expect(tripsRes.body.data.length).toBeGreaterThan(0);

    for (const trip of tripsRes.body.data) {
      const origin = stationMap.get(trip.startStation);
      const destination = stationMap.get(trip.endStation);

      expect(origin).toBeDefined();
      expect(destination).toBeDefined();
      expect(origin.id).not.toBe(destination.id);
    }
  });

  test('GET /api/trips/:id returns 404 when the requested trip does not exist', async () => {
    const response = await request(app).get('/api/trips/nonexistent-trip');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: 'Trip not found',
    });
  });
});