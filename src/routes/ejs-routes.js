import { Router } from "express";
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


// Trips listing page.
router.get("/trips", renderTripsListPage);

// Trips listing and details pages
router.get('/trips', renderTripsListPage);
router.get('/trips/:id', renderTripDetailsPage);

export default router;