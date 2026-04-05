import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import jsQR from 'jsqr';

const TicketChecker = () => {
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [events, setEvents] = useState([]);
  const [seatMap, setSeatMap] = useState([]);
  const [scanResult, setScanResult] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);
  const [manualInput, setManualInput] = useState('');
  const [bluetoothStatus, setBluetoothStatus] = useState('disconnected');
  const [bluetoothDevice, setBluetoothDevice] = useState(null);
  const [validationMessage, setValidationMessage] = useState(null);
  const [highlightedSeats, setHighlightedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);
  const [stats, setStats] = useState({ total: 0, entered: 0, pending: 0 });

  // Theater layout definition
  const theaterLayout = {
    rows: 8,
    seatsPerRow: [8, 10, 12, 12, 12, 10, 8, 6],
    rowLabels: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
  };

  // Fetch currently screening events
  useEffect(() => {
    fetchScreeningEvents();
  }, []);

  const fetchScreeningEvents = async () => {
    try {
      const [moviesRes, bookingsRes] = await Promise.all([
        axios.get('http://localhost:8080/api/movies'),
        axios.get('http://localhost:8080/api/admin/bookings')
      ]);
      
      // Create events from bookings that have confirmed status
      const bookings = bookingsRes.data;
      const movies = moviesRes.data;
      
      // Group bookings by movie + theater + showTime to create events
      const eventMap = {};
      bookings.forEach(booking => {
        if (booking.status === 'confirmed') {
          const key = `${booking.movieId}-${booking.theater}-${booking.showTime}-${booking.date}`;
          if (!eventMap[key]) {
            const movie = movies.find(m => m.movieId === booking.movieId) || {};
            eventMap[key] = {
              id: key,
              movieId: booking.movieId,
              movieTitle: booking.movieTitle || movie.title,
              theater: booking.theater,
              showTime: booking.showTime,
              date: booking.date,
              posterUrl: booking.posterUrl || movie.posterUrl,
              bookings: [],
              totalSeats: 0,
              occupiedSeats: []
            };
          }
          eventMap[key].bookings.push(booking);
          const seats = Array.isArray(booking.seats) ? booking.seats : [booking.seats];
          eventMap[key].totalSeats += seats.length;
        }
      });

      setEvents(Object.values(eventMap));
      setLoading(false);
    } catch (error) {
      console.error('Error fetching events:', error);
      setLoading(false);
    }
  };

  // Build seat map when event is selected
  useEffect(() => {
    if (selectedEvent) {
      buildSeatMap();
      updateStats();
    }
  }, [selectedEvent, scanHistory]);

  const buildSeatMap = () => {
    const seats = [];
    const bookedSeats = new Set();
    const occupiedSeats = new Set(selectedEvent.occupiedSeats || []);

    // Collect all booked seats for this event
    selectedEvent.bookings.forEach(booking => {
      const seatList = Array.isArray(booking.seats) ? booking.seats : [booking.seats];
      seatList.forEach(seat => {
        if (typeof seat === 'object') {
          bookedSeats.add(`${seat.row}${seat.number}`);
        } else {
          bookedSeats.add(seat);
        }
      });
    });

    for (let row = 0; row < theaterLayout.rows; row++) {
      const rowLabel = theaterLayout.rowLabels[row];
      for (let seat = 0; seat < theaterLayout.seatsPerRow[row]; seat++) {
        const seatId = `${rowLabel}${seat + 1}`;
        let status = 'vacant'; // default: vacant (no booking)
        
        if (bookedSeats.has(seatId)) {
          if (occupiedSeats.has(seatId)) {
            status = 'occupied'; // booked and customer has entered
          } else {
            status = 'booked'; // booked but customer hasn't arrived yet
          }
        }

        seats.push({
          id: seatId,
          row: rowLabel,
          number: seat + 1,
          status: status,
          isHighlighted: highlightedSeats.includes(seatId)
        });
      }
    }
    setSeatMap(seats);
  };

  const updateStats = () => {
    if (!selectedEvent) return;
    const allBookedSeats = new Set();
    selectedEvent.bookings.forEach(booking => {
      const seatList = Array.isArray(booking.seats) ? booking.seats : [booking.seats];
      seatList.forEach(seat => {
        if (typeof seat === 'object') {
          allBookedSeats.add(`${seat.row}${seat.number}`);
        } else {
          allBookedSeats.add(seat);
        }
      });
    });

    const occupied = new Set(selectedEvent.occupiedSeats || []);
    setStats({
      total: allBookedSeats.size,
      entered: occupied.size,
      pending: allBookedSeats.size - occupied.size
    });
  };

  // Bluetooth connection simulation
  const connectBluetooth = async () => {
    setBluetoothStatus('connecting');
    
    // Check if Web Bluetooth API is available
    if (navigator.bluetooth) {
      try {
        // Try real Web Bluetooth first
        const device = await navigator.bluetooth.requestDevice({
          acceptAllDevices: true,
          optionalServices: ['generic_access']
        });
        setBluetoothDevice(device.name || 'Unknown Device');
        setBluetoothStatus('connected');
        
        // Listen for disconnection
        device.addEventListener('gattserverdisconnected', () => {
          setBluetoothStatus('disconnected');
          setBluetoothDevice(null);
        });
      } catch (err) {
        // User cancelled or no device found - fall back to simulation
        simulateBluetoothConnection();
      }
    } else {
      // Fallback: simulate Bluetooth connection
      simulateBluetoothConnection();
    }
  };

  const simulateBluetoothConnection = () => {
    setBluetoothStatus('connecting');
    setTimeout(() => {
      setBluetoothStatus('connected');
      setBluetoothDevice('Mobile Scanner (Simulated)');
    }, 2000);
  };

  const disconnectBluetooth = () => {
    setBluetoothStatus('disconnected');
    setBluetoothDevice(null);
  };

  // Listen for Bluetooth data (simulated via WebSocket or manual input)
  useEffect(() => {
    if (bluetoothStatus === 'connected') {
      // Set up listener for incoming scan data
      const handleBluetoothData = (event) => {
        if (event.detail && event.detail.scanData) {
          processScannedData(event.detail.scanData);
        }
      };
      window.addEventListener('bluetooth-scan', handleBluetoothData);
      return () => window.removeEventListener('bluetooth-scan', handleBluetoothData);
    }
  }, [bluetoothStatus, selectedEvent]);

  // Decode and validate scanned barcode
  const decodeAndValidate = useCallback((rawData) => {
    try {
      const ticketData = JSON.parse(rawData);
      
      // Validate required fields
      if (!ticketData.tid || !ticketData.mid || !ticketData.seats || !ticketData.hash) {
        return {
          valid: false,
          error: 'Invalid ticket format',
          message: 'The scanned code does not contain valid ticket data.',
          type: 'invalid_format'
        };
      }

      // Validate the hash (simple validation)
      const expectedHashBase = `MB-${ticketData.bid}-${ticketData.mid}-${ticketData.uid}-${ticketData.ts}`;
      if (!ticketData.hash || !ticketData.hash.startsWith('MB')) {
        return {
          valid: false,
          error: 'Ticket validation failed',
          message: 'The ticket authentication code is invalid.',
          type: 'invalid_hash'
        };
      }

      // Check if this is for the correct event
      if (selectedEvent) {
        const eventMovieId = selectedEvent.movieId;
        if (parseInt(ticketData.mid) !== parseInt(eventMovieId)) {
          return {
            valid: false,
            error: 'Wrong Event!',
            message: `This ticket is for "${ticketData.mt}" but the selected event is "${selectedEvent.movieTitle}". Customer is trying to enter the wrong screening.`,
            type: 'wrong_event',
            ticketData
          };
        }

        // Check show time match
        if (ticketData.st !== selectedEvent.showTime) {
          return {
            valid: false,
            error: 'Wrong Showtime!',
            message: `This ticket is for ${ticketData.st} but the current event is at ${selectedEvent.showTime}.`,
            type: 'wrong_showtime',
            ticketData
          };
        }
      }

      // Check if already scanned
      const alreadyScanned = scanHistory.find(s => s.ticketId === ticketData.tid);
      if (alreadyScanned) {
        return {
          valid: false,
          error: 'Already Scanned',
          message: `This ticket has already been scanned at ${new Date(alreadyScanned.timestamp).toLocaleTimeString()}.`,
          type: 'duplicate',
          ticketData
        };
      }

      // Valid ticket
      return {
        valid: true,
        message: 'Ticket is valid. Entry granted!',
        type: 'success',
        ticketData
      };

    } catch (e) {
      return {
        valid: false,
        error: 'Unreadable Code',
        message: 'Could not decode the scanned data. The QR code may be damaged.',
        type: 'parse_error'
      };
    }
  }, [selectedEvent, scanHistory]);

  const processScannedData = useCallback((rawData) => {
    setScanning(true);
    
    // Simulate scanning delay
    setTimeout(() => {
      const result = decodeAndValidate(rawData);
      setScanResult(result);
      setScanning(false);

      if (result.valid && result.ticketData) {
        const seats = Array.isArray(result.ticketData.seats)
          ? result.ticketData.seats
          : [result.ticketData.seats];

        // Add to scan history
        const scanEntry = {
          ticketId: result.ticketData.tid,
          bookingId: result.ticketData.bid,
          userName: result.ticketData.usr,
          movieTitle: result.ticketData.mt,
          seats: seats,
          timestamp: Date.now(),
          status: 'entered'
        };
        setScanHistory(prev => [scanEntry, ...prev]);

        // Mark seats as occupied
        setSelectedEvent(prev => ({
          ...prev,
          occupiedSeats: [...(prev.occupiedSeats || []), ...seats]
        }));

        // Highlight the customer's seats temporarily
        setHighlightedSeats(seats);
        setTimeout(() => setHighlightedSeats([]), 5000);

        setValidationMessage({
          type: 'success',
          title: '✅ Entry Granted',
          message: `Welcome, ${result.ticketData.usr}!`,
          seats: seats,
          time: new Date().toLocaleTimeString()
        });
      } else {
        setValidationMessage({
          type: 'error',
          title: `❌ ${result.error}`,
          message: result.message,
          time: new Date().toLocaleTimeString()
        });
      }

      // Auto-dismiss validation message after 8 seconds
      setTimeout(() => setValidationMessage(null), 8000);
    }, 800);
  }, [decodeAndValidate]);

  // Handle manual QR input (simulating Bluetooth transfer)
  const handleManualScan = () => {
    if (!manualInput.trim()) return;
    if (!selectedEvent) {
      alert('Please select an event first!');
      return;
    }
    processScannedData(manualInput.trim());
    setManualInput('');
    setShowScanModal(false);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!selectedEvent) {
      alert('Please select an event first!');
      e.target.value = null; // reset input
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = img.width;
        canvas.height = img.height;
        context.drawImage(img, 0, 0, img.width, img.height);
        
        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        
        if (code) {
          processScannedData(code.data);
        } else {
          alert('Could not find a valid QR code in the image.');
        }
      };
      img.onerror = () => alert('Failed to load image.');
      img.src = event.target.result;
    };
    reader.onabort = () => alert('Upload aborted.');
    reader.onerror = () => alert('Failed to read file.');
    reader.readAsDataURL(file);

    e.target.value = null; // reset input
  };

  // Simulate receiving data from Bluetooth
  const simulateBluetoothScan = (bookingIndex) => {
    if (!selectedEvent || !selectedEvent.bookings[bookingIndex]) return;
    const booking = selectedEvent.bookings[bookingIndex];
    
    // Create mock QR data that matches the ticket format
    const mockQRData = JSON.stringify({
      tid: `TKT-${booking.id}-${Date.now()}`,
      bid: booking.id,
      mid: booking.movieId,
      mt: booking.movieTitle,
      th: booking.theater,
      st: booking.showTime,
      dt: booking.date,
      seats: booking.seats,
      usr: booking.userName || 'Customer',
      uid: booking.userId,
      total: booking.total,
      ts: Date.now(),
      hash: `MB-${booking.id}-${booking.movieId}`
    });

    // Dispatch as Bluetooth event
    const event = new CustomEvent('bluetooth-scan', {
      detail: { scanData: mockQRData }
    });
    window.dispatchEvent(event);
  };

  const getSeatColor = (status, isHighlighted) => {
    if (isHighlighted) return 'highlighted';
    switch (status) {
      case 'vacant': return 'seat-vacant';
      case 'booked': return 'seat-booked-pending';
      case 'occupied': return 'seat-occupied';
      default: return 'seat-vacant';
    }
  };

  if (loading) {
    return (
      <div className="ticket-checker-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading screening events...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="ticket-checker-container">
      {/* Header */}
      <div className="checker-header">
        <div className="checker-header-left">
          <h1 className="checker-title">🎬 Theater Entry System</h1>
          <p className="checker-subtitle">Scan tickets and manage theater entry</p>
        </div>
        <div className="checker-header-right">
          <div className={`bluetooth-status ${bluetoothStatus}`}>
            <div className="bt-icon">
              {bluetoothStatus === 'connected' ? '📶' : bluetoothStatus === 'connecting' ? '🔄' : '📵'}
            </div>
            <div className="bt-info">
              <span className="bt-label">Bluetooth</span>
              <span className="bt-state">{bluetoothStatus === 'connected' ? bluetoothDevice : bluetoothStatus}</span>
            </div>
            {bluetoothStatus === 'disconnected' ? (
              <button className="bt-btn connect" onClick={connectBluetooth}>Connect</button>
            ) : bluetoothStatus === 'connected' ? (
              <button className="bt-btn disconnect" onClick={disconnectBluetooth}>Disconnect</button>
            ) : (
              <div className="bt-connecting-spinner"></div>
            )}
          </div>
        </div>
      </div>

      {/* Event Selection */}
      {!selectedEvent ? (
        <div className="event-selection-section">
          <h2>Select Currently Screening Event</h2>
          {events.length === 0 ? (
            <div className="no-events">
              <div className="no-events-icon">🎭</div>
              <h3>No Active Events</h3>
              <p>There are no events with confirmed bookings currently. Please create bookings first.</p>
            </div>
          ) : (
            <div className="events-grid">
              {events.map((event) => (
                <div 
                  key={event.id} 
                  className="event-card" 
                  onClick={() => setSelectedEvent(event)}
                >
                  <div className="event-poster">
                    <img src={event.posterUrl} alt={event.movieTitle} onError={(e) => { e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect fill="%231a1a1a" width="300" height="400"/><text fill="%23666" x="150" y="200" text-anchor="middle" font-size="20">🎬</text></svg>'; }} />
                    <div className="event-live-badge">
                      <span className="live-dot"></span>
                      NOW SCREENING
                    </div>
                  </div>
                  <div className="event-info">
                    <h3>{event.movieTitle}</h3>
                    <div className="event-meta">
                      <span>🎭 {event.theater}</span>
                      <span>🕐 {event.showTime}</span>
                      <span>📅 {new Date(event.date).toLocaleDateString()}</span>
                      <span>🎫 {event.totalSeats} tickets sold</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Selected Event Header */}
          <div className="selected-event-header">
            <div className="selected-event-info">
              <button className="back-to-events" onClick={() => {
                setSelectedEvent(null);
                setScanHistory([]);
                setScanResult(null);
                setHighlightedSeats([]);
                setValidationMessage(null);
              }}>
                ← Back to Events
              </button>
              <h2>{selectedEvent.movieTitle}</h2>
              <div className="event-details-row">
                <span>🎭 {selectedEvent.theater}</span>
                <span>🕐 {selectedEvent.showTime}</span>
                <span>📅 {new Date(selectedEvent.date).toLocaleDateString()}</span>
              </div>
            </div>
            <div className="entry-stats">
              <div className="stat-box">
                <span className="stat-num">{stats.total}</span>
                <span className="stat-txt">Total Tickets</span>
              </div>
              <div className="stat-box entered">
                <span className="stat-num">{stats.entered}</span>
                <span className="stat-txt">Entered</span>
              </div>
              <div className="stat-box pending">
                <span className="stat-num">{stats.pending}</span>
                <span className="stat-txt">Pending</span>
              </div>
            </div>
          </div>

          {/* Main Content Grid */}
          <div className="checker-main-grid">
            {/* Seat Map */}
            <div className="seat-map-section">
              <h3>Theater Seating Map</h3>
              <div className="seat-map-legend">
                <div className="legend-item">
                  <div className="legend-color seat-vacant"></div>
                  <span>Vacant</span>
                </div>
                <div className="legend-item">
                  <div className="legend-color seat-booked-pending"></div>
                  <span>Booked (Not Arrived)</span>
                </div>
                <div className="legend-item">
                  <div className="legend-color seat-occupied"></div>
                  <span>Occupied</span>
                </div>
                <div className="legend-item">
                  <div className="legend-color highlighted"></div>
                  <span>Just Entered</span>
                </div>
              </div>

              <div className="checker-theater-screen">
                <div className="screen-bar">SCREEN</div>
              </div>

              <div className="checker-seat-grid">
                {theaterLayout.rowLabels.map((rowLabel, rowIndex) => (
                  <div key={rowLabel} className="checker-seat-row">
                    <span className="checker-row-label">{rowLabel}</span>
                    <div className="checker-seats-in-row">
                      {seatMap
                        .filter(seat => seat.row === rowLabel)
                        .map(seat => (
                          <div
                            key={seat.id}
                            className={`checker-seat ${getSeatColor(seat.status, seat.isHighlighted)}`}
                            title={`${seat.id} - ${seat.status}`}
                          >
                            {seat.number}
                          </div>
                        ))}
                    </div>
                    <span className="checker-row-label">{rowLabel}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Scan Section */}
            <div className="scan-section">
              {/* Validation Result */}
              {validationMessage && (
                <div className={`validation-result ${validationMessage.type}`}>
                  <div className="validation-icon">
                    {validationMessage.type === 'success' ? '✅' : '❌'}
                  </div>
                  <div className="validation-content">
                    <h4>{validationMessage.title}</h4>
                    <p>{validationMessage.message}</p>
                    {validationMessage.seats && (
                      <div className="validation-seats">
                        <span>Assigned Seats: </span>
                        {validationMessage.seats.map(s => (
                          <span key={s} className="seat-badge">{s}</span>
                        ))}
                      </div>
                    )}
                    <span className="validation-time">{validationMessage.time}</span>
                  </div>
                </div>
              )}

              {/* Scan Actions */}
              <div className="scan-actions-card">
                <h3>Scan Ticket</h3>
                
                {/* Image Upload Input */}
                <div className="scan-input-group" style={{ marginBottom: '15px' }}>
                  <input
                    type="file"
                    accept="image/*"
                    id="qr-upload"
                    style={{ display: 'none' }}
                    onChange={handleImageUpload}
                    disabled={scanning}
                  />
                  <label htmlFor="qr-upload" className="btn btn-primary scan-btn" style={{ width: '100%', display: 'block', textAlign: 'center', cursor: 'pointer' }}>
                    {scanning ? '🔄 Validating...' : '📤 Upload QR Image'}
                  </label>
                </div>

                {/* Manual QR Data Input (simulates Bluetooth transfer) */}
                <div className="scan-input-group">
                  <textarea
                    className="scan-input"
                    placeholder="Paste QR code data here (simulates Bluetooth scan transfer)..."
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    rows={4}
                  />
                  <button
                    className="btn btn-primary scan-btn"
                    onClick={handleManualScan}
                    disabled={!manualInput.trim() || scanning}
                  >
                    {scanning ? '🔄 Validating...' : '📷 Process Scan'}
                  </button>
                </div>

                {/* Quick Simulate section - simulate scanning for existing bookings */}
                <div className="simulate-section">
                  <h4>Quick Simulate (Test Scanner)</h4>
                  <p className="simulate-desc">
                    Click a booking below to simulate scanning its QR code via Bluetooth:
                  </p>
                  <div className="simulate-bookings">
                    {selectedEvent.bookings.map((booking, index) => {
                      const seats = Array.isArray(booking.seats) ? booking.seats : [booking.seats];
                      const isScanned = scanHistory.some(s => 
                        s.bookingId === booking.id
                      );
                      return (
                        <button
                          key={booking.id}
                          className={`simulate-booking-btn ${isScanned ? 'scanned' : ''}`}
                          onClick={() => !isScanned && simulateBluetoothScan(index)}
                          disabled={isScanned}
                        >
                          <span className="sim-icon">{isScanned ? '✅' : '🎫'}</span>
                          <span className="sim-name">{booking.userName || 'Customer'}</span>
                          <span className="sim-seats">Seats: {seats.join(', ')}</span>
                          {isScanned && <span className="sim-status">Entered</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Scan History */}
              <div className="scan-history-card">
                <h3>Scan History ({scanHistory.length})</h3>
                {scanHistory.length === 0 ? (
                  <div className="no-scans">
                    <p>No tickets scanned yet for this event.</p>
                  </div>
                ) : (
                  <div className="scan-history-list">
                    {scanHistory.map((scan, index) => (
                      <div key={index} className="scan-history-item">
                        <div className="scan-item-icon">
                          {scan.status === 'entered' ? '✅' : '❌'}
                        </div>
                        <div className="scan-item-details">
                          <span className="scan-item-name">{scan.userName}</span>
                          <span className="scan-item-seats">
                            Seats: {Array.isArray(scan.seats) ? scan.seats.join(', ') : scan.seats}
                          </span>
                          <span className="scan-item-time">
                            {new Date(scan.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <div className={`scan-item-status ${scan.status}`}>
                          {scan.status}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default TicketChecker;
