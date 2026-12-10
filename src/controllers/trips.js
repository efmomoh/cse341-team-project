
import {
    getTripById as findTripById,
    getPaginatedTrips
    // getAllTrips as findAllTrips
} from '../models/trips.js';

import { getStationById as findStationById } from '../models/stations.js';

// Supported sorting fields
const allowedSortFields = [
    'name',
    'region',
    'bestSeason',
    'createdAt'
];

// Supported regions
const allowedRegions = [
    'central',
    'northern',
    'kansai',
    'hokkaido'
];

// Supported seasons
const allowedSeasons = [
    'spring',
    'summer',
    'autumn',
    'winter'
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
        const requestedLimit = parsePositiveInteger(req.query.limit, 10);

        // Validate pagination parameters
        if (!page || !requestedLimit || requestedLimit > 50) {
            return res.status(400).json({
                errors: [{
                    field: 'pagination',
                    message: 'Page and limit must be positive integers. Maximum limit is 50.'
                }]
            });
        }

        const limit = requestedLimit;

        // Validate sorting field
        const sort = req.query.sort === undefined            ? 'name'            : req.query.sort;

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
        const orderParam = req.query.order === undefined
            ? 'asc'
            : req.query.order;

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

        // Build a new filter object
        const filter = {};

        // Validate keyword search
        let searchText;

        if (req.query.q !== undefined) {
            if (typeof req.query.q !== 'string') {
                return res.status(400).json({
                    errors: [{
                        field: 'q',
                        message: 'Search text must be a single string.'
                    }]
                });
            }

            searchText = req.query.q.trim();

            if (!searchText || searchText.length > 100) {
                return res.status(400).json({
                    errors: [{
                        field: 'q',
                        message: 'Search text must be between 1 and 100 characters.'
                    }]
                });
            }

            // MongoDB text search
            filter.$text = {
                $search: searchText
            };
        }

        // Validate region filter
        let region;

        if (req.query.region !== undefined) {
            if (typeof req.query.region !== 'string') {
                return res.status(400).json({
                    errors: [{
                        field: 'region',
                        message: 'Region must be a single string.'
                    }]
                });
            }

            region = req.query.region.trim().toLowerCase();

            if (!allowedRegions.includes(region)) {
                return res.status(400).json({
                    errors: [{
                        field: 'region',
                        message: 'Region is not supported.'
                    }]
                });
            }

            filter.region = region;
        }

        // Validate season filter
        let season;

        if (req.query.season !== undefined) {
            if (typeof req.query.season !== 'string') {
                return res.status(400).json({
                    errors: [{
                        field: 'season',
                        message: 'Season must be a single string.'
                    }]
                });
            }

            season = req.query.season.trim().toLowerCase();

            if (!allowedSeasons.includes(season)) {
                return res.status(400).json({
                    errors: [{
                        field: 'season',
                        message: 'Season is not supported.'
                    }]
                });
            }

            // Map API season parameter to database field
            filter.bestSeason = season;
        }

        // Retrieve paginated and filtered trips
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

            query: {
                q: searchText || null,
                region: region || null,
                season: season || null
            },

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

        const [originStation, destinationStation] = await Promise.all([
            findStationById(trip.startStation),
            findStationById(trip.endStation)
        ]);

        return res.status(200).json({
            ...trip,
            originStation: originStation || null,
            destinationStation: destinationStation || null
        });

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
