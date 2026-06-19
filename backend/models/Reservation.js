import mongoose from 'mongoose';

const reservationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  seatNumbers: {
    type: [Number],
    required: true,
    validate: {
      validator: function(array) {
        return array && array.length > 0;
      },
      message: 'Reservation must contain at least one seat number.'
    }
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// TTL Index: deletes reservation document when expiresAt time is reached
reservationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('Reservation', reservationSchema);
