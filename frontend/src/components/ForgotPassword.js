import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080';

const ForgotPassword = () => {
  const navigate = useNavigate();
  
  // Step management: 'email' -> 'otp' -> 'reset' -> 'success'
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [demoOtp, setDemoOtp] = useState('');

  const otpRefs = useRef([]);

  // Countdown timer for resend OTP
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Step 1: Submit email
  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/forgot-password`, { email });
      setSuccess(response.data.message);
      if (response.data._demo_otp) {
        setDemoOtp(response.data._demo_otp);
      }
      setStep('otp');
      setCountdown(300); // 5 minutes
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // OTP input handling
  const handleOtpChange = (index, value) => {
    if (value.length > 1) {
      // Handle paste
      const chars = value.split('').slice(0, 6);
      const newOtp = [...otp];
      chars.forEach((char, i) => {
        if (index + i < 6) newOtp[index + i] = char;
      });
      setOtp(newOtp);
      const nextIndex = Math.min(index + chars.length, 5);
      otpRefs.current[nextIndex]?.focus();
      return;
    }

    if (/^\d?$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);

      if (value && index < 5) {
        otpRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  // Step 2: Verify OTP
  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const otpValue = otp.join('');

    if (otpValue.length !== 6) {
      setError('Please enter the complete 6-digit OTP.');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/verify-otp`, {
        email,
        otp: otpValue
      });
      setResetToken(response.data.resetToken);
      setSuccess(response.data.message);
      setStep('reset');
    } catch (err) {
      setError(err.response?.data?.message || 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Reset password
  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/reset-password`, {
        email,
        resetToken,
        newPassword
      });
      setSuccess(response.data.message);
      setStep('success');
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (countdown > 0) return;
    setError('');
    setLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/forgot-password`, { email });
      setSuccess('A new OTP has been sent to your email.');
      if (response.data._demo_otp) {
        setDemoOtp(response.data._demo_otp);
      }
      setOtp(['', '', '', '', '', '']);
      setCountdown(300);
    } catch (err) {
      setError('Failed to resend OTP.');
    } finally {
      setLoading(false);
    }
  };

  const formatCountdown = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Progress bar
  const getProgress = () => {
    switch (step) {
      case 'email': return 25;
      case 'otp': return 50;
      case 'reset': return 75;
      case 'success': return 100;
      default: return 0;
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card forgot-password-card">
        {/* Progress bar */}
        <div className="fp-progress-bar">
          <div className="fp-progress-fill" style={{ width: `${getProgress()}%` }}></div>
        </div>

        {/* Step indicators */}
        <div className="fp-steps">
          <div className={`fp-step ${step === 'email' ? 'active' : ''} ${['otp', 'reset', 'success'].includes(step) ? 'completed' : ''}`}>
            <div className="fp-step-circle">
              {['otp', 'reset', 'success'].includes(step) ? '✓' : '1'}
            </div>
            <span className="fp-step-label">Email</span>
          </div>
          <div className="fp-step-connector"></div>
          <div className={`fp-step ${step === 'otp' ? 'active' : ''} ${['reset', 'success'].includes(step) ? 'completed' : ''}`}>
            <div className="fp-step-circle">
              {['reset', 'success'].includes(step) ? '✓' : '2'}
            </div>
            <span className="fp-step-label">Verify</span>
          </div>
          <div className="fp-step-connector"></div>
          <div className={`fp-step ${step === 'reset' ? 'active' : ''} ${step === 'success' ? 'completed' : ''}`}>
            <div className="fp-step-circle">
              {step === 'success' ? '✓' : '3'}
            </div>
            <span className="fp-step-label">Reset</span>
          </div>
        </div>

        {/* ====== STEP 1: Email ====== */}
        {step === 'email' && (
          <>
            <div className="auth-header">
              <div className="fp-icon-wrapper">
                <div className="fp-icon">🔐</div>
              </div>
              <h1 className="auth-title">Forgot Password?</h1>
              <p className="auth-subtitle">
                Enter your registered email and we'll send you a one-time password to reset it.
              </p>
            </div>

            <form onSubmit={handleEmailSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="fp-email">Email Address</label>
                <input
                  type="email"
                  id="fp-email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  required
                />
              </div>

              {error && <div className="fp-alert fp-alert-error">{error}</div>}
              {success && <div className="fp-alert fp-alert-success">{success}</div>}

              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? (
                  <span className="fp-btn-loading">
                    <span className="fp-spinner"></span> Sending OTP...
                  </span>
                ) : 'Send OTP'}
              </button>
            </form>

            <div className="fp-footer">
              Remember your password? <Link to="/login" className="nav-link">Sign In</Link>
            </div>
          </>
        )}

        {/* ====== STEP 2: OTP Verification ====== */}
        {step === 'otp' && (
          <>
            <div className="auth-header">
              <div className="fp-icon-wrapper">
                <div className="fp-icon">📱</div>
              </div>
              <h1 className="auth-title">Enter OTP</h1>
              <p className="auth-subtitle">
                We've sent a 6-digit code to <strong>{email}</strong>
              </p>
            </div>

            {/* Demo OTP display */}
            {demoOtp && (
              <div className="fp-demo-otp">
                <span className="fp-demo-label">🧪 Demo OTP:</span>
                <span className="fp-demo-code">{demoOtp}</span>
                <span className="fp-demo-note">(Shown for testing — in production this would be emailed)</span>
              </div>
            )}

            <form onSubmit={handleOtpSubmit}>
              <div className="fp-otp-container">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => (otpRefs.current[index] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    className={`fp-otp-input ${digit ? 'filled' : ''}`}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    autoFocus={index === 0}
                  />
                ))}
              </div>

              <div className="fp-otp-timer">
                {countdown > 0 ? (
                  <span className="fp-timer-text">
                    OTP expires in <strong className="fp-timer-value">{formatCountdown(countdown)}</strong>
                  </span>
                ) : (
                  <span className="fp-timer-expired">OTP expired</span>
                )}
              </div>

              {error && <div className="fp-alert fp-alert-error">{error}</div>}

              <button type="submit" className="btn btn-primary" disabled={loading || otp.join('').length !== 6}>
                {loading ? (
                  <span className="fp-btn-loading">
                    <span className="fp-spinner"></span> Verifying...
                  </span>
                ) : 'Verify OTP'}
              </button>

              <button
                type="button"
                className="fp-resend-btn"
                onClick={handleResendOtp}
                disabled={countdown > 0 || loading}
              >
                {countdown > 0 ? `Resend in ${formatCountdown(countdown)}` : 'Resend OTP'}
              </button>
            </form>

            <div className="fp-footer">
              <button className="fp-back-link" onClick={() => { setStep('email'); setError(''); setSuccess(''); }}>
                ← Change email address
              </button>
            </div>
          </>
        )}

        {/* ====== STEP 3: Reset Password ====== */}
        {step === 'reset' && (
          <>
            <div className="auth-header">
              <div className="fp-icon-wrapper">
                <div className="fp-icon">🔑</div>
              </div>
              <h1 className="auth-title">New Password</h1>
              <p className="auth-subtitle">
                Create a strong new password for your account.
              </p>
            </div>

            <form onSubmit={handleResetSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="fp-new-password">New Password</label>
                <input
                  type="password"
                  id="fp-new-password"
                  className="form-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  required
                  minLength={6}
                />
                <div className="fp-password-strength">
                  <div className="fp-strength-bar">
                    <div
                      className={`fp-strength-fill ${
                        newPassword.length >= 12 ? 'strong' : 
                        newPassword.length >= 8 ? 'medium' : 
                        newPassword.length >= 6 ? 'weak' : ''
                      }`}
                      style={{ width: `${Math.min((newPassword.length / 12) * 100, 100)}%` }}
                    ></div>
                  </div>
                  <span className="fp-strength-label">
                    {newPassword.length >= 12 ? 'Strong' : 
                     newPassword.length >= 8 ? 'Medium' : 
                     newPassword.length >= 6 ? 'Weak' : ''}
                  </span>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="fp-confirm-password">Confirm Password</label>
                <input
                  type="password"
                  id="fp-confirm-password"
                  className="form-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  required
                />
                {confirmPassword && (
                  <div className={`fp-match-indicator ${newPassword === confirmPassword ? 'match' : 'no-match'}`}>
                    {newPassword === confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                  </div>
                )}
              </div>

              {error && <div className="fp-alert fp-alert-error">{error}</div>}

              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? (
                  <span className="fp-btn-loading">
                    <span className="fp-spinner"></span> Resetting...
                  </span>
                ) : 'Reset Password'}
              </button>
            </form>
          </>
        )}

        {/* ====== STEP 4: Success ====== */}
        {step === 'success' && (
          <div className="fp-success-screen">
            <div className="fp-success-icon-wrapper">
              <div className="fp-success-checkmark">
                <svg viewBox="0 0 52 52">
                  <circle className="fp-checkmark-circle" cx="26" cy="26" r="25" fill="none" />
                  <path className="fp-checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" />
                </svg>
              </div>
            </div>
            <h1 className="auth-title">Password Reset!</h1>
            <p className="auth-subtitle">
              Your password has been changed successfully. You can now sign in with your new password.
            </p>
            <button className="btn btn-primary" onClick={() => navigate('/login')}>
              Sign In Now
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
