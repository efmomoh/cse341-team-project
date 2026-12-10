// src/controllers/trains.js
import {
  getPaginatedTrains,
  getTrainById as findTrainById,
} from '../models/trains.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

const parsePaginationParams = (query) => {
  const errors = [];
  let page = DEFAULT_PAGE;
  let limit = DEFAULT_LIMIT;

  if (query.page !== undefined && query.page !== '') {
    const rawPage = String(query.page).trim();
    const parsedPage = Number(rawPage);
    if (!/^\d+$/.test(rawPage) || !Number.isSafeInteger(parsedPage) || parsedPage < 1) {
      errors.push('page must be a positive integer.');
    } else {
      page = parsedPage;
    }
  }

  if (query.limit !== undefined && query.limit !== '') {
    const rawLimit = String(query.limit).trim();
    const parsedLimit = Number(rawLimit);
    if (
      !/^\d+$/.test(rawLimit) ||
      !Number.isSafeInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > MAX_LIMIT
    ) {
      errors.push(`limit must be an integer between 1 and ${MAX_LIMIT}.`);
    } else {
      limit = parsedLimit;
    }
  }

  return { page, limit, errors };
};

export async function getTrainById(req, res) {
  try {
    const { id } = req.params;
    const train = await findTrainById(id);

    if (!train) {
      return res.status(404).json({
        error: 'Train not found',
      });
    }

    return res.status(200).json(train);
  } catch (error) {
    console.error('Error fetching train:', error);
    return res.status(500).json({
      error: 'Failed to fetch train',
    });
  }
}

export async function getAllTrains(req, res) {
  try {
    const { page, limit, errors } = parsePaginationParams(req.query);

    if (errors.length > 0) {
      return res.status(400).json({
        error: 'Invalid query parameters',
        details: errors,
      });
    }

    const { trains, totalItems } = await getPaginatedTrains({ page, limit });
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);

    return res.status(200).json({
      trains,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1 && totalPages > 0,
      },
    });
  } catch (error) {
    console.error('Error fetching trains:', error);
    return res.status(500).json({
      error: 'Failed to fetch trains',
    });
  }
}