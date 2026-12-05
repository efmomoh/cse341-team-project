import { Router } from 'express';
import { getAllBookings, getBookingById } from '../controllers/bookings.js';
import { getMyBookings } from '../controllers/dashboard.js';
import { scheduleHandler } from '../controllers/schedules.js';
import { getAllTrips, getTripById } from '../controllers/trips.js';
import { register, login, logout } from '../controllers/auth.js';
import { requireApiLogin, requireApiRole } from '../middleware/auth.js';
import { getAllTrains } from '../controllers/trains.js';

const router = Router();

/**
- @swagger
- /api/trips:
-   get:
-     summary: Get all railway trips
-     tags: [Trips]
-     responses:
-       200:
-         description: Successfully retrieved all trips
-       500:
-         description: Failed to fetch trips
 */
router.get('/api/trips', getAllTrips);

/**
- @swagger
- /api/trips/{id}:
-   get:
-     summary: Get a railway trip by ID
-     tags: [Trips]
-     parameters:
-       - in: path
-         name: id
-         required: true
-         description: The unique ID of the trip.
-         schema:
-           type: string
-     responses:
-       200:
-         description: Trip retrieved successfully.
-         content:
-           application/json:
-             schema:
-               $ref: '#/components/schemas/Trip'
-       400:
-         description: Invalid trip ID format.
-       404:
-         description: Trip not found.
-       500:
-         description: Internal server error.
 */
router.get('/api/trips/:id', getTripById);

/**
- @swagger
- /api/trips/{id}/schedules:
-   get:
-     summary: Get schedules for a trip (optionally filtered by month)
-     tags: [Schedules]
-     parameters:
-       - in: path
-         name: id
-         required: true
-         description: The unique ID of the trip.
-         schema:
-           type: string
-       - in: query
-         name: month
-         required: false
-         description: Optional month number (1-12) to filter schedules.
-         schema:
-           type: integer
-     responses:
-       200:
-         description: Schedules retrieved successfully.
-       400:
-         description: Invalid trip ID or month format.
-       500:
-         description: Internal server error.
 */
router.get('/api/trips/:id/schedules', scheduleHandler);

/**
- @swagger
- /api/bookings:
-   get:
-     summary: Retrieve all bookings
-     description: Returns a list of all scenic railway bookings sorted by creation date (newest first).
-     tags: [Bookings]
-     responses:
-       200:
-         description: A JSON array of booking objects
-       500:
-         description: Server error while fetching bookings
 */
router.get('/api/bookings', getAllBookings);

/**
- @swagger
- /api/bookings/mine:
-   get:
-     summary: Retrieve bookings for the logged-in user
-     description: Returns all bookings where a passenger email matches the authenticated user's session email.
-     tags: [Bookings]
-     responses:
-       200:
-         description: A JSON array of the authenticated user's booking objects
-       401:
-         description: Unauthorized - user must be logged in
-       500:
-         description: Server error while fetching user bookings
 */
router.get('/api/bookings/mine', requireApiLogin, getMyBookings);

/**
- @swagger
- /api/bookings/{id}:
-   get:
-     summary: Retrieve a single booking by ID
-     tags: [Bookings]
-     parameters:
-       - in: path
-         name: id
-         required: true
-         description: The unique ID of the booking.
-         schema:
-           type: string
-     responses:
-       200:
-         description: Booking retrieved successfully
-       404:
-         description: Booking not found
-       500:
-         description: Server error while fetching booking
 */
router.get('/api/bookings/:id', getBookingById);

// Register account
router.post('/api/auth/register', register);

// Login
router.post('/api/auth/login', login);

// Logout
router.post('/api/auth/logout', requireApiLogin, logout);

// Example protected admin API endpoint
router.get('/api/auth/admin', requireApiRole('admin'), (req, res) => {
    return res.status(200).json({
        message: 'Administrator access granted.',
        user: req.user
    });
});

/**
 * @swagger
 * /api/trains:
 *   get:
 *     summary: Retrieve paginated, searchable, filterable, and sortable railway trains
 *     description: Returns a paginated list of trains supporting keyword search, powerSource and type filtering, and custom sorting, along with pagination and filter metadata.
 *     tags:
 *       - Trains
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         description: Page number to retrieve (positive integer, defaults to 1).
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         required: false
 *         description: Number of trains per page (integer between 1 and 50, defaults to 10).
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *       - in: query
 *         name: search
 *         required: false
 *         description: Case-insensitive keyword search across train name, operator, description, bestFor, and type (max 100 characters).
 *         schema:
 *           type: string
 *           maxLength: 100
 *       - in: query
 *         name: powerSource
 *         required: false
 *         description: Filter trains by power source (case-insensitive).
 *         schema:
 *           type: string
 *           enum: [electric, diesel, steam]
 *       - in: query
 *         name: type
 *         required: false
 *         description: Filter trains by exact train type (case-insensitive, e.g., Limited Express).
 *         schema:
 *           type: string
 *           maxLength: 60
 *       - in: query
 *         name: sort
 *         required: false
 *         description: Sort order for matching trains.
 *         schema:
 *           type: string
 *           enum: [name_asc, name_desc, speed_desc, speed_asc, capacity_desc, capacity_asc]
 *           default: name_asc
 *     responses:
 *       200:
 *         description: Paginated trains, pagination metadata, and applied filters retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 trains:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         example: series-e353
 *                       name:
 *                         type: string
 *                         example: Series E353 Limited Express
 *                       operator:
 *                         type: string
 *                         example: JR East
 *                       type:
 *                         type: string
 *                         example: Limited Express
 *                       maxSpeedKmh:
 *                         type: number
 *                         example: 130
 *                       capacity:
 *                         type: number
 *                         example: 674
 *                       powerSource:
 *                         type: string
 *                         example: Electric
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 10
 *                     totalItems:
 *                       type: integer
 *                       example: 4
 *                     totalPages:
 *                       type: integer
 *                       example: 1
 *                     hasNextPage:
 *                       type: boolean
 *                       example: false
 *                     hasPrevPage:
 *                       type: boolean
 *                       example: false
 *                 filters:
 *                   type: object
 *                   properties:
 *                     search:
 *                       type: string
 *                       nullable: true
 *                       example: express
 *                     powerSource:
 *                       type: string
 *                       nullable: true
 *                       example: electric
 *                     type:
 *                       type: string
 *                       nullable: true
 *                       example: Limited Express
 *                     sort:
 *                       type: string
 *                       example: name_asc
 *       400:
 *         description: Invalid pagination, search, filter, or sort query parameters
 *       500:
 *         description: Server error while fetching trains
 */
router.get('/api/trains', getAllTrains);

export default router;