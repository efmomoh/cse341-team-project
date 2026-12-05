import { Router } from 'express';
import { renderUserDashboardPage } from '../controllers/dashboard.js';
import {
    renderRegisterPage,
    renderLoginPage,
    renderAccountPage,
    renderAdminDashboardPage
} from '../controllers/auth.js';
import {
    requirePageLogin,
    requirePageRole
} from '../middleware/auth.js';
import {
    renderTripsListPage,
    renderTripDetailsPage
} from "../controllers/trips.js";
import { userAdminPageHandler } from "../controllers/user-admin.js";

import {
    bookingPage,
    bookingsAdminPage,
    confirmationPage,
    processBookingRequest
} from '../controllers/bookings.js';

const router = Router();

// Registration page
router.get('/register', renderRegisterPage);

// Login page
router.get('/login', renderLoginPage);

// Account page
router.get('/account', requirePageLogin, renderAccountPage);

// Admin dashboard
router.get('/admin/dashboard', requirePageRole('admin'), renderAdminDashboardPage);

// Standard user dashboard
router.get('/dashboard', requirePageLogin, renderUserDashboardPage);

// Booking workflow pages (Week 3 - Feature Set 3)
router.get('/trips/booking/:scheduleId', bookingPage);
router.post('/trips/book', processBookingRequest);
router.get('/trips/confirmation/:confirmationId', confirmationPage);

// Bookings Admin page (hydrated client-side via /api/bookings)
router.get('/bookings-admin', bookingsAdminPage);

// Trips listing and details pages
router.get('/trips', renderTripsListPage);
router.get('/trips/:id', renderTripDetailsPage);

// User admin page routes
router.get('/user-admin-page',requirePageLogin,userAdminPageHandler)
export default router;