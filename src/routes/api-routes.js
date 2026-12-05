import { Router } from 'express';
import { getAllBookings, getBookingById } from '../controllers/bookings.js';
import { getMyBookings } from '../controllers/dashboard.js';
import { scheduleHandler } from '../controllers/schedules.js';
import { getAllTrips, getTripById } from '../controllers/trips.js';
import { register, login, logout } from '../controllers/auth.js';
import { requireApiLogin, requireApiRole } from '../middleware/auth.js';
import { updateUserValidationRule,updateUserHandler,deleteUserHandler, getAllUsersHandler, } from '../controllers/user-admin.js';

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

// User admin page routes

// list of users for admin or user data for a customer
router.get('/api/users',requireApiLogin,getAllUsersHandler);

// update user
router.put('/api/users/:id',requireApiLogin,updateUserValidationRule,updateUserHandler);

// delete user
router.delete('/api/users/:id',requireApiLogin,deleteUserHandler);

export default router;

