/**
 * Gallery Module
 * Handles collections filtering, lookbook gallery, lightbox, and lazy loading
 */

import { showToast } from './forms.js';

// State
let collectionsData = [];
let lookbookData = [];
let currentLookbookPage = 1;
let currentFilter = 'all';
let lightboxImages = [];
let currentLightboxIndex = 0;

/**
 * Initialize gallery module
 */
export async function initGallery() {
  await loadCollections();
  await loadLookbook();
  setupFilters();
  setupLightbox();
  setupLazyLoading();
  setupLoadMore();
}

/**
 * Load collections data
 */
async function loadCollections() {
  try {
    const response = await fetch('/data/collections.json');
    if (!response.ok) throw new Error('Failed to load collections');
    
    const data = await response.json();
    collectionsData = data.collections;
    renderCollections();
  } catch (error) {
    console.error('Error loading collections:', error);
    showToast('Failed to load collections', 'error');
  }
}

/**
 * Render collections grid
 */
function renderCollections(filter = 'all') {
  const grid = document.getElementById('collections-grid');
  if (!grid) return;
  
  // Filter collections
  let filtered = collectionsData;
  if (filter !== 'all') {
    filtered = collectionsData.filter(collection => 
      collection.tags.includes(filter)
    );
  }
  
  // Render
  grid.innerHTML = filtered.map(collection => `
    <article class="card group cursor-pointer" data-collection="${collection.id}">
      <div class="image-hover-zoom relative h-64">
        <img 
          src="${collection.images[0]}" 
          alt="${collection.title}"
          class="w-full h-full object-cover lazy-placeholder"
          loading="lazy"
          onerror="this.src='https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=800&q=80'"
        >
        <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
      </div>
      <div class="p-6">
        <h3 class="text-2xl font-display font-bold text-brand-500 dark:text-white mb-2">
          ${collection.title}
        </h3>
        <p class="text-gray-600 dark:text-gray-300 mb-4">
          ${collection.desc}
        </p>
        <ul class="space-y-2 mb-4">
          ${collection.features ? collection.features.map(feature => `
            <li class="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
              <svg class="w-5 h-5 text-accent-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
              </svg>
              <span>${feature}</span>
            </li>
          `).join('') : ''}
        </ul>
        <button class="btn-primary w-full group-hover:scale-105 transition-transform">
          View Collection
        </button>
      </div>
    </article>
  `).join('');
  
  // Add click handlers to open gallery
  grid.querySelectorAll('[data-collection]').forEach(card => {
    card.addEventListener('click', (e) => {
      const collectionId = card.dataset.collection;
      const collection = collectionsData.find(c => c.id === collectionId);
      if (collection) {
        openCollectionGallery(collection);
      }
    });
  });
}

/**
 * Setup filter buttons
 */
function setupFilters() {
  const filterButtons = document.querySelectorAll('.filter-btn');
  
  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      currentFilter = filter;
      
      // Update active state
      filterButtons.forEach(btn => {
        btn.classList.remove('active', 'bg-brand-500', 'text-white');
        btn.classList.add('bg-white', 'dark:bg-brand-700', 'text-brand-500', 'dark:text-white');
      });
      button.classList.add('active', 'bg-brand-500', 'text-white');
      button.classList.remove('bg-white', 'dark:bg-brand-700', 'text-brand-500', 'dark:text-white');
      
      // Render filtered collections
      renderCollections(filter);
    });
  });
}

/**
 * Open collection gallery in lightbox
 */
function openCollectionGallery(collection) {
  lightboxImages = collection.images.map((img, index) => ({
    src: img,
    caption: `${collection.title} - Image ${index + 1}`,
  }));
  currentLightboxIndex = 0;
  openLightbox();
}

/**
 * Load lookbook data
 */
async function loadLookbook(page = 1) {
  try {
    const response = await fetch(`/data/lookbook-page-${page}.json`);
    if (!response.ok) throw new Error('Failed to load lookbook');
    
    const data = await response.json();
    
    if (page === 1) {
      lookbookData = data.images;
    } else {
      lookbookData = [...lookbookData, ...data.images];
    }
    
    renderLookbook();
    return data.hasMore;
  } catch (error) {
    console.error('Error loading lookbook:', error);
    if (page === 1) {
      showToast('Failed to load lookbook', 'error');
    }
    return false;
  }
}

/**
 * Render lookbook grid
 */
function renderLookbook() {
  const grid = document.getElementById('lookbook-grid');
  if (!grid) return;
  
  grid.innerHTML = lookbookData.map((item, index) => `
    <div class="image-hover-zoom relative aspect-square cursor-pointer group" data-index="${index}">
      <img 
        src="${item.src}" 
        alt="${item.caption}"
        class="w-full h-full object-cover lazy-placeholder"
        loading="lazy"
        onerror="this.src='https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80'"
      >
      <div class="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
        <div class="text-white text-center p-4">
          <p class="font-medium">${item.caption}</p>
        </div>
      </div>
    </div>
  `).join('');
  
  // Add click handlers
  grid.querySelectorAll('[data-index]').forEach(item => {
    item.addEventListener('click', () => {
      const index = parseInt(item.dataset.index);
      openLookbookLightbox(index);
    });
  });
}

/**
 * Open lookbook lightbox
 */
function openLookbookLightbox(index) {
  lightboxImages = lookbookData;
  currentLightboxIndex = index;
  openLightbox();
}

/**
 * Setup lightbox
 */
function setupLightbox() {
  const lightbox = document.getElementById('lightbox');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');
  
  if (!lightbox) return;
  
  // Close lightbox
  closeBtn?.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) {
      closeLightbox();
    }
  });
  
  // Navigation
  prevBtn?.addEventListener('click', showPreviousImage);
  nextBtn?.addEventListener('click', showNextImage);
  
  // Keyboard navigation
  document.addEventListener('keydown', handleLightboxKeyboard);
}

/**
 * Open lightbox
 */
function openLightbox() {
  const lightbox = document.getElementById('lightbox');
  if (!lightbox) return;
  
  lightbox.classList.remove('hidden');
  lightbox.setAttribute('aria-hidden', 'false');
  updateLightboxImage();
  
  // Prevent body scroll
  document.body.style.overflow = 'hidden';
}

/**
 * Close lightbox
 */
function closeLightbox() {
  const lightbox = document.getElementById('lightbox');
  if (!lightbox) return;
  
  lightbox.classList.add('hidden');
  lightbox.setAttribute('aria-hidden', 'true');
  
  // Restore body scroll
  document.body.style.overflow = '';
}

/**
 * Update lightbox image
 */
function updateLightboxImage() {
  const image = document.getElementById('lightbox-image');
  const caption = document.getElementById('lightbox-caption');
  
  if (!image || !lightboxImages.length) return;
  
  const currentImage = lightboxImages[currentLightboxIndex];
  image.src = currentImage.src;
  image.alt = currentImage.caption;
  
  if (caption) {
    caption.textContent = `${currentImage.caption} (${currentLightboxIndex + 1}/${lightboxImages.length})`;
  }
}

/**
 * Show previous image
 */
function showPreviousImage() {
  currentLightboxIndex = (currentLightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
  updateLightboxImage();
}

/**
 * Show next image
 */
function showNextImage() {
  currentLightboxIndex = (currentLightboxIndex + 1) % lightboxImages.length;
  updateLightboxImage();
}

/**
 * Handle keyboard navigation in lightbox
 */
function handleLightboxKeyboard(e) {
  const lightbox = document.getElementById('lightbox');
  if (!lightbox || lightbox.classList.contains('hidden')) return;
  
  switch (e.key) {
    case 'Escape':
      closeLightbox();
      break;
    case 'ArrowLeft':
      showPreviousImage();
      break;
    case 'ArrowRight':
      showNextImage();
      break;
  }
}

/**
 * Setup lazy loading
 */
function setupLazyLoading() {
  // Use Intersection Observer for lazy loading
  if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.classList.remove('lazy-placeholder');
          observer.unobserve(img);
        }
      });
    });
    
    // Observe all images with lazy-placeholder class
    const observeImages = () => {
      document.querySelectorAll('img.lazy-placeholder').forEach(img => {
        imageObserver.observe(img);
      });
    };
    
    // Initial observation
    observeImages();
    
    // Re-observe when new images are added
    const mutationObserver = new MutationObserver(observeImages);
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }
}

/**
 * Setup load more button
 */
function setupLoadMore() {
  const loadMoreBtn = document.getElementById('load-more');
  
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', async () => {
      loadMoreBtn.disabled = true;
      loadMoreBtn.textContent = 'Loading...';
      
      currentLookbookPage++;
      const hasMore = await loadLookbook(currentLookbookPage);
      
      loadMoreBtn.disabled = false;
      loadMoreBtn.textContent = 'Load More';
      
      if (!hasMore) {
        loadMoreBtn.style.display = 'none';
        showToast('No more images to load', 'info');
      }
    });
  }
}

/**
 * Load featured products carousel
 */
export async function loadFeaturedProducts() {
  try {
    const response = await fetch('/data/featured-products.json');
    if (!response.ok) throw new Error('Failed to load featured products');
    
    const data = await response.json();
    renderCarousel(data.products);
    setupCarousel();
  } catch (error) {
    console.error('Error loading featured products:', error);
  }
}

/**
 * Render carousel
 */
function renderCarousel(products) {
  const track = document.getElementById('carousel-track');
  if (!track) return;
  
  track.innerHTML = products.map(product => `
    <div class="flex-shrink-0 w-full md:w-1/2 lg:w-1/3 px-4">
      <div class="card">
        <div class="image-hover-zoom relative h-80">
          <img 
            src="${product.image}" 
            alt="${product.name}"
            class="w-full h-full object-cover"
            loading="lazy"
            onerror="this.src='https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800&q=80'"
          >
        </div>
        <div class="p-6">
          <h3 class="text-xl font-display font-bold text-brand-500 dark:text-white mb-2">
            ${product.name}
          </h3>
          <p class="text-gray-600 dark:text-gray-300 mb-4">
            ${product.description}
          </p>
          <div class="flex items-center justify-between">
            <span class="text-2xl font-bold text-accent-500">$${product.price}</span>
            <button class="btn-primary" onclick="addToCart('${product.id}')">
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  `).join('');
}

/**
 * Setup carousel navigation
 */
function setupCarousel() {
  const track = document.getElementById('carousel-track');
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  
  if (!track || !prevBtn || !nextBtn) return;
  
  let currentSlide = 0;
  const slides = track.children;
  const totalSlides = slides.length;
  
  const updateCarousel = () => {
    const slideWidth = slides[0].offsetWidth;
    track.style.transform = `translateX(-${currentSlide * slideWidth}px)`;
  };
  
  prevBtn.addEventListener('click', () => {
    currentSlide = (currentSlide - 1 + totalSlides) % totalSlides;
    updateCarousel();
  });
  
  nextBtn.addEventListener('click', () => {
    currentSlide = (currentSlide + 1) % totalSlides;
    updateCarousel();
  });
  
  // Auto-play
  setInterval(() => {
    currentSlide = (currentSlide + 1) % totalSlides;
    updateCarousel();
  }, 5000);
}

/**
 * Mock add to cart function
 */
window.addToCart = function(productId) {
  // Get cart from localStorage
  let cart = JSON.parse(localStorage.getItem('loner-wrld-cart') || '[]');
  
  // Add product
  const existingItem = cart.find(item => item.id === productId);
  if (existingItem) {
    existingItem.quantity++;
  } else {
    cart.push({ id: productId, quantity: 1 });
  }
  
  // Save cart
  localStorage.setItem('loner-wrld-cart', JSON.stringify(cart));
  
  showToast('Added to cart!', 'success');
};
