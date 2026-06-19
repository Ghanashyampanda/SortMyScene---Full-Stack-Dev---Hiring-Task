import mongoose from 'mongoose';

const seatSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  seatNumber: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ['available', 'reserved', 'booked'],
    default: 'available',
  },
});

// Ensure a single event cannot have duplicate seat numbers
seatSchema.index({ eventId: 1, seatNumber: 1 }, { unique: true });

export default mongoose.model('Seat', seatSchema);
