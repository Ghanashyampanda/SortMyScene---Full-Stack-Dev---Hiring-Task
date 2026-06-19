import { reserveSeats } from '../services/reservationService.js';

// @desc    Reserve seats for 10 minutes
// @route   POST /api/reserve
// @access  Private
export const createReservation = async (req, res, next) => {
  const { eventId, seatNumbers } = req.body;
  const userId = req.user._id;

  if (!eventId || !seatNumbers || !Array.isArray(seatNumbers) || seatNumbers.length === 0) {
    return res.status(400).json({ success: false, message: 'Invalid inputs. eventId and seatNumbers are required' });
  }

  try {
    const reservationData = await reserveSeats(eventId, seatNumbers, userId);
    return res.status(201).json({
      success: true,
      message: 'Seats reserved successfully for 10 minutes',
      data: reservationData
    });
  } catch (error) {
    const isConflict = error.message.includes('reserved by another user') || error.message.includes('not available');
    return res.status(isConflict ? 409 : 400).json({
      success: false,
      message: error.message
    });
  }
};
