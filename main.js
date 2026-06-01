/* ============================================================
   SAMD – Savor the Darkness | Main JavaScript
   ============================================================ */

'use strict';

/* ── Utility: debounce ───────────────────────────────────── */
const debounce = (fn, delay) => {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
};

/* ── 1. NAVBAR: scroll effects + active link + hamburger ── */
(function initNavbar() {
  const navbar    = document.getElementById('navbar');
  const navLinks  = document.getElementById('nav-links');
  const hamburger = document.getElementById('hamburger');
  const links     = navLinks.querySelectorAll('.nav-link');
  const sections  = ['hero', 'collection', 'craft', 'contact'];

  /* Scroll → glass effect */
  const onScroll = debounce(() => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
    updateActiveLink();
  }, 10);

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Active nav link based on scroll position */
  function updateActiveLink() {
    const scrollY = window.scrollY + 100;
    let current = sections[0];
    sections.forEach(id => {
      const el = document.getElementById(id);
      if (el && el.offsetTop <= scrollY) current = id;
    });
    links.forEach(link => {
      const href = link.getAttribute('href').replace('#', '');
      link.classList.toggle('active', href === current);
    });
  }

  /* Hamburger menu */
  hamburger.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
    /* Animate hamburger spans */
    const spans = hamburger.querySelectorAll('span');
    if (isOpen) {
      spans[0].style.transform = 'translateY(6.5px) rotate(45deg)';
      spans[1].style.opacity   = '0';
      spans[2].style.transform = 'translateY(-6.5px) rotate(-45deg)';
    } else {
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    }
  });

  /* Close menu on nav link click */
  navLinks.addEventListener('click', e => {
    if (e.target.classList.contains('nav-link')) {
      navLinks.classList.remove('open');
      document.body.style.overflow = '';
      const spans = hamburger.querySelectorAll('span');
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    }
  });
})();

/* ── 2. HERO VIDEO: ensure autoplay ─────────────────────── */
(function initHeroVideo() {
  const video = document.getElementById('hero-video');
  if (!video) return;

  /* Force play on load (browsers sometimes need a nudge) */
  const tryPlay = () => {
    const p = video.play();
    if (p && p.catch) {
      p.catch(() => {
        /* Autoplay blocked – fallback: show poster, try again on first interaction */
        const resume = () => { video.play(); document.removeEventListener('click', resume); document.removeEventListener('scroll', resume); };
        document.addEventListener('click',  resume, { once: true });
        document.addEventListener('scroll', resume, { once: true });
      });
    }
  };

  if (video.readyState >= 3) {
    tryPlay();
  } else {
    video.addEventListener('canplaythrough', tryPlay, { once: true });
  }
})();

/* ── 3. PARTICLES CANVAS: cold mist effect ───────────────── */
(function initParticles() {
  const canvas = document.getElementById('particles-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W, H, particles = [];

  const resize = () => {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  };

  resize();
  window.addEventListener('resize', debounce(resize, 200));

  class Particle {
    constructor() { this.reset(true); }

    reset(randomY = false) {
      this.x   = Math.random() * W;
      this.y   = randomY ? Math.random() * H : H + 20;
      this.r   = Math.random() * 3 + 1;
      this.vx  = (Math.random() - 0.5) * 0.4;
      this.vy  = -(Math.random() * 0.6 + 0.2);
      this.op  = 0;
      this.maxOp = Math.random() * 0.5 + 0.1;
      this.life  = 0;
      this.maxLife = Math.random() * 300 + 150;
    }

    update() {
      this.x   += this.vx;
      this.y   += this.vy;
      this.life++;
      const t = this.life / this.maxLife;
      this.op  = t < 0.2 ? (t / 0.2) * this.maxOp : t > 0.8 ? ((1 - t) / 0.2) * this.maxOp : this.maxOp;
      if (this.life >= this.maxLife) this.reset();
    }

    draw() {
      const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.r * 3);
      g.addColorStop(0,   `rgba(180, 230, 255, ${this.op})`);
      g.addColorStop(0.4, `rgba(150, 210, 255, ${this.op * 0.5})`);
      g.addColorStop(1,   `rgba(100, 180, 255, 0)`);
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r * 3, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    }
  }

  /* Create 60 particles */
  for (let i = 0; i < 60; i++) particles.push(new Particle());

  let animId;
  const tick = () => {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => { p.update(); p.draw(); });
    animId = requestAnimationFrame(tick);
  };

  /* Only animate when hero is visible */
  const hero = document.getElementById('hero');
  const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) { tick(); }
    else { cancelAnimationFrame(animId); }
  }, { threshold: 0 });

  if (hero) observer.observe(hero);
})();

/* ── 4. 3D TILT PARALLAX on product image ────────────────── */
(function initTilt() {
  const wrapper = document.getElementById('product-tilt');
  if (!wrapper) return;

  const MAX_TILT = 18;
  let rect, rafId;
  let currentX = 0, currentY = 0, targetX = 0, targetY = 0;

  const updateRect = () => { rect = wrapper.getBoundingClientRect(); };
  updateRect();
  window.addEventListener('resize', debounce(updateRect, 200));
  window.addEventListener('scroll', debounce(updateRect, 100), { passive: true });

  wrapper.addEventListener('mousemove', e => {
    if (!rect) return;
    const cx = rect.left + rect.width  / 2;
    const cy = rect.top  + rect.height / 2;
    const dx = (e.clientX - cx) / (rect.width  / 2);
    const dy = (e.clientY - cy) / (rect.height / 2);
    targetX = -dy * MAX_TILT;   /* pitch */
    targetY =  dx * MAX_TILT;   /* yaw */
  });

  wrapper.addEventListener('mouseleave', () => {
    targetX = 0;
    targetY = 0;
  });

  /* Smooth lerp animation */
  const lerp = (a, b, t) => a + (b - a) * t;
  const animateTilt = () => {
    currentX = lerp(currentX, targetX, 0.08);
    currentY = lerp(currentY, targetY, 0.08);
    wrapper.style.transform = `perspective(900px) rotateX(${currentX}deg) rotateY(${currentY}deg) scale3d(1.02, 1.02, 1.02)`;
    rafId = requestAnimationFrame(animateTilt);
  };

  animateTilt();
})();

/* ── 5. SCROLL REVEAL ────────────────────────────────────── */
(function initReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;

  const obs = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        /* Stagger siblings inside a grid */
        const siblings = [...(entry.target.parentElement.querySelectorAll('.reveal') || [])];
        const idx = siblings.indexOf(entry.target);
        setTimeout(() => {
          entry.target.classList.add('visible');
        }, Math.min(idx * 100, 400));
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });

  items.forEach(el => obs.observe(el));
})();

/* ── 6. ANIMATED COUNTER (stats) ─────────────────────────── */
(function initCounters() {
  const counters = document.querySelectorAll('.stat-number[data-target]');
  if (!counters.length) return;

  const easeOut = t => 1 - Math.pow(1 - t, 3);

  const animateCounter = (el) => {
    const target = parseInt(el.dataset.target, 10);
    const dur    = 2200;
    const start  = performance.now();

    const tick = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / dur, 1);
      el.textContent = Math.round(easeOut(progress) * target);
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = target;
    };
    requestAnimationFrame(tick);
  };

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(c => obs.observe(c));
})();

/* ── 7. CONTACT FORM ─────────────────────────────────────── */
(function initForm() {
  const form  = document.getElementById('contact-form');
  const toast = document.getElementById('form-toast');
  const toastMsg = document.getElementById('toast-message');
  if (!form) return;

  const showToast = (msg, duration = 4000) => {
    toastMsg.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), duration);
  };

  form.addEventListener('submit', e => {
    e.preventDefault();

    /* Basic validation */
    const name  = form.querySelector('#form-name').value.trim();
    const email = form.querySelector('#form-email').value.trim();

    if (!name) { showToast('Please enter your name.'); return; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast('Please enter a valid email address.');
      return;
    }

    /* Simulate send */
    const btn = form.querySelector('#submit-contact-btn');
    btn.style.opacity = '0.6';
    btn.style.pointerEvents = 'none';
    btn.querySelector('span').textContent = 'Sending…';

    setTimeout(() => {
      form.reset();
      btn.style.opacity = '';
      btn.style.pointerEvents = '';
      btn.querySelector('span').textContent = 'Send Your Enquiry';
      showToast('✦ Your enquiry has been received. We\'ll be in touch very soon.');
    }, 1400);
  });
})();

/* ── 8. SMOOTH SCROLL for anchor links ───────────────────── */
(function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
})();

/* ── 9. GOLD CURSOR TRAIL ────────────────────────────────── */
(function initCursorTrail() {
  if (window.matchMedia('(hover: none)').matches) return; /* skip on touch */

  const TRAIL_LENGTH = 8;
  const dots = [];

  for (let i = 0; i < TRAIL_LENGTH; i++) {
    const d = document.createElement('div');
    d.style.cssText = `
      position: fixed;
      pointer-events: none;
      z-index: 99999;
      border-radius: 50%;
      width: ${6 - i * 0.5}px;
      height: ${6 - i * 0.5}px;
      background: rgba(212,175,55,${0.7 - i * 0.08});
      box-shadow: 0 0 ${8 - i}px rgba(212,175,55,${0.6 - i * 0.07});
      transform: translate(-50%, -50%);
      transition: opacity 0.2s;
      will-change: left, top;
    `;
    document.body.appendChild(d);
    dots.push({ el: d, x: -100, y: -100 });
  }

  const mouse = { x: -100, y: -100 };
  document.addEventListener('mousemove', e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  const lerp = (a, b, t) => a + (b - a) * t;

  const animate = () => {
    dots[0].x = lerp(dots[0].x, mouse.x, 0.35);
    dots[0].y = lerp(dots[0].y, mouse.y, 0.35);
    for (let i = 1; i < dots.length; i++) {
      dots[i].x = lerp(dots[i].x, dots[i-1].x, 0.45);
      dots[i].y = lerp(dots[i].y, dots[i-1].y, 0.45);
    }
    dots.forEach(d => {
      d.el.style.left = d.x + 'px';
      d.el.style.top  = d.y + 'px';
    });
    requestAnimationFrame(animate);
  };
  animate();

  /* Hide default cursor on some elements */
  document.body.style.cursor = 'none';

  /* Show default cursor on interactive elements */
  document.querySelectorAll('a, button, input, textarea, select').forEach(el => {
    el.style.cursor = 'auto';
    el.addEventListener('mouseenter', () => { dots.forEach(d => d.el.style.opacity = '0'); });
    el.addEventListener('mouseleave', () => { dots.forEach(d => d.el.style.opacity = '1'); });
  });
})();

/* ── 10. PARALLAX on hero ────────────────────────────────── */
(function initHeroParallax() {
  const heroContent = document.querySelector('.hero-content');
  const scrollLine  = document.querySelector('.scroll-indicator');
  if (!heroContent) return;

  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (y < window.innerHeight) {
      heroContent.style.transform = `translateY(${y * 0.3}px)`;
      heroContent.style.opacity   = `${1 - y / window.innerHeight * 1.2}`;
      if (scrollLine) scrollLine.style.opacity = `${1 - y / 300}`;
    }
  }, { passive: true });
})();

/* ── Done ────────────────────────────────────────────────── */
console.log('%cSAMD – Savor the Darkness 🍫', `
  color: #D4AF37;
  font-family: Georgia, serif;
  font-size: 18px;
  font-weight: bold;
  text-shadow: 0 0 10px rgba(212,175,55,0.5);
`);
