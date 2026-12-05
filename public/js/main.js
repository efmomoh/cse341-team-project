// const hookRegionSorter = () => {
//     const regionSelect = document.getElementById('region-filter');
//     if (regionSelect) {
//         regionSelect.addEventListener('change', () => {
//             const selectedRegion = regionSelect.value;
//             const url = new URL(window.location.href);

//             if (selectedRegion && selectedRegion !== 'all') {
//                 url.searchParams.set('region', selectedRegion);
//             } else {
//                 url.searchParams.delete('region');
//             }
            
//             window.location.href = url.toString();
//         });
//     }
// };

// const hookSeasonSorter = () => {
//     const seasonSelect = document.getElementById('season-filter');
//     if (seasonSelect) {
//         seasonSelect.addEventListener('change', () => {
//             const selectedSeason = seasonSelect.value;
//             const url = new URL(window.location.href);

//             if (selectedSeason && selectedSeason !== 'all') {
//                 url.searchParams.set('season', selectedSeason);
//             } else {
//                 url.searchParams.delete('season');
//             }
            
//             window.location.href = url.toString();
//         });
//     }
// };

const hookTrainsCatalog = async () => {
    const catalogEl = document.getElementById('trains-catalog');
    const listEl = document.getElementById('trains-list');
    const templateEl = document.getElementById('train-card-template');
    const loadingEl = document.getElementById('trains-loading');
    const emptyEl = document.getElementById('trains-empty');
    const errorEl = document.getElementById('trains-error');
    const summaryEl = document.getElementById('trains-summary');
    const paginationEl = document.getElementById('trains-pagination');
    const prevBtn = document.getElementById('trains-prev-btn');
    const nextBtn = document.getElementById('trains-next-btn');
    const pageIndicatorEl = document.getElementById('trains-page-indicator');

    const filterForm = document.getElementById('trains-filter-form');
    const searchInput = document.getElementById('trains-search');
    const powerSelect = document.getElementById('trains-power-filter');
    const typeSelect = document.getElementById('trains-type-filter');
    const sortSelect = document.getElementById('trains-sort');
    const resetBtn = document.getElementById('trains-reset-btn');

    if (!listEl || !templateEl) {
        return;
    }

    const TRAINS_PER_PAGE = 10;
    let currentState = {
        page: 1,
        search: '',
        powerSource: '',
        type: '',
        sort: 'name_asc',
    };
    let totalPages = 1;

    const getStateFromUrl = () => {
        const params = new URLSearchParams(window.location.search);
        const parsedPage = Number.parseInt(params.get('page') || '1', 10);
        return {
            page: Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1,
            search: (params.get('search') || '').trim(),
            powerSource: (params.get('powerSource') || '').trim().toLowerCase(),
            type: (params.get('type') || '').trim(),
            sort: (params.get('sort') || 'name_asc').trim().toLowerCase(),
        };
    };

    const syncControlsFromState = (state) => {
        if (searchInput) {
            searchInput.value = state.search;
        }
        if (powerSelect) {
            powerSelect.value = state.powerSource;
        }
        if (typeSelect) {
            typeSelect.value = state.type;
        }
        if (sortSelect) {
            sortSelect.value = state.sort || 'name_asc';
        }
    };

    const readControlsState = (page = 1) => ({
        page,
        search: searchInput ? searchInput.value.trim() : '',
        powerSource: powerSelect ? powerSelect.value.trim().toLowerCase() : '',
        type: typeSelect ? typeSelect.value.trim() : '',
        sort: sortSelect ? sortSelect.value.trim().toLowerCase() : 'name_asc',
    });

    const syncUrlFromState = (state, pushToHistory) => {
        const url = new URL(window.location.href);

        if (state.page > 1) {
            url.searchParams.set('page', String(state.page));
        } else {
            url.searchParams.delete('page');
        }

        if (state.search) {
            url.searchParams.set('search', state.search);
        } else {
            url.searchParams.delete('search');
        }

        if (state.powerSource) {
            url.searchParams.set('powerSource', state.powerSource);
        } else {
            url.searchParams.delete('powerSource');
        }

        if (state.type) {
            url.searchParams.set('type', state.type);
        } else {
            url.searchParams.delete('type');
        }

        if (state.sort && state.sort !== 'name_asc') {
            url.searchParams.set('sort', state.sort);
        } else {
            url.searchParams.delete('sort');
        }

        if (pushToHistory) {
            window.history.pushState(state, '', url.toString());
        } else {
            window.history.replaceState(state, '', url.toString());
        }
    };

    const renderTrains = (trains) => {
        const fragment = document.createDocumentFragment();

        trains.forEach((train) => {
            const card = templateEl.content.cloneNode(true);
            const imageEl = card.querySelector('[data-field="image"]');

            imageEl.src = train.imageUrl || '';
            imageEl.alt = train.imageAlt || `${train.name || 'Train'} train`;

            card.querySelector('[data-field="name"]').textContent = train.name || 'Unnamed Train';
            card.querySelector('[data-field="operator"]').textContent = train.operator || 'N/A';
            card.querySelector('[data-field="type"]').textContent = train.type || 'N/A';
            card.querySelector('[data-field="speed"]').textContent =
                train.maxSpeedKmh !== undefined ? `${train.maxSpeedKmh} km/h` : 'N/A';
            card.querySelector('[data-field="seats"]').textContent =
                train.capacity !== undefined ? `${train.capacity} seats` : 'N/A';
            card.querySelector('[data-field="power"]').textContent = train.powerSource || 'N/A';
            card.querySelector('[data-field="description"]').textContent = train.description || '';
            card.querySelector('[data-field="best-for"]').textContent = train.bestFor || 'Scenic travel';

            fragment.appendChild(card);
        });

        listEl.replaceChildren(fragment);
    };

    const updatePaginationUI = (pagination, filters, returnedCount) => {
        currentState = {
            page: pagination.page,
            search: filters?.search || '',
            powerSource: filters?.powerSource || '',
            type: filters?.type || '',
            sort: filters?.sort || 'name_asc',
        };
        totalPages = pagination.totalPages;

        const hasActiveFilters = Boolean(
            currentState.search || currentState.powerSource || currentState.type
        );

        if (summaryEl) {
            if (pagination.totalItems === 0) {
                summaryEl.textContent = hasActiveFilters
                    ? 'Showing 0 matching trains'
                    : 'Showing 0 trains';
            } else if (returnedCount === 0) {
                summaryEl.textContent = `No trains on page ${pagination.page} (${pagination.totalItems} total)`;
            } else {
                const start = (pagination.page - 1) * pagination.limit + 1;
                const end = start + returnedCount - 1;
                const label = hasActiveFilters ? 'matching trains' : 'trains';
                summaryEl.textContent = `Showing ${start}–${end} of ${pagination.totalItems} ${label}`;
            }
        }

        if (paginationEl && pageIndicatorEl && prevBtn && nextBtn) {
            const displayTotalPages = Math.max(pagination.totalPages, 1);
            pageIndicatorEl.textContent = `Page ${pagination.page} of ${displayTotalPages}`;
            prevBtn.disabled = !pagination.hasPrevPage;
            nextBtn.disabled = !pagination.hasNextPage;
            paginationEl.hidden = pagination.totalItems === 0;
        }
    };

    const loadTrains = async (state, { pushToHistory = false, scrollToTop = false } = {}) => {
        if (loadingEl) {
            loadingEl.hidden = false;
        }
        if (errorEl) {
            errorEl.hidden = true;
            errorEl.textContent = '';
        }
        if (emptyEl) {
            emptyEl.hidden = true;
        }

        try {
            const params = new URLSearchParams({
                page: String(state.page),
                limit: String(TRAINS_PER_PAGE),
            });

            if (state.search) {
                params.set('search', state.search);
            }
            if (state.powerSource) {
                params.set('powerSource', state.powerSource);
            }
            if (state.type) {
                params.set('type', state.type);
            }
            if (state.sort) {
                params.set('sort', state.sort);
            }

            const response = await fetch(`/api/trains?${params.toString()}`);
            let payload = {};
            try {
                payload = await response.json();
            } catch {
                payload = {};
            }

            if (!response.ok) {
                const detail = Array.isArray(payload.details) ? payload.details.join(' ') : '';
                throw new Error(detail || payload.error || `Failed to load trains (${response.status})`);
            }

            const trains = Array.isArray(payload.trains) ? payload.trains : [];
            const pagination = payload.pagination || {
                page: state.page,
                limit: TRAINS_PER_PAGE,
                totalItems: trains.length,
                totalPages: trains.length > 0 ? 1 : 0,
                hasNextPage: false,
                hasPrevPage: false,
            };
            const filters = payload.filters || {
                search: state.search || null,
                powerSource: state.powerSource || null,
                type: state.type || null,
                sort: state.sort || 'name_asc',
            };

            renderTrains(trains);
            updatePaginationUI(pagination, filters, trains.length);
            syncControlsFromState(currentState);
            syncUrlFromState(currentState, pushToHistory);

            if (emptyEl) {
                emptyEl.hidden = trains.length > 0;
            }

            if (scrollToTop && catalogEl) {
                catalogEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        } catch (err) {
            listEl.replaceChildren();
            if (paginationEl) {
                paginationEl.hidden = true;
            }
            if (errorEl) {
                errorEl.hidden = false;
                errorEl.textContent = err.message || 'Unable to load trains right now. Please try again in a moment.';
            }
        } finally {
            if (loadingEl) {
                loadingEl.hidden = true;
            }
        }
    };

    if (filterForm) {
        filterForm.addEventListener('submit', (event) => {
            event.preventDefault();
            loadTrains(readControlsState(1), { pushToHistory: true });
        });
    }

    [powerSelect, typeSelect, sortSelect].forEach((selectEl) => {
        if (selectEl) {
            selectEl.addEventListener('change', () => {
                loadTrains(readControlsState(1), { pushToHistory: true });
            });
        }
    });

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            const defaultState = {
                page: 1,
                search: '',
                powerSource: '',
                type: '',
                sort: 'name_asc',
            };
            syncControlsFromState(defaultState);
            loadTrains(defaultState, { pushToHistory: true });
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (currentState.page > 1) {
                const targetPage = totalPages > 0
                    ? Math.min(currentState.page - 1, totalPages)
                    : currentState.page - 1;
                loadTrains({ ...currentState, page: targetPage }, { pushToHistory: true, scrollToTop: true });
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (currentState.page < totalPages) {
                loadTrains({ ...currentState, page: currentState.page + 1 }, { pushToHistory: true, scrollToTop: true });
            }
        });
    }

    window.addEventListener('popstate', () => {
        const urlState = getStateFromUrl();
        syncControlsFromState(urlState);
        loadTrains(urlState, { pushToHistory: false });
    });

    const initialState = getStateFromUrl();
    syncControlsFromState(initialState);
    await loadTrains(initialState, { pushToHistory: false });
};

const hookBookingsAdmin = async () => {
    const listEl = document.getElementById('bookings-list');
    const templateEl = document.getElementById('booking-card-template');
    const loadingEl = document.getElementById('bookings-loading');
    const emptyEl = document.getElementById('bookings-empty');
    const errorEl = document.getElementById('bookings-error');

    if (!listEl || !templateEl) {
        return;
    }

    try {
        const response = await fetch('/api/bookings');
        if (!response.ok) {
            throw new Error(`Failed to load bookings (${response.status})`);
        }

        const payload = await response.json();
        const bookings = Array.isArray(payload) ? payload : payload.bookings || [];

        if (loadingEl) {
            loadingEl.hidden = true;
        }

        if (bookings.length === 0) {
            if (emptyEl) {
                emptyEl.hidden = false;
            }
            return;
        }

        const fragment = document.createDocumentFragment();

        bookings.forEach((booking) => {
            const card = templateEl.content.cloneNode(true);
            const passengers = Array.isArray(booking.passengers) ? booking.passengers : [];

            card.querySelector('[data-field="id"]').textContent = booking.id;
            card.querySelector('[data-field="tripId"]').textContent = booking.tripId;
            card.querySelector('[data-field="scheduleId"]').textContent = `#${booking.scheduleId}`;
            card.querySelector('[data-field="ticketClass"]').textContent = booking.ticketClass;
            card.querySelector('[data-field="selectedDay"]').textContent = booking.selectedDay;
            card.querySelector('[data-field="passengerCount"]').textContent = passengers.length;

            const formattedDate = booking.createdAt
                ? new Date(booking.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                })
                : 'N/A';
            card.querySelector('[data-field="createdAt"]').textContent = formattedDate;

            const passengerListEl = card.querySelector('[data-field="passengers"]');
            passengers.forEach((passenger) => {
                const li = document.createElement('li');
                li.textContent = `${passenger.firstName} ${passenger.lastName} — ${passenger.email} (${passenger.phone})`;
                passengerListEl.appendChild(li);
            });

            const linkEl = card.querySelector('[data-field="confirmationLink"]');
            linkEl.href = `/trips/confirmation/${encodeURIComponent(booking.id)}`;

            fragment.appendChild(card);
        });

        listEl.replaceChildren(fragment);
    } catch (error) {
        if (loadingEl) {
            loadingEl.hidden = true;
        }
        if (errorEl) {
            errorEl.hidden = false;
            errorEl.textContent = 'Unable to load bookings right now. Please try again in a moment.';
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    // hookRegionSorter();
    // hookSeasonSorter();
    hookTrainsCatalog();
    hookBookingsAdmin();
});