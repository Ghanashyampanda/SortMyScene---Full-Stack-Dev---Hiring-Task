import Event from '../models/Event.js';
import Seat from '../models/Seat.js';
import Reservation from '../models/Reservation.js';

// Helper function to clean up expired reservations
export const cleanExpiredReservations = async (eventId) => {
  const now = new Date();
  const query = { expiresAt: { $lt: now } };
  if (eventId) {
    query.eventId = eventId;
  }

  const expiredReservations = await Reservation.find(query);
  if (expiredReservations.length === 0) return;

  const expiredIds = expiredReservations.map(r => r._id);

  // Revert seat statuses to 'available' for these expired reservations
  for (const reservation of expiredReservations) {
    await Seat.updateMany(
      {
        eventId: reservation.eventId,
        seatNumber: { $in: reservation.seatNumbers },
        status: 'reserved'
      },
      { $set: { status: 'available' } }
    );
  }

  // Delete the reservation documents
  await Reservation.deleteMany({ _id: { $in: expiredIds } });
};

// @desc    Get all events with available seat count
// @route   GET /api/events
// @access  Public
export const getEvents = async (req, res, next) => {
  try {
    // Clean expired reservations globally first to ensure accurate counts
    await cleanExpiredReservations();

    const events = await Event.find().sort({ dateTime: 1 });
    
    // Fetch seat availability info for each event
    const eventsWithSeats = await Promise.all(
      events.map(async (event) => {
        const totalSeats = event.totalSeats;
        
        // Count booked seats
        const bookedCount = await Seat.countDocuments({ eventId: event._id, status: 'booked' });
        
        // Count reserved seats (active only)
        const reservedCount = await Seat.countDocuments({ eventId: event._id, status: 'reserved' });
        
        const availableSeats = Math.max(0, totalSeats - bookedCount - reservedCount);

        return {
          ...event.toObject(),
          availableSeats,
        };
      })
    );

    return res.json({ success: true, count: eventsWithSeats.length, data: eventsWithSeats });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get single event details with seats layout
// @route   GET /api/events/:id
// @access  Public/Private (Can accept optional auth to fetch user's active reservation)
export const getEventById = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    
    // 1. Clean expired reservations for this event
    await cleanExpiredReservations(eventId);

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // 2. Initialize seats dynamically if they don't exist yet
    const seatsCount = await Seat.countDocuments({ eventId });
    if (seatsCount < event.totalSeats) {
      const existingSeats = await Seat.find({ eventId }).select('seatNumber');
      const existingNumbers = new Set(existingSeats.map(s => s.seatNumber));
      const seatsToCreate = [];

      for (let i = 1; i <= event.totalSeats; i++) {
        if (!existingNumbers.has(i)) {
          seatsToCreate.push({ eventId, seatNumber: i, status: 'available' });
        }
      }

      if (seatsToCreate.length > 0) {
        try {
          await Seat.insertMany(seatsToCreate, { ordered: false });
        } catch (err) {
          // Ignore duplicate keys under concurrency
          console.log('Concurrent seat insertion handled');
        }
      }
    }

    // 3. Fetch all seats
    const seats = await Seat.find({ eventId }).sort({ seatNumber: 1 });

    // 4. Check if the current user has any active reservation on this event
    let activeReservation = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer')) {
      // Decode user if token is provided
      try {
        const token = authHeader.split(' ')[1];
        const jwt = (await import('jsonwebtoken')).default;
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        activeReservation = await Reservation.findOne({
          eventId,
          userId: decoded.id,
          expiresAt: { $gt: new Date() }
        });
      } catch (err) {
        // Token invalid or expired, just skip loading user-specific reservation
      }
    }

    return res.json({
      success: true,
      data: {
        event,
        seats,
        activeReservation,
      },
    });
  } catch (error) {
    return next(error);
  }
};
