import { Router } from 'express';
import { getAllBookings, getBookingById } from '../controllers/bookings.js';
import { scheduleHandler } from '../controllers/schedules.js';
import { getAllTrips, getTripById } from '../controllers/trips.js';
import { register, login, logout } from '../controllers/auth.js';
import { requireApiLogin, requireApiRole } from '../middleware/auth.js';
import { updateUserValidationRule,updateUserHandler,deleteUserHandler, getAllUsersHandler, } from '../controllers/user-admin.js';

const router = Router();

/**
 * @swagger
 * /api/trips:
 *   get:
 *     summary: Get all railway trips
 *     tags: [Trips]
 *     responses:
 *       200:
 *         description: Successfully retrieved all trips
 *       500:
 *         description: Failed to fetch trips
 */
router.get('/api/trips', getAllTrips);

/**
 * @swagger
 * /api/trips/{id}:
 *   get:
 *     summary: Get a railway trip by ID
 *     tags: [Trips]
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
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Trip'
 *       400:
 *         description: Invalid trip ID format.
 *       404:
 *         description: Trip not found.
 *       500:
 *         description: Internal server error.
 */
router.get('/api/trips/:id', getTripById);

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
}
);

// User admin page routes

// list of users for admin or user data for a customer
router.get('/api/users',requireApiLogin,getAllUsersHandler);

// update user
router.put('/api/users/:id',requireApiLogin,updateUserValidationRule,updateUserHandler);

// delete user
router.delete('/api/users/:id',requireApiLogin,deleteUserHandler);

export default router;
