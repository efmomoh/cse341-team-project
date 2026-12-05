// src/controllers/dashboard.js
import { findBookingsByEmail } from '../models/bookings.js';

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

        const bookings = await findBookingsByEmail(userEmail);

        return res.status(200).json({ bookings });
    } catch (error) {
        console.error('Error fetching user bookings:', error);
        return res.status(500).json({
            message: 'Unable to load your bookings at this time.'
        });
    }
}