
import {
    getTripById as findTripById,
    getPaginatedTrips
    // getAllTrips as findAllTrips
} from '../models/trips.js';

// Supported sorting fields
const allowedSortFields = [
    'name',
    'region',
    'bestSeason',
    'createdAt'
];

// Parse positive integer query parameters
const parsePositiveInteger = (value, defaultValue) => {
    if (value === undefined) {
        return defaultValue;
    }

    const parsed = Number(value);

    if (!Number.isInteger(parsed) || parsed < 1) {
        return null;
    }

    return parsed;
};

// =====================================
// API CONTROLLERS
// =====================================

// GET /api/trips
export async function getAllTrips(req, res) {
    try {
        // Get pagination parameters
        const page = parsePositiveInteger(req.query.page, 1);
        const limit = parsePositiveInteger(req.query.limit, 10);

        // Validate pagination parameters
        if (!page || !limit || limit > 50) {
            return res.status(400).json({
                errors: [{
                    field: 'pagination',
                    message: 'Page and limit must be positive integers. Maximum limit is 50.'
                }]
            });
        }

        // Validate sorting field
        const sort = req.query.sort || 'name';

        if (
            typeof sort !== 'string' ||
            !allowedSortFields.includes(sort)
        ) {
            return res.status(400).json({
                errors: [{
                    field: 'sort',
                    message: 'Unsupported sorting field.'
                }]
            });
        }

        // Validate sorting order
        const orderParam = req.query.order || 'asc';

        if (
            typeof orderParam !== 'string' ||
            !['asc', 'desc'].includes(orderParam)
        ) {
            return res.status(400).json({
                errors: [{
                    field: 'order',
                    message: 'Order must be asc or desc.'
                }]
            });
        }

        // Convert sorting order to MongoDB values
        const order = orderParam === 'desc' ? -1 : 1;

        // Empty filter for PR 1
        // PR 2 will add keyword and filter conditions here.
        const filter = {};

        // Retrieve paginated trips
        const { trips, totalItems } = await getPaginatedTrips({
            filter,
            page,
            limit,
            sort,
            order
        });

        // Calculate pagination metadata
        const totalPages = Math.ceil(totalItems / limit);

        // Return paginated response
        return res.status(200).json({
            data: trips,
            pagination: {
                page,
                limit,
                totalItems,
                totalPages,
                hasNextPage: page < totalPages,
                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error('Error fetching trips:', error);

        return res.status(500).json({
            error: 'Failed to fetch trips'
        });
    }
}

// GET /api/trips/:id
export async function getTripById(req, res) {
    try {
        const { id } = req.params;

        const trip = await findTripById(id);

        if (!trip) {
            return res.status(404).json({
                error: 'Trip not found'
            });
        }

        return res.status(200).json(trip);

    } catch (error) {
        console.error('Error fetching trip:', error);

        return res.status(500).json({
            error: 'Failed to fetch trip'
        });
    }
}

// =====================================
// EJS PAGE CONTROLLERS
// =====================================

// GET /trips
export async function renderTripsListPage(req, res) {
    return res.render('trips/list', {
        title: 'Explore Our Trips'
    });
}

// GET /trips/:id
export async function renderTripDetailsPage(req, res, next) {
    try {
        const { id } = req.params;

        const trip = await findTripById(id);

        if (!trip) {
            const error = new Error('Trip not found');
            error.status = 404;
            return next(error);
        }

        return res.render('trips/details', {
            title: trip.name,
            details: trip
        });

    } catch (error) {
        console.error('Error rendering trip details:', error);
        return next(error);
    }
}
