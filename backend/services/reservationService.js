import mongoose from 'mongoose';
import Reservation from '../models/Reservation.js';
import Seat from '../models/Seat.js';
import Event from '../models/Event.js';
import { cleanExpiredReservations } from '../controllers/eventController.js';

export const reserveSeats = async (eventId, seatNumbers, userId) => {
  // 1. Pre-clean expired reservations
  await cleanExpiredReservations(eventId);

  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error('Event not found');
  }

  // 2. Validate seat numbers
  const outOfBounds = seatNumbers.some(num => num < 1 || num > event.totalSeats);
  if (outOfBounds) {
    throw new Error(`Seat numbers must be between 1 and ${event.totalSeats}`);
  }

  const session = await mongoose.startSession();
  try {
    let reservationData = null;
    let success = false;

    try {
      await session.withTransaction(async () => {
        // Query seat status
        const seats = await Seat.find({
          eventId,
          seatNumber: { $in: seatNumbers }
        }).session(session);

        const seatMap = {};
        seats.forEach(s => {
          seatMap[s.seatNumber] = s.status;
        });

        // Ensure all seats are available
        for (const num of seatNumbers) {
          const status = seatMap[num];
          if (!status || status !== 'available') {
            throw new Error(`Seat ${num} is not available for reservation`);
          }
        }

        // Set status to reserved
        await Seat.updateMany(
          { eventId, seatNumber: { $in: seatNumbers } },
          { $set: { status: 'reserved' } }
        ).session(session);

        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
        const reservation = await Reservation.create([{
          userId,
          eventId,
          seatNumbers,
          expiresAt
        }], { session });

        reservationData = reservation[0];
        success = true;
      });
    } catch (txError) {
      const isReplicaSetError = txError.message.includes('Transaction numbers are only allowed on a Replica Set member') || txError.code === 20;

      if (isReplicaSetError) {
        console.warn('MongoDB Transactions not supported in service. Falling back to Atomic Lock Pattern.');

        // Atomic update attempt
        const updateResult = await Seat.updateMany(
          {
            eventId,
            seatNumber: { $in: seatNumbers },
            status: 'available'
          },
          { $set: { status: 'reserved' } }
        );

        if (updateResult.modifiedCount === seatNumbers.length) {
          const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
          const reservation = await Reservation.create({
            userId,
            eventId,
            seatNumbers,
            expiresAt
          });
          reservationData = reservation;
          success = true;
        } else {
          // Revert reserved seats
          await Seat.updateMany(
            {
              eventId,
              seatNumber: { $in: seatNumbers },
              status: 'reserved'
            },
            { $set: { status: 'available' } }
          );
          throw new Error('One or more selected seats were reserved by another user. Please choose different seats.');
        }
      } else {
        throw txError;
      }
    }

    if (success && reservationData) {
      return reservationData;
    } else {
      throw new Error('Reservation failed');
    }
  } finally {
    session.endSession();
  }
};
