/**
 * Netlify Function for Booking Submissions
 * 
 * This function handles POST requests to /.netlify/functions/bookings
 * 
 * To use:
 * 1. Set CONFIG.useNetlify = true in src/forms.js
 * 2. Deploy to Netlify or test locally with Netlify CLI
 */

exports.handler = async (event, context) => {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }
  
  try {
    const booking = JSON.parse(event.body);
    
    // Validate required fields
    const requiredFields = ['name', 'email', 'date', 'time', 'service'];
    const missingFields = requiredFields.filter(field => !booking[field]);
    
    if (missingFields.length > 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          success: false,
          error: 'Missing required fields',
          missingFields,
        }),
      };
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(booking.email)) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          success: false,
          error: 'Invalid email format',
        }),
      };
    }
    
    // In production, you would:
    // 1. Store in database (e.g., Fauna, Supabase, Airtable)
    // 2. Send confirmation email (e.g., SendGrid, Mailgun)
    // 3. Send notification to staff
    // 4. Add to calendar system
    
    // For now, just log and return success
    console.log('New booking received:', booking);
    
    // Example: Send to Airtable, Notion, or Google Sheets
    // await sendToAirtable(booking);
    
    return {
      statusCode: 201,
      body: JSON.stringify({
        success: true,
        message: 'Booking created successfully',
        booking: {
          ...booking,
          id: Date.now().toString(),
          createdAt: new Date().toISOString(),
        },
      }),
    };
    
  } catch (error) {
    console.error('Error processing booking:', error);
    
    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        error: 'Internal server error',
      }),
    };
  }
};
