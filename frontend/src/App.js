import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';

// Page Components
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import SimpleLogin from './components/SimpleLogin';
import SimpleRegister from './components/SimpleRegister';
import EnhancedDashboard from './components/EnhancedDashboard';
import MovieList from './components/MovieList';
import Booking from './components/Booking';
import TheaterDetails from './components/TheaterDetails';
import Profile from './components/Profile';
import TicketView from './components/TicketView';
import TicketChecker from './components/TicketChecker';
import ForgotPassword from './components/ForgotPassword';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Navbar />
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<MovieList />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/simple-login" element={<SimpleLogin />} />
            <Route path="/simple-register" element={<SimpleRegister />} />
            <Route path="/movies" element={<MovieList />} />
            <Route path="/booking/:movieId" element={<Booking />} />
            <Route path="/theater/:theaterId" element={<TheaterDetails />} />
            <Route path="/ticket" element={<TicketView />} />
            <Route path="/ticket-checker" element={<TicketChecker />} />
            
            {/* Protected Routes */}
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <EnhancedDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/profile" 
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              } 
            />
            
            {/* Default Route */}
            <Route path="/" element={<MovieList />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
