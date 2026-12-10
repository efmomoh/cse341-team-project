// src/controllers/trains.js
import {
  getPaginatedTrains,
  getTrainById as findTrainById,
  TRAIN_SORT_OPTIONS,
} from '../models/trains.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const MAX_SEARCH_LENGTH = 100;
const MAX_TYPE_LENGTH = 60;
const VALID_POWER_SOURCES = ['electric', 'diesel', 'steam'];
const VALID_SORT_KEYS = Object.keys(TRAIN_SORT_OPTIONS);

const parseTrainQueryParams = (query) => {
  const errors = [];
  let page = DEFAULT_PAGE;
  let limit = DEFAULT_LIMIT;
  let search = null;
  let powerSource = null;
  let type = null;
  let sort = 'name_asc';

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

  if (query.search !== undefined && query.search !== '') {
    const rawSearch = String(query.search).trim();
    if (rawSearch.length > MAX_SEARCH_LENGTH) {
      errors.push(`search must be ${MAX_SEARCH_LENGTH} characters or fewer.`);
    } else if (rawSearch.length > 0) {
      search = rawSearch;
    }
  }

  if (query.powerSource !== undefined && query.powerSource !== '') {
    const rawPower = String(query.powerSource).trim().toLowerCase();
    if (!VALID_POWER_SOURCES.includes(rawPower)) {
      errors.push(
        `powerSource must be one of: ${VALID_POWER_SOURCES.join(', ')}.`
      );
    } else {
      powerSource = rawPower;
    }
  }

  if (query.type !== undefined && query.type !== '') {
    const rawType = String(query.type).trim();
    if (
      rawType.length > MAX_TYPE_LENGTH ||
      !/^[a-zA-Z0-9\s-]+$/.test(rawType)
    ) {
      errors.push(
        `type must be ${MAX_TYPE_LENGTH} characters or fewer and contain only letters, numbers, spaces, or hyphens.`
      );
    } else {
      type = rawType;
    }
  }

  if (query.sort !== undefined && query.sort !== '') {
    const rawSort = String(query.sort).trim().toLowerCase();
    if (!VALID_SORT_KEYS.includes(rawSort)) {
      errors.push(`sort must be one of: ${VALID_SORT_KEYS.join(', ')}.`);
    } else {
      sort = rawSort;
    }
  }

  return { page, limit, search, powerSource, type, sort, errors };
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
    const { page, limit, search, powerSource, type, sort, errors } =
      parseTrainQueryParams(req.query);

    if (errors.length > 0) {
      return res.status(400).json({
        error: 'Invalid query parameters',
        details: errors,
      });
    }

    const { trains, totalItems } = await getPaginatedTrains({
      page,
      limit,
      search,
      powerSource,
      type,
      sort,
    });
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
      filters: {
        search,
        powerSource,
        type,
        sort,
      },
    });
  } catch (error) {
    console.error('Error fetching trains:', error);
    return res.status(500).json({
      error: 'Failed to fetch trains',
    });
  }
}