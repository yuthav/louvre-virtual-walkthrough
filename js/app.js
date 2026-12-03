/* ============================================================
   LE LOUVRE — UI, progress, map and app wiring
   ============================================================ */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  let user = null;
  let discovered = [];
  let artHideTimer = null;
  let zoneToastTimer = null;
  let mapVisible = true;


  /* ---------- tiny UI helpers (used by auth.js too) ---------- */
  function toast(html) {
    const stack = $('toast-stack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = html;
    stack.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(20px)'; el.style.transition = 'all .35s'; }, 3200);
    setTimeout(() => el.remove(), 3600);
  }
  function showModal(title, html) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = html;
    $('modal-backdrop').classList.remove('hidden');
  }
  function hideModal() { $('modal-backdrop').classList.add('hidden'); }
  window.LouvreUI = { toast: toast, showModal: showModal, hideModal: hideModal };

  /* ---------- progress ---------- */
  async function loadProgress() {
    try {
      const res = await fetch('/api/progress', { credentials: 'same-origin' });
      const data = await res.json();
      discovered = res.ok && Array.isArray(data.ids) ? data.ids : [];
    } catch (e) { discovered = []; }
  }
  let saveTimer = null;
  function saveProgress() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      fetch('/api/progress', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: discovered })
      }).catch(() => {});
    }, 500);
  }
  function totalArt() { return (window.LOUVRE_ARTWORKS || []).length; }
  function updateCounts() {
    const n = discovered.length, total = totalArt();
    $('discovery-count').textContent = n;
    $('guide-progress-text').textContent = n + ' / ' + total;
    $('guide-progress-fill').style.width = (n / total * 100) + '%';
    document.querySelectorAll('.guide-art-item').forEach((el) => {
      el.classList.toggle('found', discovered.indexOf(el.dataset.id) !== -1);
    });
  }
  function discover(art) {
    if (discovered.indexOf(art.id) !== -1) return false;
    discovered.push(art.id);
    saveProgress();
    updateCounts();
    toast('✧ Discovered <b>' + escapeHtml(art.title) + '</b>');
    return true;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------- gallery guide ---------- */
  function buildGuide() {
    const zones = window.LOUVRE_ZONES || [];
    const arts = window.LOUVRE_ARTWORKS || [];
    $('guide-list').innerHTML = zones.map((z, i) => {
      const items = arts.filter((a) => a.zone === z.id);
      return '<div class="guide-zone" data-zone="' + z.id + '">' +
        '<button class="guide-zone-btn" data-teleport="' + z.id + '">' +
        '<span class="guide-zone-num">' + z.num + '</span>' +
        '<span class="guide-zone-info"><strong>' + escapeHtml(z.name) + '</strong><small>' + escapeHtml(z.intro) + '</small></span>' +
        '<span class="guide-zone-arrow">→</span></button>' +
        '<div class="guide-art-list">' + items.map((a) =>
          '<div class="guide-art-item" data-id="' + a.id + '"><span>◇</span><span>' + escapeHtml(a.title) + '</span></div>'
        ).join('') + '</div></div>';
    }).join('');
    $('guide-list').querySelectorAll('[data-teleport]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.LouvreMuseum.teleportTo(btn.dataset.teleport);
        togglePanel('guide-panel', false);
        $('guide-btn').classList.remove('active');
      });
    });
    updateCounts();
  }

  /* ---------- panels ---------- */
  function togglePanel(id, force) {
    const el = $(id);
    const open = typeof force === 'boolean' ? force : !el.classList.contains('open');
    el.classList.toggle('open', open);
    return open;
  }

  /* ---------- artwork card ---------- */
  function showArtwork(art) {
    clearTimeout(artHideTimer);
    const card = $('art-card');
    if (!art) {
      artHideTimer = setTimeout(() => card.classList.remove('show'), 550);
      $('hint-panel').classList.remove('faded');
      return;
    }
    $('art-tag').textContent = art.type === 'painting' ? 'PAINTING' : 'SCULPTURE';
    $('art-title').textContent = art.title;
    $('art-meta').textContent = art.artist + ' · ' + art.year;
    $('art-desc').textContent = art.desc;
    $('art-fact').textContent = art.fact;
    const zone = (window.LOUVRE_ZONES || []).find((z) => z.id === art.zone);
    $('art-location').textContent = zone ? zone.name + ' · ' + zone.subtitle : 'Louvre';
    const isNew = discover(art);
    $('art-found').textContent = isNew ? '✧ Just discovered' : '✧ Discovered';
    $('art-found').classList.add('show');
    card.classList.add('show');
    $('hint-panel').classList.add('faded');
  }

  /* ---------- zone breadcrumb ---------- */
  function onZoneChange(zone) {
    clearTimeout(zoneToastTimer);
    const name = zone ? zone.name : 'Entrance Courtyard';
    $('zone-name').textContent = name;
    document.querySelectorAll('.guide-zone').forEach((el) => {
      el.style.borderColor = zone && el.dataset.zone === zone.id ? 'rgba(212,175,106,.7)' : '';
    });
    if (zone) {
      $('gt-name').textContent = zone.name;
      $('gallery-toast').classList.add('show');
      zoneToastTimer = setTimeout(() => $('gallery-toast').classList.remove('show'), 2400);
    }
  }

  /* ---------- minimap ---------- */
  function drawMap() {
    const canvas = $('minimap');
    if (!canvas || !mapVisible) return;
    const a = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const MX = (x) => (x + 20) / 40 * W;
    const MZ = (z) => (z + 34) / 90 * H;
    a.clearRect(0, 0, W, H);
    a.fillStyle = 'rgba(9,8,12,.75)'; a.fillRect(0, 0, W, H);
    a.strokeStyle = 'rgba(212,175,106,.08)'; a.lineWidth = 1;
    for (let i = 0; i <= W; i += 26) { a.beginPath(); a.moveTo(i, 0); a.lineTo(i, H); a.stroke(); }
    for (let i = 0; i <= H; i += 26) { a.beginPath(); a.moveTo(0, i); a.lineTo(W, i); a.stroke(); }

    const rooms = (window.LouvreMuseum && window.LouvreMuseum.rooms) || [];
    rooms.forEach((r) => {
      const x = MX(r.x1), y = MZ(r.z1), w = MX(r.x2) - x, h = MZ(r.z2) - y;
      a.fillStyle = r.id === 'courtyard' ? 'rgba(120,100,64,.12)' : 'rgba(150,138,120,.10)';
      a.fillRect(x, y, w, h);
      a.strokeStyle = 'rgba(212,175,106,.35)'; a.lineWidth = 1;
      a.strokeRect(x, y, w, h);
    });
    // doorway hints
    a.fillStyle = '#0a090d';
    a.fillRect(MX(-3.4), MZ(-16.2), 7, 22);
    a.fillRect(MX(-3.4), MZ(12.8), 7, 22);
    a.fillRect(MX(2.7), MZ(-7.2), 7, 22);
    a.fillRect(MX(2.7), MZ(15.8), 7, 22);
    a.fillRect(MX(-2.2), MZ(28.8), 15, 7);

    const markers = window.LouvreMuseum ? window.LouvreMuseum.getMarkers() : [];
    markers.forEach((m) => {
      const found = discovered.indexOf(m.id) !== -1;
      a.beginPath(); a.arc(MX(m.x), MZ(m.z), found ? 3.4 : 2.6, 0, Math.PI * 2);
      a.fillStyle = found ? '#f0d79c' : '#c0596d'; a.fill();
      if (found) { a.strokeStyle = 'rgba(240,215,156,.4)'; a.lineWidth = 3; a.stroke(); }
    });

    const s = window.LouvreMuseum.getState();
    const cx = MX(s.x), cy = MZ(s.z);
    const vx = -Math.sin(s.yaw) * (W / 40), vy = -Math.cos(s.yaw) * (H / 90);
    const len = Math.hypot(vx, vy) || 1;
    const ux = vx / len, uy = vy / len;
    // view cone
    a.beginPath(); a.moveTo(cx, cy);
    a.lineTo(cx + ux * 34 - uy * 16, cy + uy * 34 + ux * 16);
    a.lineTo(cx + ux * 34 + uy * 16, cy + uy * 34 - ux * 16);
    a.closePath(); a.fillStyle = 'rgba(240,215,156,.12)'; a.fill();
    a.strokeStyle = '#f0d79c'; a.lineWidth = 1.6;
    a.beginPath(); a.moveTo(cx, cy); a.lineTo(cx + ux * 15, cy + uy * 15); a.stroke();
    a.beginPath(); a.arc(cx, cy, 4.2, 0, Math.PI * 2); a.fillStyle = '#f0d79c'; a.fill();
    a.strokeStyle = 'rgba(12,10,14,.8)'; a.lineWidth = 1; a.stroke();
  }
  function mapLoop() { drawMap(); requestAnimationFrame(mapLoop); }

  /* ---------- startup sequence ---------- */
  function startExperience() {
    $('auth-screen').classList.add('hidden');
    $('app').classList.remove('hidden');

    const first = user.name.trim().split(/\s+/)[0];
    $('user-name').textContent = first;
    $('user-avatar').textContent = first.charAt(0).toUpperCase();
    $('start-name').textContent = first;
    buildGuide();

    const fill = $('loading-fill');
    const sub = $('loading-sub');
    const messages = [
      'Opening the glass pyramid…',
      'Polishing the marble floors…',
      'Hanging the masterpieces…',
      'Lighting the grand galleries…',
      'Your visit is ready.'
    ];
    let step = 0;
    const tick = setInterval(() => {
      step++;
      fill.style.width = Math.min(100, step * 20) + '%';
      sub.textContent = messages[Math.min(step - 1, messages.length - 1)];
      if (step >= 5) {
        clearInterval(tick);
        requestAnimationFrame(() => {
          window.LouvreMuseum.init({
            onZoneChange: onZoneChange,
            onArtwork: showArtwork
          });
          $('loading-screen').classList.add('done');
          setTimeout(() => { $('loading-screen').style.display = 'none'; }, 700);
          onZoneChange(null);
          mapLoop();
        });
      }
    }, 190);
  }

  /* ---------- wiring ---------- */
  function bindUI() {
    $('start-btn').addEventListener('click', () => {
      $('start-overlay').classList.add('done');
      setTimeout(() => { $('start-overlay').style.display = 'none'; }, 600);
      window.LouvreMuseum.setActive(true);
      toast('Walk with <b>W A S D</b> · look with your mouse · <b>Q / E</b> to turn');
    });

    $('user-chip').addEventListener('click', () => {
      window.LouvreAuth.signOut().then(() => window.location.reload());
    });

    $('guide-btn').addEventListener('click', () => {
      const open = togglePanel('guide-panel');
      $('guide-btn').classList.toggle('active', open);
      togglePanel('help-panel', false);
      $('help-btn').classList.remove('active');
    });
    $('guide-close').addEventListener('click', () => {
      togglePanel('guide-panel', false); $('guide-btn').classList.remove('active');
    });
    $('help-btn').addEventListener('click', () => {
      const open = togglePanel('help-panel');
      $('help-btn').classList.toggle('active', open);
      togglePanel('guide-panel', false);
      $('guide-btn').classList.remove('active');
    });
    $('help-close').addEventListener('click', () => {
      togglePanel('help-panel', false); $('help-btn').classList.remove('active');
    });
    $('art-close').addEventListener('click', () => {
      $('art-card').classList.remove('show');
      $('hint-panel').classList.remove('faded');
    });
    $('map-btn').addEventListener('click', () => {
      mapVisible = !mapVisible;
      document.querySelector('.minimap-panel').classList.toggle('collapsed', !mapVisible);
      $('map-btn').textContent = mapVisible ? '⤢' : '⤡';
    });
    $('recenter-btn').addEventListener('click', () => {
      window.LouvreMuseum.recenter();
      toast('Back to the <b>entrance hall</b>');
    });
    $('public-back').addEventListener('click', () => { window.location.href = '/'; });

    $('modal-close').addEventListener('click', hideModal);
    $('modal-ok').addEventListener('click', hideModal);
    $('modal-backdrop').addEventListener('click', (e) => { if (e.target === $('modal-backdrop')) hideModal(); });

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        hideModal();
        togglePanel('guide-panel', false); togglePanel('help-panel', false);
        $('guide-btn').classList.remove('active'); $('help-btn').classList.remove('active');
        return;
      }
      if (!$('app').classList.contains('hidden') && !$('start-overlay').classList.contains('done')) return;
      if (k === 'g') { $('guide-btn').click(); }
      else if (k === 'h') { $('help-btn').click(); }
      else if (k === 'm') { $('map-btn').click(); }
    });
  }

  window.LouvreApp = {
    onAuthenticated: async function (signedInUser) {
      user = signedInUser;
      await loadProgress();
      startExperience();
    }
  };

  async function openPublic(slug) {
    $('auth-screen').classList.add('hidden');
    $('app').classList.remove('hidden');
    $('viewport').classList.add('hidden');
    $('start-overlay').style.display = 'none';
    $('loading-screen').style.display = 'none';
    $('public-view').classList.remove('hidden');
    const topbar = document.querySelector('.topbar');
    if (topbar) topbar.style.display = 'none';
    $('public-name').textContent = 'Loading gallery…';
    try {
      const data = await window.LouvreStudio.public(slug);
      $('public-name').textContent = data.gallery.name;
      $('public-notice').textContent = 'W A S D to walk · drag to look · Q E to turn · R F to change floor';
      window.LouvreGalleryViewer.open(data.gallery, true, 'public-canvas');
    } catch (err) {
      $('public-name').textContent = 'Gallery unavailable';
      $('public-notice').textContent = err.message || 'This link is not available.';
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    window.LouvreAuth.init();
    bindUI();
    const publicMatch = window.location.pathname.match(/^\/g\/([^/]+)\/?$/);
    if (publicMatch) { await openPublic(decodeURIComponent(publicMatch[1])); return; }
    const existing = await window.LouvreAuth.currentUser();
    if (existing) window.LouvreApp.onAuthenticated(existing);
  });
})();
