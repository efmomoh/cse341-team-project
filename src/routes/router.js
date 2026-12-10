import { Router } from 'express';
import ejsRoutes from './ejs-routes.js';
import apiRoutes from './api-routes.js';
import { trainsPage } from './trains.js';
import { homePage, aboutPage, testErrorPage } from './index.js';

const router = Router();

// Home page
router.get('/', homePage);

// About page
router.get('/about', aboutPage);

// Trains page
router.get('/trains', trainsPage);

// API routes (/api/trips, /api/bookings, /api/trains, /api/users, /api/auth)
router.use('/', apiRoutes);

// EJS routes (/trips, /bookings-admin, /login, /register, /admin/dashboard)
router.use('/', ejsRoutes);

// Test 500 error page
router.get('/500', testErrorPage);

export default router;