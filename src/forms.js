/**
 * Forms Module
 * Handles form validation, submission, and offline queue management
 */

// Configuration
const CONFIG = {
  apiEndpoint: '/api/bookings',
  formspreeEndpoint: '', // Add your Formspree endpoint here
  netlifyFunction: '/.netlify/functions/bookings', // For Netlify functions
  recaptchaSiteKey: '', // Add your reCAPTCHA site key here
  useFormspree: false, // Set to true to use Formspree
  useNetlify: false, // Set to true to use Netlify functions
};

// Validation rules
const validators = {
  name: (value) => {
    if (!value || value.trim().length === 0) {
      return 'Name is required';
    }
    if (value.trim().length < 2) {
      return 'Name must be at least 2 characters';
    }
    return null;
  },
  
  email: (value) => {
    if (!value || value.trim().length === 0) {
      return 'Email is required';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return 'Please enter a valid email address';
    }
    return null;
  },
  
  phone: (value) => {
    // Phone is optional, but if provided, validate format
    if (value && value.trim().length > 0) {
      const phoneRegex = /^[\d\s\-\+\(\)]+$/;
      if (!phoneRegex.test(value)) {
        return 'Please enter a valid phone number';
      }
      if (value.replace(/\D/g, '').length < 10) {
        return 'Phone number must be at least 10 digits';
      }
    }
    return null;
  },
  
  service: (value) => {
    if (!value || value === '') {
      return 'Please select a service';
    }
    return null;
  },
  
  date: (value) => {
    if (!value || value.trim().length === 0) {
      return 'Date is required';
    }
    const selectedDate = new Date(value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      return 'Please select a date today or in the future';
    }
    return null;
  },
  
  time: (value) => {
    if (!value || value === '') {
      return 'Please select a time';
    }
    return null;
  },
  
  message: (value) => {
    // Message is optional
    return null;
  },
};

// Form state
let formState = {
  isValid: false,
  fields: {},
  touched: {},
};

// Offline queue
const QUEUE_KEY = 'loner-wrld-booking-queue';

/**
 * Initialize forms module
 */
export function initForms() {
  const bookingForm = document.getElementById('booking-form');
  const newsletterForm = document.getElementById('newsletter-form');
  
  if (bookingForm) {
    setupBookingForm(bookingForm);
    displayRecentBookings();
    setupOfflineSync();
  }
  
  if (newsletterForm) {
    setupNewsletterForm(newsletterForm);
  }
  
  // Set minimum date for date input
  const dateInput = document.getElementById('date');
  if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.setAttribute('min', today);
  }
}

/**
 * Setup booking form with validation and submission
 */
function setupBookingForm(form) {
  const inputs = form.querySelectorAll('input, select, textarea');
  const submitBtn = document.getElementById('submit-btn');
  
  // Initialize form state
  inputs.forEach(input => {
    formState.fields[input.name] = input.value;
    formState.touched[input.name] = false;
    
    // Add event listeners
    input.addEventListener('input', (e) => handleInputChange(e, submitBtn));
    input.addEventListener('blur', (e) => handleInputBlur(e));
    input.addEventListener('focus', (e) => handleInputFocus(e));
  });
  
  // Form submission
  form.addEventListener('submit', (e) => handleFormSubmit(e, form, submitBtn));
  
  // Initial validation
  validateForm(submitBtn);
}

/**
 * Handle input change
 */
function handleInputChange(e, submitBtn) {
  const { name, value } = e.target;
  formState.fields[name] = value;
  
  // Update label position for text inputs
  updateLabelPosition(e.target);
  
  // Validate if field has been touched
  if (formState.touched[name]) {
    validateField(name, value);
  }
  
  // Check overall form validity
  validateForm(submitBtn);
}

/**
 * Handle input blur
 */
function handleInputBlur(e) {
  const { name, value } = e.target;
  formState.touched[name] = true;
  validateField(name, value);
}

/**
 * Handle input focus
 */
function handleInputFocus(e) {
  const errorDiv = document.getElementById(`${e.target.name}-error`);
  if (errorDiv) {
    errorDiv.textContent = '';
  }
}

/**
 * Update label position for floating labels
 */
function updateLabelPosition(input) {
  const label = input.parentElement.querySelector('.form-label');
  if (label && input.type !== 'select-one' && input.type !== 'date') {
    if (input.value.trim().length > 0) {
      label.classList.add('form-label-active');
    } else {
      label.classList.remove('form-label-active');
    }
  }
}

/**
 * Validate a single field
 */
function validateField(name, value) {
  const errorDiv = document.getElementById(`${name}-error`);
  if (!errorDiv) return true;
  
  const validator = validators[name];
  if (!validator) return true;
  
  const error = validator(value);
  
  if (error) {
    errorDiv.textContent = error;
    return false;
  } else {
    errorDiv.textContent = '';
    return true;
  }
}

/**
 * Validate entire form
 */
function validateForm(submitBtn) {
  let isValid = true;
  
  for (const [name, value] of Object.entries(formState.fields)) {
    const validator = validators[name];
    if (validator) {
      const error = validator(value);
      if (error) {
        isValid = false;
        break;
      }
    }
  }
  
  formState.isValid = isValid;
  
  // Enable/disable submit button
  if (submitBtn) {
    submitBtn.disabled = !isValid;
  }
  
  return isValid;
}

/**
 * Handle form submission
 */
async function handleFormSubmit(e, form, submitBtn) {
  e.preventDefault();
  
  // Final validation
  if (!validateForm(submitBtn)) {
    showToast('Please fix the errors before submitting', 'error');
    return;
  }
  
  // Show loading state
  const submitText = document.getElementById('submit-text');
  const submitSpinner = document.getElementById('submit-spinner');
  
  submitBtn.disabled = true;
  submitText.textContent = 'Submitting...';
  submitSpinner.classList.remove('hidden');
  
  // Prepare booking data
  const bookingData = {
    name: formState.fields.name,
    email: formState.fields.email,
    phone: formState.fields.phone || '',
    date: formState.fields.date,
    time: formState.fields.time,
    service: formState.fields.service,
    message: formState.fields.message || '',
    timestamp: new Date().toISOString(),
  };
  
  try {
    // Determine endpoint
    let endpoint = CONFIG.apiEndpoint;
    if (CONFIG.useFormspree && CONFIG.formspreeEndpoint) {
      endpoint = CONFIG.formspreeEndpoint;
    } else if (CONFIG.useNetlify) {
      endpoint = CONFIG.netlifyFunction;
    }
    
    // Submit to API
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(bookingData),
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const result = await response.json();
    
    // Success
    handleSubmitSuccess(bookingData, form, submitBtn, submitText, submitSpinner);
    
  } catch (error) {
    console.error('Booking submission error:', error);
    
    // Check if offline
    if (!navigator.onLine) {
      // Add to offline queue
      addToOfflineQueue(bookingData);
      showToast('You are offline. Booking saved and will be submitted when online.', 'info');
      handleSubmitSuccess(bookingData, form, submitBtn, submitText, submitSpinner, true);
    } else {
      // Show error
      showToast('Failed to submit booking. Please try again.', 'error');
      submitBtn.disabled = false;
      submitText.textContent = 'Book Appointment';
      submitSpinner.classList.add('hidden');
    }
  }
}

/**
 * Handle successful submission
 */
function handleSubmitSuccess(bookingData, form, submitBtn, submitText, submitSpinner, isOffline = false) {
  // Save to localStorage
  saveBookingToLocalStorage(bookingData);
  
  // Reset form
  form.reset();
  formState.fields = {};
  formState.touched = {};
  
  // Reset button
  submitBtn.disabled = true;
  submitText.textContent = 'Book Appointment';
  submitSpinner.classList.add('hidden');
  
  // Update labels
  const inputs = form.querySelectorAll('input, select, textarea');
  inputs.forEach(input => {
    updateLabelPosition(input);
  });
  
  // Show success modal
  if (!isOffline) {
    showSuccessModal();
  }
  
  // Update recent bookings display
  displayRecentBookings();
}

/**
 * Show success modal
 */
function showSuccessModal() {
  const modal = document.getElementById('success-modal');
  const closeBtn = document.getElementById('close-success-modal');
  
  if (modal) {
    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden', 'false');
    
    // Focus on close button for accessibility
    closeBtn?.focus();
    
    // Close on button click
    closeBtn?.addEventListener('click', () => {
      modal.classList.add('hidden');
      modal.setAttribute('aria-hidden', 'true');
    });
    
    // Close on overlay click
    modal.querySelector('.overlay')?.addEventListener('click', () => {
      modal.classList.add('hidden');
      modal.setAttribute('aria-hidden', 'true');
    });
    
    // Close on Escape key
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        modal.classList.add('hidden');
        modal.setAttribute('aria-hidden', 'true');
        document.removeEventListener('keydown', handleEscape);
      }
    };
    document.addEventListener('keydown', handleEscape);
  }
}

/**
 * Save booking to localStorage
 */
function saveBookingToLocalStorage(booking) {
  try {
    const bookings = JSON.parse(localStorage.getItem('loner-wrld-bookings') || '[]');
    bookings.unshift(booking);
    // Keep only last 5 bookings
    if (bookings.length > 5) {
      bookings.pop();
    }
    localStorage.setItem('loner-wrld-bookings', JSON.stringify(bookings));
  } catch (error) {
    console.error('Error saving booking to localStorage:', error);
  }
}

/**
 * Display recent bookings
 */
function displayRecentBookings() {
  const container = document.getElementById('recent-bookings');
  if (!container) return;
  
  try {
    const bookings = JSON.parse(localStorage.getItem('loner-wrld-bookings') || '[]');
    
    if (bookings.length === 0) {
      container.innerHTML = '';
      return;
    }
    
    container.innerHTML = `
      <h3 class="text-2xl font-display font-bold text-brand-500 dark:text-white mb-6">
        Your Recent Bookings
      </h3>
      <div class="space-y-4">
        ${bookings.map(booking => `
          <div class="bg-white dark:bg-brand-600 p-6 rounded-xl shadow-lg">
            <div class="flex justify-between items-start mb-2">
              <div>
                <h4 class="font-bold text-brand-500 dark:text-white">${booking.service}</h4>
                <p class="text-sm text-gray-600 dark:text-gray-300">${booking.name}</p>
              </div>
              <span class="text-xs bg-accent-100 dark:bg-accent-900 text-accent-700 dark:text-accent-300 px-3 py-1 rounded-full">
                ${formatDate(booking.date)} at ${formatTime(booking.time)}
              </span>
            </div>
            <p class="text-sm text-gray-600 dark:text-gray-400">${booking.email}</p>
            ${booking.phone ? `<p class="text-sm text-gray-600 dark:text-gray-400">${booking.phone}</p>` : ''}
          </div>
        `).join('')}
      </div>
    `;
  } catch (error) {
    console.error('Error displaying recent bookings:', error);
  }
}

/**
 * Offline queue management
 */
function addToOfflineQueue(booking) {
  try {
    const queue = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
    queue.push(booking);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch (error) {
    console.error('Error adding to offline queue:', error);
  }
}

function getOfflineQueue() {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
  } catch (error) {
    console.error('Error getting offline queue:', error);
    return [];
  }
}

function clearOfflineQueue() {
  try {
    localStorage.removeItem(QUEUE_KEY);
  } catch (error) {
    console.error('Error clearing offline queue:', error);
  }
}

/**
 * Setup offline sync
 */
function setupOfflineSync() {
  // Listen for online event
  window.addEventListener('online', async () => {
    const queue = getOfflineQueue();
    
    if (queue.length === 0) return;
    
    showToast(`Syncing ${queue.length} pending booking(s)...`, 'info');
    
    let successCount = 0;
    let failCount = 0;
    
    for (const booking of queue) {
      try {
        let endpoint = CONFIG.apiEndpoint;
        if (CONFIG.useFormspree && CONFIG.formspreeEndpoint) {
          endpoint = CONFIG.formspreeEndpoint;
        } else if (CONFIG.useNetlify) {
          endpoint = CONFIG.netlifyFunction;
        }
        
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(booking),
        });
        
        if (response.ok) {
          successCount++;
        } else {
          failCount++;
        }
      } catch (error) {
        console.error('Error syncing booking:', error);
        failCount++;
      }
    }
    
    if (successCount > 0) {
      showToast(`Successfully synced ${successCount} booking(s)`, 'success');
      clearOfflineQueue();
    }
    
    if (failCount > 0) {
      showToast(`Failed to sync ${failCount} booking(s)`, 'error');
    }
  });
  
  // Listen for offline event
  window.addEventListener('offline', () => {
    showToast('You are offline. Bookings will be saved and synced when online.', 'info');
  });
}

/**
 * Setup newsletter form
 */
function setupNewsletterForm(form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const emailInput = document.getElementById('newsletter-email');
    const email = emailInput.value.trim();
    
    // Validate email
    const emailError = validators.email(email);
    if (emailError) {
      showToast(emailError, 'error');
      return;
    }
    
    try {
      // Simulate API call (replace with actual endpoint)
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      showToast('Successfully subscribed to newsletter!', 'success');
      form.reset();
    } catch (error) {
      showToast('Failed to subscribe. Please try again.', 'error');
    }
  });
}

/**
 * Show toast notification
 */
export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toast.setAttribute('role', 'alert');
  
  container.appendChild(toast);
  
  // Remove after 5 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => {
      container.removeChild(toast);
    }, 300);
  }, 5000);
}

/**
 * Utility functions
 */
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTime(timeString) {
  const [hours, minutes] = timeString.split(':');
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minutes} ${ampm}`;
}

/**
 * Export validators for testing
 */
export { validators };
