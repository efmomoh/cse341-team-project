// src/models/trains.js
import Train from './schemas/trains.js';

export async function getTrainById(id) {
  return Train.findOne({ id }).lean();
}

export async function getAllTrains() {
  return Train.find({}).sort({ name: 1, id: 1 }).lean();
}

export async function getPaginatedTrains({ page = 1, limit = 10 } = {}) {
  const skip = (page - 1) * limit;

  const [trains, totalItems] = await Promise.all([
    Train.find({})
      .sort({ name: 1, id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Train.countDocuments({}),
  ]);

  return { trains, totalItems };
}