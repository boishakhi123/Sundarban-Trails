/* ==========================================================================
   SUNDARBAN TRAILS - CLIENT SCRIPT (app.js)
   Universal Auto-Detection for ALL Destination & Team Images
   ========================================================================== */

// Catches 404s for ANY image in images/ and tests common formats automatically
window.addEventListener('error', (e) => {
  if (e.target.tagName === 'IMG') {
    const img = e.target;
    const currentSrc = img.getAttribute('src') || '';

    if (!currentSrc.startsWith('images/')) return;

    let attempt = parseInt(img.dataset.tryCount || '0', 10);
    const baseMatch = currentSrc.match(/^(images\/[^.]+)/);
    if (!baseMatch) return;
    const base = baseMatch[1];

    // Formats to check sequentially for every card and slide
    const candidateExtensions = [
      '.png',
      '.jpeg',
      '.webp',
      '.jpg.jpg', // Windows hidden extension trap
      '.png.png',
      '.JPG',
      '.PNG'
    ];

    if (attempt < candidateExtensions.length) {
      img.dataset.tryCount = (attempt + 1).toString();
      img.src = base + candidateExtensions[attempt];
    } else if (img.dataset.fallback) {
      img.src = img.dataset.fallback;
    }
  }
}, true);

document.addEventListener('DOMContentLoaded', () => {

  // 1. Mobile Menu Toggle
  const hamburgerBtn = document.querySelector('.hamburger-btn');
  const navMenu = document.querySelector('.nav-menu');
  if (hamburgerBtn && navMenu) {
    hamburgerBtn.addEventListener('click', () => {
      navMenu.classList.toggle('open');
      const expanded = hamburgerBtn.getAttribute('aria-expanded') === 'true' || false;
      hamburgerBtn.setAttribute('aria-expanded', !expanded);
    });
  }

  // 2. Scroll to Top
  const scrollTopBtn = document.querySelector('.scroll-top-btn');
  if (scrollTopBtn) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 300) {
        scrollTopBtn.classList.add('visible');
      } else {
        scrollTopBtn.classList.remove('visible');
      }
    });
    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // 3. Hero Carousel (index.html)
  const slides = document.querySelectorAll('.slide');
  const prevBtn = document.querySelector('.slider-btn.prev');
  const nextBtn = document.querySelector('.slider-btn.next');
  const dotsContainer = document.querySelector('.slider-dots');

  if (slides.length > 0) {
    let currentSlide = 0;
    let slideTimer;

    if (dotsContainer) {
      dotsContainer.innerHTML = '';
      slides.forEach((_, idx) => {
        const dot = document.createElement('button');
        dot.classList.add('dot');
        dot.setAttribute('aria-label', `Slide ${idx + 1}`);
        if (idx === 0) dot.classList.add('active');
        dot.addEventListener('click', () => {
          setSlide(idx);
          restartTimer();
        });
        dotsContainer.appendChild(dot);
      });
    }

    const dots = document.querySelectorAll('.dot');

    function setSlide(idx) {
      currentSlide = idx;
      slides.forEach((s, i) => s.classList.toggle('active', i === currentSlide));
      dots.forEach((d, i) => d.classList.toggle('active', i === currentSlide));
    }

    function nextSlide() {
      currentSlide = (currentSlide + 1) % slides.length;
      setSlide(currentSlide);
    }

    function prevSlide() {
      currentSlide = (currentSlide - 1 + slides.length) % slides.length;
      setSlide(currentSlide);
    }

    if (nextBtn) nextBtn.addEventListener('click', () => { nextSlide(); restartTimer(); });
    if (prevBtn) prevBtn.addEventListener('click', () => { prevSlide(); restartTimer(); });

    function startTimer() { slideTimer = setInterval(nextSlide, 5500); }
    function restartTimer() { clearInterval(slideTimer); startTimer(); }
    startTimer();
  }

  // 4. Dynamic Destination Filters (destination.html)
  const regionFilter = document.getElementById('region-filter');
  const typeFilter = document.getElementById('type-filter');
  const priceRange = document.getElementById('price-range');
  const priceDisplay = document.getElementById('price-val');
  const cards = document.querySelectorAll('.destination-card');
  const emptyMsg = document.getElementById('filter-empty-msg');

  if (regionFilter || typeFilter || priceRange) {
    function runFilters() {
      const region = regionFilter ? regionFilter.value : 'all';
      const type = typeFilter ? typeFilter.value : 'all';
      const maxPrice = priceRange ? parseInt(priceRange.value, 10) : 999999;

      if (priceDisplay && priceRange) {
        priceDisplay.textContent = `৳ ${parseInt(priceRange.value, 10).toLocaleString()}`;
      }

      let matches = 0;
      cards.forEach(card => {
        const cRegion = card.getAttribute('data-region');
        const cType = card.getAttribute('data-type');
        const cPrice = parseInt(card.getAttribute('data-price'), 10);

        const matchR = (region === 'all' || cRegion === region);
        const matchT = (type === 'all' || cType === type);
        const matchP = cPrice <= maxPrice;

        if (matchR && matchT && matchP) {
          card.style.display = 'flex';
          matches++;
        } else {
          card.style.display = 'none';
        }
      });

      if (emptyMsg) {
        emptyMsg.style.display = matches === 0 ? 'block' : 'none';
      }
    }

    if (regionFilter) regionFilter.addEventListener('change', runFilters);
    if (typeFilter) typeFilter.addEventListener('change', runFilters);
    if (priceRange) priceRange.addEventListener('input', runFilters);
  }

  // 5. Past Date Prevention (booking.html)
  const travelDate = document.getElementById('travel-date');
  if (travelDate) {
    const today = new Date().toISOString().split('T')[0];
    travelDate.setAttribute('min', today);
  }

  // 6. Booking Estimator & Form Validation (booking.html)
  const bookingForm = document.getElementById('booking-form');
  const destSelect = document.getElementById('dest-select');
  const travelersInput = document.getElementById('travelers-count');
  const addonCheckboxes = document.querySelectorAll('.addon-checkbox');
  const tourRadios = document.querySelectorAll('input[name="tour_type"]');

  const estBase = document.getElementById('est-base');
  const estTravelers = document.getElementById('est-travelers');
  const estAddons = document.getElementById('est-addons');
  const estDiscountRow = document.getElementById('est-discount-row');
  const estDiscount = document.getElementById('est-discount');
  const estTotal = document.getElementById('est-total');

  function calculateCost() {
    if (!destSelect || !travelersInput) return;

    const opt = destSelect.options[destSelect.selectedIndex];
    const base = opt ? parseInt(opt.getAttribute('data-price') || 0, 10) : 0;
    const travelers = parseInt(travelersInput.value, 10) || 1;

    let tierMultiplier = 1;
    tourRadios.forEach(radio => {
      if (radio.checked) {
        if (radio.value === 'deluxe') tierMultiplier = 1.2;
        if (radio.value === 'premium') tierMultiplier = 1.4;
      }
    });

    const perPerson = Math.round(base * tierMultiplier);
    const subtotal = perPerson * travelers;

    let discount = 0;
    if (travelers >= 5) {
      discount = Math.round(subtotal * 0.10);
      if (estDiscountRow) estDiscountRow.style.display = 'flex';
    } else {
      if (estDiscountRow) estDiscountRow.style.display = 'none';
    }

    let addons = 0;
    addonCheckboxes.forEach(cb => {
      if (cb.checked) {
        addons += (parseInt(cb.getAttribute('data-addon-price'), 10) || 0) * travelers;
      }
    });

    const finalTotal = (subtotal - discount) + addons;

    if (estBase) estBase.textContent = `৳ ${perPerson.toLocaleString()}`;
    if (estTravelers) estTravelers.textContent = travelers;
    if (estAddons) estAddons.textContent = `৳ ${addons.toLocaleString()}`;
    if (estDiscount) estDiscount.textContent = `- ৳ ${discount.toLocaleString()}`;
    if (estTotal) estTotal.textContent = `৳ ${finalTotal.toLocaleString()}`;
  }

  if (destSelect) destSelect.addEventListener('change', calculateCost);
  if (travelersInput) travelersInput.addEventListener('input', calculateCost);
  addonCheckboxes.forEach(cb => cb.addEventListener('change', calculateCost));
  tourRadios.forEach(r => r.addEventListener('change', calculateCost));

  if (destSelect && travelersInput) calculateCost();

  if (bookingForm) {
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;

      const name = document.getElementById('book-name');
      const nameErr = document.getElementById('name-error');
      if (name && name.value.trim().length < 3) {
        nameErr.classList.add('show'); valid = false;
      } else if (nameErr) nameErr.classList.remove('show');

      const email = document.getElementById('book-email');
      const emailErr = document.getElementById('email-error');
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
        emailErr.classList.add('show'); valid = false;
      } else if (emailErr) emailErr.classList.remove('show');

      const phone = document.getElementById('book-phone');
      const phoneErr = document.getElementById('phone-error');
      if (phone && !/^(?:\+8801|01)[3-9]\d{8}$/.test(phone.value.trim())) {
        phoneErr.classList.add('show'); valid = false;
      } else if (phoneErr) phoneErr.classList.remove('show');

      const dateErr = document.getElementById('date-error');
      if (travelDate) {
        const picked = new Date(travelDate.value);
        const todayZero = new Date();
        todayZero.setHours(0, 0, 0, 0);
        if (!travelDate.value || picked < todayZero) {
          dateErr.classList.add('show'); valid = false;
        } else if (dateErr) dateErr.classList.remove('show');
      }

      if (valid) {
        alert('🎉 Booking inquiry submitted successfully! Our tour coordinator will contact you shortly.');
        bookingForm.reset();
        calculateCost();
      }
    });

    bookingForm.addEventListener('reset', () => setTimeout(calculateCost, 50));
  }

  // 7. FAQ Accordion (contact.html)
  const accordionHeaders = document.querySelectorAll('.accordion-header');
  accordionHeaders.forEach(header => {
    header.addEventListener('click', () => {
      const parent = header.parentElement;
      const content = header.nextElementSibling;
      const isOpen = parent.classList.contains('active');

      document.querySelectorAll('.accordion-item').forEach(item => {
        item.classList.remove('active');
        item.querySelector('.accordion-content').style.maxHeight = null;
      });

      if (!isOpen) {
        parent.classList.add('active');
        content.style.maxHeight = content.scrollHeight + 'px';
      }
    });
  });

  // 8. Contact Form Validation (contact.html)
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true;

      const cName = document.getElementById('contact-name');
      const cEmail = document.getElementById('contact-email');
      const cSubj = document.getElementById('contact-subject');
      const cMsg = document.getElementById('contact-msg');

      if (cName.value.trim().length < 2) {
        document.getElementById('c-name-err').classList.add('show'); ok = false;
      } else document.getElementById('c-name-err').classList.remove('show');

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cEmail.value.trim())) {
        document.getElementById('c-email-err').classList.add('show'); ok = false;
      } else document.getElementById('c-email-err').classList.remove('show');

      if (cSubj.value.trim().length < 3) {
        document.getElementById('c-subj-err').classList.add('show'); ok = false;
      } else document.getElementById('c-subj-err').classList.remove('show');

      if (cMsg.value.trim().length < 10) {
        document.getElementById('c-msg-err').classList.add('show'); ok = false;
      } else document.getElementById('c-msg-err').classList.remove('show');

      if (ok) {
        alert('Message sent! Our Dhaka support team will reply soon.');
        contactForm.reset();
      }
    });
  }

});