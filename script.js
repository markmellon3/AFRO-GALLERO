/* ============================================
   FIREBASE CONFIGURATION
   ============================================ */
const firebaseConfig = {
  apiKey: "AIzaSyBQv8x-dUFey7F_onKfngp3IKKVf82XsmM",
  authDomain: "art-gallery-v16.firebaseapp.com",
  projectId: "art-gallery-v16",
  storageBucket: "art-gallery-v16.firebasestorage.app",
  messagingSenderId: "858033982293",
  appId: "1:858033982293:web:ae1455e31f28d1a9777ddc",
  measurementId: "G-3YF0W7SB9Z"
};

const ADMIN_EMAIL = "markmellon39@gmail.com";
const WHATSAPP_NUMBER = "256700000000";

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.database();

/* ============================================
   GLOBAL STATE & GLOBALIZATION ENGINE
   ============================================ */
let allArtworks = [];
let currentModalArtwork = null;
let deleteTargetId = null;
let editMode = false;
let currentModalSlide = 0;
let currentModalImages = [];

const AppState = {
  baseCurrency: 'UGX',
  currentCurrency: localStorage.getItem('artCurrency') || 'UGX',
  currentLanguage: localStorage.getItem('artLanguage') || 'en',
  exchangeRates: {
    UGX: 1, USD: 0.00027, EUR: 0.00025, GBP: 0.00021, KES: 0.042
  },
  symbols: {
    UGX: 'UGX', USD: '$', EUR: '€', GBP: '£', KES: 'KES'
  }
};

const translations = {
  en: {
    explore_gallery: "Explore Gallery", meet_artist: "Meet the Artist",
    featured_works: "Featured Works", curated_selection: "Curated Selection",
    view_full_gallery: "View Full Gallery", artworks: "Artworks",
    years_creating: "Years Creating", collectors: "Collectors", exhibitions: "Exhibitions",
    interested_piece: "Interested in a Piece?", contact_whatsapp: "Contact via WhatsApp",
    contemporary_art: "Contemporary Art", admin: "Admin", favorites: "Favorites"
  },
  sw: {
    explore_gallery: "Tazama Galeria", meet_artist: "Mkutana na Msanii",
    featured_works: "Kazi Zilizochaguliwa", curated_selection: "Uchaguzi Maalum",
    view_full_gallery: "Tazama Galeria Yote", artworks: "Kazi za Sanaa",
    years_creating: "Miaka ya Uumbaji", collectors: "Wakusanyaji", exhibitions: "Maonyesho",
    interested_piece: "Umevutiwa na Kipande?", contact_whatsapp: "Wasiliana kwa WhatsApp",
    contemporary_art: "Sanaa za Kisasa", admin: "Msimamizi", favorites: "Vipendwa"
  },
  fr: {
    explore_gallery: "Explorer la Galerie", meet_artist: "Rencontrer l'Artiste",
    featured_works: "Œuvres en Vedette", curated_selection: "Sélection Curatée",
    view_full_gallery: "Voir toute la Galerie", artworks: "Œuvres d'Art",
    years_creating: "Années de Création", collectors: "Collectionneurs", exhibitions: "Expositions",
    interested_piece: "Intéressé par une Pièce ?", contact_whatsapp: "Contacter via WhatsApp",
    contemporary_art: "Art Contemporain", admin: "Administrateur", favorites: "Favoris"
  },
  lg: {
    explore_gallery: "Laba Olugo", meet_artist: "Laba Omusomi",
    featured_works: "Emirimu Egyawulidwa", curated_selection: "Enteekateeka Yawulidwa",
    view_full_gallery: "Laba Olugo Lumu", artworks: "Emirimu Gy'obulungi",
    years_creating: "Emyaka Gy'okuzimba", collectors: "Abakungu", exhibitions: "Emikutu",
    interested_piece: "Oyagala Ekipande?", contact_whatsapp: "Yogera ku WhatsApp",
    contemporary_art: "Ekitongole Ky'amakomu", admin: "Omuwandiisi", favorites: "Eby'omugaso"
  }
};

/* =============================================
   MESSAGE PANEL — Firebase Save
   ============================================= */
(function initMessagePanel() {
  const panel = document.getElementById('msgPanel');
  const overlay = document.getElementById('msgOverlay');
  const openBtn = document.getElementById('openMsgPanelBtn');
  const closeBtn = document.getElementById('closeMsgPanelBtn');
  const form = document.getElementById('msgForm');
  const submitBtn = document.getElementById('msgSubmitBtn');
  const errorEl = document.getElementById('msgError');

  if (!panel || !form) return;

  const messagesRef = firebase.database().ref('messages');

  function openPanel() {
    panel.classList.add('open');
    overlay.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => document.getElementById('msgName')?.focus(), 400);
  }

  function closePanel() {
    panel.classList.remove('open');
    overlay.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    openBtn?.focus();
  }

  openBtn?.addEventListener('click', openPanel);
  closeBtn?.addEventListener('click', closePanel);
  overlay?.addEventListener('click', closePanel);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.classList.contains('open')) closePanel();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl?.classList.add('hidden');

    const name = document.getElementById('msgName')?.value.trim();
    const email = document.getElementById('msgEmail')?.value.trim();
    const contact = document.getElementById('msgContact')?.value.trim();
    const text = document.getElementById('msgText')?.value.trim();

    const errors = [];
    if (!name) errors.push('Please enter your name.');
    if (!email) errors.push('Please enter your email.');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Please enter a valid email address.');
    if (!text) errors.push('Please write a message.');

    if (errors.length > 0) {
      if (errorEl) { errorEl.textContent = errors[0]; errorEl.classList.remove('hidden'); }
      return;
    }

    setMsgLoading(true);

    const message = {
      name, email,
      contact: contact || 'Not provided',
      message: text,
      read: false,
      createdAt: Date.now(),
      date: new Date().toLocaleString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
      })
    };

    try {
      await messagesRef.push().set(message);
      form.reset();
      closePanel();
      showToast('Message sent! The artist will get back to you soon.', 'success');
    } catch (err) {
      console.error('Message save error:', err);
      if (errorEl) { errorEl.textContent = 'Something went wrong. Please try again.'; errorEl.classList.remove('hidden'); }
      showToast('Failed to send message.', 'error');
    } finally {
      setMsgLoading(false);
    }
  });

  function setMsgLoading(loading) {
    if (!submitBtn) return;
    const txt = submitBtn.querySelector('.btn-text');
    const ldr = submitBtn.querySelector('.btn-loader');
    if (txt) txt.classList.toggle('hidden', loading);
    if (ldr) ldr.classList.toggle('hidden', !loading);
    submitBtn.disabled = loading;
  }
})();

/* ============================================
   CORE UTILITY FUNCTIONS
   ============================================ */
function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

function getArtworkImages(artwork) {
  if (Array.isArray(artwork.images) && artwork.images.length > 0) {
    return artwork.images.filter(url => url && url.startsWith('http'));
  }
  if (artwork.image && artwork.image.startsWith('http')) {
    return [artwork.image];
  }
  return [];
}

function formatPrice(baseUgxAmount, fromCurrency) {
  const from = fromCurrency || 'UGX';
  const to = AppState.currentCurrency;
  const fromRate = AppState.exchangeRates[from] || 1;
  const toRate = AppState.exchangeRates[to] || 1;
  
  if (isNaN(baseUgxAmount)) return `${AppState.symbols[to]} 0`;
  
  const converted = baseUgxAmount * (toRate / fromRate);
  const symbol = AppState.symbols[to];
  const showDecimals = ['USD', 'EUR', 'GBP'].includes(to);
  return `${symbol} ${converted.toLocaleString('en-US', { minimumFractionDigits: showDecimals ? 2 : 0, maximumFractionDigits: showDecimals ? 2 : 0 })}`;
}

function formatDate(timestamp) {
  if (!timestamp) return 'Unknown date';
  return new Date(timestamp).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function getFavorites() {
  try { return JSON.parse(localStorage.getItem('artFavorites') || '[]'); } catch { return []; }
}

function saveFavorites(favs) {
  localStorage.setItem('artFavorites', JSON.stringify(favs));
  updateFavBadge();
}

function toggleFavorite(id) {
  let favs = getFavorites();
  if (favs.includes(id)) {
    favs = favs.filter(f => f !== id);
    showToast('Removed from favorites', 'info');
  } else {
    favs.push(id);
    showToast('Added to favorites', 'success');
  }
  saveFavorites(favs);
  renderGallery();
  renderFavorites();
  if (currentModalArtwork) updateModalFavBtn(currentModalArtwork.id);
}

function isFavorite(id) {
  return getFavorites().includes(id);
}

function updateFavBadge() {
  const badge = document.getElementById('favBadge');
  const count = getFavorites().length;
  if (badge) {
    badge.textContent = count;
    badge.classList.toggle('show', count > 0);
  }
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icons = { success: 'check-circle', error: 'alert-circle', info: 'info' };
  toast.innerHTML = `<i data-lucide="${icons[type] || 'info'}" style="width:18px;height:18px;flex-shrink:0;"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  lucide.createIcons({ nodes: [toast] });
  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function setLoading(btn, loading) {
  if (!btn) return;
  const text = btn.querySelector('.btn-text');
  const loader = btn.querySelector('.btn-loader');
  if (text) text.classList.toggle('hidden', loading);
  if (loader) loader.classList.toggle('hidden', !loading);
  btn.disabled = loading;
}

/* ============================================
   GLOBALIZATION LOGIC
   ============================================ */
async function fetchLiveRates() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    const data = await res.json();
    if (data.rates) {
      const usdToUgx = data.rates.UGX;
      AppState.exchangeRates = {
        UGX: 1,
        USD: 1 / usdToUgx,
        EUR: data.rates.EUR / usdToUgx,
        GBP: data.rates.GBP / usdToUgx,
        KES: data.rates.KES / usdToUgx
      };
      updateAllPrices();
    }
  } catch (err) {
    console.warn('Could not fetch live exchange rates, using fallback rates.', err);
  }
}

function setCurrency(code) {
  AppState.currentCurrency = code;
  localStorage.setItem('artCurrency', code);
  const symbolEl = document.getElementById('currSymbol');
  if (symbolEl) symbolEl.textContent = code;
  document.querySelectorAll('#currDropdown .dropdown-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.curr === code);
  });
  updateAllPrices();
  closeAllDropdowns();
}

function updateAllPrices() {
  document.querySelectorAll('[data-base-price]').forEach(el => {
    const basePrice = parseInt(el.dataset.basePrice, 10);
    const baseCurrency = el.dataset.baseCurrency || 'UGX';
    if (!isNaN(basePrice)) {
      el.textContent = formatPrice(basePrice, baseCurrency);
    }
  });
}

function setLanguage(code) {
  AppState.currentLanguage = code;
  localStorage.setItem('artLanguage', code);
  document.querySelectorAll('#langDropdown .dropdown-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === code);
  });
  updateAllText();
  closeAllDropdowns();
}

function updateAllText() {
  const langDict = translations[AppState.currentLanguage] || translations.en;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (langDict[key]) {
      let textReplaced = false;
      el.childNodes.forEach(node => {
        if (node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '') {
          node.textContent = ' ' + langDict[key] + ' ';
          textReplaced = true;
        }
      });
      if (!textReplaced) {
        el.appendChild(document.createTextNode(langDict[key]));
      }
    }
  });
}

function closeAllDropdowns() {
  document.querySelectorAll('.nav-dropdown').forEach(d => d.classList.remove('open'));
}

/* ============================================
   UI INTERACTIONS (Hamburger, Dropdowns)
   ============================================ */
function openMobileMenu() {
  const hamburger = document.getElementById('hamburger');
  hamburger.classList.add('active');
  hamburger.setAttribute('aria-expanded', 'true');
  document.getElementById('navLinks').classList.add('open');
  document.getElementById('navOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeMobileMenu() {
  const hamburger = document.getElementById('hamburger');
  hamburger.classList.remove('active');
  hamburger.setAttribute('aria-expanded', 'false');
  document.getElementById('navLinks').classList.remove('open');
  document.getElementById('navOverlay').classList.remove('open');
  document.body.style.overflow = '';
}

function initUIListeners() {
  const hamburger = document.getElementById('hamburger');
  if (hamburger) hamburger.addEventListener('click', () => hamburger.classList.contains('active') ? closeMobileMenu() : openMobileMenu());
  
  const navOverlay = document.getElementById('navOverlay');
  if (navOverlay) navOverlay.addEventListener('click', closeMobileMenu);

  document.querySelectorAll('#navLinks .nav-link').forEach(link => {
    link.addEventListener('click', () => { if (document.getElementById('navLinks').classList.contains('open')) closeMobileMenu(); });
  });

  document.getElementById('favNavBtn')?.addEventListener('click', () => location.hash = 'favorites');

  document.querySelectorAll('.nav-dropdown > .nav-icon-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const dropdown = btn.closest('.nav-dropdown');
      const isOpen = dropdown.classList.contains('open');
      closeAllDropdowns();
      if (!isOpen) dropdown.classList.add('open');
    });
  });

  document.querySelectorAll('[data-curr]').forEach(btn => btn.addEventListener('click', () => setCurrency(btn.dataset.curr)));
  document.querySelectorAll('[data-lang]').forEach(btn => btn.addEventListener('click', () => setLanguage(btn.dataset.lang)));
  document.addEventListener('click', closeAllDropdowns);

  document.getElementById('darkModeToggle')?.addEventListener('click', () => {
    const next = document.body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.body.setAttribute('data-theme', next);
    localStorage.setItem('artTheme', next);
  });
}

/* ============================================
   ROUTER & SCROLL EFFECTS
   ============================================ */
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('page-' + page);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-link').forEach(l => l.classList.toggle('active', l.dataset.page === page));
  closeMobileMenu();
  window.scrollTo({ top: 0, behavior: 'instant' });
  setTimeout(initRevealAnimations, 100);

  if (page === 'gallery') renderGallery();
  if (page === 'favorites') renderFavorites();
  if (page === 'admin') {
    if (auth.currentUser && auth.currentUser.email === ADMIN_EMAIL) loadAdminDashboard();
    else { location.hash = 'admin-login'; return; }
  }
  if (page === 'artist') renderHighlights();
  if (page === 'home') renderFeatured();
}

function handleHash() {
  navigateTo(location.hash.slice(1) || 'home');
}

function initScrollEffects() {
  window.addEventListener('scroll', () => {
    document.getElementById('navbar')?.classList.toggle('scrolled', window.scrollY > 50);
    document.getElementById('backToTop')?.classList.toggle('show', window.scrollY > 600);
  }, { passive: true });

  document.getElementById('backToTop')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

function initRevealAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('revealed'); observer.unobserve(entry.target); } });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal:not(.revealed)').forEach(el => observer.observe(el));
}

/* ============================================
   FIREBASE: LOAD ARTWORKS
   ============================================ */
function loadArtworks(callback) {
  db.ref('artworks').on('value', (snapshot) => {
    const data = snapshot.val();
    allArtworks = data ? Object.entries(data).map(([id, art]) => ({ id, ...art })) : [];
    allArtworks.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    initHeroSliderFromArtworks();
    if (callback) callback(allArtworks);
  }, (error) => {
    console.error('Error loading artworks:', error);
    showToast('Failed to load artworks', 'error');
  });
}

/* ============================================
   HERO SLIDER (Flattens ALL images from DB)
   ============================================ */
function initHeroSliderFromArtworks() {
  const sliderContainer = document.getElementById('heroSlider');
  if (!sliderContainer) return;

  const imageUrls = allArtworks.flatMap(a => getArtworkImages(a));
  let currentSlideIndex = 0;
  let slideInterval;

  clearInterval(slideInterval);
  sliderContainer.innerHTML = '';

  if (imageUrls.length === 0) return;

  imageUrls.forEach((url, index) => {
    const slide = document.createElement('div');
    slide.className = 'hero-slide';
    if (index === 0) slide.classList.add('active');
    slide.style.backgroundImage = `url('${url}')`;
    sliderContainer.appendChild(slide);
  });

  const allSlides = sliderContainer.querySelectorAll('.hero-slide');
  if (allSlides.length <= 1) return;

  function advanceSlide() {
    allSlides[currentSlideIndex].classList.remove('active');
    currentSlideIndex = (currentSlideIndex + 1) % allSlides.length;
    allSlides[currentSlideIndex].classList.add('active');
  }

  slideInterval = setInterval(advanceSlide, 5000);
}

/* ============================================
   SKELETON & CARD HTML
   ============================================ */
function renderSkeletons(container, count = 6) {
  if (!container) return;
  container.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const h = [200, 260, 300, 220, 280, 240][i % 6];
    container.innerHTML += `<div class="skeleton-card"><div class="skeleton skeleton-image" style="height:${h}px"></div><div class="skeleton skeleton-text"></div><div class="skeleton skeleton-text-sm"></div></div>`;
  }
}

function createArtworkCard(artwork) {
  const fav = isFavorite(artwork.id);
  const images = getArtworkImages(artwork);
  const mainImage = images[0] || 'https://picsum.photos/seed/placeholder/600/600.jpg';
  const imgCount = images.length;

  return `
    <article class="artwork-card" data-id="${artwork.id}" tabindex="0" role="button" aria-label="View ${escapeHtml(artwork.title)}">
      <div class="artwork-card-image">
        <img src="${escapeHtml(mainImage)}" alt="${escapeHtml(artwork.title)}" loading="lazy">
        ${imgCount > 1 ? `<span class="img-count-badge"><i data-lucide="images" style="width:12px;height:12px;"></i> ${imgCount}</span>` : ''}
        <button class="artwork-card-fav ${fav ? 'fav-active' : ''}" data-fav="${artwork.id}" aria-label="${fav ? 'Remove from' : 'Add to'} favorites">
          <i data-lucide="heart" style="width:16px;height:16px;${fav ? 'fill:var(--danger);' : ''}"></i>
        </button>
        <div class="artwork-card-overlay"></div>
      </div>
      <div class="artwork-card-info">
        <span class="artwork-card-category">${escapeHtml(artwork.category || 'Uncategorized')}</span>
        <h3 class="artwork-card-title">${escapeHtml(artwork.title)}</h3>
        <p class="artwork-card-price" data-base-price="${artwork.price}">${formatPrice(artwork.price)}</p>
      </div>
    </article>`;
}

/* ============================================
   RENDER FUNCTIONS
   ============================================ */
function renderFeatured() {
  const grid = document.getElementById('featuredGrid');
  if (!grid) return;
  if (allArtworks.length === 0) { renderSkeletons(grid, 4); return; }
  grid.innerHTML = allArtworks.slice(0, 4).map(a => createArtworkCard(a)).join('');
  lucide.createIcons({ nodes: [grid] });
  attachCardListeners(grid);
  const statEl = document.getElementById('statArtworks');
  if (statEl) statEl.textContent = allArtworks.length;
}

function renderGallery() {
  const grid = document.getElementById('galleryGrid');
  const empty = document.getElementById('galleryEmpty');
  if (!grid) return;

  const search = document.getElementById('searchInput')?.value.toLowerCase().trim() || '';
  const sort = document.getElementById('sortFilter')?.value || 'newest';
  const minPrice = parseInt(document.getElementById('priceMin')?.value) || 0;
  const maxPrice = parseInt(document.getElementById('priceMax')?.value) || Infinity;
  const activePill = document.querySelector('.pill.active');
  const pillCat = activePill ? activePill.dataset.cat : '';

  let filtered = allArtworks.filter(a => {
    const matchSearch = !search || a.title.toLowerCase().includes(search) || a.category?.toLowerCase().includes(search) || a.artistName?.toLowerCase().includes(search);
    const matchCat = !pillCat || a.category === pillCat;
    const matchPrice = a.price >= minPrice && a.price <= maxPrice;
    return matchSearch && matchCat && matchPrice;
  });

  switch (sort) {
    case 'oldest': filtered.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)); break;
    case 'price-low': filtered.sort((a, b) => a.price - b.price); break;
    case 'price-high': filtered.sort((a, b) => b.price - a.price); break;
    case 'title-az': filtered.sort((a, b) => a.title.localeCompare(b.title)); break;
    default: filtered.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  if (filtered.length === 0) {
    grid.innerHTML = '';
    empty?.classList.remove('hidden');
  } else {
    empty?.classList.add('hidden');
    grid.innerHTML = filtered.map(a => createArtworkCard(a)).join('');
    lucide.createIcons({ nodes: [grid] });
    attachCardListeners(grid);
  }
}

function renderHighlights() {
  const grid = document.getElementById('highlightsGrid');
  if (!grid) return;
  if (allArtworks.length === 0) { grid.innerHTML = '<p style="color:var(--muted);text-align:center;grid-column:1/-1;">No artworks yet.</p>'; return; }
  const picks = [...allArtworks].sort(() => 0.5 - Math.random()).slice(0, 6);
  grid.innerHTML = picks.map(a => createArtworkCard(a)).join('');
  lucide.createIcons({ nodes: [grid] });
  attachCardListeners(grid);
}

function renderFavorites() {
  const grid = document.getElementById('favoritesGrid');
  const empty = document.getElementById('favoritesEmpty');
  if (!grid) return;
  const favArtworks = allArtworks.filter(a => getFavorites().includes(a.id));

  if (favArtworks.length === 0) {
    grid.innerHTML = '';
    empty?.classList.remove('hidden');
  } else {
    empty?.classList.add('hidden');
    grid.innerHTML = favArtworks.map(a => createArtworkCard(a)).join('');
    lucide.createIcons({ nodes: [grid] });
    attachCardListeners(grid);
  }
}

function attachCardListeners(container) {
  container.querySelectorAll('.artwork-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.artwork-card-fav')) return;
      const artwork = allArtworks.find(a => a.id === card.dataset.id);
      if (artwork) openArtworkModal(artwork);
    });
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const artwork = allArtworks.find(a => a.id === card.dataset.id); if (artwork) openArtworkModal(artwork); } });
  });
  container.querySelectorAll('.artwork-card-fav').forEach(btn => {
    btn.addEventListener('click', (e) => { e.stopPropagation(); toggleFavorite(btn.dataset.fav); });
  });
}

/* ============================================
   ARTWORK DETAIL MODAL (WITH DYNAMIC CAROUSEL)
   ============================================ */
function openArtworkModal(artwork) {
  currentModalArtwork = artwork;
  currentModalImages = getArtworkImages(artwork);
  currentModalSlide = 0;
  
  const imageWrap = document.querySelector('.modal-image-wrap');
  if (!imageWrap) return;
  
  imageWrap.innerHTML = '';
  
  if (currentModalImages.length === 0) {
    imageWrap.innerHTML = `<img src="https://picsum.photos/seed/placeholder/600/600.jpg" alt="No image" class="active-slide">`;
  } else {
    currentModalImages.forEach((url, i) => {
      const img = document.createElement('img');
      img.src = url;
      img.alt = `${artwork.title} ${i + 1}`;
      if (i === 0) img.classList.add('active-slide');
      imageWrap.appendChild(img);
    });
  }
  
  if (currentModalImages.length > 1) {
    const prevBtn = document.createElement('button');
    prevBtn.className = 'modal-carousel-btn prev';
    prevBtn.innerHTML = '<i data-lucide="chevron-left" style="width:20px;height:20px;"></i>';
    prevBtn.addEventListener('click', () => changeModalSlide(-1));
    
    const nextBtn = document.createElement('button');
    nextBtn.className = 'modal-carousel-btn next';
    nextBtn.innerHTML = '<i data-lucide="chevron-right" style="width:20px;height:20px;"></i>';
    nextBtn.addEventListener('click', () => changeModalSlide(1));
    
    const counter = document.createElement('span');
    counter.className = 'modal-slide-counter';
    counter.id = 'modalSlideCounter';
    counter.textContent = `1 / ${currentModalImages.length}`;
    
    imageWrap.appendChild(prevBtn);
    imageWrap.appendChild(nextBtn);
    imageWrap.appendChild(counter);
    
    lucide.createIcons({ nodes: [imageWrap] });
  }
  
  document.getElementById('modalCategory').textContent = artwork.category || 'Uncategorized';
  document.getElementById('modalTitle').textContent = artwork.title;
  document.getElementById('modalArtist').textContent = 'by ' + (artwork.artistName || 'Unknown Artist');
  
  const modalPriceEl = document.getElementById('modalPrice');
  modalPriceEl.textContent = formatPrice(artwork.price);
  modalPriceEl.setAttribute('data-base-price', artwork.price);
  
  document.getElementById('modalDesc').textContent = artwork.description || 'No description available.';
  document.getElementById('modalDate').textContent = 'Added on ' + formatDate(artwork.createdAt);
  
  const msg = `Hello, I want to buy "${artwork.title}" by ${artwork.artistName} priced at ${formatPrice(artwork.price)}`;
  document.getElementById('modalWhatsapp').href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  
  updateModalFavBtn(artwork.id);
  document.getElementById('artworkModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function changeModalSlide(direction) {
  const slides = document.querySelectorAll('.modal-image-wrap img');
  if (slides.length <= 1) return;
  
  slides[currentModalSlide].classList.remove('active-slide');
  currentModalSlide = (currentModalSlide + direction + slides.length) % slides.length;
  slides[currentModalSlide].classList.add('active-slide');
  
  const counter = document.getElementById('modalSlideCounter');
  if (counter) counter.textContent = `${currentModalSlide + 1} / ${slides.length}`;
}

function closeArtworkModal() {
  document.getElementById('artworkModal')?.classList.remove('open');
  document.body.style.overflow = '';
  currentModalArtwork = null;
}

function updateModalFavBtn(id) {
  const btn = document.getElementById('modalFavBtn');
  if (!btn) return;
  const fav = isFavorite(id);
  btn.classList.toggle('fav-active', fav);
  btn.innerHTML = `<i data-lucide="heart" style="width:18px;height:18px;${fav ? 'fill:var(--danger);' : ''}"></i>`;
  lucide.createIcons({ nodes: [btn] });
}

function initModalListeners() {
  document.getElementById('modalClose')?.addEventListener('click', closeArtworkModal);
  document.getElementById('artworkModal')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeArtworkModal(); });
  
  document.getElementById('modalFavBtn')?.addEventListener('click', () => {
    if (currentModalArtwork) toggleFavorite(currentModalArtwork.id);
  });
  
  document.getElementById('modalShareBtn')?.addEventListener('click', () => {
    if (!currentModalArtwork) return;
    const a = currentModalArtwork;
    if (navigator.share) {
      navigator.share({ title: a.title, text: `Check out "${a.title}" — ${formatPrice(a.price)}`, url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`Check out "${a.title}" — ${formatPrice(a.price)}\n${window.location.href}`)
        .then(() => showToast('Link copied to clipboard', 'success'))
        .catch(() => showToast('Could not copy link', 'error'));
    }
  });
}

/* ============================================
   ORDER FORM MODAL — COMPLETE IMPLEMENTATION
   ============================================ */
function initOrderForm() {
  const orderBtn = document.getElementById('modalOrderForm');
  const orderModal = document.getElementById('orderFormModal');
  const closeOrderBtn = document.getElementById('ofmClose');
  const orderForm = document.getElementById('orderClientForm');
  const submitOrderBtn = document.getElementById('ofmSubmit');
  
  if (!orderBtn || !orderModal || !orderForm) return;
  
  // Firebase reference for orders
  const ordersRef = db.ref('orders');
  
  // Open order form modal
  orderBtn.addEventListener('click', function(e) {
    e.preventDefault();
    
    if (!currentModalArtwork) {
      showToast('Please select an artwork first', 'error');
      return;
    }
    
    const artwork = currentModalArtwork;
    const images = getArtworkImages(artwork);
    const mainImage = images[0] || '';
    const price = artwork.price || 0;
    const category = artwork.category || '';
    
    // Populate artwork info in the order form
    const titleEl = document.getElementById('ofmArtTitle');
    const priceEl = document.getElementById('ofmArtPrice');
    const imgEl = document.getElementById('ofm-art-img');
    const catEl = document.getElementById('ofm-art-cat');
    
    if (titleEl) titleEl.textContent = artwork.title || 'Artwork';
    if (priceEl) priceEl.textContent = price ? formatPrice(price) : 'Contact for price';
    if (catEl) catEl.textContent = category;
    
    if (imgEl) {
      if (mainImage) {
        imgEl.src = mainImage;
        imgEl.style.display = '';
        imgEl.onerror = function() {
          this.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Crect fill='%23ddd' width='80' height='80'/%3E%3Ctext x='50%25' y='54%25' text-anchor='middle' fill='%23999' font-size='12'%3ENo img%3C/text%3E%3C/svg%3E";
        };
      } else {
        imgEl.style.display = 'none';
      }
    }
    
    // Reset form fields
    orderForm.reset();
    
    // Reset error
    const errorEl = document.getElementById('ofmError');
    if (errorEl) errorEl.classList.add('hidden');
    
    // Reset submit button
    if (submitOrderBtn) {
      submitOrderBtn.disabled = false;
      submitOrderBtn.classList.remove('sent', 'error');
      const btnText = submitOrderBtn.querySelector('.btn-text');
      const btnLoader = submitOrderBtn.querySelector('.btn-loader');
      if (btnText) btnText.innerHTML = '<i data-lucide="shopping-bag" style="width:16px;height:16px;"></i> Order via Form';
      if (btnLoader) btnLoader.classList.add('hidden');
      lucide.createIcons({ nodes: [submitOrderBtn] });
    }
    
    // Open modal
    orderModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    
    // Focus first input
    setTimeout(() => document.getElementById('ofmName')?.focus(), 300);
  });
  
  // Close order form modal
  function closeOrderForm() {
    orderModal.classList.remove('open');
    // Only restore scroll if artwork modal is not also open
    if (!document.getElementById('artworkModal')?.classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }
  
  if (closeOrderBtn) closeOrderBtn.addEventListener('click', closeOrderForm);
  
  orderModal.addEventListener('click', function(e) {
    if (e.target === orderModal) closeOrderForm();
  });
  
  // Form submission handler (only attached once)
  orderForm.addEventListener('submit', async function(ev) {
    ev.preventDefault();
    
    if (!currentModalArtwork) {
      showToast('No artwork selected', 'error');
      return;
    }
    
    const errorEl = document.getElementById('ofmError');
    const btn = document.getElementById('ofmSubmit');
    errorEl?.classList.add('hidden');
    
    // Get form values
    const name = document.getElementById('ofmName')?.value.trim();
    const email = document.getElementById('ofmEmail')?.value.trim();
    const phone = document.getElementById('ofmPhone')?.value.trim();
    const message = document.getElementById('ofmMessage')?.value.trim();
    
    // Validation
    const errors = [];
    if (!name) errors.push('Full name is required.');
    if (!email) errors.push('Email is required.');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Please enter a valid email address.');
    
    if (errors.length > 0) {
      if (errorEl) {
        errorEl.textContent = errors[0];
        errorEl.classList.remove('hidden');
      }
      return;
    }
    
    // Disable button and show loading
    if (btn) btn.disabled = true;
    const btnText = btn?.querySelector('.btn-text');
    const btnLoader = btn?.querySelector('.btn-loader');
    if (btnText) btnText.innerHTML = '<i data-lucide="loader-2" style="width:16px;height:16px;animation:spin 0.6s linear infinite;"></i> Submitting...';
    if (btnLoader) btnLoader.classList.remove('hidden');
    lucide.createIcons({ nodes: [btn] });
    
    // Prepare order data
    const artwork = currentModalArtwork;
    const images = getArtworkImages(artwork);
    
    const orderData = {
      clientName: name,
      clientEmail: email,
      clientPhone: phone || 'Not provided',
      message: message || 'No additional message',
      artworkTitle: artwork.title || '',
      artworkImage: images[0] || '',
      artworkPrice: artwork.price || 0,
      artworkCurrency: AppState.baseCurrency,
      artworkCategory: artwork.category || '',
      artworkId: artwork.id || '',
      artistName: artwork.artistName || '',
      status: 'pending',
      viewed: false,
      createdAt: Date.now(),
      date: new Date().toLocaleString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
      })
    };
    
    try {
      // Save to Firebase
      const newOrderRef = ordersRef.push();
      await newOrderRef.set(orderData);
      
      console.log('Order saved successfully with key:', newOrderRef.key);
      
      // Show success state
      if (btn) btn.classList.add('sent');
      if (btnText) btnText.innerHTML = '<i data-lucide="check-circle" style="width:16px;height:16px;"></i> Order Sent!';
      if (btnLoader) btnLoader.classList.add('hidden');
      lucide.createIcons({ nodes: [btn] });
      
      // Close modals and reset after delay
      setTimeout(function() {
        closeOrderForm();
        closeArtworkModal();
        
        showToast('Order submitted successfully! We will contact you soon.', 'success');
        
        // Reset button for next use
        if (btn) {
          btn.classList.remove('sent', 'error');
          btn.disabled = false;
          if (btnText) btnText.innerHTML = '<i data-lucide="shopping-bag" style="width:16px;height:16px;"></i> Order via Form';
          if (btnLoader) btnLoader.classList.add('hidden');
          lucide.createIcons({ nodes: [btn] });
        }
      }, 2000);
      
    } catch (err) {
      console.error('Order submission error:', err);
      
      // Show error state
      if (btn) btn.classList.add('error');
      if (btnText) btnText.innerHTML = '<i data-lucide="alert-circle" style="width:16px;height:16px;"></i> Failed';
      if (btnLoader) btnLoader.classList.add('hidden');
      lucide.createIcons({ nodes: [btn] });
      
      if (errorEl) {
        errorEl.textContent = 'Failed to submit order. Please try WhatsApp instead.';
        errorEl.classList.remove('hidden');
      }
      
      // Reset button after delay
      setTimeout(function() {
        if (btn) {
          btn.classList.remove('error', 'sent');
          btn.disabled = false;
          if (btnText) btnText.innerHTML = '<i data-lucide="shopping-bag" style="width:16px;height:16px;"></i> Order via Form';
          lucide.createIcons({ nodes: [btn] });
        }
      }, 3000);
    }
  });
}

/* ============================================
   GALLERY FILTERS (Debounced)
   ============================================ */
function initFilterListeners() {
  document.getElementById('searchInput')?.addEventListener('input', debounce(renderGallery, 300));
  document.getElementById('sortFilter')?.addEventListener('change', renderGallery);
  document.getElementById('priceMin')?.addEventListener('input', debounce(renderGallery, 400));
  document.getElementById('priceMax')?.addEventListener('input', debounce(renderGallery, 400));
  
  document.getElementById('categoryFilter')?.addEventListener('change', (e) => {
    document.querySelectorAll('.pill').forEach(p => p.classList.toggle('active', p.dataset.cat === e.target.value));
    renderGallery();
  });

  document.getElementById('categoryPills')?.addEventListener('click', (e) => {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    const catFilter = document.getElementById('categoryFilter');
    if (catFilter) catFilter.value = pill.dataset.cat;
    renderGallery();
  });
}

/* ============================================
   AUTHENTICATION
   ============================================ */
function initAuth() {
  document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');
    const btn = document.getElementById('loginBtn');

    errorEl?.classList.add('hidden');
    setLoading(btn, true);

    try {
      const cred = await auth.signInWithEmailAndPassword(email, password);
      if (cred.user.email === ADMIN_EMAIL) {
        showToast('Welcome back!', 'success');
        location.hash = 'admin';
      } else {
        await auth.signOut();
        if (errorEl) { errorEl.textContent = 'Access denied. You are not authorized.'; errorEl.classList.remove('hidden'); }
      }
    } catch (err) {
      const msgs = { 'auth/user-not-found': 'No account found.', 'auth/wrong-password': 'Incorrect password.', 'auth/invalid-email': 'Invalid email format.', 'auth/too-many-requests': 'Too many attempts. Try again later.', 'auth/invalid-credential': 'Invalid email or password.' };
      if (errorEl) { errorEl.textContent = msgs[err.code] || 'Login failed.'; errorEl.classList.remove('hidden'); }
    }
    setLoading(btn, false);
  });

  document.querySelector('.password-toggle')?.addEventListener('click', () => {
    const input = document.getElementById('loginPassword');
    if (input) input.type = input.type === 'password' ? 'text' : 'password';
  });

  auth.onAuthStateChanged((user) => {
    if (user && user.email !== ADMIN_EMAIL) auth.signOut();
  });

  document.getElementById('logoutBtn')?.addEventListener('click', async () => {
    await auth.signOut();
    showToast('Signed out', 'info');
    location.hash = 'home';
  });
}

/* ============================================
   ADMIN DASHBOARD
   ============================================ */
function loadAdminDashboard() {
  const totalEl = document.getElementById('adminTotalArtworks');
  if (totalEl) totalEl.textContent = allArtworks.length;
  
  const cats = new Set(allArtworks.map(a => a.category).filter(Boolean));
  const catEl = document.getElementById('adminTotalCategories');
  if (catEl) catEl.textContent = cats.size;
  
  const total = allArtworks.reduce((s, a) => s + (Number(a.price) || 0), 0);
  const valEl = document.getElementById('adminTotalValue');
  if (valEl) valEl.textContent = formatPrice(total);
  
  renderAdminList();
}

function renderAdminList() {
  const list = document.getElementById('adminArtworkList');
  const empty = document.getElementById('adminEmpty');
  if (!list) return;

  if (allArtworks.length === 0) {
    list.innerHTML = '';
    empty?.classList.remove('hidden');
    return;
  }
  empty?.classList.add('hidden');
  
  list.innerHTML = allArtworks.map(a => {
    const imgs = getArtworkImages(a);
    return `
    <div class="admin-artwork-item" data-id="${a.id}">
      <img src="${escapeHtml(imgs[0] || '')}" alt="${escapeHtml(a.title)}" class="admin-artwork-thumb" loading="lazy" onerror="this.src='https://picsum.photos/seed/${a.id}/80/80.jpg'">
      <div class="admin-artwork-meta">
        <h4>${escapeHtml(a.title)}</h4>
        <p>${escapeHtml(a.category || 'Uncategorized')} · ${imgs.length} img(s) · <span data-base-price="${a.price}">${formatPrice(a.price)}</span></p>
      </div>
      <div class="admin-artwork-actions">
        <button class="btn btn-icon admin-edit-btn" data-id="${a.id}" title="Edit" aria-label="Edit artwork"><i data-lucide="pencil" style="width:16px;height:16px;"></i></button>
        <button class="btn btn-icon admin-delete-btn" data-id="${a.id}" title="Delete" aria-label="Delete artwork" style="color:var(--danger);border-color:var(--danger);"><i data-lucide="trash-2" style="width:16px;height:16px;"></i></button>
      </div>
    </div>`; }).join('');
    
  lucide.createIcons({ nodes: [list] });
}

function initAdminListeners() {
  document.getElementById('adminArtworkList')?.addEventListener('click', (e) => {
    const editBtn = e.target.closest('.admin-edit-btn');
    const deleteBtn = e.target.closest('.admin-delete-btn');
    if (editBtn) startEdit(editBtn.dataset.id);
    if (deleteBtn) openDeleteModal(deleteBtn.dataset.id);
  });

  const imageTextarea = document.getElementById('artImages');
  const urlPreviewWrap = document.getElementById('urlPreviewWrap');
  const urlPreviewImg = document.getElementById('urlPreviewImg');

  imageTextarea?.addEventListener('input', debounce(() => {
    const lines = imageTextarea.value.split(/[\n,]+/).map(l => l.trim()).filter(l => l.startsWith('http'));
    if (lines.length > 0) {
      urlPreviewImg.src = lines[0]; 
      urlPreviewImg.onload = () => urlPreviewWrap?.classList.remove('hidden'); 
      urlPreviewImg.onerror = () => urlPreviewWrap?.classList.add('hidden');
    } else {
      urlPreviewWrap?.classList.add('hidden');
    }
  }, 500));

  document.getElementById('removeUrlPreview')?.addEventListener('click', () => {
    if (imageTextarea) imageTextarea.value = ''; 
    urlPreviewWrap?.classList.add('hidden'); 
    if (urlPreviewImg) urlPreviewImg.src = ''; 
    imageTextarea?.focus();
  });

  document.getElementById('uploadForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('uploadBtn');
    const errorEl = document.getElementById('uploadError');
    errorEl?.classList.add('hidden');

    const editId = document.getElementById('editArtworkId')?.value;
    
    const rawImages = document.getElementById('artImages')?.value || '';
    const imagesArray = rawImages.split(/[\n,]+/).map(url => url.trim()).filter(url => url.startsWith('http'));

    if (imagesArray.length === 0) {
      if (errorEl) { errorEl.textContent = 'Please provide at least one valid image URL starting with http.'; errorEl.classList.remove('hidden'); } return;
    }

    const artworkData = {
      artistName: document.getElementById('artArtistName')?.value.trim(),
      title: document.getElementById('artTitle')?.value.trim(),
      images: imagesArray,
      image: imagesArray[0],
      price: parseInt(document.getElementById('artPrice')?.value),
      category: document.getElementById('artCategory')?.value,
      description: document.getElementById('artDescription')?.value.trim()
    };

    if (!artworkData.artistName || !artworkData.title || !artworkData.price || !artworkData.category || !artworkData.description) {
      if (errorEl) { errorEl.textContent = 'Please fill in all text fields.'; errorEl.classList.remove('hidden'); } return;
    }

    setLoading(btn, true);
    artworkData.createdAt = editMode ? (allArtworks.find(a => a.id === editId)?.createdAt || Date.now()) : Date.now();

    try {
      if (editMode && editId) {
        await db.ref('artworks/' + editId).update(artworkData);
        showToast('Artwork updated', 'success');
      } else {
        await db.ref('artworks/' + generateId()).set(artworkData);
        showToast('Artwork saved', 'success');
      }
      resetUploadForm();
    } catch (err) {
      if (errorEl) { errorEl.textContent = 'Save failed: ' + err.message; errorEl.classList.remove('hidden'); }
    }
    setLoading(btn, false);
  });

  document.getElementById('cancelEditBtn')?.addEventListener('click', resetUploadForm);
  document.getElementById('cancelDeleteBtn')?.addEventListener('click', closeDeleteModal);
  document.getElementById('deleteModal')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeDeleteModal(); });
  
  document.getElementById('confirmDeleteBtn')?.addEventListener('click', async () => {
    if (!deleteTargetId) return;
    const btn = document.getElementById('confirmDeleteBtn');
    setLoading(btn, true);
    try {
      await db.ref('artworks/' + deleteTargetId).remove();
      showToast('Artwork deleted', 'success');
      closeDeleteModal();
      if (document.getElementById('editArtworkId')?.value === deleteTargetId) resetUploadForm();
    } catch (err) {
      showToast('Delete failed: ' + err.message, 'error');
    }
    setLoading(btn, false);
  });
}

function resetUploadForm() {
  document.getElementById('uploadForm')?.reset();
  const artistInput = document.getElementById('artArtistName');
  if (artistInput) artistInput.value = 'Amara Nakamya';
  document.getElementById('editArtworkId').value = '';
  editMode = false;
  document.getElementById('urlPreviewWrap')?.classList.add('hidden');
  const previewImg = document.getElementById('urlPreviewImg');
  if (previewImg) previewImg.src = '';

  const titleEl = document.getElementById('uploadSectionTitle');
  if (titleEl) {
    titleEl.innerHTML = '<i data-lucide="plus-circle" style="width:20px;height:20px;"></i> Upload New Artwork';
    lucide.createIcons({ nodes: [titleEl] });
  }
  const btnText = document.getElementById('uploadBtn')?.querySelector('.btn-text');
  if (btnText) btnText.textContent = 'Save Artwork';
  document.getElementById('cancelEditBtn')?.classList.add('hidden');
  document.getElementById('uploadError')?.classList.add('hidden');
}

function startEdit(id) {
  const artwork = allArtworks.find(a => a.id === id);
  if (!artwork) return;
  editMode = true;
  document.getElementById('editArtworkId').value = id;
  document.getElementById('artArtistName').value = artwork.artistName || '';
  document.getElementById('artTitle').value = artwork.title || '';
  document.getElementById('artImages').value = getArtworkImages(artwork).join('\n');
  document.getElementById('artPrice').value = artwork.price || '';
  document.getElementById('artCategory').value = artwork.category || '';
  document.getElementById('artDescription').value = artwork.description || '';

  const imgs = getArtworkImages(artwork);
  if (imgs.length > 0) {
    const previewImg = document.getElementById('urlPreviewImg');
    if (previewImg) previewImg.src = imgs[0];
    document.getElementById('urlPreviewWrap')?.classList.remove('hidden');
  }

  const titleEl = document.getElementById('uploadSectionTitle');
  if (titleEl) {
    titleEl.innerHTML = '<i data-lucide="pencil" style="width:20px;height:20px;"></i> Edit Artwork';
    lucide.createIcons({ nodes: [titleEl] });
  }
  const btnText = document.getElementById('uploadBtn')?.querySelector('.btn-text');
  if (btnText) btnText.textContent = 'Save Changes';
  document.getElementById('cancelEditBtn')?.classList.remove('hidden');
  document.getElementById('uploadSectionTitle')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function openDeleteModal(id) {
  deleteTargetId = id;
  document.getElementById('deleteModal')?.classList.add('open');
}

function closeDeleteModal() {
  document.getElementById('deleteModal')?.classList.remove('open');
  deleteTargetId = null;
}

/* ============================================
   ADMIN WEB STATUS DISPLAY
   ============================================ */
(function initAdminWebStatus() {
  const elTotalViews = document.getElementById('wsTotalViews');
  const elTotalVisitors = document.getElementById('wsTotalVisitors');
  const elTodayViews = document.getElementById('wsTodayViews');
  const elTodayVisitors = document.getElementById('wsTodayVisitors');
  const elActiveNow = document.getElementById('wsActiveNow');
  const elLastUpdated = document.getElementById('wsLastUpdated');
  
  if (!elTotalViews) return;
  
  try {
    if (typeof firebase === 'undefined' || !firebase.database) return;
  } catch (e) { return; }
  
  const webstatusRef = firebase.database().ref('webstatus');
  
  function fmt(n) {
    const num = parseInt(n, 10);
    if (isNaN(num)) return '—';
    return num.toLocaleString('en-US');
  }
  
  webstatusRef.on('value', (snapshot) => {
    const d = snapshot.val();
    
    if (!d) {
      elTotalViews.textContent = '—';
      elTotalVisitors.textContent = '—';
      elTodayViews.textContent = '—';
      elTodayVisitors.textContent = '—';
      elActiveNow.textContent = '—';
      elLastUpdated.textContent = '';
      return;
    }
    
    elTotalViews.textContent = fmt(d.totalViews);
    elTotalVisitors.textContent = fmt(d.totalVisitors);
    elTodayViews.textContent = fmt(d.todayViews);
    elTodayVisitors.textContent = fmt(d.todayVisitors);
    elActiveNow.textContent = fmt(d.activeVisitors);
    
    const now = new Date();
    elLastUpdated.textContent = 'Updated ' + now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    
  }, (err) => {
    console.error('Webstatus listener error:', err);
  });
})();

/* ============================================
   GLOBAL KEYBOARD SHORTCUTS
   ============================================ */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    // Close order form first if open
    const orderModal = document.getElementById('orderFormModal');
    if (orderModal?.classList.contains('open')) {
      orderModal.classList.remove('open');
      if (!document.getElementById('artworkModal')?.classList.contains('open')) {
        document.body.style.overflow = '';
      }
      return;
    }
    
    if (document.getElementById('navLinks')?.classList.contains('open')) closeMobileMenu();
    closeArtworkModal();
    closeDeleteModal();
    closeAllDropdowns();
  }
});

/* ============================================
   MASTER INITIALIZATION
   ============================================ */
function init() {
  const saved = localStorage.getItem('artTheme');
  if (saved) document.body.setAttribute('data-theme', saved);
  
  updateFavBadge();
  renderSkeletons(document.getElementById('featuredGrid'), 4);
  
  const symbolEl = document.getElementById('currSymbol');
  if (symbolEl) symbolEl.textContent = AppState.currentCurrency;
  document.querySelectorAll('#currDropdown .dropdown-item').forEach(btn => btn.classList.toggle('active', btn.dataset.curr === AppState.currentCurrency));
  document.querySelectorAll('#langDropdown .dropdown-item').forEach(btn => btn.classList.toggle('active', btn.dataset.lang === AppState.currentLanguage));
  
  fetchLiveRates();
  initUIListeners();
  initScrollEffects();
  initModalListeners();
  initOrderForm(); // Initialize the order form system
  initFilterListeners();
  initAuth();
  initAdminListeners();
  
  loadArtworks(() => {
    renderFeatured();
    renderGallery();
    renderHighlights();
    if (document.getElementById('page-admin')?.classList.contains('active') && auth.currentUser?.email === ADMIN_EMAIL) {
      loadAdminDashboard();
    }
  });
  
  updateAllText();
  
  window.addEventListener('hashchange', handleHash);
  handleHash();
  
  lucide.createIcons({ attrs: { 'stroke-width': 2 }, names: ['loader-2', 'shopping-bag', 'check-circle', 'alert-circle'] });
  setTimeout(initRevealAnimations, 200);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}