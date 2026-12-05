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

    if (!listEl || !templateEl) {
        return;
    }

    const TRAINS_PER_PAGE = 10;
    let currentPage = 1;
    let totalPages = 1;

    const getPageFromUrl = () => {
        const params = new URLSearchParams(window.location.search);
        const parsed = Number.parseInt(params.get('page') || '1', 10);
        return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
    };

    const syncUrlPage = (page, pushToHistory) => {
        const url = new URL(window.location.href);
        if (page > 1) {
            url.searchParams.set('page', String(page));
        } else {
            url.searchParams.delete('page');
        }
        if (pushToHistory) {
            window.history.pushState({ page }, '', url.toString());
        } else {
            window.history.replaceState({ page }, '', url.toString());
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

    const updatePaginationUI = (pagination, returnedCount) => {
        currentPage = pagination.page;
        totalPages = pagination.totalPages;

        if (summaryEl) {
            if (pagination.totalItems === 0) {
                summaryEl.textContent = 'Showing 0 trains';
            } else if (returnedCount === 0) {
                summaryEl.textContent = `No trains on page ${pagination.page} (${pagination.totalItems} total trains)`;
            } else {
                const start = (pagination.page - 1) * pagination.limit + 1;
                const end = start + returnedCount - 1;
                summaryEl.textContent = `Showing ${start}–${end} of ${pagination.totalItems} trains`;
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

    const loadTrains = async (page, { pushToHistory = false, scrollToTop = false } = {}) => {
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
                page: String(page),
                limit: String(TRAINS_PER_PAGE),
            });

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
                page,
                limit: TRAINS_PER_PAGE,
                totalItems: trains.length,
                totalPages: trains.length > 0 ? 1 : 0,
                hasNextPage: false,
                hasPrevPage: false,
            };

            renderTrains(trains);
            updatePaginationUI(pagination, trains.length);
            syncUrlPage(pagination.page, pushToHistory);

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

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (currentPage > 1) {
                const targetPage = totalPages > 0 ? Math.min(currentPage - 1, totalPages) : currentPage - 1;
                loadTrains(targetPage, { pushToHistory: true, scrollToTop: true });
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (currentPage < totalPages) {
                loadTrains(currentPage + 1, { pushToHistory: true, scrollToTop: true });
            }
        });
    }

    window.addEventListener('popstate', () => {
        loadTrains(getPageFromUrl(), { pushToHistory: false });
    });

    await loadTrains(getPageFromUrl(), { pushToHistory: false });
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