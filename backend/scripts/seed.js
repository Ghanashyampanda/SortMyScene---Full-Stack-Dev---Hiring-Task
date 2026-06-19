import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Event from '../models/Event.js';
import Seat from '../models/Seat.js';
import Reservation from '../models/Reservation.js';
import Booking from '../models/Booking.js';
import User from '../models/User.js';

dotenv.config();

const mockEvents = [
  {
    name: 'Bollywood Rock Fusion Night',
    description: 'Get ready for the ultimate Bollywood-Electronic fusion night. Featuring top Indian rock bands, fusion food stalls, and an energetic crowd. Food and beverages available at the venue.',
    dateTime: new Date('2026-07-20T20:00:00Z'),
    venue: 'Jio World Garden, BKC, Mumbai',
    totalSeats: 60,
  },
  {
    name: 'Sitar & Tabla Classical Evening',
    description: 'An elegant classical evening featuring master sitar and tabla performances. Enjoy a soulful journey through Indian classical ragas performed by renowned award-winning artists.',
    dateTime: new Date('2026-08-15T18:30:00Z'),
    venue: 'Chowdiah Memorial Hall, Bengaluru',
    totalSeats: 40,
  },
  {
    name: 'Bengaluru Techno Pulse Festival',
    description: 'Immersive electronic music experience featuring top Indian DJs and special guest producers from Berlin. Enjoy state-of-the-art visual projection mapping and deep techno beats.',
    dateTime: new Date('2026-09-05T22:00:00Z'),
    venue: 'Sunburn Union, Bengaluru',
    totalSeats: 80,
  },
  {
    name: 'Indian Stand-up Comedy Showdown',
    description: 'Laugh your socks off with a curated lineup of four top Indian stand-up comedians. Ticket price includes one complimentary welcome mocktail. Age limit: 18+.',
    dateTime: new Date('2026-07-10T19:00:00Z'),
    venue: 'Kamani Auditorium, New Delhi',
    totalSeats: 30,
  },
];

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sortmyscene');
    console.log('Connected to MongoDB for seeding...');
  } catch (error) {
    console.error('Error seeding database:', error.message);
    process.exit(1);
  }

  try {
    await Event.deleteMany({});
    await Seat.deleteMany({});
    await Reservation.deleteMany({});
    await Booking.deleteMany({});
    console.log('Cleared existing events, seats, reservations, and bookings.');

    // Seed events
    const createdEvents = await Event.insertMany(mockEvents);
    console.log(`Successfully seeded ${createdEvents.length} events.`);

    // Initialize seats for each event
    for (const event of createdEvents) {
      const seats = [];
      for (let i = 1; i <= event.totalSeats; i++) {
        seats.push({
          eventId: event._id,
          seatNumber: i,
          status: 'available',
        });
      }
      await Seat.insertMany(seats);
      console.log(`Initialized ${event.totalSeats} seats for event: "${event.name}"`);
    }

    console.log('Database seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error.message);
    process.exit(1);
  }
};

seedDB();
