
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

// NOTE: TO BETTER IMPLEMENT THE API TESTING, THE FOLLOWING FUNCTIONS ARE PROVIDED TO CREATE, UPDATE, AND DELETE TRIPS.
// THESE FUNCTIONS ARE NOT EXPOSED THROUGH THE API AND ARE INTENDED FOR TESTING PURPOSES ONLY.

// Create a trip
export async function createTrip(tripData) {
    const trip = await Trip.create(tripData);
    return trip.toObject();
}

// Update a trip using its custom string ID
export async function updateTripById(id, updates) {
    return Trip.findOneAndUpdate(
        { id },
        { $set: updates },
        {
            // new: true, This option is deprecated in Mongoose 6, use returnDocument instead
            returnDocument: 'after', // Ues 'after' to return the updated document instead of the original
            runValidators: true
        }
    ).lean();
}

// Delete a trip using its custom string ID
export async function deleteTripById(id) {
    return Trip.findOneAndDelete({ id }).lean();
}