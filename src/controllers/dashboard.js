// src/controllers/dashboard.js
import Booking from '../models/schemas/bookings.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Render the standard user dashboard page
export function renderUserDashboardPage(req, res) {
    return res.status(200).render('auth/dashboard', {
        title: 'User Dashboard',
        user: req.user
    });
}

// Return all bookings where a passenger's email matches the logged-in user
export async function getMyBookings(req, res) {
    try {
        const userEmail = req.user?.email?.trim();

        if (!userEmail) {
            return res.status(401).json({
                message: 'Authentication required.'
            });
        }

        const emailPattern = new RegExp(`^${escapeRegex(userEmail)}$`, 'i');

        const bookings = await Booking.find({
            'passengers.email': emailPattern
        })
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({ bookings });
    } catch (error) {
        console.error('Error fetching user bookings:', error);
        return res.status(500).json({
            message: 'Unable to load your bookings at this time.'
        });
    }
}