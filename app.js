/**
 * AVC Realty & Developers — Listing page interactions
 * - Mobile nav toggle
 * - Gallery + floor plan sync (shared room state)
 * - Keyboard support for plan rooms
 * - Inquiry form: local validation + demo feedback (no backend)
 * - Footer year
 */
(function () {
  'use strict';

  // ---------- Theme (dark/light) + logo swap ----------
  var root = document.documentElement;
  var themeToggle = document.getElementById('theme-toggle');
  var themeToggleText = document.getElementById('theme-toggle-text');
  var logoImages = Array.prototype.slice.call(document.querySelectorAll('img[data-logo-light][data-logo-dark]'));
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function getPreferredTheme() {
    try {
      var stored = localStorage.getItem('avc-theme');
      if (stored === 'dark' || stored === 'light') return stored;
    } catch (e) { /* ignore */ }
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  function applyTheme(theme, options) {
    var opts = options || {};
    var next = theme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);

    logoImages.forEach(function (img) {
      var src = next === 'dark' ? img.getAttribute('data-logo-dark') : img.getAttribute('data-logo-light');
      if (src && img.getAttribute('src') !== src) {
        img.setAttribute('src', src);
      }
    });

    if (themeToggle) {
      var isDark = next === 'dark';
      themeToggle.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      var label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
      if (themeToggleText) themeToggleText.textContent = isDark ? 'Light mode' : 'Dark mode';
    }

    if (themeMeta) {
      themeMeta.setAttribute('content', next === 'dark' ? '#0E0E0E' : '#F6F3EE');
    }

    if (opts.persist) {
      try { localStorage.setItem('avc-theme', next); } catch (e) { /* ignore */ }
    }
  }

  // Apply on load (in case head script was blocked/changed)
  applyTheme(root.getAttribute('data-theme') || getPreferredTheme());

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      applyTheme(current === 'dark' ? 'light' : 'dark', { persist: true });
    });
  }

  // Follow system preference only if user hasn't explicitly chosen
  try {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var mqHandler = function (e) {
      var stored = null;
      try { stored = localStorage.getItem('avc-theme'); } catch (err) { stored = null; }
      if (stored !== 'dark' && stored !== 'light') {
        applyTheme(e.matches ? 'dark' : 'light');
      }
    };
    if (mq && typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', mqHandler);
    } else if (mq && typeof mq.addListener === 'function') {
      mq.addListener(mqHandler);
    }
  } catch (e) { /* ignore */ }

  // ---------- Mobile nav ----------
  var navToggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');

  if (navToggle && nav) {
    navToggle.addEventListener('click', function () {
      var isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Open menu' : 'Close menu');
      nav.classList.toggle('is-open', !isOpen);
    });

    // Close menu when a nav link is chosen (mobile)
    nav.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener('click', function () {
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Open menu');
        nav.classList.remove('is-open');
      });
    });

    // Close on Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Open menu');
        nav.classList.remove('is-open');
        navToggle.focus();
      }
    });
  }

  // ---------- Gallery + floor plan sync ----------
  var thumbs = Array.prototype.slice.call(document.querySelectorAll('.thumb[data-room]'));
  var planRooms = Array.prototype.slice.call(document.querySelectorAll('.plan-room[data-room]'));
  var heroImage = document.getElementById('hero-image');
  var heroCaption = document.getElementById('hero-caption');
  var heroRoomLabel = document.getElementById('hero-room-label');
  var heroRoomDim = document.getElementById('hero-room-dim');
  var galleryImage = document.getElementById('gallery-image');
  var galleryCounter = document.getElementById('gallery-counter');
  var galleryRoomTag = document.getElementById('gallery-room-tag');
  var galleryCaptionTitle = document.getElementById('gallery-caption-title');
  var galleryCaptionDim = document.getElementById('gallery-caption-dim');
  var galleryCaptionNote = document.getElementById('gallery-caption-note');
  var prevBtn = document.getElementById('gallery-prev');
  var nextBtn = document.getElementById('gallery-next');
  var tableRows = Array.prototype.slice.call(document.querySelectorAll('[data-room-row]'));

  var currentIndex = 0;
  var total = thumbs.length;

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function getThumbByRoom(room) {
    return thumbs.find(function (t) { return t.getAttribute('data-room') === room; }) || null;
  }

  function getThumbByIndex(index) {
    return thumbs[index] || null;
  }

  function highlightTableRow(room) {
    tableRows.forEach(function (row) {
      var match = row.getAttribute('data-room-row') === room;
      row.classList.toggle('is-highlighted', match);
    });
  }

  function highlightPlanRoom(room) {
    planRooms.forEach(function (el) {
      var match = el.getAttribute('data-room') === room;
      el.classList.toggle('is-active', match);
      el.setAttribute('aria-pressed', match ? 'true' : 'false');
    });
  }

  function markActiveThumb(activeThumb) {
    thumbs.forEach(function (t) {
      var isActive = t === activeThumb;
      t.classList.toggle('is-active', isActive);
      t.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function swapImage(imgEl, src, alt) {
    if (!imgEl) return;
    // Avoid unnecessary reload if same src
    if (imgEl.getAttribute('src') === src) {
      imgEl.setAttribute('alt', alt);
      return;
    }
    imgEl.classList.add('is-swapping');
    var next = new Image();
    next.onload = function () {
      imgEl.src = src;
      imgEl.alt = alt;
      imgEl.classList.remove('is-swapping');
    };
    next.onerror = function () {
      // Fallback: still swap src/alt so the UI remains consistent
      imgEl.src = src;
      imgEl.alt = alt;
      imgEl.classList.remove('is-swapping');
    };
    next.src = src;
  }

  function render(index, options) {
    var opts = options || {};
    var thumb = getThumbByIndex(index);
    if (!thumb) return;

    currentIndex = index;
    var room = thumb.getAttribute('data-room');
    var label = thumb.getAttribute('data-label') || '';
    var dim = thumb.getAttribute('data-dim') || '';
    var dimAlt = thumb.getAttribute('data-dim-alt') || '';
    var note = thumb.getAttribute('data-note') || '';
    var src = thumb.getAttribute('data-src') || '';
    var alt = thumb.getAttribute('data-alt') || label;
    var num = index + 1;

    markActiveThumb(thumb);
    highlightPlanRoom(room);
    highlightTableRow(room);

    // Gallery main image + caption
    swapImage(galleryImage, src, alt);
    if (galleryCaptionTitle) galleryCaptionTitle.textContent = label;
    if (galleryCaptionDim) {
      galleryCaptionDim.innerHTML = escapeHtml(dim) + ' <span class="muted">' + escapeHtml(dimAlt) + '</span>';
    }
    if (galleryCaptionNote) galleryCaptionNote.textContent = note;
    if (galleryRoomTag) galleryRoomTag.textContent = label;
    if (galleryCounter) {
      galleryCounter.innerHTML = '<span class="gallery__counter-now">' + pad2(num) + '</span> / ' + pad2(total);
    }

    // Hero image stays in sync too (keeps the top of page connected)
    swapImage(heroImage, src, alt);
    if (heroRoomLabel) heroRoomLabel.textContent = label;
    if (heroRoomDim) heroRoomDim.textContent = dim + ' (demo)';
    if (heroCaption) {
      heroCaption.innerHTML =
        '<span class="hero__figcaption-label">Photo ' + num + ' of ' + total + ' — ' + escapeHtml(label) + '</span>' +
        '<span class="hero__figcaption-note">' + escapeHtml(note) + '</span>';
    }

    // Optionally scroll the gallery into view when selection comes from plan
    if (opts.scrollToGallery) {
      var gallerySection = document.getElementById('photographs');
      if (gallerySection) {
        var headerOffset = 90;
        var top = gallerySection.getBoundingClientRect().top + window.pageYOffset - headerOffset;
        window.scrollTo({ top: Math.max(top, 0), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }
    }

    // Move focus to thumb when requested (e.g. keyboard on plan)
    if (opts.focusThumb) {
      thumb.focus({ preventScroll: true });
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // Thumb clicks
  thumbs.forEach(function (thumb, index) {
    thumb.addEventListener('click', function () {
      render(index);
    });
  });

  // Prev/next
  if (prevBtn) {
    prevBtn.addEventListener('click', function () {
      var nextIndex = (currentIndex - 1 + total) % total;
      render(nextIndex);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', function () {
      var nextIndex = (currentIndex + 1) % total;
      render(nextIndex);
    });
  }

  // Plan room clicks + keyboard activation
  planRooms.forEach(function (roomEl) {
    roomEl.addEventListener('click', function () {
      var room = roomEl.getAttribute('data-room');
      var thumb = getThumbByRoom(room);
      if (thumb) {
        render(thumbs.indexOf(thumb), { scrollToGallery: false });
      }
    });
    roomEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        var room = roomEl.getAttribute('data-room');
        var thumb = getThumbByRoom(room);
        if (thumb) {
          render(thumbs.indexOf(thumb), { scrollToGallery: false });
        }
      }
    });
  });

  // Allow left/right arrow keys to navigate gallery when focus is within gallery thumbs
  var thumbContainer = document.querySelector('.gallery__thumbs');
  if (thumbContainer) {
    thumbContainer.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var active = document.activeElement;
      var idx = thumbs.indexOf(active);
      if (idx === -1) return;
      e.preventDefault();
      var nextIndex = e.key === 'ArrowRight' ? (idx + 1) % total : (idx - 1 + total) % total;
      render(nextIndex, { focusThumb: true });
    });
  }

  // ---------- Inquiry form (local demo only) ----------
  var form = document.getElementById('enquiry-form');
  var feedback = document.getElementById('form-feedback');
  var submitBtn = document.getElementById('enquiry-submit');

  function showError(id, message) {
    var el = document.getElementById(id);
    if (el) el.textContent = message || '';
  }

  function setFieldError(input, hasError) {
    if (!input) return;
    if (hasError) {
      input.classList.add('has-error');
      input.setAttribute('aria-invalid', 'true');
    } else {
      input.classList.remove('has-error');
      input.removeAttribute('aria-invalid');
    }
  }

  function clearFeedback() {
    if (!feedback) return;
    feedback.className = 'form-feedback';
    feedback.innerHTML = '';
  }

  function showFeedback(type, title, body, metaHtml) {
    if (!feedback) return;
    feedback.className = 'form-feedback is-visible form-feedback--' + type;
    var html = '<p class="form-feedback__title">' + escapeHtml(title) + '</p>' +
               '<p class="form-feedback__body">' + body + '</p>';
    if (metaHtml) {
      html += '<div class="form-feedback__meta">' + metaHtml + '</div>';
    }
    feedback.innerHTML = html;
    feedback.focus({ preventScroll: false });
    // Ensure visible on small screens
    if (typeof feedback.scrollIntoView === 'function') {
      feedback.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function isValidPhone(value) {
    // permissive: digits, spaces, +, -, parentheses; at least 8 digits
    var digits = (value.match(/\d/g) || []).length;
    return digits >= 8 && /^[\d\s+\-().]+$/.test(value);
  }

  function getFormValue(id) {
    var el = document.getElementById(id);
    return el ? String(el.value || '').trim() : '';
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearFeedback();

      var nameEl = document.getElementById('enquiry-name');
      var phoneEl = document.getElementById('enquiry-phone');
      var emailEl = document.getElementById('enquiry-email');
      var consentEl = document.getElementById('enquiry-consent');
      var interestEl = document.getElementById('enquiry-interest');
      var messageEl = document.getElementById('enquiry-message');

      var name = getFormValue('enquiry-name');
      var phone = getFormValue('enquiry-phone');
      var email = getFormValue('enquiry-email');
      var interest = getFormValue('enquiry-interest');
      var message = getFormValue('enquiry-message');
      var consent = !!(consentEl && consentEl.checked);

      var firstInvalid = null;
      var valid = true;

      // Name
      if (!name) {
        showError('err-name', 'Please enter your full name.');
        setFieldError(nameEl, true);
        valid = false;
        firstInvalid = firstInvalid || nameEl;
      } else if (name.length < 2) {
        showError('err-name', 'Please enter a name (at least 2 characters).');
        setFieldError(nameEl, true);
        valid = false;
        firstInvalid = firstInvalid || nameEl;
      } else {
        showError('err-name', '');
        setFieldError(nameEl, false);
      }

      // Phone
      if (!phone) {
        showError('err-phone', 'Please enter a phone number so AVC Realty & Developers can contact you.');
        setFieldError(phoneEl, true);
        valid = false;
        firstInvalid = firstInvalid || phoneEl;
      } else if (!isValidPhone(phone)) {
        showError('err-phone', 'Please enter a valid phone number (include country code if possible).');
        setFieldError(phoneEl, true);
        valid = false;
        firstInvalid = firstInvalid || phoneEl;
      } else {
        showError('err-phone', '');
        setFieldError(phoneEl, false);
      }

      // Email (optional but must be valid if provided)
      if (email && !isValidEmail(email)) {
        showError('err-email', 'Please enter a valid email address, or leave this blank.');
        setFieldError(emailEl, true);
        valid = false;
        firstInvalid = firstInvalid || emailEl;
      } else {
        showError('err-email', '');
        setFieldError(emailEl, false);
      }

      // Consent
      if (!consent) {
        showError('err-consent', 'Please confirm you agree to be contacted about this enquiry.');
        if (consentEl) consentEl.classList.add('has-error');
        valid = false;
        firstInvalid = firstInvalid || consentEl;
      } else {
        showError('err-consent', '');
        if (consentEl) consentEl.classList.remove('has-error');
      }

      if (!valid) {
        showFeedback(
          'error',
          'Please check the highlighted fields.',
          'Some required information is missing or invalid. Fix the fields marked below and submit again. No enquiry was sent.'
        );
        if (firstInvalid && typeof firstInvalid.focus === 'function') {
          firstInvalid.focus({ preventScroll: false });
        }
        return;
      }

      // Demo "pending" state
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.querySelector('.btn__label').textContent = 'Preparing enquiry…';
      }

      // Compose mailto fallback (local action the user can actually complete)
      var subject = 'Enquiry: Residence 4B, The Arbour (demo) — ' + interest;
      var bodyLines = [
        'Hello AVC Realty & Developers,',
        '',
        'I would like to enquire about: Residence 4B, The Arbour (demo listing).',
        '',
        'Interest: ' + interest,
        'Name: ' + name,
        'Phone: ' + phone,
        'Email: ' + (email || '(not provided)'),
        '',
        'Message:',
        message || '(no message provided)',
        '',
        '---',
        'Note: This enquiry was composed from the AVC Realty demo listing page. Confirm listing details, availability and price conditions before proceeding.'
      ];
      var mailto = 'mailto:sales@avcrealty.example'
        + '?subject=' + encodeURIComponent(subject)
        + '&body=' + encodeURIComponent(bodyLines.join('\n'));

      // Simulate a short local processing step (no network/backend)
      window.setTimeout(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.querySelector('.btn__label').textContent = 'Send enquiry';
        }

        var summary = '<strong>Local demo only — no server submission was made.</strong> ' +
          'Your enquiry details are ready below. To actually contact AVC Realty &amp; Developers, use the email link (opens your mail app with the details pre-filled) or the phone number shown.';

        var meta = '<strong>Summary (local):</strong> ' + escapeHtml(name) +
          ' · ' + escapeHtml(phone) +
          (email ? ' · ' + escapeHtml(email) : '') +
          ' · ' + escapeHtml(interest) +
          '<br><a href="' + escapeHtml(mailto) + '">Open in email app (sample address)</a>' +
          ' <span class="muted">— replace sales@avcrealty.example with the approved contact address.</span>';

        showFeedback('success', 'Enquiry prepared (demo).', summary, meta);

        // Keep the user's input (so they can copy/edit) but provide a clear state.
        // Optionally reset consent? No — keep as-is.
      }, 450);
    });

    // Clear per-field error on input/change
    var watched = ['enquiry-name', 'enquiry-phone', 'enquiry-email', 'enquiry-consent'];
    watched.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var eventName = el.type === 'checkbox' ? 'change' : 'input';
      el.addEventListener(eventName, function () {
        var errMap = {
          'enquiry-name': 'err-name',
          'enquiry-phone': 'err-phone',
          'enquiry-email': 'err-email',
          'enquiry-consent': 'err-consent'
        };
        showError(errMap[id], '');
        if (el.type === 'checkbox') {
          el.classList.remove('has-error');
        } else {
          setFieldError(el, false);
        }
      });
    });
  }

  // ---------- Footer year ----------
  var yearEl = document.getElementById('footer-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // ---------- Initial state ----------
  // Ensure first room is fully synced on load (hero + gallery + plan + table).
  if (thumbs.length > 0) {
    render(0);
  }

})();
