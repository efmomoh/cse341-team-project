import { Router } from "express";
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
const router = Router();


// Registration page
router.get('/register', renderRegisterPage);

// Login page
router.get('/login', renderLoginPage);

// Account page
router.get('/account', requirePageLogin, renderAccountPage);

// Admin dashboard
router.get('/admin/dashboard', requirePageRole('admin'), renderAdminDashboardPage);


// Trips listing page.
router.get("/trips", renderTripsListPage);

// Trips listing and details pages
router.get('/trips', renderTripsListPage);
router.get('/trips/:id', renderTripDetailsPage);

// User admin page routes
router.get('/user-admin-page',requirePageLogin,userAdminPageHandler)
export default router;