/**
 * Main Module
 * Entry point for the application
 */

import { initForms } from './forms.js';
import { initGallery, loadFeaturedProducts } from './gallery.js';
import { initUI, loadTestimonials } from './ui.js';

/**
 * Initialize application
 */
async function init() {
  try {
    // Initialize UI components
    initUI();
    
    // Initialize forms
    initForms();
    
    // Initialize gallery and load data
    await initGallery();
    
    // Load testimonials
    await loadTestimonials();
    
    // Load featured products
    await loadFeaturedProducts();
    
    // Log success in development
    if (isDevelopment()) {
      console.log('✅ Loner Wrld application initialized successfully');
      
      // Expose debug functions
      window.lonerWrldDebug = {
        clearBookings: () => {
          localStorage.removeItem('loner-wrld-bookings');
          localStorage.removeItem('loner-wrld-booking-queue');
          console.log('Bookings cleared');
        },
        clearCart: () => {
          localStorage.removeItem('loner-wrld-cart');
          console.log('Cart cleared');
        },
        getBookings: () => {
          return JSON.parse(localStorage.getItem('loner-wrld-bookings') || '[]');
        },
        getCart: () => {
          return JSON.parse(localStorage.getItem('loner-wrld-cart') || '[]');
        },
        getQueue: () => {
          return JSON.parse(localStorage.getItem('loner-wrld-booking-queue') || '[]');
        },
      };
      
      console.log('Debug functions available at window.lonerWrldDebug');
    }
  } catch (error) {
    console.error('Error initializing application:', error);
  }
}

/**
 * Check if running in development mode
 */
function isDevelopment() {
  return window.location.hostname === 'localhost' || 
         window.location.hostname === '127.0.0.1' ||
         window.location.hostname === '';
}

/**
 * Register service worker (optional)
 */
async function registerServiceWorker() {
  if ('serviceWorker' in navigator && !isDevelopment()) {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Service Worker registered:', registration);
    } catch (error) {
      console.error('Service Worker registration failed:', error);
    }
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Optional: Register service worker
// registerServiceWorker();
