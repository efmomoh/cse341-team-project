// public/js/dashboard.js
document.addEventListener('DOMContentLoaded', async () => {
    const statusEl = document.getElementById('bookings-status');
    const listEl = document.getElementById('bookings-list');

    if (!statusEl || !listEl) return;

    try {
        const response = await fetch('/api/bookings/mine', {
            headers: { Accept: 'application/json' },
            credentials: 'same-origin'
        });

        if (!response.ok) {
            throw new Error(`Request failed with status ${response.status}`);
        }

        const { bookings = [] } = await response.json();

        if (bookings.length === 0) {
            statusEl.textContent = 'You have no bookings associated with your email yet.';
            return;
        }

        statusEl.textContent = '';

        const fragment = document.createDocumentFragment();

        bookings.forEach((booking) => {
            const card = document.createElement('article');
            card.className = 'booking-card';

            const heading = document.createElement('h3');
            heading.textContent = `Booking #${booking.id}`;

            const tripEl = document.createElement('p');
            tripEl.textContent = `Trip ID: ${booking.tripId}`;

            const dayEl = document.createElement('p');
            dayEl.textContent = `Day: ${booking.selectedDay}`;

            const classEl = document.createElement('p');
            classEl.textContent = `Ticket Class: ${booking.ticketClass}`;

            const passengerNames = (booking.passengers || [])
                .map((p) => `${p.firstName} ${p.lastName}`)
                .join(', ');

            const passengersEl = document.createElement('p');
            passengersEl.textContent = `Passengers: ${passengerNames}`;

            card.append(heading, tripEl, dayEl, classEl, passengersEl);
            fragment.appendChild(card);
        });

        listEl.appendChild(fragment);
    } catch (error) {
        console.error('Failed to load bookings:', error);
        statusEl.textContent = 'Unable to load your bookings right now. Please try again later.';
    }
});