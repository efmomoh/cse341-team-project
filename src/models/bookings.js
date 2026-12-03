// src/models/bookings.js
import Booking from './schemas/bookings.js';

const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const createBooking = async (bookingData) => {
  const createdBooking = await Booking.create(bookingData);
  return createdBooking.toObject();
};

const getAllBookings = async () => {
  return Booking.find({}).sort({ createdAt: -1 }).lean();
};

const getBookingById = async (bookingId) => {
  return Booking.findOne({ id: bookingId }).lean();
};

const findBookingsByEmail = async (email) => {
  const emailPattern = new RegExp(`^${escapeRegex(email)}$`, 'i');
  return Booking.find({ 'passengers.email': emailPattern })
    .sort({ createdAt: -1 })
    .lean();
};

export { createBooking, getAllBookings, getBookingById, findBookingsByEmail };