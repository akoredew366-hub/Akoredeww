/**
 * Example Express Server for Booking API
 * This is a minimal example showing how to handle booking submissions
 * 
 * To use:
 * 1. npm install express cors body-parser
 * 2. node server/example-server.js
 * 3. Update CONFIG.apiEndpoint in src/forms.js to 'http://localhost:3001/api/bookings'
 */

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// In-memory storage (use a database in production)
let bookings = [];

// Load bookings from file on startup
const BOOKINGS_FILE = path.join(__dirname, 'bookings.json');

async function loadBookings() {
  try {
    const data = await fs.readFile(BOOKINGS_FILE, 'utf8');
    bookings = JSON.parse(data);
    console.log(`Loaded ${bookings.length} bookings from file`);
  } catch (error) {
    console.log('No existing bookings file, starting fresh');
    bookings = [];
  }
}

async function saveBookings() {
  try {
    await fs.writeFile(BOOKINGS_FILE, JSON.stringify(bookings, null, 2));
  } catch (error) {
    console.error('Error saving bookings:', error);
  }
}

// POST /api/bookings - Create a new booking
app.post('/api/bookings', async (req, res) => {
  try {
    const booking = req.body;
    
    // Validate required fields
    const requiredFields = ['name', 'email', 'date', 'time', 'service'];
    const missingFields = requiredFields.filter(field => !booking[field]);
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        missingFields,
      });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(booking.email)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format',
      });
    }
    
    // Validate date is in the future
    const bookingDate = new Date(booking.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (bookingDate < today) {
      return res.status(400).json({
        success: false,
        error: 'Booking date must be today or in the future',
      });
    }
    
    // Add booking
    const newBooking = {
      id: Date.now().toString(),
      ...booking,
      createdAt: new Date().toISOString(),
      status: 'pending',
    };
    
    bookings.push(newBooking);
    await saveBookings();
    
    // In production, you would:
    // 1. Send confirmation email to customer
    // 2. Send notification to staff
    // 3. Add to calendar system
    // 4. Store in database
    
    console.log('New booking created:', newBooking);
    
    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      booking: newBooking,
    });
    
  } catch (error) {
    console.error('Error creating booking:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

// GET /api/bookings - Get all bookings (for admin)
app.get('/api/bookings', (req, res) => {
  res.json({
    success: true,
    bookings,
    total: bookings.length,
  });
});

// GET /api/bookings/:id - Get a specific booking
app.get('/api/bookings/:id', (req, res) => {
  const booking = bookings.find(b => b.id === req.params.id);
  
  if (!booking) {
    return res.status(404).json({
      success: false,
      error: 'Booking not found',
    });
  }
  
  res.json({
    success: true,
    booking,
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
loadBookings().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🚀 Booking API server running on http://localhost:${PORT}`);
    console.log(`📝 POST bookings to: http://localhost:${PORT}/api/bookings`);
    console.log(`📋 View bookings at: http://localhost:${PORT}/api/bookings\n`);
  });
});
