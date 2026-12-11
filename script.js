/* ============================================================
   BetterBot 2.0 — Full Motion Edition v2.4
   ------------------------------------------------------------
   GÜNCELLEME NOTLARI (v2.4):
   • Bilgi Merkezi (infoHub) — tek dialog, 6 sekme
   • Eski 4 ayrı legal dialog kaldırıldı → tek hub
   • data-open-hub attribute'u ile sekmeler arası geçiş
   • URL hash desteği (#privacy, #terms, #kvkk, #cookies,
     #contact, #support) — paylaşılabilir linkler
   • Cookie settings dialog'u ayrı kalır (switch'ler için)
   • Hub açıkken body scroll kilidi
   • setupCursor ve setupCursorTrail YOK (v2.3'ten beri)
   • 3 kademeli motion sistemi (Yüksek / Orta / Performans)
   ============================================================ */
'use strict';

/* ============================================================
   0) NO-JS SINIFINI KALDIR
   ============================================================ */
document.documentElement.classList.remove('no-js');

/* ============================================================
   1) YAPILANDIRMA
   ============================================================ */
const CONFIG = {
  CLIENT_ID: 'CLIENT_ID_BURAYA',
  PERMISSIONS: '8',
  SCOPES: 'bot%20applications.commands',
  COOKIE_STORAGE_KEY: 'betterbot_cookie_consent_v1',
  PRELOADER_HOLD: 1800,
  PRELOADER_HOLD_LOW: 300,
  HERO_START_DELAY: 200,
};

const INVITE_URL =
  'https://discord.com/oauth2/authorize' +
  '?client_id=' + encodeURIComponent(CONFIG.CLIENT_ID) +
  '&permissions=' + encodeURIComponent(CONFIG.PERMISSIONS) +
  '&scope=' + CONFIG.SCOPES;

/* ============================================================
   2) MOTION LEVEL SİSTEMİ
   ============================================================ */
const MOTION_KEY = 'betterbot_motion_level';

function getMotionLevel() {
  try {
    const v = localStorage.getItem(MOTION_KEY);
    if (v === 'high' || v === 'medium' || v === 'low') return v;
  } catch (_) {}
  return 'medium'; // VARSAYILAN
}

// HTML attribute'unu hemen yaz (CSS seçicileri için ilk frame'de hazır)
document.documentElement.setAttribute('data-motion', getMotionLevel());

/* ============================================================
   3) YARDIMCILAR
   ============================================================ */
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const hasFinePointer = () =>
  window.matchMedia('(pointer: fine)').matches;

const isHighMotion     = () => getMotionLevel() === 'high';
const isMediumOrHigher = () => getMotionLevel() !== 'low';
const isLowMotion      = () => getMotionLevel() === 'low';

// Geriye uyumluluk
const prefersReducedMotion = () => isLowMotion();

/* ============================================================
   4) DÜŞÜK DONANIM TESPİTİ
   ============================================================ */
const isLowEndDevice = () => {
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  return cores <= 2 || mem <= 2;
};

/* ============================================================
   5) DAVET LİNKLERİ
   ============================================================ */
(function setupInviteLinks() {
  $$('.js-invite').forEach(el => {
    el.href = INVITE_URL;
    el.target = '_blank';
    el.rel = 'noopener noreferrer';
  });
})();

/* ============================================================
   6) PRELOADER + HERO TIMELINE
   ============================================================ */
(function setupPreloaderAndHero() {
  const preloader = $('#preloader');

  function startHeroTimeline() {
    const t = CONFIG.HERO_START_DELAY;

    if (isLowMotion()) {
      $$('[data-reveal]').forEach(el => el.classList.add('revealed'));
      return;
    }

    const schedule = [
      { sel: '[data-reveal="badge"]',    delay: t + 0    },
      { sel: '[data-reveal="sub"]',      delay: t + 1300 },
      { sel: '[data-reveal="buttons"]',  delay: t + 1700 },
      { sel: '[data-reveal="stats"]',    delay: t + 2100 },
      { sel: '[data-reveal="terminal"]', delay: t + 2400 },
    ];

    schedule.forEach(item => {
      setTimeout(() => {
        $$(item.sel).forEach(el => el.classList.add('revealed'));
      }, item.delay);
    });
  }

  function hidePreloader() {
    if (preloader) preloader.classList.add('done');
    startHeroTimeline();
  }

  const holdTime = isLowMotion()
    ? CONFIG.PRELOADER_HOLD_LOW
    : CONFIG.PRELOADER_HOLD;

  if (document.readyState === 'complete') {
    setTimeout(hidePreloader, holdTime);
  } else {
    window.addEventListener('load', () => {
      setTimeout(hidePreloader, holdTime);
    }, { once: true });
  }

  setTimeout(() => {
    if (preloader && !preloader.classList.contains('done')) {
      hidePreloader();
    }
  }, 6000);
})();

/* ============================================================
   7) MAGNETIC BUTTONS (sadece Yüksek)
   ============================================================ */
(function setupMagnetic() {
  if (!hasFinePointer() || !isHighMotion()) return;

  $$('[data-magnetic]').forEach(btn => {
    let rafId = null;

    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        btn.style.setProperty('--mx', (x * 0.25) + 'px');
        btn.style.setProperty('--my', (y * 0.35) + 'px');
      });
    });

    btn.addEventListener('mouseleave', () => {
      if (rafId) cancelAnimationFrame(rafId);
      btn.style.setProperty('--mx', '0px');
      btn.style.setProperty('--my', '0px');
    });
  });
})();

/* ============================================================
   8) NAVBAR + PROGRESS + BACK TO TOP
   ============================================================ */
(function setupNavbar() {
  const navbar = $('#navbar');
  const progress = $('#navProgress');
  const backToTop = $('#backToTop');
  if (!navbar) return;

  let ticking = false;
  function update() {
    const y = window.scrollY;
    navbar.classList.toggle('scrolled', y > 40);
    if (progress) {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width =
        (docH > 0 ? Math.min((y / docH) * 100, 100) : 0) + '%';
    }
    if (backToTop) backToTop.hidden = y < 400;
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(update);
      ticking = true;
    }
  }, { passive: true });

  update();

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
})();

/* ============================================================
   9) MOBİL MENÜ
   ============================================================ */
(function setupMobileMenu() {
  const btn = $('#mobileMenuBtn');
  const links = $('#navLinks');
  if (!btn || !links) return;

  function close() {
    links.classList.remove('active');
    btn.classList.remove('active');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Menüyü aç');
  }

  btn.addEventListener('click', () => {
    const open = links.classList.toggle('active');
    btn.classList.toggle('active', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
  });

  links.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && links.classList.contains('active')) close();
  });
})();

/* ============================================================
   10) REVEAL OBSERVER
   ============================================================ */
(function setupReveal() {
  const els = $$('.reveal');
  if (!els.length) return;

  if (!('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('active'));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  els.forEach(el => io.observe(el));
})();

/* ============================================================
   11) SAYAÇLAR
   ============================================================ */
(function setupCounters() {
  const counters = $$('.counter');
  if (!counters.length) return;

  if (!('IntersectionObserver' in window) || isLowMotion()) {
    counters.forEach(c => {
      const t = parseInt(c.dataset.target, 10) || 0;
      c.textContent = t.toLocaleString('tr-TR') + (t >= 1000 ? '+' : '');
      c.closest('.stat-item')?.classList.add('counted');
    });
    return;
  }

  const obs = new IntersectionObserver((entries, o) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseInt(el.dataset.target, 10) || 0;
      const duration = 1800;
      const suffix = target >= 1000 ? '+' : '';
      const start = performance.now();

      function tick(now) {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent =
          Math.floor(target * eased).toLocaleString('tr-TR') +
          (p === 1 ? suffix : '');
        if (p < 1) requestAnimationFrame(tick);
        else el.closest('.stat-item')?.classList.add('counted');
      }
      requestAnimationFrame(tick);
      o.unobserve(el);
    });
  }, { threshold: 0.4 });

  counters.forEach(c => obs.observe(c));
})();

/* ============================================================
   12) 3D TILT + SPOTLIGHT
   ============================================================ */
(function setupTilt() {
  const cards = $$('.tilt');
  if (!cards.length) return;

  // Spotlight (mouse-x/mouse-y) — her modda
  cards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', (e.clientX - r.left) + 'px');
      card.style.setProperty('--mouse-y', (e.clientY - r.top) + 'px');
    });
  });

  if (!hasFinePointer() || !isHighMotion()) return;

  // 3D Tilt — sadece Yüksek
  cards.forEach(card => {
    let rafId = null;

    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const cx = r.width / 2;
      const cy = r.height / 2;
      const rx = ((y - cy) / cy) * -6;
      const ry = ((x - cx) / cx) * 6;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        card.style.setProperty('--rx', rx.toFixed(2) + 'deg');
        card.style.setProperty('--ry', ry.toFixed(2) + 'deg');
      });
    });

    card.addEventListener('mouseleave', () => {
      if (rafId) cancelAnimationFrame(rafId);
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });
})();

/* ============================================================
   13) TERMİNAL ANİMASYONU — v2.5 (zenginleştirilmiş)
   ============================================================ */
(function setupTerminal() {
  const body = $('#terminalBody');
  if (!body) return;

  const bootLines = [
    { text: 'BETTERBOT 2.0 · FORGE EDITION', type: 'banner' },
    { text: '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', type: 'banner-dim' },
    { text: '[INIT] Sistem başlatılıyor...', type: 'info' },
    { text: '[OK] Node.js v20.11.0 · discord.js v14.14.1', type: 'muted' },
    { text: '[OK] WebSocket bağlantısı kuruldu (24ms)', type: 'success' },
    { text: '[OK] 52.384 sunucu · 248.917 kullanıcı', type: 'success' },
    { text: '[OK] 25 slash komutu senkronize edildi', type: 'success' },
    { text: '[READY] Tüm sistemler hazır ✓', type: 'success' },
  ];

  const commands = [
    {
      cmd: 'ban @spam_hesap --reason "reklam" --delete 7d',
      out: [
        { text: '→ Yetki kontrolü: ✓ Administrator', type: 'muted' },
        { text: '✅ @spam_hesap yasaklandı', type: 'success' },
        { text: '→ Son 7 günde 142 mesaj silindi', type: 'output' },
        { text: '→ Log: #mod-logs · Vaka #4821', type: 'output' },
      ],
    },
    {
      cmd: 'mute @kullanıcı 10m --reason "spam"',
      out: [
        { text: '⏱ @kullanıcı 10 dakika susturuldu', type: 'success' },
        { text: '→ Bitiş: 10 dakika sonra', type: 'output' },
        { text: '→ Log: #mod-logs · Vaka #4822', type: 'output' },
      ],
    },
    {
      cmd: 'reklam-ac #genel --strict',
      out: [
        { text: '⚠ Kanal zaten korumalı', type: 'warning' },
        { text: '→ Koruma seviyesi: STRICT', type: 'output' },
        { text: '→ Filtreler: discord.gg · invite · http', type: 'muted' },
      ],
    },
    {
      cmd: 'ping',
      out: [
        { text: '🏓 Pong!', type: 'success' },
        { text: '→ WebSocket: 24ms · REST: 31ms', type: 'output' },
        { text: '→ Shard: 2/4 · Uptime: 14g 6s', type: 'muted' },
      ],
    },
    {
      cmd: 'kayıt @yeni_üye --isim "Ahmet" --yaş 18',
      out: [
        { text: '✓ @yeni_üye kayıt edildi', type: 'success' },
        { text: '→ Rol: @Üye · İsim: Ahmet', type: 'output' },
        { text: '→ Hoş geldin: #genel', type: 'output' },
      ],
    },
    {
      cmd: 'ticket-aç --konu "Bot çalışmıyor"',
      out: [
        { text: '🎫 Ticket #0427 oluşturuldu', type: 'success' },
        { text: '→ Kanal: #ticket-0427', type: 'output' },
        { text: '→ Yetkili: @Moderatör pinglendi', type: 'output' },
      ],
    },
    {
      cmd: 'kick @kullanıcı',
      out: [
        { text: '❌ Hata: Kullanıcı bulunamadı', type: 'error' },
        { text: '→ Geçersiz ID veya kullanıcı ayrılmış', type: 'muted' },
      ],
    },
    {
      cmd: 'sunucu-bilgi',
      out: [
        { text: '📊 Test Server', type: 'info' },
        { text: '→ Üye: 1.284 · Çevrimiçi: 342', type: 'output' },
        { text: '→ Kanal: 24 · Rol: 18 · Boost: Lvl 1', type: 'output' },
      ],
    },
    {
      cmd: 'istatistik',
      out: [
        { text: '📈 Bot İstatistikleri', type: 'info' },
        { text: '→ Komut (24s): 184.291', type: 'output' },
        { text: '→ Sunucu: 52.384 · Kullanıcı: 248.917', type: 'output' },
        { text: '→ Uptime: %99.97 (30 gün)', type: 'success' },
      ],
    },
    {
      cmd: 'yardım',
      out: [
        { text: '📚 25 komut · 6 kategori', type: 'info' },
        { text: '→ /moderasyon /eğlence /kayıt', type: 'output' },
        { text: '→ /güvenlik /bilgi /yardım', type: 'output' },
      ],
    },
  ];

  function appendLine(text, type) {
    const div = document.createElement('div');
    div.className = 'term-line';
    const span = document.createElement('span');
    span.className = 'term-' + type;
    span.textContent = text;
    div.appendChild(span);
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
  }

  function appendPrompt(cmd) {
    const div = document.createElement('div');
    div.className = 'term-line';
    const prompt = document.createElement('span');
    prompt.className = 'term-prompt';
    prompt.textContent = '>';
    const cmdEl = document.createElement('span');
    cmdEl.className = 'term-cmd';
    cmdEl.textContent = cmd;
    const cursor = document.createElement('span');
    cursor.className = 'term-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    div.appendChild(prompt);
    div.appendChild(cmdEl);
    div.appendChild(cursor);
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
  }

  function typeText(full, speed) {
    return new Promise(resolve => {
      const div = document.createElement('div');
      div.className = 'term-line';
      const prompt = document.createElement('span');
      prompt.className = 'term-prompt';
      prompt.textContent = '>';
      const cmdEl = document.createElement('span');
      cmdEl.className = 'term-cmd';
      const cursor = document.createElement('span');
      cursor.className = 'term-cursor';
      cursor.setAttribute('aria-hidden', 'true');
      div.appendChild(prompt);
      div.appendChild(cmdEl);
      div.appendChild(cursor);
      body.appendChild(div);
      body.scrollTop = body.scrollHeight;

      let i = 0;
      const timer = setInterval(() => {
        cmdEl.textContent = full.slice(0, i + 1);
        i++;
        if (i >= full.length) {
          clearInterval(timer);
          cursor.remove();
          resolve();
        }
      }, speed);
    });
  }

  // Performans modu: statik göster
  if (isLowMotion()) {
    body.textContent = '';
    bootLines.forEach(l => appendLine(l.text, l.type));
    const first = commands[0];
    appendPrompt(first.cmd);
    first.out.forEach(l => appendLine(l.text, l.type));
    return;
  }

  async function runBoot() {
    for (const line of bootLines) {
      appendLine(line.text, line.type);
      await sleep(180);
    }
    await sleep(900);
    body.textContent = '';
  }

  async function runCommand(step) {
    await typeText(step.cmd, 35);
    await sleep(400);
    for (const line of step.out) {
      appendLine(line.text, line.type);
      await sleep(240);
    }
    await sleep(1400);
    body.textContent = '';
  }

  async function run() {
    await runBoot();
    let idx = 0;
    while (true) {
      await runCommand(commands[idx]);
      idx = (idx + 1) % commands.length;
    }
  }

  let started = false;
  function start() {
    if (started) return;
    started = true;
    setTimeout(run, 3000);
  }

  if (document.visibilityState === 'visible') start();
  else document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') start();
  }, { once: true });
})();

/* ============================================================
   14) KOMUT GEZGİNİ
   ============================================================ */
(function setupCommandExplorer() {
  const grid    = $('#cmdGrid');
  const empty   = $('#cmdEmpty');
  const search  = $('#cmdSearch');
  const tabs    = $$('.cmd-tab');
  if (!grid) return;

  const COMMANDS = [
    { name: '/ban',          cat: 'moderasyon', desc: 'Kullanıcıyı sunucudan kalıcı olarak yasaklar.' },
    { name: '/kick',         cat: 'moderasyon', desc: 'Kullanıcıyı sunucudan atar.' },
    { name: '/mute',         cat: 'moderasyon', desc: 'Kullanıcıyı belirli bir süre susturur.' },
    { name: '/temizle',      cat: 'moderasyon', desc: 'Belirtilen sayıda mesajı toplu siler.' },
    { name: '/uyar',         cat: 'moderasyon', desc: 'Kullanıcıya uyarı kaydı ekler.' },
    { name: '/kilit',        cat: 'moderasyon', desc: 'Kanalı yeni mesajlara kapatır.' },
    { name: '/dans',         cat: 'eğlence',    desc: 'Rastgele bir dans GIF\'i gönderir.' },
    { name: '/aşk-ölçer',    cat: 'eğlence',    desc: 'İki kullanıcı arasındaki uyumu ölçer.' },
    { name: '/iq-test',      cat: 'eğlence',    desc: 'Eğlence amaçlı IQ tahmini yapar.' },
    { name: '/korona-test',  cat: 'eğlence',    desc: 'Eğlenceli korona testi simülasyonu.' },
    { name: '/karne',        cat: 'eğlence',    desc: 'Kullanıcıya rastgele karne notu verir.' },
    { name: '/kayıt',        cat: 'kayıt',      desc: 'Yeni üyeyi belirli rol ile kaydeder.' },
    { name: '/hg-aç',        cat: 'kayıt',      desc: 'Hoş geldin sistemini açar.' },
    { name: '/hb-aç',        cat: 'kayıt',      desc: 'Hoşça kal sistemini açar.' },
    { name: '/kayıt-bilgi',  cat: 'kayıt',      desc: 'Sunucudaki kayıt istatistiklerini gösterir.' },
    { name: '/reklam-ac',    cat: 'güvenlik',   desc: 'Reklam filtresini etkinleştirir.' },
    { name: '/yavaş-mod',    cat: 'güvenlik',   desc: 'Kanala yavaş mod uygular.' },
    { name: '/ticket-aç',    cat: 'güvenlik',   desc: 'Yeni bir destek talebi oluşturur.' },
    { name: '/ticket-kapat', cat: 'güvenlik',   desc: 'Aktif destek talebini kapatır.' },
    { name: '/profil',       cat: 'bilgi',      desc: 'Kullanıcı profil bilgilerini gösterir.' },
    { name: '/ping',         cat: 'bilgi',      desc: 'Bot gecikmesini gösterir.' },
    { name: '/bot-bilgi',    cat: 'bilgi',      desc: 'Bot hakkında genel bilgi verir.' },
    { name: '/sunucu-bilgi', cat: 'bilgi',      desc: 'Sunucu hakkında detaylı bilgi verir.' },
    { name: '/yardım',       cat: 'bilgi',      desc: 'Tüm komutların listesini gösterir.' },
    { name: '/davet',        cat: 'bilgi',      desc: 'Botun davet linkini gönderir.' },
  ];

  let activeCat = 'all';
  let query = '';

  function render() {
    grid.textContent = '';
    const q = query.trim().toLowerCase();

    const filtered = COMMANDS.filter(c => {
      const matchCat = activeCat === 'all' || c.cat === activeCat;
      const matchQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.desc.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    if (!filtered.length) {
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;

    const frag = document.createDocumentFragment();

    filtered.forEach(c => {
      const card = document.createElement('article');
      card.className = 'cmd-card';

      const name = document.createElement('div');
      name.className = 'cmd-name';
      name.textContent = c.name;

      const cat = document.createElement('span');
      cat.className = 'cmd-cat';
      cat.textContent = c.cat;

      const desc = document.createElement('p');
      desc.className = 'cmd-desc';
      desc.textContent = c.desc;

      card.appendChild(name);
      card.appendChild(cat);
      card.appendChild(desc);
      frag.appendChild(card);
    });

    grid.appendChild(frag);
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      activeCat = tab.dataset.cat || 'all';
      render();
    });
  });

  if (search) {
    search.addEventListener('input', (e) => {
      query = e.target.value || '';
      render();
    });
  }

  render();
})();

/* ============================================================
   15) STARFIELD (sadece Yüksek + güçlü cihaz)
   ============================================================ */
(function setupStarfield() {
  const canvas = $('#starfield');
  if (!canvas) return;
  if (!isHighMotion() || isLowEndDevice()) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0, height = 0;
  let stars = [];
  let rafId = null;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(180, Math.floor((width * height) / 9000));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.4 + 0.3,
      a: Math.random() * 0.6 + 0.2,
      twinkle: Math.random() * 0.02 + 0.005,
      phase: Math.random() * Math.PI * 2,
      hue: Math.random() < 0.15 ? 'purple' : 'cyan',
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    for (const s of stars) {
      s.phase += s.twinkle;
      const alpha = s.a + Math.sin(s.phase) * 0.25;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle =
        s.hue === 'purple'
          ? `rgba(168, 85, 247, ${Math.max(alpha, 0)})`
          : `rgba(76, 201, 240, ${Math.max(alpha, 0)})`;
      ctx.fill();
    }
    rafId = requestAnimationFrame(draw);
  }

  function start() {
    if (rafId != null) return;
    resize();
    draw();
  }
  function stop() {
    if (rafId != null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  window.addEventListener('resize', () => {
    cancelAnimationFrame(rafId);
    rafId = null;
    resize();
    draw();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') start();
    else stop();
  });

  start();
})();

/* ============================================================
   16) PARTICLE NETWORK (sadece Yüksek + güçlü cihaz)
   ============================================================ */
(function setupParticles() {
  const canvas = $('#particles');
  if (!canvas) return;
  if (!isHighMotion() || isLowEndDevice()) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0, height = 0;
  let particles = [];
  let rafId = null;
  const mouse = { x: -9999, y: -9999 };

  const RATIO = 1 / 18000;
  const MAX = 90;
  const LINK_DIST = 140;
  const MOUSE_LINK_DIST = 180;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(MAX, Math.floor(width * height * RATIO));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 1.6 + 0.6,
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > width)  p.vx *= -1;
      if (p.y < 0 || p.y > height) p.vy *= -1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(76, 201, 240, 0.55)';
      ctx.fill();
    }

    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < LINK_DIST * LINK_DIST) {
          const d = Math.sqrt(d2);
          const alpha = (1 - d / LINK_DIST) * 0.25;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = 'rgba(76, 201, 240, ' + alpha + ')';
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }

      const mdx = a.x - mouse.x;
      const mdy = a.y - mouse.y;
      const md2 = mdx * mdx + mdy * mdy;
      if (md2 < MOUSE_LINK_DIST * MOUSE_LINK_DIST) {
        const md = Math.sqrt(md2);
        const alpha = (1 - md / MOUSE_LINK_DIST) * 0.5;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.strokeStyle = 'rgba(168, 85, 247, ' + alpha + ')';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
    rafId = requestAnimationFrame(draw);
  }

  function start() {
    if (rafId != null) return;
    resize();
    draw();
  }
  function stop() {
    if (rafId != null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  window.addEventListener('resize', () => {
    cancelAnimationFrame(rafId);
    rafId = null;
    resize();
    draw();
  });

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  }, { passive: true });

  window.addEventListener('mouseout', () => {
    mouse.x = -9999;
    mouse.y = -9999;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') start();
    else stop();
  });

  start();
})();

/* ============================================================
   17) ÇEREZ BANNER
   ============================================================ */
(function setupCookieBanner() {
  const banner       = $('#cookieBanner');
  const btnAcceptAll = $('#cookieAcceptAll');
  const btnEssential = $('#cookieEssential');
  const btnCustomize = $('#cookieCustomize');
  const dialog       = $('#cookieSettingsDialog');
  const prefAnalytics = $('#prefAnalytics');
  const prefMarketing = $('#prefMarketing');
  const btnSavePrefs  = $('#cookieSavePrefs');

  if (!banner) return;

  function readConsent() {
    try {
      const raw = localStorage.getItem(CONFIG.COOKIE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }

  function saveConsent(data) {
    try {
      localStorage.setItem(
        CONFIG.COOKIE_STORAGE_KEY,
        JSON.stringify({ ...data, timestamp: Date.now() })
      );
    } catch (_) {}
    banner.hidden = true;
  }

  const existing = readConsent();
  if (!existing) {
    setTimeout(() => { banner.hidden = false; }, 4400);
  }

  if (btnAcceptAll) {
    btnAcceptAll.addEventListener('click', () => {
      saveConsent({ essential: true, analytics: true, marketing: true });
    });
  }
  if (btnEssential) {
    btnEssential.addEventListener('click', () => {
      saveConsent({ essential: true, analytics: false, marketing: false });
    });
  }
  if (btnCustomize && dialog) {
    btnCustomize.addEventListener('click', () => {
      const saved = readConsent();
      if (saved) {
        if (prefAnalytics) prefAnalytics.checked = !!saved.analytics;
        if (prefMarketing) prefMarketing.checked = !!saved.marketing;
      }
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    });
  }
  if (btnSavePrefs && dialog) {
    btnSavePrefs.addEventListener('click', () => {
      saveConsent({
        essential: true,
        analytics: !!(prefAnalytics && prefAnalytics.checked),
        marketing: !!(prefMarketing && prefMarketing.checked),
      });
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    });
  }
})();

/* ============================================================
   18) BİLGİ MERKEZİ (infoHub) — YENİ
   ------------------------------------------------------------
   - Tek dialog, 6 sekme (privacy, terms, kvkk, cookies, contact, support)
   - data-open-hub attribute'u ile açılır ve ilgili sekme aktif olur
   - URL hash desteği: #privacy, #terms, #kvkk, #cookies, #contact, #support
   - Backdrop, close butonu, ESC ile kapanır
   - Açıkken body scroll kilitlenir
   ============================================================ */
(function setupInfoHub() {
  const hub = $('#infoHub');
  if (!hub) return;

  const tabs = $$('.hub-tab', hub);
  const panels = $$('.hub-panel', hub);
  const validTabs = ['privacy', 'terms', 'kvkk', 'cookies', 'contact', 'support'];

  function activate(tabName) {
    if (!validTabs.includes(tabName)) tabName = 'privacy';

    tabs.forEach(t => {
      const isActive = t.dataset.hubTab === tabName;
      t.classList.toggle('is-active', isActive);
      t.setAttribute('aria-selected', String(isActive));
    });

    panels.forEach(p => {
      p.classList.toggle('is-active', p.dataset.hubPanel === tabName);
    });

    // Sekme panelini başa kaydır
    const panelsWrap = $('.hub-panels', hub);
    if (panelsWrap) panelsWrap.scrollTop = 0;
  }

  function open(tabName) {
    activate(tabName);
    if (typeof hub.showModal === 'function') {
      if (!hub.open) hub.showModal();
    } else {
      hub.setAttribute('open', '');
    }
    document.body.style.overflow = 'hidden';
  }

  function close() {
    if (typeof hub.close === 'function') {
      if (hub.open) hub.close();
    } else {
      hub.removeAttribute('open');
    }
    document.body.style.overflow = '';
    // Hash'i temizle (geçmişi kirletmesin)
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  // Tüm [data-open-hub] tetikleyicileri
  $$('[data-open-hub]').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const key = trigger.getAttribute('data-open-hub');
      open(key);
    });
  });

  // Sekme tıklamaları
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      activate(tab.dataset.hubTab);
    });
  });

  // Kapatma butonu
  $$('[data-close-hub]', hub).forEach(btn => {
    btn.addEventListener('click', close);
  });

  // Backdrop tıklaması
  hub.addEventListener('click', (e) => {
    if (e.target === hub) close();
  });

  // Native dialog kapatıldığında (ESC dahil) body scroll'u geri aç
  hub.addEventListener('close', () => {
    document.body.style.overflow = '';
  });

  hub.addEventListener('cancel', () => {
    // ESC ile iptal — body scroll'u geri aç
    document.body.style.overflow = '';
  });

  // URL hash ile açılış (paylaşılabilir linkler)
  function checkHash() {
    const hash = window.location.hash.slice(1);
    if (validTabs.includes(hash)) {
      open(hash);
    }
  }

  // Sayfa yüklendiğinde hash kontrolü
  if (document.readyState === 'complete') {
    checkHash();
  } else {
    window.addEventListener('load', checkHash, { once: true });
  }

  // Hash değişince de çalışsın (tarayıcı geri/ileri tuşları)
  window.addEventListener('hashchange', checkHash);
})();

/* ============================================================
   19) YUMUŞAK KAYDIRMA
   ============================================================ */
(function setupSmoothScrollOffset() {
  $$('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#' || href.length < 2) return;

      // data-open-hub gibi özel linkler karışmasın
      if (link.hasAttribute('data-open-hub')) return;

      const target = document.getElementById(href.slice(1));
      if (!target) return;

      e.preventDefault();
      const navbar = $('#navbar');
      const offset = navbar ? navbar.offsetHeight + 12 : 0;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;

      window.scrollTo({
        top,
        behavior: isLowMotion() ? 'auto' : 'smooth',
      });

      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      setTimeout(() => target.removeAttribute('tabindex'), 1000);

      const navLinks = $('#navLinks');
      const btn = $('#mobileMenuBtn');
      if (navLinks && navLinks.classList.contains('active') && btn) {
        navLinks.classList.remove('active');
        btn.classList.remove('active');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  });
})();

/* ============================================================
   20) RIPPLE
   ============================================================ */
(function setupRipple() {
  if (!isMediumOrHigher()) return;

  const RIPPLE_SELECTOR =
    '.btn-primary, .btn-secondary, .btn-cookie, .btn-nav, .cmd-tab, .ripple';

  document.addEventListener('click', (e) => {
    const btn = e.target.closest(RIPPLE_SELECTOR);
    if (!btn) return;

    const computed = window.getComputedStyle(btn);
    if (computed.position === 'static') btn.style.position = 'relative';
    if (computed.overflow !== 'hidden') btn.style.overflow = 'hidden';

    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.2;
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;

    const ripple = document.createElement('span');
    ripple.className = 'ripple-effect';
    ripple.style.width = size + 'px';
    ripple.style.height = size + 'px';
    ripple.style.left = x + 'px';
    ripple.style.top = y + 'px';
    ripple.setAttribute('aria-hidden', 'true');

    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 700);
  });
})();

/* ============================================================
   21) SCROLL RING
   ============================================================ */
(function setupScrollRing() {
  const ring = $('#scrollRing');
  if (!ring) return;
  const circle = ring.querySelector('.ring-progress');
  if (!circle) return;

  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  circle.style.strokeDasharray = circumference + ' ' + circumference;
  circle.style.strokeDashoffset = String(circumference);

  let ticking = false;
  function update() {
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docH > 0 ? Math.min(window.scrollY / docH, 1) : 0;
    const offset = circumference * (1 - progress);
    circle.style.strokeDashoffset = String(offset);
    ring.classList.toggle('visible', window.scrollY > 400);
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(update);
      ticking = true;
    }
  }, { passive: true });

  update();
})();

/* ============================================================
   22) SPLIT TEXT REVEAL
   ============================================================ */
(function setupSplitText() {
  const lines = $$('.hero-title .line');
  if (!lines.length) return;

  if (isLowMotion()) {
    lines.forEach(line => {
      const t = line.textContent.trim();
      line.setAttribute('data-line', t);
      line.classList.add('revealed');
    });
    return;
  }

  lines.forEach(line => {
    const isGradient = line.classList.contains('gradient-text');
    const text = line.textContent.trim();
    const lineNum = parseInt(line.dataset.line || '1', 10);
    const baseDelay =
      CONFIG.PRELOADER_HOLD + CONFIG.HERO_START_DELAY + (lineNum * 300);

    if (isGradient) {
      line.style.transition = 'none';
      line.style.opacity = '0';
      line.style.transform = 'translateY(60px)';
      line.style.filter = 'blur(20px)';
      line.setAttribute('data-line', text);
      void line.offsetHeight;

      line.style.transition =
        'opacity 1.8s cubic-bezier(0.16,1,0.3,1), ' +
        'transform 1.8s cubic-bezier(0.16,1,0.3,1), ' +
        'filter 1.8s cubic-bezier(0.16,1,0.3,1)';

      setTimeout(() => {
        line.style.opacity = '1';
        line.style.transform = 'translateY(0)';
        line.style.filter = 'blur(0)';
        line.classList.add('revealed');
      }, baseDelay + 200);
      return;
    }

    line.textContent = '';
    [...text].forEach((ch, i) => {
      const span = document.createElement('span');
      span.className = 'char' + (ch === ' ' ? ' space' : '');
      span.textContent = ch === ' ' ? '\u00A0' : ch;
      span.style.transitionDelay = (i * 35) + 'ms';
      line.appendChild(span);
    });

    setTimeout(() => {
      line.querySelectorAll('.char').forEach(c => c.classList.add('revealed'));
      line.classList.add('revealed');
    }, baseDelay + 200);
  });
})();

/* ============================================================
   23) WAVE TEXT (sadece Yüksek)
   ============================================================ */
(function setupWaveText() {
  if (!isHighMotion()) return;
  const sub = $('.hero-sub');
  if (!sub) return;

  function wrapWords(node, parent) {
    if (node.nodeType === Node.TEXT_NODE) {
      const parts = node.textContent.split(/(\s+)/);
      parts.forEach(part => {
        if (part.trim()) {
          const span = document.createElement('span');
          span.className = 'wave-word';
          span.textContent = part;
          span.style.animationDelay = (Math.random() * -3).toFixed(2) + 's';
          parent.appendChild(span);
        } else if (part) {
          parent.appendChild(document.createTextNode(part));
        }
      });
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const clone = node.cloneNode(false);
      [...node.childNodes].forEach(child => wrapWords(child, clone));
      parent.appendChild(clone);
    }
  }

  const children = [...sub.childNodes];
  sub.textContent = '';
  children.forEach(child => wrapWords(child, sub));
})();

/* ============================================================
   24) SCRAMBLE
   ============================================================ */
(function setupScramble() {
  const badge = $('.badge-text');
  if (!badge) return;
  if (!isMediumOrHigher()) return;

  const finalText = badge.textContent;
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*<>?/';
  const duration = 1400;
  let startTime = null;

  function tick(now) {
    if (!startTime) startTime = now;
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const revealCount = Math.floor(finalText.length * progress);

    let output = '';
    for (let i = 0; i < finalText.length; i++) {
      if (i < revealCount || finalText[i] === ' ') {
        output += finalText[i];
      } else {
        output += chars[Math.floor(Math.random() * chars.length)];
      }
    }
    badge.textContent = output;

    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      badge.textContent = finalText;
      badge.classList.remove('scrambling');
    }
  }

  setTimeout(() => {
    badge.classList.add('scrambling');
    requestAnimationFrame(tick);
  }, CONFIG.PRELOADER_HOLD + CONFIG.HERO_START_DELAY + 300);
})();

/* ============================================================
   25) TYPEWRITER
   ============================================================ */
(function setupTypewriter() {
  if (!isMediumOrHigher()) return;
  const subs = $$('.section-sub');
  if (!subs.length) return;

  if (!('IntersectionObserver' in window)) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      if (el.dataset.typed) return;
      el.dataset.typed = '1';

      const fullText = el.textContent.trim();
      if (!fullText) { io.unobserve(el); return; }

      el.textContent = '';
      el.classList.add('typing');
      el.style.minHeight = '1.6em';

      setTimeout(() => {
        let i = 0;
        const timer = setInterval(() => {
          el.textContent = fullText.slice(0, i + 1);
          i++;
          if (i >= fullText.length) {
            clearInterval(timer);
            setTimeout(() => el.classList.remove('typing'), 1000);
          }
        }, 22);
      }, 600);

      io.unobserve(el);
    });
  }, { threshold: 0.6 });

  subs.forEach(s => io.observe(s));
})();

/* ============================================================
   26) FLOATING CARDS (sadece Yüksek)
   ============================================================ */
(function setupFloating() {
  if (!isHighMotion()) return;
  $$('.feature-card, .bento-card').forEach(card => {
    card.classList.add('floating');
  });
})();

/* ============================================================
   27) SVG LINE DRAWING
   ============================================================ */
(function setupLineDraw() {
  const dividers = $$('.section-divider');
  if (!dividers.length) return;

  if (isLowMotion() || !('IntersectionObserver' in window)) {
    dividers.forEach(d => d.classList.add('drawn'));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('drawn');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  dividers.forEach(d => io.observe(d));
})();

/* ============================================================
   28) HERO PARALLAX (sadece Yüksek)
   ============================================================ */
(function setupParallax() {
  if (!isHighMotion()) return;
  if (!hasFinePointer()) return;

  const title = $('.hero-title');
  const orb = $('.hero-orb');

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < window.innerHeight * 1.2) {
          if (title) title.style.transform = `translateY(${y * 0.3}px)`;
          if (orb) orb.style.transform = `translateY(calc(-50% + ${y * 0.15}px))`;
        }
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
})();

/* ============================================================
   29) SECTION SCALE-IN
   ============================================================ */
(function setupSectionScale() {
  if (!isMediumOrHigher()) return;
  const sections = $$('.section');
  if (!sections.length) return;

  sections.forEach(s => s.classList.add('scale-in'));

  if (!('IntersectionObserver' in window)) {
    sections.forEach(s => s.classList.add('in-view'));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  sections.forEach(s => io.observe(s));
})();

/* ============================================================
   30) IMAGE CLIP REVEAL
   ============================================================ */
(function setupClipReveal() {
  const imgs = $$('.logo img, .footer-brand img');
  if (!imgs.length) return;

  imgs.forEach(img => img.setAttribute('data-clip', ''));

  if (!isMediumOrHigher() || !('IntersectionObserver' in window)) {
    imgs.forEach(i => i.classList.add('clip-revealed'));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('clip-revealed');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  imgs.forEach(i => io.observe(i));
})();

/* ============================================================
   31) CLICK SPARKLE (sadece Yüksek)
   ============================================================ */
(function setupClickSparkle() {
  if (!isHighMotion()) return;

  document.addEventListener('click', (e) => {
    // Hub içine tıklanınca sparkle olmasın (kafa karıştırmasın)
    if (e.target.closest('#infoHub')) return;

    const count = 8;
    for (let i = 0; i < count; i++) {
      const sparkle = document.createElement('span');
      sparkle.className = 'sparkle';
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 40 + Math.random() * 60;
      sparkle.style.left = e.clientX + 'px';
      sparkle.style.top = e.clientY + 'px';
      sparkle.style.setProperty('--sx', Math.cos(angle) * dist + 'px');
      sparkle.style.setProperty('--sy', Math.sin(angle) * dist + 'px');
      const colors = ['#4cc9f0', '#a855f7', '#ec4899'];
      const color = colors[i % 3];
      sparkle.style.background = color;
      sparkle.style.boxShadow = `0 0 12px ${color}`;
      document.body.appendChild(sparkle);
      setTimeout(() => sparkle.remove(), 800);
    }
  });
})();

/* ============================================================
   32) MAGNETIC TEXT (sadece Yüksek)
   ============================================================ */
(function setupMagneticText() {
  if (!hasFinePointer() || !isHighMotion()) return;

  $$('.feature-card, .bento-card').forEach(card => {
    const title = card.querySelector('h3');
    if (!title) return;

    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      title.style.transform = `translate(${x * 0.08}px, ${y * 0.08}px)`;
    });

    card.addEventListener('mouseleave', () => {
      title.style.transform = '';
    });
  });
})();

/* ============================================================
   33) MOTION TOGGLE (navbar'da)
   ============================================================ */
(function setupMotionToggle() {
  const segs = $$('.motion-seg');
  if (!segs.length) return;

  function render() {
    const current = getMotionLevel();
    segs.forEach(s => {
      s.setAttribute('aria-pressed',
        s.dataset.motionValue === current ? 'true' : 'false');
    });
  }

  segs.forEach(seg => {
    seg.addEventListener('click', () => {
      const val = seg.dataset.motionValue;
      if (!val || val === getMotionLevel()) return;
      try { localStorage.setItem(MOTION_KEY, val); } catch (_) {}
      render();
      setTimeout(() => location.reload(), 180);
    });
  });

  render();
})();

/* ============================================================
   34) ÇEREZ AYARLARI DİYALOĞU (ayrı kalan legal-dialog)
   ------------------------------------------------------------
   Not: infoHub artık tüm hukuki metinleri kapsıyor.
   Sadece cookieSettingsDialog ayrı çünkü switch'ler içeriyor.
   ============================================================ */
(function setupCookieDialogClose() {
  $$('[data-close-dialog]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-close-dialog');
      const dlg = document.getElementById(id);
      if (!dlg) return;
      if (typeof dlg.close === 'function') dlg.close();
      else dlg.removeAttribute('open');
    });
  });

  $$('.legal-dialog').forEach(dlg => {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) {
        if (typeof dlg.close === 'function') dlg.close();
        else dlg.removeAttribute('open');
      }
    });
  });
})();

/* ============================================================
   35) GLOBAL HATA YAKALAMA
   ============================================================ */
window.addEventListener('error', (e) => {
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    console.error('[BetterBot] Runtime error:', e.error || e.message);
  }
});

window.addEventListener('unhandledrejection', (e) => {
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    console.error('[BetterBot] Unhandled promise rejection:', e.reason);
  }
});

/* ============================================================
   36) YÜKLENDİ MESAJI
   ============================================================ */
console.log(
  '%cBetterBot 2.0',
  'color:#a855f7;font-weight:800;font-size:14px;text-shadow:0 0 8px #a855f7;',
  '— Full Motion Edition v2.4 · Motion: ' + getMotionLevel()
);
