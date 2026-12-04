
import { Router } from 'express';
import { getAllBookings, getBookingById } from '../controllers/bookings.js';
import { getMyBookings } from '../controllers/dashboard.js';
import { scheduleHandler } from '../controllers/schedules.js';
import { getAllTrips, getTripById } from '../controllers/trips.js';
import { register, login, logout } from '../controllers/auth.js';
import { requireApiLogin, requireApiRole } from '../middleware/auth.js';

const router = Router();

/**
 * @openapi
 * /api/trips:
 *   get:
 *     summary: Get paginated, searchable, and filterable railway trips
 *     description: Returns railway trips with pagination, text search, region and season filters, and sorting.
 *     tags:
 *       - Trips
 *     parameters:
 *       - in: query
 *         name: q
 *         required: false
 *         description: Search trip names and descriptions. Maximum 100 characters.
 *         schema:
 *           type: string
 *           minLength: 1
 *           maxLength: 100
 *       - in: query
 *         name: region
 *         required: false
 *         description: Filter trips by region.
 *         schema:
 *           type: string
 *           enum: [central, northern, kansai, hokkaido]
 *       - in: query
 *         name: season
 *         required: false
 *         description: Filter trips by best travel season.
 *         schema:
 *           type: string
 *           enum: [spring, summer, autumn, winter]
 *       - in: query
 *         name: page
 *         required: false
 *         description: Page number to retrieve.
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *       - in: query
 *         name: limit
 *         required: false
 *         description: Maximum number of trips per page.
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 50
 *       - in: query
 *         name: sort
 *         required: false
 *         description: Field used to sort the results.
 *         schema:
 *           type: string
 *           enum: [name, region, bestSeason, createdAt]
 *           default: name
 *       - in: query
 *         name: order
 *         required: false
 *         description: Sorting direction.
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *     responses:
 *       200:
 *         description: Paginated list of trips matching the search and filters.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Trip'
 *                 query:
 *                   type: object
 *                   description: Applied search and filter parameters.
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     totalItems:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *                     hasNextPage:
 *                       type: boolean
 *                     hasPreviousPage:
 *                       type: boolean
 *       400:
 *         description: Invalid pagination, sorting, search, or filter parameters.
 *       500:
 *         description: Failed to retrieve trips.
 */
router.get('/api/trips', getAllTrips);

/**
 * @openapi
 * /api/trips/{id}:
 *   get:
 *     summary: Get a railway trip by ID
 *     tags:
 *       - Trips
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The unique ID of the trip.
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Trip retrieved successfully.
 *       400:
 *         description: Invalid trip ID format.
 *       404:
 *         description: Trip not found.
 *       500:
 *         description: Internal server error.
 */
router.get('/api/trips/:id', getTripById);

/**
 * @openapi
 * /api/trips/{id}/schedules:
 *   get:
 *     summary: Get schedules for a trip (optionally filtered by month)
 *     tags:
 *       - Schedules
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The unique ID of the trip.
 *         schema:
 *           type: string
 *       - in: query
 *         name: month
 *         required: false
 *         description: Optional month number (1-12) to filter schedules.
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *     responses:
 *       200:
 *         description: Schedules retrieved successfully.
 *       400:
 *         description: Invalid trip ID or month format.
 *       500:
 *         description: Internal server error.
 */
router.get('/api/trips/:id/schedules', scheduleHandler);

/**
 * @openapi
 * /api/bookings:
 *   get:
 *     summary: Retrieve all bookings
 *     description: Returns a list of all scenic railway bookings sorted by creation date (newest first).
 *     tags:
 *       - Bookings
 *     responses:
 *       200:
 *         description: A JSON array of booking objects.
 *       500:
 *         description: Server error while fetching bookings.
 */
router.get('/api/bookings', getAllBookings);

/**
 * @openapi
 * /api/bookings/mine:
 *   get:
 *     summary: Retrieve bookings for the logged-in user
 *     description: Returns bookings belonging to the authenticated user.
 *     tags:
 *       - Bookings
 *     responses:
 *       200:
 *         description: A JSON array of the authenticated user's booking objects.
 *       401:
 *         description: Unauthorized - user must be logged in.
 *       500:
 *         description: Server error while fetching user bookings.
 */
router.get('/api/bookings/mine', requireApiLogin, getMyBookings);

/**
 * @openapi
 * /api/bookings/{id}:
 *   get:
 *     summary: Retrieve a single booking by ID
 *     tags:
 *       - Bookings
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The unique ID of the booking.
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Booking retrieved successfully.
 *       404:
 *         description: Booking not found.
 *       500:
 *         description: Server error while fetching booking.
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

export default router;