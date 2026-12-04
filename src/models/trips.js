
import Trip from './schemas/trips.js';

export async function getTripById(id) {
    return Trip.findOne({ id }).lean();
}

export async function getAllTrips() {
    return Trip.find({}).sort({ name: 1 }).lean();
}

// Get paginated and filtered trips
export const getPaginatedTrips = async ({
    filter = {}, // search and filter criteria
    page,
    limit,
    sort,
    order
}) => {
    // Calculate the number of documents to skip
    const skip = (page - 1) * limit;

    // Create sort options
    const sortOptions = { [sort]: order };

    // Retrieve trips and count matching documents
    const [trips, totalItems] = await Promise.all([
        Trip.find(filter) // retrieves trips matching the search and filters
            .sort(sortOptions) // determines the sorting field and direction
            .skip(skip) // calculates how many records to skip
            .limit(limit) // restricts the number of returned trips
            .lean(),

        Trip.countDocuments(filter) // counts all matching trips, not just the current page
    ]);

    return { trips, totalItems };
};