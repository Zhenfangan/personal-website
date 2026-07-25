/* ── Portfolio Slider ── */
(function () {
  var IMG_DIR = 'portfolio_pages/';
  var PFX = 'Portfolio_Zhenfang_An-逐页转图片-';
  var TOTAL = 25;
  var images = [];
  for (var i = 0; i < TOTAL; i++) {
    images.push(IMG_DIR + PFX + String(i + 1).padStart(5, '0') + '.jpg');
  }

  var currentIndex = 0;
  var track = document.getElementById('folio-track');
  var prevBtn = document.getElementById('folio-prev');
  var nextBtn = document.getElementById('folio-next');
  var counter = document.getElementById('folio-counter');
  var isTransitioning = false;

  if (!track) return;

  /* ── Build track ── */
  for (var j = 0; j < TOTAL; j++) {
    var wrap = document.createElement('div');
    wrap.className = 'folio-page-wrap';
    var img = document.createElement('img');
    /* 25 页合计约 17MB，只让前两页立即加载，其余交给浏览器延迟加载。
       loading 必须先于 src 赋值才生效。 */
    img.loading = j < 2 ? 'eager' : 'lazy';
    img.src = images[j];
    img.alt = 'Page ' + (j + 1);
    wrap.appendChild(img);
    track.appendChild(wrap);
  }

  /* ── Update position ── */
  function update() {
    track.style.transform = 'translateX(-' + (currentIndex * 100) + '%)';
    counter.textContent = (currentIndex + 1) + ' / ' + TOTAL;
    prevBtn.disabled = currentIndex === 0;
    nextBtn.disabled = currentIndex >= TOTAL - 1;
  }

  /* ── Navigate ── */
  function goTo(index) {
    if (isTransitioning) return;
    if (index < 0 || index >= TOTAL) return;
    if (index === currentIndex) return;
    currentIndex = index;
    update();
    isTransitioning = true;
    setTimeout(function () { isTransitioning = false; }, 600);
  }

  function goNext() { goTo(currentIndex + 1); }
  function goPrev() { goTo(currentIndex - 1); }

  /* ── Buttons ── */
  nextBtn.addEventListener('click', function (e) { e.stopPropagation(); goNext(); });
  prevBtn.addEventListener('click', function (e) { e.stopPropagation(); goPrev(); });

  /* ── Keyboard ── */
  document.addEventListener('keydown', function (e) {
    var lb = document.getElementById('lightbox');
    if (lb && lb.classList.contains('open')) return;  /* lightbox 打开时让位，避免一次按键翻两页 */
    var rect = track.parentElement.getBoundingClientRect();
    if (rect.top >= window.innerHeight || rect.bottom <= 0) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); goNext(); }
    if (e.key === 'ArrowLeft')  { e.preventDefault(); goPrev(); }
  });

  /* ── Touch swipe ── */
  var tx = 0, ty = 0;
  track.addEventListener('touchstart', function (e) {
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  track.addEventListener('touchend', function (e) {
    var dx = e.changedTouches[0].clientX - tx;
    var dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
      dx < 0 ? goNext() : goPrev();
    }
  });

  /* ── Init ── */
  update();
})();

/* ── Navbar scroll ── */
(function () {
  var navbar = document.getElementById('navbar');
  if (!navbar) return;
  window.addEventListener('scroll', function () {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
  });
})();

/* ── Mobile nav toggle ── */
(function () {
  var toggle = document.getElementById('nav-toggle');
  var menu = document.getElementById('nav-menu');
  if (!toggle || !menu) return;
  toggle.addEventListener('click', function () {
    menu.classList.toggle('open');
    toggle.classList.toggle('active');
  });
  document.querySelectorAll('#nav-menu a').forEach(function (link) {
    link.addEventListener('click', function () {
      menu.classList.remove('open');
      toggle.classList.remove('active');
    });
  });
})();

/* ── Active nav link ── */
(function () {
  var sections = document.querySelectorAll('section[id]');
  var links = document.querySelectorAll('#nav-menu a');
  if (!sections.length || !links.length) return;
  window.addEventListener('scroll', function () {
    var cur = '';
    sections.forEach(function (s) {
      if (window.scrollY >= s.offsetTop - 120) cur = s.getAttribute('id');
    });
    links.forEach(function (l) {
      l.classList.remove('active');
      if (l.getAttribute('href') === '#' + cur) l.classList.add('active');
    });
  });
})();

/* ── Fade-in on scroll ── */
(function () {
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.edu-item,.focus-item,.exp-item,.project-item,.pub-item,.awards-col,.contact-item').forEach(function (el) {
    el.classList.add('fade-in');
    obs.observe(el);
  });
})();

/* ── Content protection ── */
(function () {
  // Disable right-click on images
  document.addEventListener('contextmenu', function (e) {
    if (e.target.tagName === 'IMG') {
      e.preventDefault();
      return false;
    }
  });

  // Disable drag on all images
  document.querySelectorAll('img').forEach(function (img) {
    img.setAttribute('draggable', 'false');
    img.addEventListener('dragstart', function (e) { e.preventDefault(); });
  });
})();

/* ── Portfolio Lightbox ── */
(function () {
  var box = document.getElementById('lightbox');
  var stage = document.getElementById('lightbox-stage');
  var img = document.getElementById('lightbox-img');
  var closeBtn = document.getElementById('lightbox-close');
  var hint = document.getElementById('lightbox-hint');
  var track = document.getElementById('folio-track');
  if (!box || !stage || !img || !track) return;

  var MAX_SCALE = 6;
  var scale = 1, tx = 0, ty = 0;
  var natW = 0, natH = 0, minScale = 1;
  var pages = [], curIdx = 0;
  var dragging = false, lastX = 0, lastY = 0;
  var downX = 0, downY = 0;
  var hintTimer = null;

  function isOpen() { return box.classList.contains('open'); }

  function apply() {
    img.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
  }

  /* 初始为整页适配并居中 */
  function fit() {
    if (!natW || !natH) return;
    var vw = box.clientWidth, vh = box.clientHeight;
    minScale = Math.min(vw / natW, vh / natH);
    scale = minScale;
    tx = (vw - natW * scale) / 2;
    ty = (vh - natH * scale) / 2;
    apply();
  }

  function show(src) {
    img.onload = function () {
      natW = img.naturalWidth;
      natH = img.naturalHeight;
      fit();
    };
    img.src = src;
    if (img.complete && img.naturalWidth) {
      natW = img.naturalWidth;
      natH = img.naturalHeight;
      fit();
    }
  }

  function open(index) {
    pages = Array.prototype.slice.call(track.querySelectorAll('img'));
    curIdx = index;
    box.classList.add('open');
    box.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    hint.classList.remove('faded');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () { hint.classList.add('faded'); }, 3000);
    show(pages[curIdx].src);
  }

  function close() {
    box.classList.remove('open');
    box.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    dragging = false;
    stage.classList.remove('grabbing');
  }

  function step(delta) {
    var n = curIdx + delta;
    if (n < 0 || n >= pages.length) return;
    curIdx = n;
    show(pages[curIdx].src);
  }

  /* 打开：位移小于 8px 才算点击，避免与轮播滑动手势冲突 */
  track.addEventListener('pointerdown', function (e) {
    downX = e.clientX; downY = e.clientY;
  });
  track.addEventListener('pointerup', function (e) {
    if (e.target.tagName !== 'IMG') return;
    if (Math.abs(e.clientX - downX) > 8 || Math.abs(e.clientY - downY) > 8) return;
    var all = Array.prototype.slice.call(track.querySelectorAll('img'));
    var i = all.indexOf(e.target);
    if (i >= 0) open(i);
  });

  /* 滚轮缩放，以指针位置为锚点 */
  stage.addEventListener('wheel', function (e) {
    if (!isOpen()) return;
    e.preventDefault();
    var rect = box.getBoundingClientRect();
    var px = e.clientX - rect.left, py = e.clientY - rect.top;
    var next = scale * (e.deltaY < 0 ? 1.18 : 1 / 1.18);
    next = Math.min(Math.max(next, minScale), MAX_SCALE);
    if (next === scale) return;
    tx = px - (px - tx) * (next / scale);
    ty = py - (py - ty) * (next / scale);
    scale = next;
    apply();
  }, { passive: false });

  /* 拖动平移 */
  stage.addEventListener('pointerdown', function (e) {
    if (!isOpen()) return;
    dragging = true;
    lastX = e.clientX; lastY = e.clientY;
    stage.classList.add('grabbing');
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    tx += e.clientX - lastX;
    ty += e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    apply();
  });
  stage.addEventListener('pointerup', function () {
    dragging = false;
    stage.classList.remove('grabbing');
  });
  stage.addEventListener('pointercancel', function () {
    dragging = false;
    stage.classList.remove('grabbing');
  });

  /* 双击在适配与放大之间切换 */
  stage.addEventListener('dblclick', function (e) {
    if (!isOpen()) return;
    var rect = box.getBoundingClientRect();
    var px = e.clientX - rect.left, py = e.clientY - rect.top;
    var next = scale > minScale * 1.05 ? minScale : Math.min(minScale * 2.5, MAX_SCALE);
    tx = px - (px - tx) * (next / scale);
    ty = py - (py - ty) * (next / scale);
    scale = next;
    apply();
  });

  /* 关闭 */
  closeBtn.addEventListener('click', close);

  /* 键盘：Esc 关闭，左右切页 */
  document.addEventListener('keydown', function (e) {
    if (!isOpen()) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft')  { e.preventDefault(); step(-1); }
  });

  window.addEventListener('resize', function () {
    if (isOpen()) fit();
  });
})();
