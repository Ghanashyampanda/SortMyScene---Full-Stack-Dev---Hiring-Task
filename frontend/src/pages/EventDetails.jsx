import React, { useState, useEffect, useContext, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { useCountdown } from '../hooks/useCountdown';
import { toast } from 'react-toastify';
import { Calendar, MapPin, Users, Ticket, ArrowLeft, RefreshCw, AlertTriangle } from 'lucide-react';

const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, user } = useContext(AuthContext);

  const [event, setEvent] = useState(null);
  const [seats, setSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [isReserving, setIsReserving] = useState(false);
  const [isBooking, setIsBooking] = useState(false);

  // Active reservation state
  const [activeRes, setActiveRes] = useState(null);
  const { timeLeft, start: startTimer, stop: stopTimer, formatTime } = useCountdown(
    useCallback(() => {
      setActiveRes(null);
      toast.warn('Your reservation window has expired! The seats have been released.');
      fetchEventDetails(true);
    }, [])
  );

  const fetchEventDetails = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) {
      setRefreshing(true);
    }
    try {
      const res = await API.get(`/events/${id}`);
      if (res.data.success) {
        const { event, seats, activeReservation } = res.data.data;
        setEvent(event);
        setSeats(seats);

        if (activeReservation) {
          setActiveRes(activeReservation);
          // Calculate seconds remaining
          const expiry = new Date(activeReservation.expiresAt).getTime();
          const now = new Date().getTime();
          const diff = Math.max(0, Math.floor((expiry - now) / 1000));
          startTimer(diff);
          
          // Clear selected seats because they are now actively reserved
          setSelectedSeats([]);
        } else {
          setActiveRes(null);
        }
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to retrieve seating data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Poll seat status every 15 seconds to prevent stale view
  useEffect(() => {
    fetchEventDetails();

    const pollInterval = setInterval(() => {
      // Don't poll if user is actively in reservation checkout to avoid disrupting focus
      if (!activeRes) {
        fetchEventDetails(false);
      }
    }, 15000);

    return () => {
      clearInterval(pollInterval);
    };
  }, [id, activeRes]);

  const toggleSeatSelection = (seatNumber) => {
    // Prevent modification if user already has an active reservation
    if (activeRes) {
      toast.info('You already have active reservations. Please complete or let it expire to book more.');
      return;
    }

    setSelectedSeats((prev) =>
      prev.includes(seatNumber)
        ? prev.filter((num) => num !== seatNumber)
        : [...prev, seatNumber]
    );
  };

  const handleReserve = async () => {
    if (!token) {
      toast.info('Please sign in or register to reserve seats');
      navigate('/login', { state: { from: { pathname: `/events/${id}` } } });
      return;
    }

    if (selectedSeats.length === 0) {
      toast.error('Select at least one seat to reserve');
      return;
    }

    setIsReserving(true);
    try {
      const res = await API.post('/reserve', {
        eventId: id,
        seatNumbers: selectedSeats,
      });

      if (res.data.success) {
        toast.success(res.data.message || 'Seats secured temporarily!');
        await fetchEventDetails(true);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reserve selected seats. A seat might have been booked by someone else.');
      await fetchEventDetails(true);
    } finally {
      setIsReserving(false);
    }
  };

  const handleConfirmBooking = async () => {
    if (!activeRes) return;

    setIsBooking(true);
    try {
      const res = await API.post('/bookings', {
        reservationId: activeRes._id,
      });

      if (res.data.success) {
        toast.success('Tickets Booked Successfully!');
        stopTimer();
        
        // Redirect to booking confirmation screen
        navigate('/confirmation', { state: { booking: res.data.data } });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking checkout failed');
      await fetchEventDetails(true);
    } finally {
      setIsBooking(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-68px)] flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-brand-500 border-t-transparent"></div>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Loading seat availability details...</p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-[calc(100vh-68px)] flex flex-col items-center justify-center p-4 text-center">
        <AlertTriangle className="h-16 w-16 text-amber-500 mb-4 animate-pulse" />
        <h2 className="text-2xl font-bold mb-2">Event Not Found</h2>
        <button onClick={() => navigate('/')} className="mt-4 px-6 py-2 rounded-xl bg-brand-600 text-white font-semibold">
          Return to Events
        </button>
      </div>
    );
  }

  const availabilityPercentage = (seats.filter(s => s.status === 'available').length / event.totalSeats) * 100;

  return (
    <div className="min-h-[calc(100vh-68px)] px-4 py-8 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col lg:flex-row gap-8">
      {/* Left Column: Event Details & Summary */}
      <div className="flex-1 lg:max-w-md">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Events</span>
        </button>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 shadow-md p-6 overflow-hidden">
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white leading-tight">
            {event.name}
          </h2>

          <div className="mt-6 space-y-4">
            <div className="flex items-start gap-3">
              <Calendar className="h-5 w-5 text-brand-500 mt-0.5" />
              <div>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Date & Time</p>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-350">
                  {new Date(event.dateTime).toLocaleString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-indigo-500 mt-0.5" />
              <div>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Venue Location</p>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-350">{event.venue}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Users className="h-5 w-5 text-teal-500 mt-0.5" />
              <div>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Capacity Status</p>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-350">
                  {seats.filter((s) => s.status === 'available').length} of {event.totalSeats} seats available
                </p>
              </div>
            </div>
          </div>

          <hr className="my-6 border-slate-100 dark:border-slate-800/70" />

          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-2">About Event</h4>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {event.description}
            </p>
          </div>
        </div>
      </div>

      {/* Right Column: Seat Layout & Reservations Checkout */}
      <div className="flex-[2] flex flex-col gap-6">
        {/* Seat Layout Card */}
        <div className="rounded-3xl bg-white dark:bg-slate-905 border border-slate-100 dark:border-slate-800/80 shadow-md p-6 flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Choose Seats</h3>
              <button
                onClick={() => fetchEventDetails(true)}
                disabled={refreshing}
                className="flex items-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-650 dark:text-slate-300 transition-all active:scale-95 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh Grid</span>
              </button>
            </div>

            {/* Layout Stage Indicator */}
            <div className="w-full flex flex-col items-center mb-10">
              <div className="w-4/5 h-2.5 bg-slate-300 dark:bg-slate-800 rounded-b-full shadow-inner shadow-slate-400/20 dark:shadow-black/40" />
              <span className="text-[10px] uppercase font-bold tracking-[0.25em] text-slate-400 dark:text-slate-600 mt-2">Stage / Screen</span>
            </div>

            {/* Seats Grid */}
            <div className="max-w-2xl mx-auto flex items-center justify-center p-2 mb-8">
              <div className="grid grid-cols-5 xs:grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-3 w-full">
                {seats.map((seat) => {
                  const isBooked = seat.status === 'booked';
                  
                  // Evaluate seat reserved status:
                  // Is it reserved by the current user under activeRes?
                  const isReservedByMe = activeRes && activeRes.seatNumbers.includes(seat.seatNumber);
                  
                  // Is it reserved by someone else?
                  const isReservedByOthers = seat.status === 'reserved' && !isReservedByMe;
                  
                  // Is it selected?
                  const isSelected = selectedSeats.includes(seat.seatNumber);

                  let seatStyle = 'border-brand-300 dark:border-brand-850 hover:bg-brand-500/10 dark:hover:bg-brand-500/20 text-slate-700 dark:text-slate-300';
                  
                  if (isBooked) {
                    seatStyle = 'bg-red-500/15 border-red-500/20 text-red-500 dark:text-red-400 cursor-not-allowed';
                  } else if (isReservedByMe) {
                    seatStyle = 'bg-yellow-500/30 border-yellow-500 text-yellow-700 dark:text-yellow-400 border-2 animate-pulse';
                  } else if (isReservedByOthers) {
                    seatStyle = 'bg-yellow-500/10 border-yellow-500/20 text-slate-400 dark:text-slate-600 cursor-not-allowed';
                  } else if (isSelected) {
                    seatStyle = 'bg-brand-600 border-brand-700 text-white font-bold scale-[1.05] shadow-lg shadow-brand-500/20';
                  }

                  return (
                    <button
                      key={seat._id}
                      onClick={() => !isBooked && !isReservedByOthers && toggleSeatSelection(seat.seatNumber)}
                      disabled={isBooked || isReservedByOthers}
                      className={`h-10 sm:h-12 w-full rounded-xl flex items-center justify-center text-xs font-semibold border transition-all ${seatStyle}`}
                      title={`Seat ${seat.seatNumber} (${isBooked ? 'Booked' : isReservedByOthers ? 'Reserved' : 'Available'})`}
                    >
                      {seat.seatNumber}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grid Legends */}
            <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/70 pt-6">
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded-md border border-brand-300 dark:border-brand-800 bg-transparent" />
                <span>Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded-md border border-brand-700 bg-brand-600" />
                <span>Selected</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded-md border border-yellow-500/25 bg-yellow-500/15" />
                <span>Reserved</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded-md border border-red-500/25 bg-red-500/15" />
                <span>Booked</span>
              </div>
            </div>
          </div>

          {/* Action Module: Reserving or Checking Out */}
          <div className="mt-8 border-t border-slate-100 dark:border-slate-800/70 pt-6">
            {!activeRes ? (
              // Stage 1: Selection & Reservation
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Seats Selection</span>
                  <p className="text-lg font-bold text-slate-800 dark:text-white mt-0.5">
                    {selectedSeats.length === 0 ? 'No seats selected' : `${selectedSeats.length} seat(s) chosen`}
                  </p>
                  {selectedSeats.length > 0 && (
                    <p className="text-xs text-brand-600 dark:text-brand-400 font-semibold mt-1">
                      Seats: {selectedSeats.sort((a,b)=>a-b).join(', ')}
                    </p>
                  )}
                </div>

                <button
                  onClick={handleReserve}
                  disabled={selectedSeats.length === 0 || isReserving}
                  className="w-full sm:w-auto py-3.5 px-8 rounded-2xl flex items-center justify-center gap-2 font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-md shadow-brand-500/20 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
                >
                  {isReserving ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                  ) : (
                    <>
                      <Ticket className="h-5 w-5" />
                      <span>Reserve selected seats</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              // Stage 2: Reservation Active & Confirming Checkout
              <div className="rounded-2xl bg-amber-500/5 dark:bg-yellow-500/5 border border-yellow-500/20 p-5 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div>
                  <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-450 font-bold text-sm">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-yellow-500"></span>
                    </span>
                    <span>Seats Held Temporarily!</span>
                  </div>
                  <h4 className="text-2xl font-black text-slate-800 dark:text-white mt-1">
                    Expires in: <span className="text-yellow-600 dark:text-yellow-400">{formatTime()}</span>
                  </h4>
                  <p className="text-xs text-slate-500 mt-2 font-medium">
                    Your reserved seats ({activeRes.seatNumbers.sort((a,b)=>a-b).join(', ')}) are locked for 10 minutes. Click below to confirm booking.
                  </p>
                </div>

                <button
                  onClick={handleConfirmBooking}
                  disabled={isBooking}
                  className="w-full sm:w-auto py-4 px-8 rounded-2xl flex items-center justify-center gap-2 font-black text-base bg-brand-600 hover:bg-brand-700 text-white shadow-lg shadow-brand-500/20 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {isBooking ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                  ) : (
                    <>
                      <Ticket className="h-5 w-5" />
                      <span>Confirm & Book Now</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventDetails;
