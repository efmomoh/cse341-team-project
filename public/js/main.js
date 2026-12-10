const parseJsonSafely = async (response) => {
    try {
        return await response.json();
    } catch {
        return {};
    }
};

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
            const payload = await parseJsonSafely(response);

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
            if (summaryEl) {
                summaryEl.textContent = '';
            }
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
    if (!listEl || !templateEl) {
        return;
    }

    const loadingEl = document.getElementById('bookings-loading');
    const emptyEl = document.getElementById('bookings-empty');
    const errorEl = document.getElementById('bookings-error');
    const feedbackEl = document.getElementById('bookings-feedback');

    const editPanel = document.getElementById('booking-edit-panel');
    const editForm = document.getElementById('booking-edit-form');
    const editIdInput = document.getElementById('edit-booking-id');
    const editIdLabel = document.getElementById('edit-booking-id-label');
    const editTicketClass = document.getElementById('edit-ticket-class');
    const editSelectedDay = document.getElementById('edit-selected-day');
    const editPassengersContainer = document.getElementById('edit-passengers-container');
    const editPassengerTemplate = document.getElementById('edit-passenger-row-template');
    const editAddPassengerBtn = document.getElementById('edit-add-passenger');
    const editCancelBtn = document.getElementById('edit-booking-cancel');
    const editErrorEl = document.getElementById('edit-booking-error');

    const monthEl = document.querySelector('#month');
    const yearEl = document.querySelector('#year');
    const ticketEl = document.querySelector('#ticketclass');
    const filter = document.querySelector('#filter');
    const clearFilter = document.querySelector('#clear-filter');
    const paginationInfoEl = document.querySelector('.pagination-info');
    let userPageNumber = 0;
    let totalPageNumber = 1;
    let currentBookings = [];

    const getTotalPageNumber = (response) => response.pagination.totalPages;
    const updatePaginationInfo = (currentPage, totalPage, element) => {
        if (element) {
            element.textContent = `page ${currentPage} of ${totalPage}`;
        }
    };

    const showFeedback = (message) => {
        if (!feedbackEl) {
            return;
        }
        feedbackEl.textContent = message;
        feedbackEl.hidden = !message;
    };

    const showError = (message) => {
        if (!errorEl) {
            return;
        }
        errorEl.textContent = message;
        errorEl.hidden = !message;
    };

    const showEditError = (message) => {
        if (!editErrorEl) {
            return;
        }
        editErrorEl.textContent = message;
        editErrorEl.hidden = !message;
    };

    const addPassengerRow = (passenger = {}) => {
        if (!editPassengersContainer || !editPassengerTemplate) {
            return;
        }
        if (editPassengersContainer.children.length >= 8) {
            showEditError('A booking can have at most 8 passengers.');
            return;
        }

        const rowFragment = editPassengerTemplate.content.cloneNode(true);
        rowFragment.querySelector('[data-passenger-field="firstName"]').value = passenger.firstName || '';
        rowFragment.querySelector('[data-passenger-field="lastName"]').value = passenger.lastName || '';
        rowFragment.querySelector('[data-passenger-field="email"]').value = passenger.email || '';
        rowFragment.querySelector('[data-passenger-field="phone"]').value = passenger.phone || '';

        const removeBtn = rowFragment.querySelector('[data-action="remove-passenger"]');
        removeBtn.addEventListener('click', (event) => {
            if (editPassengersContainer.children.length <= 1) {
                showEditError('A booking must include at least 1 passenger.');
                return;
            }
            event.currentTarget.closest('.edit-passenger-row')?.remove();
            showEditError('');
        });

        editPassengersContainer.appendChild(rowFragment);
    };

    const closeEditPanel = () => {
        if (!editPanel) {
            return;
        }
        editPanel.hidden = true;
        showEditError('');
    };

    const openEditPanel = (booking) => {
        if (!editPanel || !editForm) {
            return;
        }

        editIdInput.value = booking.id;
        editIdLabel.textContent = booking.id;
        editTicketClass.value = booking.ticketClass || '';
        editSelectedDay.value = String(booking.selectedDay || 'monday').toLowerCase();

        editPassengersContainer.replaceChildren();
        const passengers = Array.isArray(booking.passengers) && booking.passengers.length > 0
            ? booking.passengers
            : [{}];
        passengers.forEach((passenger) => addPassengerRow(passenger));

        showEditError('');
        editPanel.hidden = false;
        editPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    const renderBookings = (bookings) => {
        listEl.replaceChildren();

        if (!Array.isArray(bookings) || bookings.length === 0) {
            if (emptyEl) {
                emptyEl.hidden = false;
            }
            return;
        }

        if (emptyEl) {
            emptyEl.hidden = true;
        }

        const fragment = document.createDocumentFragment();

        bookings.forEach((booking) => {
            const card = templateEl.content.cloneNode(true);
            const passengers = Array.isArray(booking.passengers) ? booking.passengers : [];

            card.querySelector('[data-field="id"]').textContent = booking.id || 'N/A';
            card.querySelector('[data-field="tripId"]').textContent = booking.tripId || 'N/A';
            card.querySelector('[data-field="scheduleId"]').textContent = `#${booking.scheduleId}`;
            card.querySelector('[data-field="ticketClass"]').textContent = booking.ticketClass || 'N/A';
            card.querySelector('[data-field="selectedDay"]').textContent = booking.selectedDay || 'N/A';
            card.querySelector('[data-field="passengerCount"]').textContent = String(passengers.length);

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

            const editBtn = card.querySelector('[data-action="edit"]');
            if (editBtn) {
                editBtn.addEventListener('click', () => {
                    showFeedback('');
                    openEditPanel(booking);
                });
            }

            const deleteBtn = card.querySelector('[data-action="delete"]');
            if (deleteBtn) {
                deleteBtn.addEventListener('click', async () => {
                    if (deleteBtn.dataset.confirming !== 'true') {
                        deleteBtn.dataset.confirming = 'true';
                        deleteBtn.textContent = 'Confirm Delete?';
                        return;
                    }

                    deleteBtn.disabled = true;
                    deleteBtn.textContent = 'Deleting...';
                    showError('');
                    showFeedback('');

                    try {
                        const response = await fetch(`/api/bookings/${encodeURIComponent(booking.id)}`, {
                            method: 'DELETE'
                        });

                        if (response.status === 401) {
                            window.location.href = '/login';
                            return;
                        }

                        const payload = await parseJsonSafely(response);
                        if (!response.ok) {
                            throw new Error(payload.error || payload.message || 'Unable to delete booking.');
                        }

                        if (editIdInput && editIdInput.value === booking.id) {
                            closeEditPanel();
                        }

                        currentBookings = currentBookings.filter((item) => item.id !== booking.id);
                        renderBookings(currentBookings);
                        showFeedback(`Booking ${booking.id} was deleted.`);
                    } catch (err) {
                        deleteBtn.disabled = false;
                        deleteBtn.dataset.confirming = 'false';
                        deleteBtn.textContent = 'Delete';
                        showError(err.message || 'Unable to delete booking.');
                    }
                });
            }

            fragment.appendChild(card);
        });

        listEl.appendChild(fragment);
    };

    const loadBookings = async (page, queryString) => {
        if (loadingEl) {
            loadingEl.hidden = false;
        }
        showError('');

        try {
            const url = queryString
                ? `/api/bookings?page=${page}&limit=10&${queryString}`
                : `/api/bookings?page=${page}&limit=10`;
            const response = await fetch(url);
            if (response.status === 401) {
                window.location.href = '/login';
                return null;
            }

            if (!response.ok) {
                const payload = await parseJsonSafely(response);
                throw new Error(payload.error || payload.message || `Failed to load bookings (${response.status})`);
            }

            const payload = await response.json();
            currentBookings = Array.isArray(payload) ? payload : payload.bookings || [];

            renderBookings(currentBookings);
            return payload;
        } catch (err) {
            showError(err.message || 'Unable to load bookings right now. Please try again in a moment.');
            return null;
        } finally {
            if (loadingEl) {
                loadingEl.hidden = true;
            }
        }
    };

    const navigateToPage = async (targetPage, querystring) => {
        const response = querystring
            ? await loadBookings(targetPage, querystring)
            : await loadBookings(targetPage);

        if (response && !response.errors && response.pagination) {
            totalPageNumber = getTotalPageNumber(response);
            userPageNumber = targetPage;
            updatePaginationInfo(userPageNumber, totalPageNumber, paginationInfoEl);
        }
    };

    const extractQueryParams = (mEl, yEl, tEl) => {
        const queryParams = {};

        if (tEl && tEl.value !== '') {
            queryParams.ticketClass = tEl.value;
        }

        const year = yEl ? yEl.value.trim() : '';
        const monthInput = mEl ? mEl.value : '';
        const month = monthInput ? Number(monthInput.split('-')[1]) : null;

        if ((year && !month) || (month && !year)) {
            const notify = document.querySelector('#query-notify');
            if (notify) {
                notify.textContent = !year ? 'Enter a year' : 'Select a month to proceed';
                setTimeout(() => {
                    notify.textContent = '';
                }, 5000);
            }
            return null;
        }

        if (year && month) {
            queryParams.year = Number(year);
            queryParams.month = month;
        }

        return queryParams;
    };

    if (filter) {
        filter.addEventListener('click', async () => {
            const queryObject = extractQueryParams(monthEl, yearEl, ticketEl);
            if (!queryObject) {
                return;
            }
            const queryString = new URLSearchParams(queryObject).toString();
            await navigateToPage(userPageNumber || 1, queryString);
        });
    }

    if (clearFilter) {
        clearFilter.addEventListener('click', async () => {
            if (monthEl) {
                monthEl.value = '';
            }
            if (yearEl) {
                yearEl.value = '';
            }
            if (ticketEl) {
                ticketEl.value = '';
            }
            await navigateToPage(userPageNumber || 1);
            clearFilter.disabled = true;
        });
    }

    if (editAddPassengerBtn) {
        editAddPassengerBtn.addEventListener('click', () => {
            showEditError('');
            addPassengerRow();
        });
    }

    if (editCancelBtn) {
        editCancelBtn.addEventListener('click', closeEditPanel);
    }

    if (editForm) {
        editForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            showEditError('');
            showError('');
            showFeedback('');

            const bookingId = editIdInput.value;
            const rows = Array.from(editPassengersContainer.querySelectorAll('.edit-passenger-row'));
            const passengers = rows.map((row) => ({
                firstName: row.querySelector('[data-passenger-field="firstName"]').value.trim(),
                lastName: row.querySelector('[data-passenger-field="lastName"]').value.trim(),
                email: row.querySelector('[data-passenger-field="email"]').value.trim(),
                phone: row.querySelector('[data-passenger-field="phone"]').value.trim()
            }));

            try {
                const response = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        ticketClass: editTicketClass.value.trim(),
                        selectedDay: editSelectedDay.value,
                        passengers
                    })
                });

                if (response.status === 401) {
                    window.location.href = '/login';
                    return;
                }

                const payload = await parseJsonSafely(response);
                if (!response.ok) {
                    throw new Error(payload.error || payload.message || 'Unable to update booking.');
                }

                closeEditPanel();
                await navigateToPage(userPageNumber || 1);
                showFeedback(`Booking ${bookingId} was updated.`);
            } catch (err) {
                showEditError(err.message || 'Unable to save booking changes.');
            }
        });
    }

    const getTicketClass = async () => {
        try {
            const response = await fetch('/api/ticketclass');
            if (!response.ok) {
                return 'Unable to load data, try again later';
            }
            return await response.json();
        } catch (error) {
            console.log('An error occured while fetching ticket class', error);
            return 'An error occured';
        }
    };

    const renderTickets = async () => {
        const ticket = await getTicketClass();
        if (ticket && ticket.ticketClass && ticketEl) {
            ticket.ticketClass.forEach((t) => {
                const option = document.createElement('option');
                option.value = t.class;
                option.textContent = t.class;
                ticketEl.appendChild(option);
            });
        }
    };

    await navigateToPage(userPageNumber + 1);
    await renderTickets();

    const paginationControls = document.querySelector('.pagination-controls');
    if (paginationControls) {
        paginationControls.addEventListener('click', async (event) => {
            const clickedElement = event.target;
            const userAction = clickedElement.closest('[data-action]');

            if (!userAction) {
                return;
            }

            const action = userAction.dataset.action;

            if (action === 'previous') {
                if (userPageNumber > 1) {
                    await navigateToPage(userPageNumber - 1);
                }
            } else if (action === 'next') {
                if (userPageNumber < totalPageNumber) {
                    await navigateToPage(userPageNumber + 1);
                }
            }
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    hookTrainsCatalog();
    hookBookingsAdmin();
});