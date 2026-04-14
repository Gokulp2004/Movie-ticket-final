import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { validateField, sanitizeInput, sanitizeSQL, isValidGmail, gmailValidation, isValidPhone } from '../utils/validation';

const EnhancedDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    bio: ''
  });
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelBooking, setCancelBooking] = useState(null);
  const [cancelResult, setCancelResult] = useState(null);
  const [refundPolicy, setRefundPolicy] = useState(null);
  const [showRefundPolicy, setShowRefundPolicy] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileData({
        fullName: user.fullName || '',
        email: user.email || '',
        phoneNumber: user.phoneNumber || '',
        bio: user.bio || ''
      });
      fetchUserBookings();
      fetchRefundPolicy();
    }
  }, [user]);

  // Refresh bookings when component gains focus
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && user) {
        fetchUserBookings();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [user]);

  const fetchUserBookings = async () => {
    try {
      const userId = user?.id || 1;
      console.log('Fetching bookings for user:', userId);
      const response = await axios.get(`http://localhost:8080/api/bookings/user/${userId}`);
      console.log('Bookings received:', response.data);
      setBookings(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      setLoading(false);
    }
  };

  const fetchRefundPolicy = async () => {
    try {
      const response = await axios.get('http://localhost:8080/api/refund-policy');
      setRefundPolicy(response.data);
    } catch (error) {
      console.error('Error fetching refund policy:', error);
    }
  };

  const handleProfileChange = (e) => {
    setProfileData({
      ...profileData,
      [e.target.name]: e.target.value
    });
  };

  const handleSaveProfile = async () => {
    const newErrors = {};
    
    // Validate full name using centralized validation
    const fullNameValidation = validateField('fullName', profileData.fullName);
    if (!fullNameValidation.valid) {
      newErrors.fullName = fullNameValidation.message;
    }

    // Validate email using Gmail validation
    if (!isValidGmail(profileData.email)) {
      newErrors.email = 'Please enter a valid Gmail address (username@gmail.com)';
    }

    // Validate phone number (exactly 10 digits)
    if (profileData.phoneNumber && !isValidPhone(profileData.phoneNumber)) {
      newErrors.phoneNumber = 'Please enter exactly 10 digits for phone number';
    }

    if (Object.keys(newErrors).length > 0) {
      // Show validation errors
      const errorMessages = Object.values(newErrors).join('\n');
      alert(`Please fix the following errors:\n${errorMessages}`);
      return;
    }

    setSaving(true);
    try {
      // Sanitize all inputs before sending to backend
      const sanitizedData = {
        fullName: sanitizeSQL(sanitizeInput(profileData.fullName)),
        email: sanitizeSQL(sanitizeInput(profileData.email)),
        phoneNumber: sanitizeSQL(sanitizeInput(profileData.phoneNumber)),
        bio: sanitizeSQL(sanitizeInput(profileData.bio))
      };

      // Simulate API call to update profile
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Update localStorage with new data (since backend doesn't support user updates)
      const updatedUser = { ...user, ...sanitizedData };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      alert('Profile updated successfully!');
      setSaving(false);
      
      // Force a re-render to show updated data
      window.location.reload();
    } catch (error) {
      console.error('Error updating profile:', error);
      alert('Failed to update profile. Please try again.');
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'confirmed': return 'confirmed';
      case 'pending': return 'pending';
      case 'cancelled': return 'cancelled';
      default: return '';
    }
  };

  // ========== CANCEL BOOKING FLOW ==========
  const openCancelModal = (booking) => {
    setCancelBooking(booking);
    setCancelResult(null);
    setShowCancelModal(true);
  };

  const closeCancelModal = () => {
    setShowCancelModal(false);
    setCancelBooking(null);
    setCancelResult(null);
  };

  const getEstimatedRefund = (booking) => {
    const showDate = new Date(booking.date);
    const timeParts = booking.showTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (timeParts) {
      let hours = parseInt(timeParts[1]);
      const minutes = parseInt(timeParts[2]);
      const ampm = timeParts[3].toUpperCase();
      if (ampm === 'PM' && hours !== 12) hours += 12;
      if (ampm === 'AM' && hours === 12) hours = 0;
      showDate.setHours(hours, minutes, 0, 0);
    }

    const hoursUntil = (showDate.getTime() - Date.now()) / (1000 * 60 * 60);
    
    if (hoursUntil > 24) return { percent: 100, tier: 'full', hours: Math.round(hoursUntil) };
    if (hoursUntil >= 4) return { percent: 50, tier: 'partial', hours: Math.round(hoursUntil) };
    return { percent: 0, tier: 'none', hours: Math.max(0, Math.round(hoursUntil)) };
  };

  const confirmCancelBooking = async () => {
    if (!cancelBooking) return;
    setCancellingId(cancelBooking.id);

    try {
      const response = await axios.post(`http://localhost:8080/api/bookings/cancel/${cancelBooking.id}`);
      setCancelResult(response.data);
      // Refresh bookings list
      fetchUserBookings();
    } catch (error) {
      setCancelResult({ 
        error: true, 
        message: error.response?.data?.message || 'Failed to cancel booking.' 
      });
    } finally {
      setCancellingId(null);
    }
  };

  if (!user) {
    return (
      <div className="enhanced-dashboard">
        <div className="admin-header">
          <h1>Please Login</h1>
          <p>You need to be logged in to view your dashboard.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="enhanced-dashboard">
      <div className="admin-header">
        <h1>User Dashboard</h1>
        <div className="user-info">
          <span className="welcome-text">Welcome, {user.username}!</span>
          <span className="user-role-badge">{user.role}</span>
        </div>
      </div>

      <div className="admin-grid">
        {/* Profile Completion */}
        <div className="profile-completion">
          <h3>Complete Your Profile</h3>
          <div className="profile-form">
            <div className="form-group">
              <label>User ID:</label>
              <input type="text" value={user.id} disabled />
            </div>
            <div className="form-group">
              <label>Username:</label>
              <input type="text" value={user.username} disabled />
            </div>
            <div className="form-group">
              <label>Email:</label>
              <input 
                type="email" 
                name="email"
                value={profileData.email}
                onChange={handleProfileChange}
              />
            </div>
            <div className="form-group">
              <label>Full Name:</label>
              <input 
                type="text" 
                name="fullName"
                value={profileData.fullName}
                onChange={handleProfileChange}
                placeholder={profileData.fullName || "Not provided"}
              />
            </div>
            <div className="form-group">
              <label>Phone Number:</label>
              <input 
                type="tel" 
                name="phoneNumber"
                value={profileData.phoneNumber}
                maxLength="10"
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setProfileData({
                    ...profileData,
                    phoneNumber: digitsOnly
                  });
                }}
                placeholder="Enter 10-digit phone number"
              />
            </div>
            <button 
              className="save-profile-btn"
              onClick={handleSaveProfile}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </div>

        {/* Account Status */}
        <div className="admin-card">
          <h3>Account Status</h3>
          <div className="status-info">
            <div className="status-item">
              <span className="status-label">Account Type:</span>
              <span className="status-value">{user.role}</span>
            </div>
            <div className="status-item">
              <span className="status-label">Email:</span>
              <span className="status-value">{user.email}</span>
            </div>
            <div className="status-item">
              <span className="status-label">Full Name:</span>
              <span className="status-value">
                {user.fullName || "Not provided"}
              </span>
            </div>
            <div className="status-item">
              <span className="status-label">Account Status:</span>
              <span className="status-value status-active">Active</span>
            </div>
            <div className="status-item">
              <span className="status-label">Member Since:</span>
              <span className="status-value">
                {new Date(user.createdAt || Date.now()).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Current Bookings */}
      <div className="current-bookings">
        <div className="bookings-header-row">
          <h3>Your Current Movie Bookings</h3>
          <button 
            className="refund-policy-btn"
            onClick={() => setShowRefundPolicy(!showRefundPolicy)}
          >
            📋 Refund Policy
          </button>
        </div>

        {/* Refund Policy Panel */}
        {showRefundPolicy && refundPolicy && (
          <div className="refund-policy-panel">
            <div className="refund-policy-header">
              <h4>🎬 MovieBook Cancellation & Refund Policy</h4>
              <button className="refund-policy-close" onClick={() => setShowRefundPolicy(false)}>✕</button>
            </div>
            <div className="refund-policy-grid">
              {refundPolicy.policies.map(policy => (
                <div key={policy.id} className={`refund-policy-card refund-tier-${policy.id}`}>
                  <div className="refund-percent-badge">
                    {policy.refundPercent}%
                  </div>
                  <div className="refund-policy-window">{policy.window}</div>
                  <div className="refund-policy-desc">{policy.description}</div>
                </div>
              ))}
            </div>
            <div className="refund-policy-note">
              <span>💡</span> {refundPolicy.note}
            </div>
          </div>
        )}

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading your bookings...</p>
          </div>
        ) : bookings.length === 0 ? (
          <div className="no-bookings">
            <p>You haven't booked any movies yet.</p>
            <button 
              className="btn btn-primary"
              onClick={() => navigate('/movies')}
            >
              Browse Movies
            </button>
          </div>
        ) : (
          <div className="bookings-list">
            {bookings.map((booking) => (
              <div key={booking.id} className={`booking-item ${booking.status === 'cancelled' ? 'booking-cancelled' : ''}`}>
                <img 
                  src={booking.posterUrl} 
                  alt={booking.movieTitle}
                  className="booking-poster"
                />
                <div className="booking-details">
                  <h4 className="booking-title">{booking.movieTitle}</h4>
                  <div className="booking-info">
                    <span>Theater: {booking.theater}</span>
                    <span>Time: {booking.showTime}</span>
                    <span>Date: {new Date(booking.date).toLocaleDateString()}</span>
                    <span>Seats: {Array.isArray(booking.seats) ? booking.seats.map(seat => typeof seat === 'object' ? `${seat.row}${seat.number}` : seat).join(', ') : booking.seats}</span>
                    <span>Price: ₹{booking.total}</span>
                  </div>
                  <div className="booking-actions-row">
                    <span className={`booking-status ${getStatusColor(booking.status)}`}>
                      {booking.status}
                    </span>
                    {booking.status === 'confirmed' && (
                      <>
                        <button
                          className="btn-view-ticket"
                          onClick={() => {
                            // Fetch or reconstruct ticket data
                            const ticketData = {
                              ticketId: `TKT-${booking.id}-${new Date(booking.createdAt).getTime()}`,
                              bookingId: booking.id,
                              userId: booking.userId,
                              movieId: booking.movieId,
                              movieTitle: booking.movieTitle,
                              theater: booking.theater,
                              showTime: booking.showTime,
                              date: booking.date,
                              seats: booking.seats,
                              total: booking.total,
                              userName: booking.userName,
                              posterUrl: booking.posterUrl,
                              timestamp: new Date(booking.createdAt).getTime(),
                              validationHash: `MB${Math.abs(booking.id * 31337).toString(36).toUpperCase()}`
                            };
                            localStorage.setItem('lastTicket', JSON.stringify(ticketData));
                            navigate('/ticket', { state: { ticket: ticketData } });
                          }}
                        >
                          🎫 View Ticket
                        </button>
                        <button
                          className="btn-cancel-booking"
                          onClick={() => openCancelModal(booking)}
                        >
                          ✕ Cancel
                        </button>
                      </>
                    )}
                    {booking.status === 'cancelled' && (
                      <div className="booking-refund-info">
                        {booking.refundAmount > 0 ? (
                          <span className="refund-credited">
                            💰 ₹{booking.refundAmount} refunded ({booking.refundPercent}%)
                          </span>
                        ) : (
                          <span className="refund-none">No refund applicable</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="admin-grid">
        <div className="admin-card">
          <h3>Quick Actions</h3>
          <div className="quick-actions">
            <button 
              className="btn btn-primary"
              onClick={() => navigate('/movies')}
            >
              Browse Movies
            </button>
            <button 
              className="btn btn-outline"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </div>

        <div className="admin-card">
          <h3>Your Stats</h3>
          <div className="user-stats">
            <div className="stat-item">
              <span className="stat-number">{bookings.length}</span>
              <span className="stat-label">Total Bookings</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">
                ₹{bookings.reduce((sum, b) => sum + (b.total || b.totalCost || 0), 0).toLocaleString()}
              </span>
              <span className="stat-label">Total Spent</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">
                {bookings.filter(b => b.status === 'confirmed').length}
              </span>
              <span className="stat-label">Confirmed</span>
            </div>
            <div className="stat-item">
              <span className="stat-number cancelled-stat">
                {bookings.filter(b => b.status === 'cancelled').length}
              </span>
              <span className="stat-label">Cancelled</span>
            </div>
          </div>
        </div>
      </div>

      {/* ====== CANCEL BOOKING MODAL ====== */}
      {showCancelModal && cancelBooking && (
        <div className="cancel-modal-overlay" onClick={closeCancelModal}>
          <div className="cancel-modal" onClick={(e) => e.stopPropagation()}>
            {!cancelResult ? (
              <>
                <div className="cancel-modal-header">
                  <div className="cancel-warning-icon">⚠️</div>
                  <h2>Cancel Booking</h2>
                  <p>Are you sure you want to cancel this booking?</p>
                </div>

                <div className="cancel-booking-preview">
                  <div className="cancel-preview-row">
                    <span className="cancel-label">Movie</span>
                    <span className="cancel-value">{cancelBooking.movieTitle}</span>
                  </div>
                  <div className="cancel-preview-row">
                    <span className="cancel-label">Date</span>
                    <span className="cancel-value">{new Date(cancelBooking.date).toLocaleDateString()}</span>
                  </div>
                  <div className="cancel-preview-row">
                    <span className="cancel-label">Time</span>
                    <span className="cancel-value">{cancelBooking.showTime}</span>
                  </div>
                  <div className="cancel-preview-row">
                    <span className="cancel-label">Seats</span>
                    <span className="cancel-value">
                      {Array.isArray(cancelBooking.seats) ? cancelBooking.seats.join(', ') : cancelBooking.seats}
                    </span>
                  </div>
                  <div className="cancel-preview-row cancel-total-row">
                    <span className="cancel-label">Amount Paid</span>
                    <span className="cancel-value">₹{cancelBooking.total}</span>
                  </div>
                </div>

                {/* Refund estimate */}
                {(() => {
                  const estimate = getEstimatedRefund(cancelBooking);
                  return (
                    <div className={`cancel-refund-estimate refund-estimate-${estimate.tier}`}>
                      <div className="refund-estimate-header">
                        <span className="refund-estimate-icon">
                          {estimate.tier === 'full' ? '✅' : estimate.tier === 'partial' ? '⚡' : '❌'}
                        </span>
                        <span className="refund-estimate-title">
                          {estimate.tier === 'full' ? 'Full Refund' : 
                           estimate.tier === 'partial' ? 'Partial Refund' : 'No Refund'}
                        </span>
                      </div>
                      <div className="refund-estimate-amount">
                        ₹{Math.round((cancelBooking.total * estimate.percent) / 100)} 
                        <span className="refund-estimate-percent">({estimate.percent}% of ₹{cancelBooking.total})</span>
                      </div>
                      <div className="refund-estimate-reason">
                        {estimate.hours > 0 
                          ? `Showtime is approximately ${estimate.hours} hours away.`
                          : 'Showtime has passed or is very close.'}
                      </div>
                    </div>
                  );
                })()}

                <div className="cancel-modal-actions">
                  <button className="btn btn-outline" onClick={closeCancelModal}>
                    Keep Booking
                  </button>
                  <button 
                    className="btn-confirm-cancel"
                    onClick={confirmCancelBooking}
                    disabled={cancellingId === cancelBooking.id}
                  >
                    {cancellingId === cancelBooking.id ? (
                      <span className="fp-btn-loading">
                        <span className="fp-spinner"></span> Cancelling...
                      </span>
                    ) : 'Yes, Cancel Booking'}
                  </button>
                </div>
              </>
            ) : (
              /* Cancel Result */
              <div className="cancel-result">
                {cancelResult.error ? (
                  <>
                    <div className="cancel-result-icon error">❌</div>
                    <h2>Cancellation Failed</h2>
                    <p>{cancelResult.message}</p>
                  </>
                ) : (
                  <>
                    <div className="cancel-result-icon success">✓</div>
                    <h2>Booking Cancelled</h2>
                    <p className="cancel-result-msg">{cancelResult.message}</p>
                    {cancelResult.refund && cancelResult.refund.amount > 0 && (
                      <div className="cancel-refund-summary">
                        <div className="refund-summary-amount">₹{cancelResult.refund.amount}</div>
                        <div className="refund-summary-label">Credited to your wallet</div>
                      </div>
                    )}
                  </>
                )}
                <button className="btn btn-primary" onClick={closeCancelModal}>
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default EnhancedDashboard;
