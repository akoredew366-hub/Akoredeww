/**
 * UI Module
 * Handles navigation, dark mode, drawer, sticky header, and animations
 */

/**
 * Initialize UI module
 */
export function initUI() {
  setupMobileMenu();
  setupDarkMode();
  setupStickyHeader();
  setupSmoothScroll();
  setupAnimations();
}

/**
 * Setup mobile menu drawer
 */
function setupMobileMenu() {
  const hamburger = document.getElementById('hamburger');
  const drawer = document.getElementById('mobile-menu');
  const overlay = document.getElementById('drawer-overlay');
  const closeBtn = document.getElementById('close-drawer');
  const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');
  
  if (!hamburger || !drawer || !overlay) return;
  
  // Open drawer
  const openDrawer = () => {
    drawer.classList.remove('drawer-closed');
    overlay.classList.remove('hidden');
    document.body.classList.add('mobile-menu-open');
    hamburger.setAttribute('aria-expanded', 'true');
    drawer.setAttribute('aria-hidden', 'false');
    
    // Focus first link for accessibility
    const firstLink = drawer.querySelector('a');
    firstLink?.focus();
  };
  
  // Close drawer
  const closeDrawer = () => {
    drawer.classList.add('drawer-closed');
    overlay.classList.add('hidden');
    document.body.classList.remove('mobile-menu-open');
    hamburger.setAttribute('aria-expanded', 'false');
    drawer.setAttribute('aria-hidden', 'true');
  };
  
  // Event listeners
  hamburger.addEventListener('click', openDrawer);
  closeBtn?.addEventListener('click', closeDrawer);
  overlay.addEventListener('click', closeDrawer);
  
  // Close on navigation
  mobileNavLinks.forEach(link => {
    link.addEventListener('click', closeDrawer);
  });
  
  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !drawer.classList.contains('drawer-closed')) {
      closeDrawer();
    }
  });
}

/**
 * Setup dark mode toggle
 */
function setupDarkMode() {
  const darkModeToggle = document.getElementById('darkModeToggle');
  const darkModeToggleMobile = document.getElementById('darkModeToggleMobile');
  
  // Check for saved preference or default to light mode
  const currentTheme = localStorage.getItem('theme') || 'light';
  
  // Apply theme on load
  if (currentTheme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  
  // Toggle function
  const toggleDarkMode = () => {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    
    // Announce to screen readers
    const message = isDark ? 'Dark mode enabled' : 'Light mode enabled';
    announceToScreenReader(message);
  };
  
  // Event listeners
  darkModeToggle?.addEventListener('click', toggleDarkMode);
  darkModeToggleMobile?.addEventListener('click', toggleDarkMode);
}

/**
 * Setup sticky header with shrink effect
 */
function setupStickyHeader() {
  const header = document.getElementById('header');
  if (!header) return;
  
  let lastScrollY = window.scrollY;
  let ticking = false;
  
  const updateHeader = () => {
    const scrollY = window.scrollY;
    
    if (scrollY > 100) {
      header.classList.add('header-shrink');
    } else {
      header.classList.remove('header-shrink');
    }
    
    lastScrollY = scrollY;
    ticking = false;
  };
  
  const requestTick = () => {
    if (!ticking) {
      window.requestAnimationFrame(updateHeader);
      ticking = true;
    }
  };
  
  window.addEventListener('scroll', requestTick, { passive: true });
}

/**
 * Setup smooth scroll for anchor links
 */
function setupSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      
      // Skip if href is just "#"
      if (href === '#') return;
      
      e.preventDefault();
      
      const target = document.querySelector(href);
      if (target) {
        const headerHeight = document.getElementById('header')?.offsetHeight || 0;
        const targetPosition = target.offsetTop - headerHeight;
        
        window.scrollTo({
          top: targetPosition,
          behavior: 'smooth'
        });
        
        // Update URL without jumping
        history.pushState(null, '', href);
      }
    });
  });
}

/**
 * Setup scroll animations
 */
function setupAnimations() {
  // Use Intersection Observer for scroll animations
  if ('IntersectionObserver' in window) {
    const animationObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-fade-in');
            animationObserver.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
      }
    );
    
    // Observe sections
    document.querySelectorAll('section').forEach(section => {
      animationObserver.observe(section);
    });
  }
}

/**
 * Announce message to screen readers
 */
function announceToScreenReader(message) {
  const announcement = document.createElement('div');
  announcement.setAttribute('role', 'status');
  announcement.setAttribute('aria-live', 'polite');
  announcement.className = 'sr-only';
  announcement.textContent = message;
  
  document.body.appendChild(announcement);
  
  setTimeout(() => {
    document.body.removeChild(announcement);
  }, 1000);
}

/**
 * Load testimonials
 */
export async function loadTestimonials() {
  try {
    const response = await fetch('/data/testimonials.json');
    if (!response.ok) throw new Error('Failed to load testimonials');
    
    const data = await response.json();
    renderTestimonials(data.testimonials);
  } catch (error) {
    console.error('Error loading testimonials:', error);
  }
}

/**
 * Render testimonials
 */
function renderTestimonials(testimonials) {
  const grid = document.getElementById('testimonials-grid');
  if (!grid) return;
  
  grid.innerHTML = testimonials.map((testimonial, index) => `
    <article class="card animate-fade-in" style="animation-delay: ${index * 0.1}s;">
      <div class="p-6">
        <div class="flex items-center gap-4 mb-4">
          <img 
            src="${testimonial.photo}" 
            alt="${testimonial.name}"
            class="w-16 h-16 rounded-full object-cover"
            loading="lazy"
            onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(testimonial.name)}&background=E2B0FF&color=0F172A'"
          >
          <div>
            <h3 class="font-bold text-brand-500 dark:text-white">${testimonial.name}</h3>
            <div class="flex gap-1">
              ${generateStars(testimonial.rating)}
            </div>
          </div>
        </div>
        <blockquote class="text-gray-600 dark:text-gray-300 italic">
          "${testimonial.quote}"
        </blockquote>
      </div>
    </article>
  `).join('');
}

/**
 * Generate star rating HTML
 */
function generateStars(rating) {
  let stars = '';
  for (let i = 0; i < 5; i++) {
    if (i < rating) {
      stars += `
        <svg class="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path>
        </svg>
      `;
    } else {
      stars += `
        <svg class="w-5 h-5 text-gray-300 dark:text-gray-600" fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path>
        </svg>
      `;
    }
  }
  return stars;
}
