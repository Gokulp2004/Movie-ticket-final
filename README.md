# MovieBook - Movie Booking System

A comprehensive movie booking application with strict validation, user authentication, and admin management features.

## 🎬 Features

### 📧 Email Validation
- **Gmail-Only**: Strict validation for Gmail addresses only
- **Pattern**: `/^[a-zA-Z0-9._%+-]+@gmail\.com$/`
- **Real-time**: Input filtering and validation feedback
- **Error Message**: "Please enter a valid Gmail address (username@gmail.com)"

### 📱 Phone Number Validation
- **Exact 10 Digits**: Only accepts 10-digit phone numbers
- **Pattern**: `/^\d{10}$/`
- **Real-time Filtering**: Automatically removes non-digit characters
- **Input Limit**: `maxLength="10"` prevents longer inputs

### 🔐 Password Strength System
- **Requirements**:
  - Minimum 8 characters
  - At least 1 uppercase letter (A-Z)
  - At least 1 lowercase letter (a-z)
  - At least 1 number (0-9)
  - At least 1 special character (@$!%*?&)
- **Strength Levels**:
  - 🔴 **Weak** (Score 0-2): Missing multiple requirements
  - 🟡 **Medium** (Score 3-4): Missing 1-2 requirements
  - 🟢 **Strong** (Score 5): All requirements met
- **Visual Indicator**: 5-bar progress bar with color coding

### 🛡️ Security Features
- **XSS Prevention**: `sanitizeInput()` removes script tags and dangerous patterns
- **SQL Injection Prevention**: `sanitizeSQL()` removes malicious SQL patterns
- **Input Sanitization**: All form inputs are sanitized before processing

### 👥 User Management
- **Registration**: Gmail-only email, 10-digit phone, strong password
- **Authentication**: JWT-based login system
- **Profile Management**: Edit user information with validation
- **Role-Based Access**: User and Admin roles

### 🎛️ Admin Features
- **Dashboard**: Analytics and user management
- **Movie Management**: Add, edit, delete movies
- **Show Management**: Schedule movie shows
- **User Management**: View and manage registered users
- **Booking Management**: View and manage user bookings

## 🏗️ Architecture

### Frontend (React 18)
```
frontend/
├── src/
│   ├── components/
│   │   ├── Register.js              # Main registration with full validation
│   │   ├── SimpleRegister.js        # Simple registration form
│   │   ├── SimpleLogin.js          # User login
│   │   ├── AdminLogin.js           # Admin login
│   │   ├── EnhancedDashboard.js     # User dashboard with profile editing
│   │   ├── AdminDashboard.js       # Admin dashboard
│   │   ├── AdminManagement.js      # Admin management interface
│   │   ├── Booking.js              # Movie booking interface
│   │   └── Navbar.js              # Navigation component
│   ├── utils/
│   │   └── validation.js          # Centralized validation utilities
│   └── context/
│       └── AuthContext.js          # Authentication context
```

### Backend (Node.js + Express)
```
backend/
├── mock-server.js                 # Mock API server
├── users.json                    # User data storage
├── movies.json                   # Movie catalog
├── shows.json                    # Movie show schedules
└── bookings.json                 # Booking records
```

## 🔧 Validation System

### Core Validation Functions

#### `isValidGmail(email)`
```javascript
// Validates Gmail addresses only
const gmailPattern = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
return gmailPattern.test(email);
```

#### `isValidPhone(phone)`
```javascript
// Validates exactly 10 digits
const phonePattern = /^\d{10}$/;
return phonePattern.test(phone);
```

#### `checkPasswordStrength(password)`
```javascript
// Returns strength analysis
return {
  strength: 'strong' | 'medium' | 'weak',
  score: 0-5,
  message: 'Feedback text'
};
```

#### Input Sanitization
```javascript
// XSS Prevention
sanitizeInput(input) // Removes scripts, javascript:, on*=

// SQL Injection Prevention  
sanitizeSQL(input) // Removes ', ", --, /*, DROP, DELETE, etc.
```

## 📋 Validation Rules

### Email Validation
| Input | Result | Reason |
|--------|---------|---------|
| `user@gmail.com` | ✅ Valid | Correct Gmail format |
| `user@yahoo.com` | ❌ Invalid | Wrong domain |
| `user@gmail.com2323` | ❌ Invalid | Extra characters after .com |
| `@gmail.com` | ❌ Invalid | Missing username |

### Phone Validation
| Input | Result | Reason |
|--------|---------|---------|
| `9496540299` | ✅ Valid | Exactly 10 digits |
| `94965402999` | ❌ Invalid | 11 digits |
| `9496540abc` | ❌ Invalid | Contains letters |
| `949654029` | ❌ Invalid | 9 digits |

### Password Strength
| Password | Strength | Score | Missing Requirements |
|----------|-----------|--------|-------------------|
| `abc` | Weak | 0 | 8 chars, uppercase, number, special |
| `Abcdefgh` | Medium | 3 | Number, special character |
| `Abcdefgh1@` | Strong | 5 | None - Strong password |

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm (v6 or higher)

### Installation
```bash
# Clone repository
git clone <repository-url>
cd MovieBook

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Running the Application
```bash
# Start backend server (Terminal 1)
cd backend
node mock-server.js
# Backend runs on http://localhost:8080

# Start frontend server (Terminal 2)
cd frontend
npm start
# Frontend runs on http://localhost:3000
```

### Default Credentials
- **Admin**: Username: `admin`, Password: `123`
- **User**: Register via http://localhost:3000/register

## 📱 Application URLs

### User Pages
- **Home**: http://localhost:3000
- **Register**: http://localhost:3000/register
- **Simple Register**: http://localhost:3000/simple-register
- **Login**: http://localhost:3000/login
- **Dashboard**: http://localhost:3000/dashboard

### Admin Pages
- **Admin Login**: http://localhost:3000/admin-login
- **Admin Dashboard**: http://localhost:3000/admin-dashboard
- **Admin Management**: http://localhost:3000/admin-management

### API Endpoints
- **Base URL**: http://localhost:8080/api
- **Auth**: `/api/auth/login`, `/api/auth/register`
- **Movies**: `/api/movies`, `/api/admin/movies`
- **Shows**: `/api/shows`, `/api/admin/shows`
- **Users**: `/api/admin/users`
- **Bookings**: `/api/bookings`, `/api/bookings/user/:id`

## 🧪 Testing

### Validation Testing
```javascript
// Test Gmail validation
console.log(isValidGmail('user@gmail.com'));      // true
console.log(isValidGmail('user@yahoo.com'));      // false

// Test Phone validation
console.log(isValidPhone('9496540299'));        // true
console.log(isValidPhone('94965402999'));       // false

// Test Password strength
console.log(checkPasswordStrength('Abcdefgh1@'));  // { strength: 'strong', score: 5, message: 'Strong password!' }
```

## 🛠️ Development

### Adding New Validation
1. Add validation function to `frontend/src/utils/validation.js`
2. Export the function
3. Import and use in components
4. Add real-time feedback if needed

### Component Structure
```javascript
// Standard validation pattern
const [formData, setFormData] = useState({...});
const [errors, setErrors] = useState({});

const handleChange = (e) => {
  const { name, value } = e.target;
  setFormData({...formData, [name]: value});
};

const validateForm = () => {
  const newErrors = {};
  if (!isValidGmail(formData.email)) {
    newErrors.email = 'Please enter a valid Gmail address';
  }
  // ... other validations
  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};
```

## 🔒 Security Considerations

- **Input Validation**: All inputs are validated client-side and server-side
- **XSS Prevention**: Script tags and dangerous patterns are removed
- **SQL Injection Prevention**: SQL keywords and special characters are sanitized
- **Password Security**: Strong password requirements enforced
- **Data Sanitization**: All user inputs are sanitized before storage

## 📊 Performance

- **Real-time Validation**: Immediate feedback as users type
- **Input Filtering**: Prevents invalid characters from being entered
- **Efficient Validation**: Optimized regex patterns
- **Minimal Re-renders**: State management optimized for performance

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Implement changes with proper validation
4. Test all validation scenarios
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

---

**MovieBook** - Secure Movie Booking System with Advanced Validation 🎬✨
