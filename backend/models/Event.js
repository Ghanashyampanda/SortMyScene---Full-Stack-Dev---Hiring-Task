import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add an event name'],
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Please add an event description'],
  },
  dateTime: {
    type: Date,
    required: [true, 'Please add event date and time'],
  },
  venue: {
    type: String,
    required: [true, 'Please add a venue'],
    trim: true,
  },
  totalSeats: {
    type: Number,
    required: [true, 'Please add total seat capacity'],
    min: [1, 'Event must have at least 1 seat'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model('Event', eventSchema);
