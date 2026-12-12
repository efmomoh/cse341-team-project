import { describe,expect,test ,beforeAll} from "vitest";
import request from 'supertest';
import { createAndLoginAgent } from "./user-helper.js";
import Booking from "../src/models/schemas/bookings.js";
import app from "../app.js";
import { randomUUID } from 'node:crypto';




let adminAgent;
let userAgent;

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


