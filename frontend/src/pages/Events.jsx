import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import { Search, MapPin, Calendar, Users, Eye, SlidersHorizontal } from 'lucide-react';
import { toast } from 'react-toastify';

const Events = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedVenue, setSelectedVenue] = useState('All');
  const [venues, setVenues] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await API.get('/events');
        if (res.data.success) {
          setEvents(res.data.data);
          
          // Extract unique venues
          const uniqueVenues = ['All', ...new Set(res.data.data.map(event => {
            const parts = event.venue.split(',');
            return parts[parts.length - 1]?.trim() || event.venue;
          }))];
          setVenues(uniqueVenues);
        }
      } catch (err) {
        console.error('Fetch events error:', err);
        toast.error('Failed to load events. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    const parts = event.venue.split(',');
    const eventVenueDetail = parts[parts.length - 1]?.trim() || event.venue;
    const matchesVenue = selectedVenue === 'All' || eventVenueDetail === selectedVenue;

    return matchesSearch && matchesVenue;
  });

  const formatDate = (dateStr) => {
    const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateStr).toLocaleDateString('en-US', options);
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-68px)] flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-brand-500 border-t-transparent"></div>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Discovering events around you...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-68px)] px-4 py-8 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-10">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
            Upcoming Events
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Book seats, reserve spaces, and secure tickets for the best events in town.
          </p>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute inset-y-0 left-0 pl-3.5 h-full w-5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search events by title or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-905 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all shadow-sm"
          />
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative flex items-center">
            <SlidersHorizontal className="absolute left-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
            <select
              value={selectedVenue}
              onChange={(e) => setSelectedVenue(e.target.value)}
              className="pl-10 pr-10 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-905 text-slate-900 dark:text-white appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all shadow-sm"
            >
              {venues.map((venue) => (
                <option key={venue} value={venue}>
                  {venue === 'All' ? 'All Locations' : venue}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Events Grid */}
      {filteredEvents.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredEvents.map((event) => {
            const availabilityPercentage = (event.availableSeats / event.totalSeats) * 100;
            return (
              <div
                key={event._id}
                className="flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 shadow-md hover:shadow-xl hover:scale-[1.01] transition-all overflow-hidden group"
              >
                {/* Visual Card Top Accent */}
                <div className="h-3 w-full bg-gradient-to-r from-brand-500 to-indigo-600" />
                
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Event Name */}
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                      {event.name}
                    </h3>
                    
                    {/* Event Date & Time */}
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-3">
                      <Calendar className="h-4 w-4 text-brand-500" />
                      <span>{formatDate(event.dateTime)}</span>
                    </div>

                    {/* Venue */}
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-2">
                      <MapPin className="h-4 w-4 text-indigo-500" />
                      <span className="truncate">{event.venue}</span>
                    </div>

                    {/* Description */}
                    <p className="text-sm text-slate-650 dark:text-slate-400 mt-4 line-clamp-3">
                      {event.description}
                    </p>
                  </div>

                  <div className="mt-6">
                    {/* Seat availability stats */}
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      <div className="flex items-center gap-1">
                        <Users className="h-4 w-4 text-brand-500" />
                        <span>Available Seats</span>
                      </div>
                      <span className={`${event.availableSeats === 0 ? 'text-red-500' : 'text-brand-600 dark:text-brand-400'}`}>
                        {event.availableSeats} / {event.totalSeats} left
                      </span>
                    </div>

                    {/* Seat percentage bar */}
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden mb-6">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          availabilityPercentage === 0
                            ? 'bg-red-500'
                            : availabilityPercentage < 25
                            ? 'bg-amber-500'
                            : 'bg-brand-500'
                        }`}
                        style={{ width: `${availabilityPercentage}%` }}
                      />
                    </div>

                    {/* View Details Button */}
                    <button
                      onClick={() => navigate(`/events/${event._id}`)}
                      className="w-full py-3 px-4 rounded-2xl flex items-center justify-center gap-2 font-bold transition-all bg-brand-600 hover:bg-brand-700 text-white shadow-md shadow-brand-500/10 hover:shadow-lg hover:shadow-brand-500/25 active:scale-[0.98]"
                    >
                      <Eye className="h-5 w-5" />
                      <span>{event.availableSeats === 0 ? 'View Seating Layout' : 'Book Tickets'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-12 rounded-3xl border border-dashed border-slate-350 dark:border-slate-800 text-center max-w-lg mx-auto mt-12 bg-white dark:bg-slate-900/50">
          <Calendar className="h-12 w-12 text-slate-405 dark:text-slate-600 mb-4 animate-bounce" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">No Events Found</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            We couldn't find any events matching your search or location filter. Try clearing filters or try a different term.
          </p>
        </div>
      )}
    </div>
  );
};

export default Events;
