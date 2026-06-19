import { confirmBooking } from '../services/bookingService.js';

// @desc    Confirm booking (convert reserved seats to booked)
// @route   POST /api/bookings
// @access  Private
export const createBooking = async (req, res, next) => {
  const { reservationId } = req.body;
  const userId = req.user._id;

  if (!reservationId) {
    return res.status(400).json({ success: false, message: 'Reservation ID is required' });
  }

  try {
    const bookingDetails = await confirmBooking(reservationId, userId);
    return res.status(201).json({
      success: true,
      message: 'Seats booked successfully!',
      data: bookingDetails
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};
