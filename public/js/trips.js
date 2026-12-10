
const hookTripsCatalog = () => {
    const listEl = document.getElementById("trips-list");
    const templateEl = document.getElementById("trip-card-template");

    const loadingEl = document.getElementById("trips-loading");
    const errorEl = document.getElementById("trips-error");
    const emptyEl = document.getElementById("trips-empty");

    const previousButton = document.getElementById("trips-previous");
    const nextButton = document.getElementById("trips-next");
    const pageInfo = document.getElementById("trips-page-info");

    const searchForm = document.getElementById("trip-search-form");
    const searchInput = document.getElementById("trip-search");
    const regionFilter = document.getElementById("region-filter");
    const seasonFilter = document.getElementById("season-filter");
    const clearButton = document.getElementById("clear-trip-filters");

    if (!listEl || !templateEl) {
        return;
    }

    // Pagination variables
    const pageSize = 10;

    let currentPage = 1;
    let totalPages = 0;
    let isLoading = false;

    // Render trips
    const renderTrips = (trips) => {
        const fragment = document.createDocumentFragment();

        trips.forEach(trip => {
            const card = templateEl.content.cloneNode(true);

            card.querySelector('[data-field="name"]').textContent = trip.name || "";

            card.querySelector('[data-field="region"]').textContent = trip.region || "";

            card.querySelector('[data-field="startStation"]').textContent = trip.startStation || "";

            card.querySelector('[data-field="endStation"]').textContent = trip.endStation || "";

            card.querySelector('[data-field="duration"]').textContent = trip.duration || "";

            card.querySelector('[data-field="distance"]').textContent = trip.distance ?? "";

            card.querySelector('[data-field="description"]').textContent = trip.description || "";

            // Best travel season
            const seasonEl = card.querySelector('[data-field="bestSeason"]');

            const season = trip.bestSeason || "";

            seasonEl.textContent = season ? `Best in ${season}` : "Season unavailable";

            if (season) {
                seasonEl.classList.add(`season-${season.toLowerCase()}`);
            }

            // Trip highlights
            const highlightsEl = card.querySelector('[data-field="highlights"]');

            (trip.highlights || []).forEach(highlight => {
                const tag = document.createElement("span");

                tag.className = "highlight-tag";
                tag.textContent = highlight;

                highlightsEl.appendChild(tag);
            });

            // Trip details link
            const detailsLink = card.querySelector('[data-field="details-link"]');

            detailsLink.href = `/trips/${encodeURIComponent(trip.id)}`;

            fragment.appendChild(card);
        });

        listEl.replaceChildren(fragment);

        if (emptyEl) {
            emptyEl.hidden = trips.length > 0;
        }
    };

    // Update pagination controls
    const updatePagination = () => {
        if (pageInfo) {
            pageInfo.textContent = totalPages === 0 ? "No trips available" : `Page ${currentPage} of ${totalPages}`;
        }

        if (previousButton) {
            previousButton.disabled = isLoading || currentPage <= 1;
        }

        if (nextButton) {
            nextButton.disabled = isLoading || currentPage >= totalPages;
        }
    };

    // Fetch trips from the API
    const loadTrips = async () => {
        const previousPage = currentPage;

        isLoading = true;

        if (loadingEl) {
            loadingEl.hidden = false;
        }

        if (errorEl) {
            errorEl.hidden = true;
            errorEl.textContent = "";
        }

        updatePagination();

        // Build API query parameters
        const params = new URLSearchParams({
            page: String(currentPage),
            limit: String(pageSize),
            sort: "name",
            order: "asc"
        });

        // Add keyword search
        const searchText = searchInput?.value.trim();

        if (searchText) {
            params.set("q", searchText);
        }

        // Add region filter
        const region = regionFilter?.value;

        if (region) {
            params.set("region", region);
        }

        // Add season filter
        const season = seasonFilter?.value;

        if (season) {
            params.set("season", season);
        }

        try {
            // Fetch trips from the API with the constructed query parameters
            const response = await fetch(`/api/trips?${params.toString()}`);

            if (!response.ok) {
                throw new Error(`Failed to load trips: ${response.status}`);
            }

            // Parse the JSON response and validate its structure
            const result = await response.json();

            if (!Array.isArray(result.data) || !result.pagination
            ) {
                throw new Error("Invalid trips response.");
            }

            currentPage = result.pagination.page;
            totalPages = result.pagination.totalPages;

            renderTrips(result.data);

        } catch (error) {
            console.error("Error loading trips:", error);

            currentPage = previousPage;

            if (errorEl) {
                errorEl.hidden = false;
                errorEl.textContent = "Unable to load trips. Please try again later.";
            }

            if (emptyEl) {
                emptyEl.hidden = true;
            }

            listEl.replaceChildren();

        } finally {
            isLoading = false;

            if (loadingEl) {
                loadingEl.hidden = true;
            }

            updatePagination();
        }
    };

    // Search form submission
    searchForm?.addEventListener("submit", event => {
        event.preventDefault();

        currentPage = 1;
        loadTrips();
    });

    // Apply region filter
    regionFilter?.addEventListener("change", () => {
        currentPage = 1;
        loadTrips();
    });

    // Apply season filter
    seasonFilter?.addEventListener("change", () => {
        currentPage = 1;
        loadTrips();
    });

    // Clear all filters
    clearButton?.addEventListener("click", () => {
        currentPage = 1;

        if (searchInput) {
            searchInput.value = "";
        }

        if (regionFilter) {
            regionFilter.value = "";
        }

        if (seasonFilter) {
            seasonFilter.value = "";
        }

        loadTrips();
    });

    // Previous page
    previousButton?.addEventListener("click", () => {
        if (!isLoading && currentPage > 1) {
            currentPage -= 1;
            loadTrips();
        }
    });

    // Next page
    nextButton?.addEventListener("click", () => {
        if (!isLoading && currentPage < totalPages) {
            currentPage += 1;
            loadTrips();
        }
    });

    // Load the first page
    loadTrips();
};

// Initialize trips catalog
document.addEventListener("DOMContentLoaded", hookTripsCatalog);
