// src/models/trains.js
import Train from './schemas/trains.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const TRAIN_SORT_OPTIONS = {
  name_asc: { name: 1, id: 1 },
  name_desc: { name: -1, id: 1 },
  speed_desc: { maxSpeedKmh: -1, name: 1, id: 1 },
  speed_asc: { maxSpeedKmh: 1, name: 1, id: 1 },
  capacity_desc: { capacity: -1, name: 1, id: 1 },
  capacity_asc: { capacity: 1, name: 1, id: 1 },
};

export async function getTrainById(id) {
  return Train.findOne({ id }).lean();
}

export async function getAllTrains() {
  return Train.find({}).sort({ name: 1, id: 1 }).lean();
}

export async function getPaginatedTrains({
  page = 1,
  limit = 10,
  search = null,
  powerSource = null,
  type = null,
  sort = 'name_asc',
} = {}) {
  const skip = (page - 1) * limit;
  const queryFilter = {};

  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), 'i');
    queryFilter.$or = [
      { name: searchRegex },
      { operator: searchRegex },
      { description: searchRegex },
      { bestFor: searchRegex },
      { type: searchRegex },
    ];
  }

  if (powerSource) {
    queryFilter.powerSource = new RegExp(`^${escapeRegex(powerSource)}$`, 'i');
  }

  if (type) {
    queryFilter.type = new RegExp(`^${escapeRegex(type)}$`, 'i');
  }

const sortOrder = Object.hasOwn(TRAIN_SORT_OPTIONS, sort)
    ? TRAIN_SORT_OPTIONS[sort]
    : TRAIN_SORT_OPTIONS.name_asc;

  const [trains, totalItems] = await Promise.all([
    Train.find(queryFilter)
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .lean(),
    Train.countDocuments(queryFilter),
  ]);

  return { trains, totalItems };
}