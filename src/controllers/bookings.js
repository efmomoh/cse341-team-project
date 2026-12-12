// src/controllers/bookings.js
import { getDb } from '../db/connect.js';
import { generateConfirmationCode } from '../includes/helpers.js';
import {
  createBooking,
  deleteBookingById as removeBookingById,
  getAllBookings as findAllBookings,
  getBookingById as findBookingById,
  getBookingsByPassengerEmail as findBookingsByPassengerEmail,
  updateBookingById as modifyBookingById,
  getPaginatedBookings
} from '../models/bookings.js';
import { getAllTicketClasses } from '../models/ticket-class.js';

const VALID_DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const isAdminUser = (user) => user?.role === 'admin';

const normalizeEmail = (email) => {
  const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const emailPattern = new RegExp(`^${escapeRegex(email)}$`, 'i');
  return emailPattern;
}

const isPassengerOnBooking = (user, booking) => {
  const userEmail = String(user?.email || '').trim().toLowerCase();
  if (!userEmail || !Array.isArray(booking?.passengers)) {
    return false;
  }

  return booking.passengers.some(
    (passenger) => String(passenger?.email || '').trim().toLowerCase() === userEmail
  );
};

const canManageBooking = (user, booking) => {
  return isAdminUser(user) || isPassengerOnBooking(user, booking);
};

// I REMOVED THIS commented-out sanitizeBookingUpdatePayload function since it is already defined below.

// const sanitizeBookingUpdatePayload = (body) => {
//   if (!body || typeof body !== 'object') {
//     return { error: 'Request body is required.' };
//   }

//   const updates = {};

//   if (body.ticketClass !== undefined) {
//     const ticketClass = String(body.ticketClass).trim();
//     if (!ticketClass) {
//       return { error: 'Ticket class cannot be empty.' };
//     }
//     updates.ticketClass = ticketClass;
//   }

//   if (body.selectedDay !== undefined) {
//     const selectedDay = String(body.selectedDay).trim().toLowerCase();
//     if (!VALID_DAYS.includes(selectedDay)) {
//       return { error: 'Selected day must be a valid day of the week.' };
//     }
//     updates.selectedDay = selectedDay;
//   }

//   if (body.passengers !== undefined) {
//     if (!Array.isArray(body.passengers) || body.passengers.length < 1 || body.passengers.length > 8) {
//       return { error: 'A booking must include between 1 and 8 passengers.' };
//     }

//     const sanitizedPassengers = [];
//     for (const passenger of body.passengers) {
//       const firstName = String(passenger?.firstName || '').trim();
//       const lastName = String(passenger?.lastName || '').trim();
//       const email = String(passenger?.email || '').trim();
//       const phone = String(passenger?.phone || '').trim();

//       if (!firstName || !lastName || !email || !phone) {
//         return { error: 'Every passenger must include firstName, lastName, email, and phone.' };
//       }

//       sanitizedPassengers.push({ firstName, lastName, email, phone });
//     }

//     updates.passengers = sanitizedPassengers;
//   }

//   if (Object.keys(updates).length === 0) {
//     return { error: 'Provide at least one editable field: ticketClass, selectedDay, or passengers.' };
//   }

//   return { updates };
// };

// I removed this VALID_DAYS constant since it is already defined above.

// const VALID_DAYS = [
//   'monday',
//   'tuesday',
//   'wednesday',
//   'thursday',
//   'friday',
//   'saturday',
//   'sunday',
// ];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// I removed this commented-out version of isAdminUser since it is already defined above.
// const isAdminUser = (user) => user?.role === 'admin';

// I removed this commented-out version of isPassengerOnBooking since it is already defined above.
// const isPassengerOnBooking = (user, booking) => {
//   const userEmail = String(user?.email || '').trim().toLowerCase();
//   if (!userEmail || !Array.isArray(booking?.passengers)) {
//     return false;
//   }

//   return booking.passengers.some(
//     (passenger) => String(passenger?.email || '').trim().toLowerCase() === userEmail
//   );
// };

// I REMOVED this commented-out version of canManageBooking since it is already defined above.

// const canManageBooking = (user, booking) => {
//   return isAdminUser(user) || isPassengerOnBooking(user, booking);
// };

const sanitizeBookingUpdatePayload = (body, validTicketClasses = []) => {
  if (!body || typeof body !== 'object') {
    return { error: 'Request body is required.' };
  }

  const updates = {};

  if (body.ticketClass !== undefined) {
    const ticketClass = String(body.ticketClass).trim();
    if (!ticketClass) {
      return { error: 'Ticket class cannot be empty.' };
    }

    const matchedTicketClass = validTicketClasses.find(
      (option) => option.toLowerCase() === ticketClass.toLowerCase()
    );
    if (!matchedTicketClass) {
      const optionsMessage = validTicketClasses.length > 0
        ? `Ticket class must be one of the approved options: ${validTicketClasses.join(', ')}.`
        : 'Ticket class is not a valid option.';
      return { error: optionsMessage };
    }

    updates.ticketClass = matchedTicketClass;
  }

  if (body.selectedDay !== undefined) {
    const selectedDay = String(body.selectedDay).trim().toLowerCase();
    if (!VALID_DAYS.includes(selectedDay)) {
      return { error: 'Selected day must be a valid day of the week.' };
    }
    updates.selectedDay = selectedDay;
  }

  if (body.passengers !== undefined) {
    if (!Array.isArray(body.passengers) || body.passengers.length < 1 || body.passengers.length > 8) {
      return { error: 'A booking must include between 1 and 8 passengers.' };
    }

    const sanitizedPassengers = [];
    for (const passenger of body.passengers) {
      const firstName = String(passenger?.firstName || '').trim();
      const lastName = String(passenger?.lastName || '').trim();
      const email = String(passenger?.email || '').trim();
      const phone = String(passenger?.phone || '').trim();

      if (!firstName || !lastName || !email || !phone) {
        return { error: 'Every passenger must include firstName, lastName, email, and phone.' };
      }

      if (!EMAIL_REGEX.test(email)) {
        return { error: 'Every passenger must have a valid email address.' };
      }

      sanitizedPassengers.push({ firstName, lastName, email, phone });
    }

    updates.passengers = sanitizedPassengers;
  }

  if (Object.keys(updates).length === 0) {
    return { error: 'Provide at least one editable field: ticketClass, selectedDay, or passengers.' };
  }

  return { updates };
};

// EJS Controller: Render the booking form for a specific schedule
const bookingPage = async (req, res, next) => {
  try {
    const { scheduleId } = req.params;

    const db = getDb();
    const schedule = await db.collection('schedules').findOne({ id: Number(scheduleId) });
    if (!schedule) {
      const err = new Error('Schedule not found');
      err.status = 404;
      return next(err);
    }

    const trip = await db.collection('trips').findOne({ id: schedule.tripId });
    if (!trip) {
      const err = new Error('Trip not found');
      err.status = 404;
      return next(err);
    }

    const ticketClasses = await db.collection('ticketClasses').find({}).toArray();
    const ticketOptions = ticketClasses.map((ticketClass) => ({
      class: ticketClass.class,
      name: ticketClass.name,
      price: trip.distance * ticketClass.pricePerKm,
      amenities: ticketClass.amenities,
      description: ticketClass.description,
    }));

    return res.render('trips/book', {
      title: 'Book Trip',
      schedule,
      ticketOptions,
    });
  } catch (error) {
    return next(error);
  }
};

// EJS Controller: Save a new booking via Mongoose and redirect to confirmation
const processBookingRequest = async (req, res, next) => {
  try {
    const bookingData = {
      ...req.body,
      id: generateConfirmationCode(),
      scheduleId: Number(req.body.scheduleId),
    };

    const booking = await createBooking(bookingData);

    return res.redirect(`/trips/confirmation/${booking.id}`);
  } catch (error) {
    return next(error);
  }
};

// EJS Controller: Display a booking confirmation by its booking code
const confirmationPage = async (req, res, next) => {
  try {
    const { confirmationId } = req.params;

    const confirmation = await findBookingById(confirmationId);
    if (!confirmation) {
      const err = new Error('Booking confirmation not found');
      err.status = 404;
      return next(err);
    }

    return res.render('trips/confirm', {
      title: 'Trip Confirmation',
      confirmation,
    });
  } catch (error) {
    return next(error);
  }
};

// EJS Controller: Render the protected Bookings Admin shell (hydrated on the client)
const bookingsAdminPage = (req, res) => {
  return res.render('bookings', {
    title: 'Bookings Admin',
  });
};

// API Controller: Return all bookings for admin, or passenger-matched bookings for standard users
const getAllBookings = async (req, res) => {
  try {
    
    const queryOptions = await parseQueryParams(req);

    if(queryOptions.errors){
       return res.status(400).json(queryOptions.errors)
    }

    if(!isAdminUser(req.user)){
        queryOptions.filter["passengers.email"] =  normalizeEmail(req.user.email);
    }

    const {bookings,totalItems} = await getPaginatedBookings(queryOptions);

    return res.status(200).json({
      bookings: bookings,
      pagination: {
        page: queryOptions.page,
        limit: queryOptions.limit,
        totalItems,
        totalPages: Math.ceil(totalItems/queryOptions.limit),
        hasNextPage: queryOptions.page * queryOptions.limit < totalItems,
        hasPreviousPage: queryOptions.page> 1,
        month: req.query.month? Number(req.query.month) : null,
        year: req.query.year? Number(req.query.year) : null
      }
    })
    
  } catch(error) {
    console.error("error fetching bookings",error);
    return res.status(500).json({ error: 'Failed to fetch bookings' });
  }
};

// API Controller: Return a single booking by ID if authorized
const getBookingById = async (req, res) => {
  try {
    const booking = await findBookingById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (!canManageBooking(req.user, booking)) {
      return res.status(403).json({ error: 'You do not have permission to view this booking.' });
    }

    return res.status(200).json(booking);
  } catch {
    return res.status(500).json({ error: 'Failed to fetch booking' });
  }
};

// API Controller: Update a booking if user is admin or a passenger on that booking
const updateBooking = async (req, res) => {
  try {
    const existingBooking = await findBookingById(req.params.id);
    if (!existingBooking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (!canManageBooking(req.user, existingBooking)) {
      return res.status(403).json({ error: 'You do not have permission to update this booking.' });
    }

    let validTicketClasses = [];
    if (req.body?.ticketClass !== undefined) {
      const ticketClassDocs = await getDb().collection('ticketClasses').find({}).toArray();
      validTicketClasses = ticketClassDocs
        .map((doc) => String(doc.class || '').trim())
        .filter(Boolean);
    }

    const { updates, error } = sanitizeBookingUpdatePayload(req.body, validTicketClasses);
    if (error) {
      return res.status(400).json({ error });
    }

    const updatedBooking = await modifyBookingById(req.params.id, updates);
    return res.status(200).json(updatedBooking);
  } catch (error) {
    if (error?.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    return res.status(500).json({ error: 'Failed to update booking' });
  }
};

// API Controller: Delete a booking if user is admin or a passenger on that booking
const deleteBooking = async (req, res) => {
  try {
    const existingBooking = await findBookingById(req.params.id);
    if (!existingBooking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (!canManageBooking(req.user, existingBooking)) {
      return res.status(403).json({ error: 'You do not have permission to delete this booking.' });
    }

    const deletedBooking = await removeBookingById(req.params.id);
    return res.status(200).json({
      message: 'Booking deleted successfully',
      id: deletedBooking.id,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to delete booking' });
  }
};

const parseValidInteger = (value,defaultValue) => {
   if(value === undefined){
         return defaultValue
   }
   const parsedValue = Number(value);
   if(!Number.isInteger(parsedValue) || parsedValue < 1){
       return null
   }
   return parsedValue;
}
const errorMessage =  (field, message) => {
  return {
    errors: {
      field: field,
      message: message
    }
  }
}

const parseQueryParams =  async(req) => {

   const page = parseValidInteger(req.query.page,1);
   const limit = parseValidInteger(req.query.limit,10);
   const ticketClass = req.query.ticketClass?? null;
   let month = req.query.month?? null;
   let year  =  req.query.year ?? null;

   
   if(!page || !limit || limit > 10){
     return errorMessage("pagination","Limit and page must be valid positive integer. Maximum limit is 10")
   }

   const sort = "createdAt";
   const order = -1;
   const filter = {}

   if(ticketClass){
     const fetchedTicketClass = await getAllTicketClasses();
     const knownTicketClass = fetchedTicketClass.map( t => t.class);
     if(!knownTicketClass.includes(ticketClass)) return errorMessage("ticketClass", "Provide a valid ticket class")
     filter.ticketClass  = ticketClass;
   }

   if((month && !year) || (year && !month)){
       return errorMessage("Filter","Month and year should be provided, and must be valid integers. Year starts from 2026, and month 1-12")
    }
 
   if(month){ 
        if(month.trim() === '') return errorMessage("month","month cannot be null")
        if(Number.isNaN(Number(month))) return errorMessage("month", "month should be a valid positive integer")
        month = Number(month);
        if(!Number.isInteger(month)) return errorMessage("month","Month must be a valid integer");
        if(month < 1 || month > 12)  return errorMessage("month","month should be between 1 and 12");
   }

   if(year){
     if(year.trim() === '') return errorMessage("year","year cannot be null")
    if(Number.isNaN(Number(year)))  return errorMessage("year", "year should be a valid positive integer")
    year = Number(year);
    if(!Number.isInteger(year)) return errorMessage("year", "year should be a valid integer")
    if(year < 2026) return errorMessage("year", 'Year starts at 2026')
   }

    if(month && year){
     filter.createdAt = {
        $gte: new Date(Date.UTC(year, month - 1, 1)),
        $lt : new Date(Date.UTC(year, month, 1))
       }
   }

   return {page,limit,sort,order,filter};
}

export {
  bookingPage,
  bookingsAdminPage,
  confirmationPage,
  deleteBooking,
  getAllBookings,
  getBookingById,
  processBookingRequest,
  updateBooking,
};