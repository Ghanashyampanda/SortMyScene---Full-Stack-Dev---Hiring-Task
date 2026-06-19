import React, { useContext } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CheckCircle, Printer, Calendar, MapPin, User, Ticket, Home } from 'lucide-react';

const BookingConfirmation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const booking = location.state?.booking;

  if (!booking) {
    return (
      <div className="min-h-[calc(100vh-68px)] flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-2xl font-bold mb-2">No Booking Data Found</h2>
        <p className="text-sm text-slate-500 mb-6">You might have reloaded or navigated to this page directly.</p>
        <Link to="/" className="px-6 py-2 rounded-xl bg-brand-600 text-white font-semibold shadow-md">
          Return to Events
        </Link>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-[calc(100vh-68px)] py-12 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto print:p-0 print:my-0">
      {/* Print-Only Styles */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body {
            background: white !important;
            color: black !important;
          }
          nav, button, a, .no-print {
            display: none !important;
          }
          .print-container {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
            max-width: 100% !important;
          }
          .ticket-border {
            border: 2px dashed #000 !important;
          }
        }
      `}} />

      <div className="print-container">
        {/* Success Header */}
        <div className="text-center mb-8 no-print">
          <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4 animate-bounce" />
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">Booking Confirmed!</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">
            Your payment was processed and seats have been booked. See you at the scene!
          </p>
        </div>

        {/* Ticket Board */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-xl overflow-hidden relative ticket-border">
          {/* Top colored band */}
          <div className="h-4 w-full bg-gradient-to-r from-brand-500 to-indigo-600" />
          
          <div className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 dark:border-slate-800/80 pb-6">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Booking reference</span>
                <h3 className="text-lg font-mono font-bold text-slate-850 dark:text-white tracking-wider">
                  #{booking.bookingId}
                </h3>
              </div>
              <div className="bg-green-500/10 text-green-600 dark:text-green-400 py-1.5 px-4 rounded-full text-xs font-bold border border-green-500/20 uppercase tracking-wide">
                Confirmed
              </div>
            </div>

            {/* Event Specific Details */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <h4 className="text-[10px] font-bold text-slate-450 uppercase tracking-wider mb-1">Event</h4>
                  <p className="text-lg font-extrabold text-slate-800 dark:text-white leading-tight">
                    {booking.event?.name}
                  </p>
                </div>

                <div className="flex items-start gap-2.5">
                  <Calendar className="h-4.5 w-4.5 text-brand-500 mt-0.5" />
                  <div>
                    <h5 className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Date & Time</h5>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {booking.event?.dateTime ? formatDate(booking.event.dateTime) : 'N/A'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4.5 w-4.5 text-indigo-500 mt-0.5" />
                  <div>
                    <h5 className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Venue</h5>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {booking.event?.venue}
                    </p>
                  </div>
                </div>
              </div>

              {/* Attendee & Seats Info */}
              <div className="space-y-4 sm:border-l sm:border-slate-100 sm:dark:border-slate-800/80 sm:pl-6">
                <div>
                  <h4 className="text-[10px] font-bold text-slate-450 uppercase tracking-wider mb-1">Attendee</h4>
                  <p className="text-sm font-bold text-slate-800 dark:text-white">
                    {user?.name || 'Valued Guest'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {user?.email || ''}
                  </p>
                </div>

                <div className="flex items-start gap-2.5">
                  <Ticket className="h-4.5 w-4.5 text-teal-500 mt-0.5" />
                  <div>
                    <h5 className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Booked Seats</h5>
                    <p className="text-sm font-extrabold text-brand-600 dark:text-brand-400">
                      {booking.seatNumbers ? booking.seatNumbers.sort((a,b)=>a-b).join(', ') : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <User className="h-4.5 w-4.5 text-slate-450 mt-0.5" />
                  <div>
                    <h5 className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Quantity</h5>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-350">
                      {booking.seatNumbers?.length || 0} Ticket(s)
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Dash Tear-off Line */}
            <div className="relative my-8 border-t-2 border-dashed border-slate-100 dark:border-slate-800/80">
              <div className="absolute top-1/2 left-0 -translate-y-1/2 -translate-x-1/2 h-6 w-6 rounded-full bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800/50 no-print" />
              <div className="absolute top-1/2 right-0 -translate-y-1/2 translate-x-1/2 h-6 w-6 rounded-full bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800/50 no-print" />
            </div>

            {/* QR Scanner Placeholder */}
            <div className="flex flex-col items-center justify-center p-4">
              {/* Stylized CSS QR Code block */}
              <div className="h-28 w-28 bg-slate-100 dark:bg-slate-800 p-2 rounded-xl flex items-center justify-center border border-slate-200 dark:border-slate-700/60 shadow-inner">
                <div className="grid grid-cols-3 gap-1 w-full h-full">
                  <div className="bg-slate-900 dark:bg-slate-200 rounded-sm" />
                  <div className="bg-slate-900 dark:bg-slate-200 rounded-sm" />
                  <div className="border-2 border-slate-900 dark:border-slate-200" />
                  <div className="border-2 border-slate-900 dark:border-slate-200" />
                  <div className="bg-slate-900 dark:bg-slate-200 rounded-sm" />
                  <div className="bg-slate-900 dark:bg-slate-200 rounded-sm" />
                  <div className="bg-slate-900 dark:bg-slate-200 rounded-sm" />
                  <div className="border border-slate-900 dark:border-slate-200" />
                  <div className="bg-slate-900 dark:bg-slate-200 rounded-sm" />
                </div>
              </div>
              <span className="text-[9px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-semibold mt-3">
                Scan at entrance gate
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center items-center no-print">
          <button
            onClick={handlePrint}
            className="w-full sm:w-auto flex items-center justify-center gap-2 py-3 px-6 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold transition-all shadow-md shadow-brand-500/15"
          >
            <Printer className="h-5 w-5" />
            <span>Download / Print Ticket</span>
          </button>
          
          <button
            onClick={() => navigate('/')}
            className="w-full sm:w-auto flex items-center justify-center gap-2 py-3 px-6 rounded-2xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-750 dark:text-slate-350 font-bold transition-all"
          >
            <Home className="h-5 w-5" />
            <span>Back to Events</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingConfirmation;
