import mongoose from 'mongoose';
import Reservation from '../models/Reservation.js';
import Seat from '../models/Seat.js';
import Booking from '../models/Booking.js';
import Event from '../models/Event.js';

export const confirmBooking = async (reservationId, userId) => {
  const session = await mongoose.startSession();
  try {
    let bookingData = null;
    let success = false;

    try {
      await session.withTransaction(async () => {
        // Find reservation
        const reservation = await Reservation.findById(reservationId).session(session);
        if (!reservation) {
          throw new Error('Reservation not found or has already expired');
        }

        // Verify owner
        if (reservation.userId.toString() !== userId.toString()) {
          throw new Error('You do not own this reservation');
        }

        // Verify expiration
        if (reservation.expiresAt < new Date()) {
          throw new Error('Reservation has expired. Expired reservations cannot be booked.');
        }

        // Set status to booked
        await Seat.updateMany(
          {
            eventId: reservation.eventId,
            seatNumber: { $in: reservation.seatNumbers }
          },
          { $set: { status: 'booked' } }
        ).session(session);

        // Save booking
        const booking = await Booking.create([{
          userId,
          eventId: reservation.eventId,
          seatNumbers: reservation.seatNumbers
        }], { session });

        // Delete reservation
        await Reservation.deleteOne({ _id: reservationId }).session(session);

        bookingData = booking[0];
        success = true;
      });
    } catch (txError) {
      const isReplicaSetError = txError.message.includes('Transaction numbers are only allowed on a Replica Set member') || txError.code === 20;

      if (isReplicaSetError) {
        console.warn('MongoDB Transactions not supported in booking service. Falling back to Atomic Checkout Pattern.');

        // Atomic checkout fallback: Try to delete the reservation only if valid
        const reservation = await Reservation.findOneAndDelete({
          _id: reservationId,
          userId,
          expiresAt: { $gt: new Date() }
        });

        if (!reservation) {
          throw new Error('Booking failed. Reservation does not exist, belongs to another user, or has expired.');
        }

        // Set seats status to booked
        await Seat.updateMany(
          {
            eventId: reservation.eventId,
            seatNumber: { $in: reservation.seatNumbers }
          },
          { $set: { status: 'booked' } }
        );

        // Log the booking
        const booking = await Booking.create({
          userId,
          eventId: reservation.eventId,
          seatNumbers: reservation.seatNumbers
        });

        bookingData = booking;
        success = true;
      } else {
        throw txError;
      }
    }

    if (success && bookingData) {
      const eventDetails = await Event.findById(bookingData.eventId).select('name description dateTime venue');
      return {
        bookingId: bookingData._id,
        event: eventDetails,
        seatNumbers: bookingData.seatNumbers,
        createdAt: bookingData.createdAt
      };
    } else {
      throw new Error('Booking confirmation failed');
    }
  } finally {
    session.endSession();
  }
};
