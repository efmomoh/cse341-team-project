import { Router } from 'express';
import {
  deleteBooking,
  getAllBookings,
  getBookingById,
  updateBooking,
} from '../controllers/bookings.js';
import { getMyBookings } from '../controllers/dashboard.js';
import { scheduleHandler } from '../controllers/schedules.js';
import { getAllTrips, getTripById } from '../controllers/trips.js';
import { register, login, logout } from '../controllers/auth.js';
import { requireApiLogin, requireApiRole } from '../middleware/auth.js';
import { getAllTrains } from '../controllers/trains.js';
import { getAllTicketClasses } from '../controllers/ticket-class.js';
import {
  getUsersValidationRule,
  updateUserValidationRule,
  updateUserHandler,
  deleteUserHandler,
  getAllUsersHandler,
} from '../controllers/user-admin.js';

const router = Router();

/**
 * @openapi
 * /api/trips/{id}/schedules:
 *   get:
 *     summary: Get schedules for a trip by month
 *     description: Retrieves schedules associated with a specific trip, optionally filtered by month.
 *     tags:
 *       - Schedules
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Unique trip identifier
 *         schema:
 *           type: string
 *       - in: query
 *         name: month
 *         required: false
 *         description: Month number (1-12)
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *     responses:
 *       200:
 *         description: Successfully retrieved schedules
 *       404:
 *         description: Trip not found
 *       400:
 *         description: Invalid data format
 *       500:
 *         description: Failed to fetch schedules
 */
router.get('/api/trips/:id/schedules', scheduleHandler);

/**
 * @swagger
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
 * @swagger
 * /api/bookings:
 *   get:
 *     summary: Retrieve paginated bookings
 *     description: |
 *       Returns bookings in paginated results of up to 10 records per page.
 *       Admin users can retrieve all bookings, while non-admin users
 *       can only retrieve bookings associated with their email address
 *       as a passenger.
 *       Results are sorted by creation date in descending order
 *       (newest first).
 *     tags:
 *       - Bookings
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number to retrieve.
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 10
 *           default: 10
 *         description: Maximum number of bookings per page.
 *     responses:
 *       200:
 *         description: Paginated bookings retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 bookings:
 *                   type: array
 *                   items:
 *                     type: object
 *                     description: Booking object.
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
 *                       example: 25
 *                     totalPages:
 *                       type: integer
 *                       example: 3
 *                     hasNextPage:
 *                       type: boolean
 *                       example: true
 *                     hasPreviousPage:
 *                       type: boolean
 *                       example: false
 *       400:
 *         description: Invalid pagination parameters.
 *       401:
 *         description: Authentication required.
 *       500:
 *         description: Server error while fetching bookings.
 */
router.get('/api/bookings', requireApiLogin, getAllBookings);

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
 * @swagger
 * /api/bookings/{id}:
 *   get:
 *     summary: Retrieve bookings for the authenticated user
 *     description: Returns all bookings for admin users, or bookings where the signed-in user's email matches a passenger.
 *     tags:
 *       - Bookings
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The unique booking confirmation ID (e.g., JR00013X35)
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Booking found and returned as JSON
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden - not admin or a passenger on this booking
 *       404:
 *         description: Booking not found
 *       500:
 *         description: Server error while fetching the booking
 */
router.get('/api/bookings/:id', requireApiLogin, getBookingById);

/**
 * @swagger
 * /api/bookings/{id}:
 *   put:
 *     summary: Update a booking by its confirmation ID
 *     description: Admins can update any booking; standard users can update bookings where their email matches a passenger.
 *     tags:
 *       - Bookings
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The unique booking confirmation ID
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               ticketClass:
 *                 type: string
 *                 example: standard
 *               selectedDay:
 *                 type: string
 *                 example: friday
 *               passengers:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     firstName:
 *                       type: string
 *                     lastName:
 *                       type: string
 *                     email:
 *                       type: string
 *                     phone:
 *                       type: string
 *     responses:
 *       200:
 *         description: Booking updated successfully
 *       400:
 *         description: Invalid booking update payload
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden - not admin or a passenger on this booking
 *       404:
 *         description: Booking not found
 *       500:
 *         description: Server error while updating the booking
 */
router.put('/api/bookings/:id', requireApiLogin, updateBooking);

/**
 * @swagger
 * /api/bookings/{id}:
 *   delete:
 *     summary: Delete a booking by its confirmation ID
 *     description: Admins can delete any booking; standard users can delete bookings where their email matches a passenger.
 *     tags:
 *       - Bookings
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The unique booking confirmation ID (e.g., JR00013X35)
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Booking deleted successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden - not admin or a passenger on this booking
 *       404:
 *         description: Booking not found
 *       500:
 *         description: Server error while deleting the booking
 */
router.delete('/api/bookings/:id', requireApiLogin, deleteBooking);

// Authentication API routes
router.post('/api/auth/register', register);
router.post('/api/auth/login', login);
router.post('/api/auth/logout', requireApiLogin, logout);

// Example protected admin API endpoint
router.get('/api/auth/admin', requireApiRole('admin'), (req, res) => {
  return res.status(200).json({
    message: 'Administrator access granted.',
    user: req.user,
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

// User admin page routes
/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: Get paginated users with optional role filter and keyword search
 *     description: Returns a paginated list of users for admins, or the authenticated customer's record wrapped in pagination metadata.
 *     tags:
 *       - Users
 *     parameters:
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
 *         description: Maximum number of users per page.
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 100
 *       - in: query
 *         name: sort
 *         required: false
 *         description: Field used to sort results.
 *         schema:
 *           type: string
 *           enum: [username, email, name, createdAt]
 *           default: username
 *       - in: query
 *         name: order
 *         required: false
 *         description: Sort direction.
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *       - in: query
 *         name: role
 *         required: false
 *         description: Filter users by role name.
 *         schema:
 *           type: string
 *           enum: [all, admin, customer]
 *           default: all
 *       - in: query
 *         name: search
 *         required: false
 *         description: Case-insensitive keyword search across name, username, and email (max 100 characters).
 *         schema:
 *           type: string
 *           maxLength: 100
 *     responses:
 *       200:
 *         description: Paginated users list and metadata.
 *       400:
 *         description: Invalid query parameters.
 *       401:
 *         description: Authentication required.
 *       403:
 *         description: Unauthorized access.
 *       500:
 *         description: Internal server error.
 */
router.get('/api/users', requireApiLogin, getUsersValidationRule, getAllUsersHandler);

// Update user
router.put('/api/users/:id', requireApiLogin, updateUserValidationRule, updateUserHandler);

// Delete user
router.delete('/api/users/:id', requireApiLogin, deleteUserHandler);

// Route to getAllTicketClasses
router.get('/api/ticketclass', requireApiLogin, getAllTicketClasses);

export default router;