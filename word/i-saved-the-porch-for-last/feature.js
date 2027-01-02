/* Interactive controls for NYE Super Show (0TP-076)
   - Click-to-load 4K YouTube players (no autoplay before user click)
   - Swipeable + keyboard-accessible galleries with live counters
   - Fullscreen accessible lightbox (Escape, ArrowLeft/Right, Home/End, swipe, backdrop close) */
(function () {
  'use strict';

  // 1. Click-to-load YouTube 4K players (only one active iframe at a time so audio never clashes)
  var activePlayer = null;

  function unloadPlayer(stage) {
    if (!stage || !stage.__posterNode) return;
    stage.innerHTML = '';
    stage.appendChild(stage.__posterNode);
    stage.removeAttribute('data-playing');
  }

  document.querySelectorAll('.video-poster-btn[data-yt]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var stage = btn.closest('.video-stage');
      var yid = btn.getAttribute('data-yt');
      var title = btn.getAttribute('data-title') || 'Video player';
      if (!stage || !yid) return;

      if (activePlayer && activePlayer !== stage) {
        unloadPlayer(activePlayer);
      }
      stage.__posterNode = btn;

      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' +
        encodeURIComponent(yid) +
        '?autoplay=0&controls=1&rel=0&modestbranding=1&playsinline=1&vq=hd2160';
      iframe.title = title;
      iframe.allow = 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';

      stage.innerHTML = '';
      stage.appendChild(iframe);
      stage.setAttribute('data-playing', 'true');
      activePlayer = stage;
    });
  });

  // 2. Gallery rails: live counter, Prev/Next buttons, index chip jumps
  var galleries = {};

  document.querySelectorAll('[data-gallery]').forEach(function (section) {
    var gid = section.getAttribute('data-gallery');
    var gname = section.getAttribute('data-gallery-name') || gid;
    var rail = section.querySelector('.gallery-rail');
    var statusNum = section.querySelector('[data-gal-current]');
    var prevBtn = section.querySelector('[data-gal-prev]');
    var nextBtn = section.querySelector('[data-gal-next]');
    var cards = Array.prototype.slice.call(section.querySelectorAll('.slide-card'));
    var chips = Array.prototype.slice.call(section.querySelectorAll('.idx-chip'));

    if (!rail || !cards.length) return;

    var slides = cards.map(function (card, idx) {
      var trigger = card.querySelector('.slide-btn');
      var img = card.querySelector('img');
      return {
        index: idx,
        code: card.getAttribute('data-code') || String(idx + 1).padStart(2, '0'),
        title: card.getAttribute('data-title') || '',
        alt: img ? (img.getAttribute('alt') || '') : '',
        src: trigger ? (trigger.getAttribute('data-full') || (img && img.src)) : '',
        trigger: trigger
      };
    });

    galleries[gid] = { id: gid, name: gname, slides: slides, current: 0 };

    function setActive(i) {
      var clamped = Math.max(0, Math.min(cards.length - 1, i));
      galleries[gid].current = clamped;
      if (statusNum) {
        statusNum.textContent = String(clamped + 1).padStart(2, '0');
      }
      chips.forEach(function (c, ci) {
        c.classList.toggle('is-active', ci === clamped);
        if (ci === clamped) c.setAttribute('aria-current', 'true');
        else c.removeAttribute('aria-current');
      });
    }

    function scrollToSlide(i) {
      var clamped = Math.max(0, Math.min(cards.length - 1, i));
      var card = cards[clamped];
      if (card) {
        var left = card.getBoundingClientRect().left - rail.getBoundingClientRect().left + rail.scrollLeft;
        rail.scrollTo({ left: left, behavior: 'smooth' });
      }
      setActive(clamped);
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        var target = galleries[gid].current > 0 ? galleries[gid].current - 1 : cards.length - 1;
        scrollToSlide(target);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        var target = galleries[gid].current < cards.length - 1 ? galleries[gid].current + 1 : 0;
        scrollToSlide(target);
      });
    }

    chips.forEach(function (chip, ci) {
      chip.addEventListener('click', function () {
        scrollToSlide(ci);
      });
    });

    // Update active slide indicator as user swipes horizontally
    var rafId = null;
    rail.addEventListener('scroll', function () {
      if (rafId) return;
      rafId = window.requestAnimationFrame(function () {
        rafId = null;
        var scrollLeft = rail.scrollLeft;
        var bestIdx = 0;
        var bestDist = Infinity;
        cards.forEach(function (card, idx) {
          var dist = Math.abs(card.getBoundingClientRect().left - rail.getBoundingClientRect().left);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = idx;
          }
        });
        setActive(scrollLeft > 0 && rail.scrollWidth - rail.clientWidth - scrollLeft < 4
          ? cards.length - 1 : bestIdx);
      });
    }, { passive: true });

    // Keyboard navigation when rail has focus
    rail.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        scrollToSlide(galleries[gid].current + 1);
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        scrollToSlide(galleries[gid].current - 1);
      } else if (ev.key === 'Home') {
        ev.preventDefault();
        scrollToSlide(0);
      } else if (ev.key === 'End') {
        ev.preventDefault();
        scrollToSlide(cards.length - 1);
      }
    });

    setActive(0);
  });

  // 3. Fullscreen Lightbox (swipeable, keyboard accessible, easy exit)
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lb-img');
  var lbSet = document.getElementById('lb-set');
  var lbCount = document.getElementById('lb-count');
  var lbTitle = document.getElementById('lb-title');
  var lbAlt = document.getElementById('lb-alt');
  var lbClose = document.getElementById('lb-close');
  var lbPrev = document.getElementById('lb-prev');
  var lbNext = document.getElementById('lb-next');

  var lbState = { gid: null, idx: 0, opener: null };

  function renderLightbox() {
    var g = galleries[lbState.gid];
    if (!g) return;
    var slide = g.slides[lbState.idx];
    if (!slide) return;
    lbImg.src = slide.src;
    lbImg.alt = slide.alt;
    lbSet.textContent = g.name;
    lbCount.textContent = slide.code + ' / ' + String(g.slides.length).padStart(2, '0');
    lbTitle.textContent = slide.code + ' · ' + slide.title;
    lbAlt.textContent = slide.alt;

    // Preload adjacent slides quietly
    var nextSlide = g.slides[(lbState.idx + 1) % g.slides.length];
    if (nextSlide && nextSlide.src) {
      var preload = new Image();
      preload.src = nextSlide.src;
    }
  }

  function openLightbox(gid, idx, opener) {
    var g = galleries[gid];
    if (!g || !lb) return;
    lbState.gid = gid;
    lbState.idx = Math.max(0, Math.min(g.slides.length - 1, idx));
    lbState.opener = opener || document.activeElement;
    renderLightbox();
    lb.hidden = false;
    Array.from(document.body.children).forEach(function (node) {
      if (node !== lb && !node.inert && !node.matches('script,style,link')) {
        node.inert = true;
        node.dataset.lbInert = '';
      }
    });
    document.documentElement.style.overflow = 'hidden';
    lbClose.focus();
  }

  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    document.querySelectorAll('[data-lb-inert]').forEach(function (node) {
      node.inert = false;
      delete node.dataset.lbInert;
    });
    document.documentElement.style.overflow = '';
    lbImg.removeAttribute('src');
    if (lbState.opener && typeof lbState.opener.focus === 'function') {
      lbState.opener.focus();
    }
    lbState.gid = null;
  }

  function stepLightbox(delta) {
    var g = galleries[lbState.gid];
    if (!g) return;
    lbState.idx = (lbState.idx + delta + g.slides.length) % g.slides.length;
    renderLightbox();
  }

  // Bind every slide button + hero open button + Smash diptych buttons
  document.querySelectorAll('[data-open-gallery]').forEach(function (el) {
    el.addEventListener('click', function () {
      var gid = el.getAttribute('data-open-gallery');
      var idx = parseInt(el.getAttribute('data-open-index') || '0', 10);
      openLightbox(gid, isNaN(idx) ? 0 : idx, el);
    });
  });

  if (lb) {
    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { stepLightbox(-1); });
    lbNext.addEventListener('click', function () { stepLightbox(1); });

    // Click backdrop (outside image and controls) to exit easily
    lb.addEventListener('click', function (ev) {
      if (ev.target === lb || ev.target.classList.contains('lb-stage')) {
        closeLightbox();
      }
    });

    // Keyboard controls inside lightbox
    document.addEventListener('keydown', function (ev) {
      if (lb.hidden) return;
      if (ev.key === 'Tab') {
        ev.preventDefault();
        var controls = [lbClose, lbPrev, lbNext];
        controls[(controls.indexOf(document.activeElement) + (ev.shiftKey ? 2 : 1)) % 3].focus();
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        closeLightbox();
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        stepLightbox(1);
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        stepLightbox(-1);
      } else if (ev.key === 'Home') {
        ev.preventDefault();
        lbState.idx = 0;
        renderLightbox();
      } else if (ev.key === 'End') {
        ev.preventDefault();
        var g = galleries[lbState.gid];
        if (g) {
          lbState.idx = g.slides.length - 1;
          renderLightbox();
        }
      }
    });

    // Touch swipe inside lightbox (left/right = next/prev, swipe down = close)
    var touchStartX = 0;
    var touchStartY = 0;
    lb.addEventListener('touchstart', function (ev) {
      if (!ev.touches || !ev.touches.length) return;
      touchStartX = ev.touches[0].clientX;
      touchStartY = ev.touches[0].clientY;
    }, { passive: true });

    lb.addEventListener('touchend', function (ev) {
      if (!ev.changedTouches || !ev.changedTouches.length) return;
      var dx = ev.changedTouches[0].clientX - touchStartX;
      var dy = ev.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        stepLightbox(dx < 0 ? 1 : -1);
      } else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) {
        closeLightbox();
      }
    }, { passive: true });
  }
})();
