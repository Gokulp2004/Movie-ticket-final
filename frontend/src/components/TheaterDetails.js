import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const TheaterDetails = () => {
  const { theaterId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [theater, setTheater] = useState(location.state?.theater || null);
  const [movie, setMovie] = useState(location.state?.movie || null);
  const [movieId, setMovieId] = useState(location.state?.movieId || null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [showTime, setShowTime] = useState('');
  const [language, setLanguage] = useState('EN');
  const [parking, setParking] = useState(false);
  const [food, setFood] = useState([]);
  const [numberOfPeople, setNumberOfPeople] = useState(1);
  const [movieDetails, setMovieDetails] = useState(null);
  const [bookedSeatIds, setBookedSeatIds] = useState([]);
  const [loadingSeats, setLoadingSeats] = useState(false);

  useEffect(() => {
    if (!theater) {
      fetchTheaterDetails();
    }
    if (!movie && movieId) {
      fetchMovieDetails();
    }
    if (movie && !movieDetails) {
      fetchAdditionalMovieDetails();
    }
  }, [theater, movie, movieId, movieDetails]);

  // Fetch booked seats whenever showtime changes
  useEffect(() => {
    if (showTime && movie && theater) {
      fetchBookedSeats();
    }
  }, [showTime, movie, theater]);

  const fetchTheaterDetails = async () => {
    // Mock theater data - in real app, this would be an API call
    const theaters = [
      { id: 1, name: 'PVR Cinemas - Phoenix Marketcity', distance: '2.3 km', location: 'chennai' },
      { id: 2, name: 'INOX - City Pride', distance: '3.1 km', location: 'mumbai' },
      { id: 3, name: 'Cinepolis - Seasons Mall', distance: '4.5 km', location: 'bangalore' },
      { id: 4, name: 'PVR - Koregaon Park', distance: '5.2 km', location: 'mumbai' },
      { id: 5, name: 'INOX - Amanora', distance: '6.8 km', location: 'bangalore' }
    ];
    const foundTheater = theaters.find(t => t.id === parseInt(theaterId));
    setTheater(foundTheater);
  };

  const fetchMovieDetails = async () => {
    try {
      const response = await axios.get(`http://localhost:8080/api/movies/${movieId}`);
      setMovie(response.data);
    } catch (error) {
      console.error('Error fetching movie:', error);
    }
  };

  const fetchAdditionalMovieDetails = async () => {
    try {
      // Fetch movie-specific reviews
      const reviewsResponse = await axios.get(`http://localhost:8080/api/reviews/movie/${movieId}`);
      const movieReviews = reviewsResponse.data;
      
      // Calculate average rating
      const avgRating = movieReviews.length > 0 
        ? movieReviews.reduce((sum, review) => sum + review.rating, 0) / movieReviews.length 
        : movie.rating;
      
      setMovieDetails({
        cast: movie.cast || [],
        director: movie.director || 'Unknown',
        story: movie.story || movie.description,
        trailer: movie.trailer || 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        reviews: movieReviews || [],
        stars: avgRating
      });
    } catch (error) {
      console.error('Error fetching additional movie details:', error);
      // Fallback to basic movie data
      setMovieDetails({
        cast: movie.cast || [],
        director: movie.director || 'Unknown',
        story: movie.story || movie.description,
        trailer: movie.trailer || 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        reviews: [],
        stars: movie.rating
      });
    }
  };

  const fetchBookedSeats = async () => {
    setLoadingSeats(true);
    try {
      const theaterName = encodeURIComponent(theater.name);
      const showTimeEncoded = encodeURIComponent(showTime);
      const mid = movie.movieId || movieId;
      const response = await axios.get(
        `http://localhost:8080/api/seats/status/${mid}/${theaterName}/${showTimeEncoded}`
      );
      setBookedSeatIds(response.data.bookedSeats || []);
    } catch (error) {
      console.error('Error fetching booked seats:', error);
      setBookedSeatIds([]);
    } finally {
      setLoadingSeats(false);
    }
  };

  const theaterLayouts = {
    1: { rows: 8, seatsPerRow: [8, 10, 12, 12, 12, 10, 8, 6] },
    2: { rows: 7, seatsPerRow: [10, 12, 14, 14, 12, 10, 8] },
    3: { rows: 9, seatsPerRow: [6, 8, 10, 12, 12, 10, 8, 6, 4] },
    4: { rows: 6, seatsPerRow: [12, 14, 16, 16, 14, 12] },
    5: { rows: 8, seatsPerRow: [8, 10, 12, 12, 12, 10, 8, 6] }
  };

  const currentLayout = theaterLayouts[theaterId] || theaterLayouts[1];

  // Calculate total seat count for this theater
  const totalSeatCount = currentLayout.seatsPerRow.reduce((sum, count) => sum + count, 0);

  const generateSeats = () => {
    const seats = [];
    
    for (let row = 0; row < currentLayout.rows; row++) {
      for (let seat = 0; seat < currentLayout.seatsPerRow[row]; seat++) {
        const seatId = `${String.fromCharCode(65 + row)}${seat + 1}`;
        const isBooked = bookedSeatIds.includes(seatId);
        seats.push({
          id: seatId,
          row: String.fromCharCode(65 + row),
          number: seat + 1,
          isBooked,
          isAvailable: !isBooked
        });
      }
    }
    return seats;
  };

  const [seats, setSeats] = useState([]);

  useEffect(() => {
    setSeats(generateSeats());
    setSelectedSeats([]); // Reset selection when booked seats change
  }, [theaterId, bookedSeatIds]);

  // Check if all seats are booked
  const availableSeatsCount = seats.filter(s => !s.isBooked).length;
  const allSeatsFull = showTime && seats.length > 0 && availableSeatsCount === 0;

  const handleSeatClick = (seat) => {
    if (seat.isBooked) return;

    const seatIndex = selectedSeats.findIndex(s => s.id === seat.id);
    
    if (seatIndex > -1) {
      setSelectedSeats(selectedSeats.filter(s => s.id !== seat.id));
    } else if (selectedSeats.length < numberOfPeople) {
      setSelectedSeats([...selectedSeats, seat]);
    }
  };

  const calculateTotal = () => {
    let total = movie ? movie.price * selectedSeats.length : 0;
    food.forEach(item => {
      total += item.price;
    });
    if (parking) total += 50;
    return total;
  };

  const handleBooking = async () => {
    if (selectedSeats.length === 0) {
      alert(language === 'EN' ? 'Please select seats' : 'कृपया सीटें चुनें');
      return;
    }

    const bookingData = {
      userId: user?.id || 1,
      movieId: movie.movieId,
      movieTitle: movie.title,
      theater: theater.name,
      showTime,
      seats: selectedSeats.map(s => s.id),
      date: new Date().toISOString().split('T')[0],
      total: calculateTotal(),
      posterUrl: movie.posterUrl,
      status: 'confirmed',
      userName: user?.fullName || user?.username || 'User'
    };

    try {
      const response = await axios.post('http://localhost:8080/api/bookings', bookingData);
      
      // Save ticket info and navigate to ticket view
      const ticketData = response.data.ticket;
      if (ticketData) {
        localStorage.setItem('lastTicket', JSON.stringify(ticketData));
        navigate('/ticket', { state: { ticket: ticketData } });
      } else {
        alert(language === 'EN' ? 'Booking confirmed!' : 'बुकिंग की पुष्टि!');
        navigate('/dashboard');
      }
    } catch (error) {
      console.error('Booking error:', error);
      alert(language === 'EN' ? 'Booking failed. Please try again.' : 'बुकिंग विफ्ल। कृपया फिर से कोशिश करें।');
    }
  };

  const foodOptions = [
    { id: 1, name: language === 'EN' ? 'Popcorn' : 'पॉपकॉर्न', price: 150 },
    { id: 2, name: language === 'EN' ? 'Soda' : 'सोडा', price: 80 },
    { id: 3, name: language === 'EN' ? 'Nachos' : 'नाचोस', price: 120 },
    { id: 4, name: language === 'EN' ? 'Candy' : 'कैंडी', price: 60 }
  ];

  if (!theater || !movie) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="theater-details-container">
      <div className="theater-header">
        <button onClick={() => navigate(-1)} className="back-btn">
          ← {language === 'EN' ? 'Back' : 'वापस'}
        </button>
        <h1 className="theater-title">{theater.name}</h1>
        <div className="language-toggle">
          <button 
            className={`lang-btn ${language === 'EN' ? 'active' : ''}`}
            onClick={() => setLanguage('EN')}
          >
            EN
          </button>
          <button 
            className={`lang-btn ${language === 'HI' ? 'active' : ''}`}
            onClick={() => setLanguage('HI')}
          >
            हिंदी
          </button>
        </div>
      </div>

      <div className="movie-info">
        <img src={movie.posterUrl} alt={movie.title} className="movie-poster" />
        <div className="movie-details">
          <h2>{movie.title}</h2>
          <p>{movie.description}</p>
          <div className="movie-meta">
            <span>{movie.genre}</span>
            <span>{movie.durationMinutes} min</span>
            <span>⭐ {movie.rating}</span>
          </div>
          
          {movieDetails && (
            <div className="additional-info">
              <div className="cast-section">
                <h4>{language === 'EN' ? 'Cast' : 'कलाकार'}:</h4>
                <p>{movieDetails.cast.map(actor => `${actor.name} (${actor.role})`).join(', ')}</p>
              </div>
              <div className="director-section">
                <h4>{language === 'EN' ? 'Director' : 'निदेशक'}:</h4>
                <p>{movieDetails.director}</p>
              </div>
              <div className="story-section">
                <h4>{language === 'EN' ? 'Story' : 'कहानी'}:</h4>
                <p>{movieDetails.story}</p>
              </div>
              <div className="trailer-section">
                <h4>{language === 'EN' ? 'Trailer' : 'ट्रेलर'}:</h4>
                <iframe
                  width="100%"
                  height="315"
                  src={movieDetails.trailer}
                  title="Movie Trailer"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
              <div className="reviews-section">
                <h4>{language === 'EN' ? 'Reviews' : 'समीक्षा'}:</h4>
                {movieDetails.reviews.map((review, index) => (
                  <div key={index} className="review">
                    <strong>{review.user}</strong> - ⭐{review.rating}
                    <p>{review.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="people-selection">
        <h3>{language === 'EN' ? 'Number of People' : 'लोगों की संख्या'}</h3>
        <div className="people-buttons">
          {[1, 2, 3, 4, 5, 6].map(num => (
            <button
              key={num}
              onClick={() => {
                setNumberOfPeople(num);
                setSelectedSeats([]);
              }}
              className={`people-btn ${numberOfPeople === num ? 'active' : ''}`}
            >
              {num}
            </button>
          ))}
        </div>
      </div>

      <div className="showtime-section">
        <h3>{language === 'EN' ? 'Select Show Time' : 'शो समय चुनें'}</h3>
        <div className="showtimes">
          {['10:00 AM', '1:30 PM', '4:30 PM', '7:30 PM', '10:30 PM'].map(time => (
            <button
              key={time}
              onClick={() => { setShowTime(time); setSelectedSeats([]); }}
              className={`showtime-btn ${showTime === time ? 'active' : ''}`}
            >
              {time}
            </button>
          ))}
        </div>
      </div>

      {/* Seat Availability Status */}
      {showTime && (
        <div className="seat-availability-status">
          {loadingSeats ? (
            <div className="seats-loading">
              <div className="loading-spinner small"></div>
              <span>{language === 'EN' ? 'Checking seat availability...' : 'सीट उपलब्धता की जाँच...'}</span>
            </div>
          ) : allSeatsFull ? (
            <div className="no-tickets-banner">
              <div className="no-tickets-icon">🚫</div>
              <div className="no-tickets-content">
                <h3>{language === 'EN' ? 'No Tickets Available' : 'कोई टिकट उपलब्ध नहीं'}</h3>
                <p>
                  {language === 'EN' 
                    ? `All ${totalSeatCount} seats are booked for the ${showTime} show. Please try a different showtime or check back later.`
                    : `${showTime} शो के लिए सभी ${totalSeatCount} सीटें बुक हो चुकी हैं। कृपया दूसरा समय चुनें।`}
                </p>
              </div>
            </div>
          ) : (
            <div className="seats-available-info">
              <span className="seats-count-badge">
                {availableSeatsCount} / {totalSeatCount}
              </span>
              <span className="seats-available-text">
                {language === 'EN' ? 'seats available' : 'सीटें उपलब्ध'}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="seat-selection">
        <h3>{language === 'EN' ? 'Select Seats' : 'सीटें चुनें'}</h3>
        <div className="seat-legend">
          <span className="legend-item">
            <div className="seat available"></div> {language === 'EN' ? 'Available' : 'उपलब्ध'}
          </span>
          <span className="legend-item">
            <div className="seat selected"></div> {language === 'EN' ? 'Selected' : 'चयनित'}
          </span>
          <span className="legend-item">
            <div className="seat booked"></div> {language === 'EN' ? 'Booked' : 'बुक'}
          </span>
        </div>
        
        <div className="theater-screen">
          <div className="screen">{language === 'EN' ? 'SCREEN' : 'स्क्रीन'}</div>
        </div>
        
        <div className={`seat-map ${allSeatsFull ? 'seats-all-full' : ''}`}>
          {Array.from({ length: currentLayout.rows }, (_, rowIndex) => (
            <div key={rowIndex} className="seat-row">
              <span className="row-label">{String.fromCharCode(65 + rowIndex)}</span>
              {seats
                .filter(seat => seat.row === String.fromCharCode(65 + rowIndex))
                .map(seat => (
                  <button
                    key={seat.id}
                    onClick={() => handleSeatClick(seat)}
                    className={`seat ${seat.isBooked ? 'booked' : ''} ${
                      selectedSeats.find(s => s.id === seat.id) ? 'selected' : ''
                    }`}
                    disabled={seat.isBooked || allSeatsFull}
                  >
                    {seat.number}
                  </button>
                ))}
              <span className="row-label">{String.fromCharCode(65 + rowIndex)}</span>
            </div>
          ))}
        </div>

        {allSeatsFull && (
          <div className="sold-out-overlay">
            <span className="sold-out-stamp">
              {language === 'EN' ? 'SOLD OUT' : 'बिक चुका'}
            </span>
          </div>
        )}
      </div>

      {!allSeatsFull && (
        <>
          <div className="food-section">
            <h3>{language === 'EN' ? 'Add Food & Drinks' : 'खाना और पेय पदार्थ जोड़ें'}</h3>
            <div className="food-options">
              {foodOptions.map(item => (
                <label key={item.id} className="food-item">
                  <input
                    type="checkbox"
                    checked={food.some(f => f.id === item.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setFood([...food, item]);
                      } else {
                        setFood(food.filter(f => f.id !== item.id));
                      }
                    }}
                  />
                  <span>{item.name} - ₹{item.price}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="parking-section">
            <label className="parking-option">
              <input
                type="checkbox"
                checked={parking}
                onChange={(e) => setParking(e.target.checked)}
              />
              <span>{language === 'EN' ? 'Add Parking' : 'पार्किंग जोड़ें'}</span>
            </label>
          </div>

          <div className="booking-summary">
            <h3>{language === 'EN' ? 'Booking Summary' : 'बुकिंग सारांश'}</h3>
            <div className="summary-item">
              <span>{language === 'EN' ? 'Movie' : 'फिल्म'}:</span>
              <span>{movie.title}</span>
            </div>
            <div className="summary-item">
              <span>{language === 'EN' ? 'Theater' : 'थिएटर'}:</span>
              <span>{theater.name}</span>
            </div>
            <div className="summary-item">
              <span>{language === 'EN' ? 'Show Time' : 'शो समय'}:</span>
              <span>{showTime}</span>
            </div>
            <div className="summary-item">
              <span>{language === 'EN' ? 'Seats' : 'सीटें'}:</span>
              <span>{selectedSeats.map(s => s.id).join(', ')}</span>
            </div>
            <div className="summary-item">
              <span>{language === 'EN' ? 'Tickets' : 'टिकट'}:</span>
              <span>₹{movie.price} × {selectedSeats.length}</span>
            </div>
            {food.length > 0 && (
              <div className="summary-item">
                <span>{language === 'EN' ? 'Food' : 'खाना'}:</span>
                <span>₹{food.reduce((sum, item) => sum + item.price, 0)}</span>
              </div>
            )}
            {parking && (
              <div className="summary-item">
                <span>{language === 'EN' ? 'Parking' : 'पार्किंग'}:</span>
                <span>₹50</span>
              </div>
            )}
            <div className="summary-total">
              <span>{language === 'EN' ? 'Total' : 'कुल'}:</span>
              <span>₹{calculateTotal()}</span>
            </div>
          </div>

          <div className="booking-actions">
            <button 
              onClick={handleBooking}
              className="book-btn"
              disabled={!showTime || selectedSeats.length === 0}
            >
              {language === 'EN' ? 'Confirm Booking' : 'बुकिंग की पुष्टि करें'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default TheaterDetails;
