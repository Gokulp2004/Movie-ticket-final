import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';

const TicketView = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const ticketRef = useRef(null);
  const [ticket, setTicket] = useState(null);
  const [animateIn, setAnimateIn] = useState(false);

  useEffect(() => {
    if (location.state && location.state.ticket) {
      setTicket(location.state.ticket);
      setTimeout(() => setAnimateIn(true), 100);
    } else {
      // Try to get from localStorage
      const savedTicket = localStorage.getItem('lastTicket');
      if (savedTicket) {
        setTicket(JSON.parse(savedTicket));
        setTimeout(() => setAnimateIn(true), 100);
      }
    }
  }, [location.state]);

  const generateTicketCode = (ticket) => {
    if (!ticket) return '';
    const data = {
      tid: ticket.ticketId,
      bid: ticket.bookingId,
      mid: ticket.movieId,
      mt: ticket.movieTitle,
      th: ticket.theater,
      st: ticket.showTime,
      dt: ticket.date,
      seats: ticket.seats,
      usr: ticket.userName,
      uid: ticket.userId,
      total: ticket.total,
      ts: ticket.timestamp,
      hash: ticket.validationHash
    };
    return JSON.stringify(data);
  };

  const handlePrint = () => {
    window.print();
  };

  if (!ticket) {
    return (
      <div className="ticket-view-container">
        <div className="ticket-not-found">
          <div className="ticket-error-icon">🎫</div>
          <h2>No Ticket Found</h2>
          <p>Please complete a booking to view your ticket.</p>
          <button className="btn btn-primary" onClick={() => navigate('/movies')}>
            Browse Movies
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ticket-view-container">
      <div className={`ticket-success-banner ${animateIn ? 'animate-in' : ''}`}>
        <div className="success-icon-wrapper">
          <div className="success-icon">✓</div>
        </div>
        <h1>Booking Confirmed!</h1>
        <p>Your tickets have been booked successfully. Show the QR code at the entrance.</p>
      </div>

      <div className={`ticket-card ${animateIn ? 'animate-in' : ''}`} ref={ticketRef}>
        <div className="ticket-card-inner">
          {/* Left side - Movie info */}
          <div className="ticket-left">
            <div className="ticket-cinema-logo">
              <span className="cinema-icon">🎬</span>
              <span className="cinema-name">MovieBook</span>
            </div>
            <div className="ticket-movie-title">{ticket.movieTitle}</div>
            <div className="ticket-details-grid">
              <div className="ticket-detail">
                <span className="detail-label">DATE</span>
                <span className="detail-value">{new Date(ticket.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
              </div>
              <div className="ticket-detail">
                <span className="detail-label">TIME</span>
                <span className="detail-value">{ticket.showTime}</span>
              </div>
              <div className="ticket-detail">
                <span className="detail-label">THEATER</span>
                <span className="detail-value">{ticket.theater}</span>
              </div>
              <div className="ticket-detail">
                <span className="detail-label">SEATS</span>
                <span className="detail-value seats-value">
                  {Array.isArray(ticket.seats) ? ticket.seats.join(', ') : ticket.seats}
                </span>
              </div>
              <div className="ticket-detail">
                <span className="detail-label">GUEST</span>
                <span className="detail-value">{ticket.userName}</span>
              </div>
              <div className="ticket-detail">
                <span className="detail-label">AMOUNT PAID</span>
                <span className="detail-value price-value">₹{ticket.total}</span>
              </div>
            </div>
            <div className="ticket-id-section">
              <span className="ticket-id-label">TICKET ID</span>
              <span className="ticket-id-value">{ticket.ticketId}</span>
            </div>
          </div>

          {/* Divider */}
          <div className="ticket-divider">
            <div className="divider-circle top"></div>
            <div className="divider-line"></div>
            <div className="divider-circle bottom"></div>
          </div>

          {/* Right side - QR Code */}
          <div className="ticket-right">
            <div className="qr-section">
              <div className="qr-label">SCAN FOR ENTRY</div>
              <div className="qr-code-wrapper">
                <QRCodeSVG
                  value={generateTicketCode(ticket)}
                  size={200}
                  bgColor="#ffffff"
                  fgColor="#000000"
                  level="H"
                  includeMargin={true}
                />
              </div>
              <div className="qr-instructions">
                Show this QR code at the theater entrance
              </div>
            </div>
            <div className="ticket-status-badge">
              <span className="status-dot"></span>
              VALID
            </div>
          </div>
        </div>

        {/* Bottom strip */}
        <div className="ticket-bottom-strip">
          <div className="strip-item">
            <span>🍿</span> Enjoy your movie!
          </div>
          <div className="strip-item">
            Booking #{ticket.bookingId}
          </div>
        </div>
      </div>

      <div className={`ticket-actions ${animateIn ? 'animate-in' : ''}`}>
        <button className="btn btn-primary" onClick={handlePrint}>
          🖨️ Print Ticket
        </button>
        <button className="btn btn-outline" onClick={() => navigate('/dashboard')}>
          Go to Dashboard
        </button>
        <button className="btn btn-outline" onClick={() => navigate('/movies')}>
          Book Another Movie
        </button>
      </div>
    </div>
  );
};

export default TicketView;
