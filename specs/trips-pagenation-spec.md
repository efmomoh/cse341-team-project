# Kizuna Rail Week 05 Spec - Version 1

## Feature Set 1: Trip List Pagination, Searching, and Filtering

### Goal

Update the existing Kizuna Rail Trips API to support server-side pagination, sorting, keyword searching, and filtering.

The existing `/trips` page should continue using client-side JavaScript and the Fetch API to retrieve trip information from `/api/trips`.

The API should allow clients to:
- Request trips in smaller result sets using pagination.
- Sort trips using supported fields.
- Search trip names and descriptions using a keyword.
- Filter trips by region.
- Filter trips by best travel season.
- Receive pagination and query metadata.

The implementation must follow the existing MVC architecture and document the updated API endpoint in Swagger.

### Data Model

Trip documents will continue to be stored in the existing MongoDB `trips` collection.

The existing Trip schema will remain unchanged, except for adding a text index to support keyword searching.

Existing Trip fields:
- `id`: string, required, unique, custom string ID.
- `name`: string, required.
- `description`: string, required.
- `region`: string, required.
- `startStation`: string, required.
- `endStation`: string, required.
- `duration`: string, required.
- `distance`: number, required.
- `highlights`: array of strings.
- `bestSeason`: string, required.
- `operatingMonths`: array of numbers.
- `imageUrl`: string.
- `createdAt`: timestamp.
- `updatedAt`: timestamp.

Supported regions:
- `central`
- `northern`
- `kansai`
- `hokkaido`

Supported seasons:
- `spring`
- `summer`
- `autumn`
- `winter`

Preserve existing trip IDs, station references, and Mongoose timestamps.

### API Query Parameters

The existing `GET /api/trips` endpoint will support these query parameters:

| Parameter | Purpose | Default |
|---|---|---|
| `page` | Requested page number | `1` |
| `limit` | Maximum trips per page | `10` |
| `q` | Search trip names and descriptions | Not applied |
| `region` | Filter trips by region | Not applied |
| `season` | Filter by best travel season | Not applied |
| `sort` | Field used to sort results | `name` |
| `order` | Sorting direction | `asc` |

Maximum limit: `50` trips per request.

Supported sort fields:
- `name`
- `region`
- `bestSeason`
- `createdAt`

Supported sort orders:
- `asc`: ascending.
- `desc`: descending.

### Pagination and Sorting

Pagination must be handled on the server using Mongoose `skip()` and `limit()`.

The API must:
- Return only the requested number of trips.
- Use page `1` and limit `10` when these parameters are not provided.
- Reject invalid page and limit values with status `400`.
- Enforce the maximum limit of `50`.
- Validate sort fields using an allowlist.
- Reject unsupported sort fields or sort orders with status `400`.
- Count the total matching trips for pagination metadata.

### Search Behavior

The `q` parameter must search the following fields:
- `name`
- `description`

Use MongoDB text search with `$text` and `$search`.

Add a text index to the Trip schema for `name` and `description`.

Search rules:
- Trim leading and trailing whitespace.
- Require a non-empty search term when `q` is provided.
- Limit search text to 100 characters.
- Return status `400` for invalid search input.
- Do not pass raw `req.query` directly to Mongoose.

### Filtering Behavior

#### Region Filter

Use the `region` parameter.

Example:

`GET /api/trips?region=central`

Return only trips where `region` matches the supplied value.

Reject unsupported regions with status `400`.

#### Season Filter

Use the `season` parameter.

Example:

`GET /api/trips?season=autumn`

Return only trips where `bestSeason` matches the supplied value.

Reject unsupported seasons with status `400`.

### Combined Search, Filtering, and Pagination

Searching, filtering, sorting, and pagination must work together.

Example:

`GET /api/trips?q=alpine&region=central&season=autumn&page=1&limit=10&sort=name&order=asc`

The API should return only trips matching all supplied search and filter conditions.

The matching document count must be used to calculate pagination metadata.

### Response Format

A successful response must include:
- `data`: returned trip records.
- `pagination`: metadata describing the result set.
- `query`: applied search and filter parameters when searching or filtering is used.

Example:

```json
{
  "data": [
    {
      "id": "alpine-panorama",
      "name": "Alpine Panorama Express",
      "description": "Journey through the Japanese Alps.",
      "region": "central",
      "bestSeason": "autumn"
    }
  ],
  "query": {
    "q": "alpine",
    "region": "central",
    "season": "autumn"
  },
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 1,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

Pagination metadata must include:
- `page`
- `limit`
- `totalItems`
- `totalPages`
- `hasNextPage`
- `hasPreviousPage`

### No Matching Results

A valid search or filter that finds no matching trips must return status `200` with an empty `data` array.

Do not return `404` when a valid list search produces no results.

### Routes

#### GET /api/trips

Purpose: Return trips using pagination, sorting, searching, and filtering.

Success:
- Status code: `200`
- Response body: an object containing `data` and `pagination`, with `query` when search or filters are applied.

Errors:
- `400` if pagination parameters are invalid.
- `400` if sorting parameters are invalid.
- `400` if search input is invalid.
- `400` if region or season is unsupported.
- `500` if an unexpected server or database error occurs.

#### GET /api/trips/:id

Purpose: Return one trip by its custom string ID.

The existing route and behavior must remain unchanged.

Success:
- Status code: `200`
- Response body: the matching trip object.

Errors:
- `404` if no trip exists with that ID.
- `500` if an unexpected server or database error occurs.

### MVC Implementation

Keep database operations inside the model.

Expected files:

- `src/models/schemas/trips.js`: Add the text index for `name` and `description`.
- `src/models/trips.js`: Add or extend `getPaginatedTrips()` to apply filters, sorting, pagination, and matching record counts.
- `src/controllers/trips.js`: Validate query parameters and return the API response.
- `src/routes/api-routes.js`: Document the updated endpoint in Swagger.
- `src/views/trips/list.ejs`: Add pagination and search controls.
- `public/js/trips.js`: Fetch and display paginated, searched, and filtered results.

### Swagger Documentation

Update the Swagger documentation for `GET /api/trips`.

Document all supported query parameters, defaults, allowed values, successful response structure, and possible error responses.

### Deployment Expectations

The updated Trips API and `/trips` page must work locally and in the deployed Render application.

The deployed Swagger page at `/api-docs` must allow someone to test pagination, sorting, searching, and filtering.

### Testing Expectations

Test:
- Pagination and sorting.
- Keyword searching.
- Region and season filtering.
- Combined search, filtering, sorting, and pagination.
- Invalid query parameters.
- Empty search results.
- Pagination metadata.
- Existing trip details functionality.

Run ESLint and verify the deployed application.

### Implementation Order

1. Complete PR 1: Server-Side Pagination and Sorting.
2. Merge PR 1 according to the team's workflow.
3. Complete PR 2: Keyword Search and Region/Season Filtering.
4. Verify that searching and filtering continue to work with pagination and sorting.