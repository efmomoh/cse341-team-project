import { describe,expect,test , beforeEach} from "vitest";
import request from 'supertest';
import { createAndLoginAgent } from "./user-helper.js";
import Booking from "../src/models/schemas/bookings.js";
import app from "../app.js";
import { randomUUID } from 'node:crypto';




let adminAgent;
let userAgent;
let unauthorizedUserAgent;


const setupBookingAgents = async()=> {
     const unauthenticatedUser = await createAndLoginAgent({
        email: 'customer01@notauthorized.com',
        password: 'passWord234',
        username: 'testing_unauthorized',
        roleName: 'customer',
        name: 'Unauthorized User'
    });
    unauthorizedUserAgent = unauthenticatedUser.agent;

beforeAll(async () => {
    const admin = await createAndLoginAgent({
        roleName: 'admin',
        username: 'testing_admin',
        email: 'admin@strator.com',
        name: 'Admin Test',
        password: 'passWord234'
    });
    adminAgent = admin.agent;

    const customer = await createAndLoginAgent({
        roleName: 'customer',
        username: 'testing_user',
        email: 'customer01@example.com',
        name: 'Software User',
        password: 'worD456'
    });
    userAgent = customer.agent;

});
}
const seedBookings = async(count) => {
    const ticketClassSeed = ["premium","first","standard"]
    const seeds = Array.from({length: count},(_, index) => {
        const num = String(index + 1).padStart(2, '0');
        return {
            id: randomUUID(),
            tripId:'alpine-panorama',
            scheduleId: index + 1,
            ticketClass : ticketClassSeed[ index % ticketClassSeed.length ],
            selectedDay: `monday`,
            'passengers': [
                {
                    "firstName": `user${num}`,
                    "lastName": `user${num}lastname`,
                    'email':`customer${num}@example.com`,
                    'phone' : `09012334567${num}`
                }
            ]

        }
    })
    await Booking.insertMany(seeds)
}



describe('GET /api/bookings', () => {

    beforeEach(async () => {
        await setupBookingAgents();
    });

    test('returns 401 when user is not authenticated', async () => {
        const response = await request(app).get('/api/bookings');

        expect(response.status).toBe(401);
    });

    test('returns all bookings if the logged-in user is an admin', async () => {
        await seedBookings(5);

        const response = await adminAgent.get('/api/bookings');


        expect(response.status).toBe(200);
        expect(response.body.bookings).toHaveLength(5);

        expect(response.body.pagination).toEqual({
            page: 1,
            limit: 10,
            totalItems: 5,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
            month: null,
            year: null
        });
    });

    test('returns only bookings associated with a standard user', async () => {
        await seedBookings(5);

        const response = await userAgent.get('/api/bookings');

        expect(response.status).toBe(200);
        expect(response.body.bookings).toHaveLength(1);

        expect(response.body.bookings[0].passengers[0].email)
            .toBe('customer01@example.com');

        expect(response.body.pagination.totalItems).toBe(1);
    });
});


const postSeedData = {
    scheduleId: '1',
    tripId: 'alpine-panorama',
    ticketClass: 'standard',
    selectedDay: 'monday',
    passengers: [
    {
      firstName: 'aliya',
       lastName: 'aliu',
      email: 'customer01@example.com',
       phone: '09589758096'
    }
   ]
}

const postaBooking = async () => {
    const response = await request(app)
        .post('/trips/book')
        .send(postSeedData);

    expect(response.status).toBe(302);

    return response.headers.location.split('/').pop();
};

describe('POST /trips/book', () => {

    test('creates a booking and redirects to confirmation', async () => {
        const response = await request(app)
            .post('/trips/book')
            .send(postSeedData);

        expect(response.status).toBe(302);

        expect(response.headers.location).toMatch(
            /^\/trips\/confirmation\//
        );

        const confirmationCode = response.headers.location.split('/').pop();

        expect(confirmationCode).toBeTruthy();

        const booking = await Booking.findOne({ id: confirmationCode });

        expect(booking).not.toBeNull();
    });
});

const updateSeedData = {
    ticketClass: 'premium',
    selectedDay: 'tuesday'
};

describe('PUT /api/bookings/:id', () => {

    beforeEach(async () => {
        await setupBookingAgents();
    });

    test('rejects unauthenticated requests', async () => {
    const confirmationCode = await postaBooking();
    const response = await request(app)
        .put(`/api/bookings/${confirmationCode}`)
        .send(updateSeedData);

       expect(response.status).toBe(401);
   });
    test('rejects unauthorized users', async() => {
          const confirmationCode = await postaBooking();
          const response = await unauthorizedUserAgent
           .put(`/api/bookings/${confirmationCode}`)
           .send(updateSeedData);

        expect(response.status).toBe(403);
    })

    test('returns 404 when booking does not exist', async () => {
    const response = await userAgent
        .put('/api/bookings/INVALID-CODE')
        .send(updateSeedData);

    expect(response.status).toBe(404);
   });

    test('updates an existing booking', async () => {
        const confirmationCode = await postaBooking();

        const response = await userAgent
            .put(`/api/bookings/${confirmationCode}`)
            .send(updateSeedData);
          
        // Check the actual expected status from your controller
        expect(response.status).toBe(200);

        const updatedBooking = await Booking.findOne({
            id: confirmationCode
        });

        expect(updatedBooking).not.toBeNull();
        expect(updatedBooking.ticketClass).toBe('premium');
        expect(updatedBooking.selectedDay).toBe('tuesday');
    });
});

describe("DELETE /api/bookings/:id",() => {

    beforeEach(async () => {
        await setupBookingAgents();
    });

    test('returns 404 when booking does not exist', async () => {
    const response = await userAgent
        .delete('/api/bookings/INVALID-CODE')

       expect(response.status).toBe(404);
    });

   test('returns 200 if successful', async() => {
        const confirmationCode = await postaBooking();

        const response = await userAgent.delete(`/api/bookings/${confirmationCode}`)

        expect(response.status).toBe(200);
        expect(response.body.message).toBeTruthy();
        expect(response.body.id).toEqual(confirmationCode)
        
        const isDeleted = await Booking.findOne({id : confirmationCode});
        expect(isDeleted).toBeNull();
   })
   test('rejects unauthorized users', async() => {
          const confirmationCode = await postaBooking();
          const response = await unauthorizedUserAgent
           .delete(`/api/bookings/${confirmationCode}`)

        expect(response.status).toBe(403);
    })
})

describe('GET /api/bookings - Pagination', () => {

    test('returns page 2 of bookings using the default limit', async () => {
        await seedBookings(15);

        const response = await adminAgent
            .get('/api/bookings?page=2');

        expect(response.status).toBe(200);
        expect(response.body.bookings).toHaveLength(5);

        expect(response.body.pagination).toMatchObject({
            page: 2,
            limit: 10,
            totalItems: 15,
            totalPages: 2,
            hasNextPage: false,
            hasPreviousPage: true
        });
    });

    test('returns page 2 with a custom limit', async () => {
        await seedBookings(15);

        const response = await adminAgent
            .get('/api/bookings?page=2&limit=5');

        expect(response.status).toBe(200);
        expect(response.body.bookings).toHaveLength(5);

        expect(response.body.pagination).toMatchObject({
            page: 2,
            limit: 5,
            totalItems: 15,
            totalPages: 3,
            hasNextPage: true,
            hasPreviousPage: true
        });
    });

    test('filters bookings by ticket class', async () => {
    await seedBookings(6);

    const response = await adminAgent
        .get('/api/bookings?ticketClass=premium');

    expect(response.status).toBe(200);

    expect(response.body.bookings.length).toBeGreaterThan(0);

    response.body.bookings.forEach((booking) => {
        expect(booking.ticketClass).toBe('premium');
    });

    expect(response.body.pagination.totalItems)
        .toBe(response.body.bookings.length);
 });

  test('filters bookings by booking month and year', async () => {
    await seedBookings(3);

    await Booking.collection.updateOne(
    { id: 'HJYUITBNSYI01' },
    { $set: { createdAt: new Date('2026-04-15T00:00:00.000Z') } }
    );

    await Booking.collection.updateOne(
    { id: 'HJYUITBNSYI02' },
    { $set: { createdAt: new Date('2026-04-20T00:00:00.000Z') } }
      );

    await Booking.collection.updateOne(
    { id: 'HJYUITBNSYI03' },
    { $set: { createdAt: new Date('2026-05-10T00:00:00.000Z') } }
     );

   
    const response = await adminAgent
        .get('/api/bookings?month=4&year=2026');

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(2);

    expect(response.body.pagination).toMatchObject({
        totalItems: 2,
        totalPages: 1,
        month: 4,
        year: 2026
    });
});

test('returns empty results when no bookings match the date filter', async () => {
    await seedBookings(5);

    const response = await adminAgent
        .get('/api/bookings?month=1&year=2026');

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(0);

    expect(response.body.pagination).toMatchObject({
        page: 1,
        limit: 10,
        totalItems: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false
    });
});
});