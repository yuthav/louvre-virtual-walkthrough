/* ============================================================
   LE LOUVRE — Procedural 3D museum + first-person navigation
   Requires the vendored three.min.js (global THREE)
   ============================================================ */
(function () {
  'use strict';

  const T = window.THREE;
  const EYE = 1.7;
  const WALL_H = 6;
  const RADIUS = 0.42;
  const SPEED = 4.6;
  const RUN = 8.2;
  const TURN = 1.9;

  let renderer, scene, camera, clock;
  let colliders = [];
  let interactables = [];
  let keys = Object.create(null);
  let active = false;
  let pointerLocked = false;
  let yaw = 0, pitch = 0;
  let bobTime = 0;
  let currentZone = null;
  let hovered = null;
  let cb = {};
  let lastZoneCheck = 0;
  let rafId = null;

  const ROOMS = [
    { id: 'denon', x1: -3, x2: 3, z1: -30, z2: 30, floor: 'marble', ceil: '#1a1720' },
    { id: 'italian', x1: -18, x2: -3, z1: -22, z2: -6, floor: 'warm', ceil: '#1c1720' },
    { id: 'french', x1: -18, x2: -3, z1: 6, z2: 24, floor: 'warm', ceil: '#201820' },
    { id: 'sculpture', x1: 3, x2: 18, z1: -14, z2: 4, floor: 'dark', ceil: '#181a20' },
    { id: 'egypt', x1: 3, x2: 18, z1: 10, z2: 26, floor: 'sand', ceil: '#1e1c18' },
    { id: 'courtyard', x1: -14, x2: 14, z1: 30, z2: 54, floor: 'stone', ceil: null }
  ];

  /* ============================================================
     Utilities
     ============================================================ */
  function seeded(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6D2B79F5;
      let t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function cvs(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return { c: c, x: c.getContext('2d') };
  }
  function tex(canvas, repeatX, repeatY) {
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    if (repeatX) {
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(repeatX, repeatY);
    }
    t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
    return t;
  }

  /* ============================================================
     Procedural painting textures
     ============================================================ */
  function drawFigure(x, a, y, scale, robe, skin) {
    // soft silhouette figure
    a.save();
    a.translate(x, y);
    a.scale(scale, scale);
    a.fillStyle = robe;
    a.beginPath();
    a.moveTo(-26, 110); a.quadraticCurveTo(-22, 12, -12, -2);
    a.quadraticCurveTo(0, -14, 12, -2); a.quadraticCurveTo(22, 12, 26, 110);
    a.closePath(); a.fill();
    a.fillStyle = skin;
    a.beginPath(); a.ellipse(0, -24, 13, 17, 0, 0, Math.PI * 2); a.fill();
    a.restore();
  }

  function paintPortrait(a, p, r) {
    const g = a.createRadialGradient(320, 200, 40, 320, 250, 420);
    g.addColorStop(0, p[1]); g.addColorStop(.55, p[0]); g.addColorStop(1, p[3]);
    a.fillStyle = g; a.fillRect(0, 0, 640, 480);
    // hazy landscape behind
    a.globalAlpha = .18;
    a.fillStyle = p[2];
    for (let i = 0; i < 9; i++) {
      a.beginPath();
      a.ellipse(60 + i * 80, 300 + r() * 60, 90, 30 + r() * 30, 0, 0, Math.PI * 2);
      a.fill();
    }
    a.globalAlpha = 1;
    // shoulders / dress
    a.fillStyle = p[0];
    a.beginPath(); a.moveTo(140, 480); a.bezierCurveTo(170, 350, 250, 330, 320, 330);
    a.bezierCurveTo(390, 330, 470, 350, 500, 480); a.closePath(); a.fill();
    a.fillStyle = p[1]; a.globalAlpha = .5;
    a.beginPath(); a.moveTo(230, 400); a.quadraticCurveTo(320, 350, 410, 400); a.lineTo(390, 480); a.lineTo(250, 480); a.fill();
    a.globalAlpha = 1;
    // neck
    a.fillStyle = '#b89472'; a.fillRect(292, 270, 56, 80);
    // face
    const fg = a.createRadialGradient(292, 190, 8, 322, 215, 105);
    fg.addColorStop(0, '#e8c9a4'); fg.addColorStop(.65, p[2]); fg.addColorStop(1, '#6d4e37');
    a.fillStyle = fg;
    a.beginPath(); a.ellipse(320, 208, 78, 104, 0, 0, Math.PI * 2); a.fill();
    // hair
    a.fillStyle = '#3a2618';
    a.beginPath(); a.ellipse(320, 150, 88, 62, 0, Math.PI, Math.PI * 2); a.fill();
    a.beginPath(); a.ellipse(240, 196, 22, 78, -.1, 0, Math.PI * 2); a.fill();
    a.beginPath(); a.ellipse(400, 196, 22, 78, .1, 0, Math.PI * 2); a.fill();
    // eyes & mouth
    a.strokeStyle = 'rgba(40,26,18,.75)'; a.lineWidth = 2.4;
    a.beginPath(); a.ellipse(292, 202, 15, 5, 0, 0, Math.PI * 2); a.stroke();
    a.beginPath(); a.ellipse(350, 202, 15, 5, 0, 0, Math.PI * 2); a.stroke();
    a.fillStyle = '#2a1d15';
    a.beginPath(); a.arc(293, 202, 4, 0, Math.PI * 2); a.fill();
    a.beginPath(); a.arc(351, 202, 4, 0, Math.PI * 2); a.fill();
    a.strokeStyle = 'rgba(120,60,55,.7)'; a.lineWidth = 3;
    a.beginPath(); a.moveTo(300, 254); a.quadraticCurveTo(322, 264, 344, 254); a.stroke();
    a.strokeStyle = 'rgba(70,45,30,.35)'; a.lineWidth = 1.5;
    a.beginPath(); a.moveTo(320, 212); a.quadraticCurveTo(314, 236, 322, 240); a.stroke();
  }

  function paintBanquet(a, p, r) {
    const g = a.createLinearGradient(0, 0, 0, 480);
    g.addColorStop(0, p[0]); g.addColorStop(1, p[3]);
    a.fillStyle = g; a.fillRect(0, 0, 640, 480);
    // architecture
    a.fillStyle = p[0]; a.globalAlpha = .8;
    for (let i = 0; i < 4; i++) {
      const x = 40 + i * 160;
      a.fillRect(x, 60, 24, 300);
      a.beginPath(); a.arc(x + 12, 70, 66, Math.PI, 0); a.fill();
    }
    a.globalAlpha = 1;
    a.fillStyle = 'rgba(230,190,110,.12)';
    a.fillRect(0, 90, 640, 12); a.fillRect(0, 350, 640, 8);
    // table
    a.fillStyle = p[2];
    a.beginPath(); a.moveTo(40, 370); a.lineTo(600, 370); a.lineTo(560, 470); a.lineTo(80, 470); a.fill();
    a.fillStyle = '#e8dcc2'; a.globalAlpha = .55;
    a.beginPath(); a.moveTo(40, 370); a.lineTo(600, 370); a.lineTo(590, 384); a.lineTo(50, 384); a.fill();
    a.globalAlpha = 1;
    // guests
    const robe = [p[1], p[2], '#8d6b3f', '#b7a184', '#5d3a40'];
    for (let i = 0; i < 11; i++) {
      const x = 70 + i * 50 + r() * 12;
      drawFigure(x, a, 300 + r() * 18, .55 + r() * .18, robe[i % robe.length], '#d7b38c');
    }
    // goblets
    for (let i = 0; i < 8; i++) {
      a.fillStyle = 'rgba(240,215,150,.7)';
      a.fillRect(90 + i * 62, 352, 6, 18);
    }
  }

  function paintDrama(a, p, r) {
    const g = a.createLinearGradient(0, 0, 0, 480);
    g.addColorStop(0, p[0]); g.addColorStop(.5, p[2]); g.addColorStop(1, p[3]);
    a.fillStyle = g; a.fillRect(0, 0, 640, 480);
    // storm clouds
    a.globalAlpha = .45; a.fillStyle = p[0];
    for (let i = 0; i < 14; i++) {
      a.beginPath(); a.ellipse(r() * 700, 40 + r() * 190, 90 + r() * 120, 26 + r() * 42, 0, 0, Math.PI * 2); a.fill();
    }
    a.globalAlpha = 1;
    // sea
    a.fillStyle = '#1c2a33'; a.fillRect(0, 300, 640, 180);
    a.strokeStyle = 'rgba(190,200,200,.18)';
    for (let i = 0; i < 26; i++) {
      const y = 310 + r() * 160;
      a.beginPath(); a.moveTo(r() * 200, y); a.lineTo(200 + r() * 440, y + r() * 6); a.stroke();
    }
    // raft
    a.fillStyle = '#5a4630';
    a.beginPath(); a.moveTo(90, 410); a.lineTo(480, 390); a.lineTo(500, 430); a.lineTo(110, 452); a.fill();
    // bodies
    for (let i = 0; i < 11; i++) {
      const x = 140 + r() * 300, y = 360 + r() * 55;
      a.fillStyle = i % 3 ? '#9c8065' : '#c6a582';
      a.beginPath(); a.ellipse(x, y, 14 + r() * 10, 8 + r() * 6, r() * 1.4, 0, Math.PI * 2); a.fill();
      a.fillStyle = '#b59370'; a.beginPath(); a.arc(x + 8, y - 12, 7, 0, Math.PI * 2); a.fill();
    }
    // flag
    a.strokeStyle = '#d8c39c'; a.lineWidth = 4;
    a.beginPath(); a.moveTo(390, 380); a.lineTo(430, 130); a.stroke();
    a.fillStyle = '#f4ecdc'; a.beginPath(); a.moveTo(430, 132); a.lineTo(520, 150); a.lineTo(430, 180); a.fill();
    a.fillStyle = '#2f4a63'; a.beginPath(); a.moveTo(430, 132); a.lineTo(475, 141); a.lineTo(430, 156); a.fill();
    // distant sail
    a.fillStyle = 'rgba(240,235,215,.75)';
    a.beginPath(); a.moveTo(548, 268); a.lineTo(566, 226); a.lineTo(566, 268); a.fill();
  }

  function paintReligious(a, p, r) {
    const g = a.createRadialGradient(320, 180, 20, 320, 260, 460);
    g.addColorStop(0, p[1]); g.addColorStop(.6, p[0]); g.addColorStop(1, p[3]);
    a.fillStyle = g; a.fillRect(0, 0, 640, 480);
    // rocky grotto
    a.fillStyle = p[0]; a.globalAlpha = .85;
    for (let i = 0; i < 10; i++) {
      a.beginPath(); a.moveTo(r() * 640, 480); a.lineTo(r() * 640, 120 + r() * 120); a.lineTo(r() * 640, 480); a.fill();
    }
    a.globalAlpha = 1;
    // light shaft
    a.fillStyle = 'rgba(255,225,160,.09)';
    a.beginPath(); a.moveTo(250, 0); a.lineTo(410, 0); a.lineTo(520, 480); a.lineTo(150, 480); a.fill();
    // central group
    drawFigure(320, a, 300, 1.5, p[2], '#d9b58e');
    drawFigure(220, a, 350, .95, p[1], '#cba77f');
    drawFigure(420, a, 350, .95, p[0], '#d0aa83');
    // halos
    a.strokeStyle = 'rgba(246,218,145,.55)'; a.lineWidth = 3;
    [[320, 240, 52], [220, 300, 34], [420, 300, 34]].forEach((h) => {
      a.beginPath(); a.ellipse(h[0], h[1], h[2], h[2] * .55, 0, 0, Math.PI * 2); a.stroke();
    });
  }

  function paintCeremony(a, p, r) {
    const g = a.createLinearGradient(0, 0, 640, 480);
    g.addColorStop(0, p[3]); g.addColorStop(.5, p[0]); g.addColorStop(1, '#2a1b20');
    a.fillStyle = g; a.fillRect(0, 0, 640, 480);
    // arches and drapery
    a.fillStyle = 'rgba(200,160,90,.15)';
    for (let i = 0; i < 5; i++) {
      const x = 30 + i * 130;
      a.beginPath(); a.moveTo(x, 400); a.lineTo(x, 130); a.arc(x + 55, 130, 55, Math.PI, 0); a.lineTo(x + 110, 400); a.fill();
    }
    a.fillStyle = p[2]; a.globalAlpha = .7;
    a.beginPath(); a.moveTo(0, 0); a.lineTo(180, 0); a.lineTo(120, 420); a.lineTo(0, 480); a.fill();
    a.beginPath(); a.moveTo(640, 0); a.lineTo(470, 0); a.lineTo(530, 420); a.lineTo(640, 480); a.fill();
    a.globalAlpha = 1;
    // crowd
    const robes = [p[1], '#6d2b3a', '#d8c7a4', '#40344a', p[2]];
    for (let i = 0; i < 18; i++) {
      drawFigure(20 + i * 36 + r() * 10, a, 330 + r() * 90, .5 + r() * .3, robes[i % robes.length], '#d2ae88');
    }
    // golden focal figure
    a.fillStyle = p[1];
    a.beginPath(); a.ellipse(320, 250, 30, 90, 0, 0, Math.PI * 2); a.fill();
    a.fillStyle = '#e8c98f'; a.beginPath(); a.arc(320, 170, 18, 0, Math.PI * 2); a.fill();
    a.fillStyle = 'rgba(255,220,140,.14)';
    a.beginPath(); a.ellipse(320, 210, 110, 150, 0, 0, Math.PI * 2); a.fill();
  }

  function paintingTexture(art) {
    const o = cvs(640, 480), a = o.x, p = art.palette, r = seeded(art.id);
    a.fillStyle = p[3]; a.fillRect(0, 0, 640, 480);
    if (art.scene === 'portrait') paintPortrait(a, p, r);
    else if (art.scene === 'banquet') paintBanquet(a, p, r);
    else if (art.scene === 'drama') paintDrama(a, p, r);
    else if (art.scene === 'religious') paintReligious(a, p, r);
    else paintCeremony(a, p, r);

    // brush texture
    a.globalAlpha = .06;
    for (let i = 0; i < 900; i++) {
      const x = r() * 640, y = r() * 480;
      a.strokeStyle = r() > .5 ? '#fff' : '#000';
      a.lineWidth = 1 + r() * 2;
      a.beginPath(); a.moveTo(x, y); a.lineTo(x + 4 + r() * 14, y + (r() - .5) * 5); a.stroke();
    }
    a.globalAlpha = 1;
    const v = a.createRadialGradient(320, 240, 140, 320, 240, 430);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
    a.fillStyle = v; a.fillRect(0, 0, 640, 480);
    return tex(o.c);
  }

  function plaqueTexture(art) {
    const o = cvs(512, 128), a = o.x;
    a.fillStyle = '#241f18'; a.fillRect(0, 0, 512, 128);
    a.strokeStyle = '#a98a51'; a.lineWidth = 3; a.strokeRect(4, 4, 504, 120);
    a.fillStyle = '#efe2c4'; a.textAlign = 'center';
    a.font = '600 34px Georgia, serif';
    a.fillText(art.title.length > 26 ? art.title.slice(0, 24) + '…' : art.title, 256, 56);
    a.fillStyle = '#bfa878'; a.font = '22px Georgia, serif';
    a.fillText(art.artist + ' · ' + art.year, 256, 94);
    return tex(o.c);
  }

  function stoneTexture(kind) {
    const o = cvs(256, 256), a = o.x, r = seeded(kind);
    const bases = { marble: ['#a39b8d', '#8e877a'], warm: ['#7d6a55', '#6a5847'], dark: ['#5a5a60', '#4d4d53'], sand: ['#9d8960', '#8a7653'], stone: ['#6d6a65', '#605d58'] };
    const b = bases[kind] || bases.marble;
    a.fillStyle = b[0]; a.fillRect(0, 0, 256, 256);
    a.fillStyle = b[1]; a.fillRect(0, 0, 128, 128); a.fillRect(128, 128, 128, 128);
    a.strokeStyle = 'rgba(255,255,255,.12)'; a.lineWidth = 2;
    a.strokeRect(0, 0, 128, 128); a.strokeRect(128, 128, 128, 128);
    a.strokeStyle = 'rgba(0,0,0,.12)';
    for (let i = 0; i < 30; i++) {
      a.beginPath();
      const x = r() * 256, y = r() * 256;
      a.moveTo(x, y); a.bezierCurveTo(x + 30, y + 20, x + 60, y - 10, x + 100, y + 14); a.stroke();
    }
    a.globalAlpha = .05;
    for (let i = 0; i < 3000; i++) { a.fillStyle = r() > .5 ? '#fff' : '#000'; a.fillRect(r() * 256, r() * 256, 1, 1); }
    a.globalAlpha = 1;
    return tex(o.c, 1, 1);
  }

  function wallTexture() {
    const o = cvs(256, 256), a = o.x, r = seeded('plaster');
    const g = a.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#d1c5af'); g.addColorStop(1, '#a99d89');
    a.fillStyle = g; a.fillRect(0, 0, 256, 256);
    a.globalAlpha = .05;
    for (let i = 0; i < 5000; i++) { a.fillStyle = r() > .5 ? '#fff' : '#000'; a.fillRect(r() * 256, r() * 256, 1, 1); }
    return tex(o.c, 1, 1);
  }

  function skyTexture() {
    const o = cvs(64, 512), a = o.x, r = seeded('sky');
    const g = a.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#0d1424'); g.addColorStop(.55, '#1d2a3d'); g.addColorStop(.78, '#5b4b45'); g.addColorStop(1, '#9a7954');
    a.fillStyle = g; a.fillRect(0, 0, 64, 512);
    for (let i = 0; i < 90; i++) {
      a.fillStyle = 'rgba(255,240,210,' + (.2 + r() * .5) + ')';
      a.fillRect(r() * 64, r() * 250, 1, 1);
    }
    return tex(o.c);
  }

  /* ============================================================
     Materials
     ============================================================ */
  const M = {};
  function buildMaterials() {
    M.wall = new T.MeshStandardMaterial({ map: wallTexture(), roughness: .95, metalness: 0 });
    M.trim = new T.MeshStandardMaterial({ color: 0x6b5a3f, roughness: .5, metalness: .35 });
    M.gold = new T.MeshStandardMaterial({ color: 0xb99657, roughness: .3, metalness: .75 });
    M.base = new T.MeshStandardMaterial({ color: 0x3a332c, roughness: .8 });
    M.ceiling = new T.MeshStandardMaterial({ color: 0x2b2630, roughness: 1, emissive: 0x0d0b12, side: T.DoubleSide });
    M.column = new T.MeshStandardMaterial({ color: 0xa79c85, roughness: .85 });
    M.marble = new T.MeshStandardMaterial({ color: 0xcfc3ab, roughness: .45, metalness: .05 });
    M.darkMarble = new T.MeshStandardMaterial({ color: 0x6e6558, roughness: .5 });
    M.bronze = new T.MeshStandardMaterial({ color: 0x7c6a42, roughness: .42, metalness: .65 });
    M.sandstone = new T.MeshStandardMaterial({ color: 0xb5a07a, roughness: .9 });
    M.skylight = new T.MeshBasicMaterial({ color: 0xf2dda8 });
    M.panel = new T.MeshStandardMaterial({ color: 0x9e917b, roughness: .95 });
    M.floor = {};
    ['marble', 'warm', 'dark', 'sand', 'stone'].forEach((k) => {
      M.floor[k] = new T.MeshStandardMaterial({ map: stoneTexture(k), roughness: .7, metalness: .05 });
    });
  }

  /* ============================================================
     Geometry helpers
     ============================================================ */
  function addBox(w, h, d, mat, x, y, z, ry) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    scene.add(m);
    return m;
  }
  function addCollider(x, z, w, d) {
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  }

  function addWallLine(x1, z1, x2, z2, gaps, opts) {
    opts = opts || {};
    const thickness = opts.thickness || .34;
    const horizontal = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    const lo = horizontal ? Math.min(x1, x2) : Math.min(z1, z2);
    const hi = horizontal ? Math.max(x1, x2) : Math.max(z1, z2);
    const sorted = (gaps || []).slice().sort((a, b) => a.c - b.c);
    const segs = [];
    let cursor = lo;
    sorted.forEach((g) => {
      const s = Math.max(lo, g.c - g.w / 2), e = Math.min(hi, g.c + g.w / 2);
      if (s > cursor) segs.push([cursor, s]);
      cursor = Math.max(cursor, e);
    });
    if (cursor < hi) segs.push([cursor, hi]);

    segs.forEach((s) => {
      const len = s[1] - s[0];
      if (len < .05) return;
      const cx = horizontal ? (s[0] + s[1]) / 2 : x1;
      const cz = horizontal ? z1 : (s[0] + s[1]) / 2;
      addBox(horizontal ? len : thickness, WALL_H, horizontal ? thickness : len, M.wall, cx, WALL_H / 2, cz);
      // baseboard + cornice
      addBox(horizontal ? len : thickness + .06, .32, horizontal ? thickness + .06 : len, M.base, cx, .16, cz);
      addBox(horizontal ? len : thickness + .16, .12, horizontal ? thickness + .16 : len, M.trim, cx, 3.75, cz);
      addBox(horizontal ? len : thickness + .2, .16, horizontal ? thickness + .2 : len, M.trim, cx, 5.86, cz);
      addCollider(cx, cz, horizontal ? len : thickness, horizontal ? thickness : len);
      if (opts.decorate !== false && len > 7) {
        // wall panels
        const count = Math.max(1, Math.floor(len / 6));
        for (let i = 0; i < count; i++) {
          const t = s[0] + (i + .5) * (len / count);
          const px = horizontal ? t : cx, pz = horizontal ? cz : t;
          addBox(horizontal ? len / count - .5 : .05, 2.5, horizontal ? .05 : len / count - .5,
            M.panel, px, 2.1, horizontal ? cz : pz);
        }
      }
    });

    // door frames around each gap
    (gaps || []).forEach((g) => {
      const half = g.w / 2;
      if (horizontal) {
        addBox(.18, 4.6, .5, M.trim, g.c - half, 2.3, z1);
        addBox(.18, 4.6, .5, M.trim, g.c + half, 2.3, z1);
        addBox(g.w + .2, .22, .5, M.trim, g.c, 4.55, z1);
      } else {
        addBox(.5, 4.6, .18, M.trim, x1, 2.3, g.c - half);
        addBox(.5, 4.6, .18, M.trim, x1, 2.3, g.c + half);
        addBox(.5, .22, g.w + .2, M.trim, x1, 4.55, g.c);
      }
    });
  }

  function addColumn(x, z, h) {
    const g = new T.Group();
    const shaft = new T.Mesh(new T.CylinderGeometry(.22, .26, h - .5, 12), M.column);
    shaft.position.y = (h - .5) / 2 + .25;
    g.add(shaft);
    const base = new T.Mesh(new T.CylinderGeometry(.34, .38, .25, 12), M.marble);
    base.position.y = .12; g.add(base);
    const cap = new T.Mesh(new T.CylinderGeometry(.36, .26, .3, 12), M.gold);
    cap.position.y = h - .15; g.add(cap);
    g.position.set(x, 0, z);
    scene.add(g);
    addCollider(x, z, .7, .7);
  }

  function addRoom(room) {
    const w = room.x2 - room.x1, d = room.z2 - room.z1;
    const cx = (room.x1 + room.x2) / 2, cz = (room.z1 + room.z2) / 2;
    const floorMat = M.floor[room.floor] || M.floor.marble;
    const floor = new T.Mesh(new T.PlaneGeometry(w, d), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0, cz);
    scene.add(floor);

    if (room.ceil) {
      const ceiling = new T.Mesh(new T.PlaneGeometry(w, d), M.ceiling);
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.set(cx, WALL_H, cz);
      scene.add(ceiling);
      // coffer beams
      const northSouth = Math.max(1, Math.floor(d / 5));
      for (let i = 1; i < northSouth; i++) {
        addBox(w - .4, .18, .14, M.trim, cx, 5.82, room.z1 + i * d / northSouth);
      }
      addBox(.16, .18, d - .4, M.trim, cx, 5.82, cz);
      // skylights
      if (room.id !== 'denon') {
        const sky = new T.Mesh(new T.PlaneGeometry(Math.min(5, w - 4), Math.min(5, d - 4)), M.skylight);
        sky.rotation.x = Math.PI / 2;
        sky.position.set(cx, 5.95, cz);
        scene.add(sky);
        addBox(Math.min(5, w - 4) + .3, .12, .14, M.trim, cx, 5.98, cz - Math.min(5, d - 4) / 2);
        addBox(Math.min(5, w - 4) + .3, .12, .14, M.trim, cx, 5.98, cz + Math.min(5, d - 4) / 2);
      }
      const light = new T.PointLight(0xffd9a0, room.id === 'denon' ? 1.5 : 1.15, 30, 2);
      light.position.set(cx, 4.8, cz);
      scene.add(light);
    }
  }

  /* ============================================================
     Artworks
     ============================================================ */
  function addPainting(art, x, z, ry, width) {
    width = width || 2.3;
    const height = width * .75;
    const g = new T.Group();
    const frame = new T.Mesh(new T.BoxGeometry(width + .26, height + .26, .14), M.gold);
    g.add(frame);
    const inset = new T.Mesh(new T.BoxGeometry(width + .06, height + .06, .16), M.base);
    inset.position.z = .02; g.add(inset);
    const canvasMesh = new T.Mesh(new T.PlaneGeometry(width, height),
      new T.MeshBasicMaterial({ map: paintingTexture(art), toneMapped: false }));
    canvasMesh.position.z = .11; g.add(canvasMesh);
    const plaque = new T.Mesh(new T.PlaneGeometry(.86, .21),
      new T.MeshBasicMaterial({ map: plaqueTexture(art), toneMapped: false }));
    plaque.position.set(0, -height / 2 - .28, .09); g.add(plaque);
    g.position.set(x, 2.65, z);
    g.rotation.y = ry;
    scene.add(g);
    const n = new T.Vector3(Math.sin(ry), 0, Math.cos(ry));
    interactables.push({ art: art, pos: new T.Vector3(x, 2.65, z), normal: n });
  }

  function addSculpture(art, x, z, yaw, scale) {
    const g = new T.Group();
    const ped = new T.Mesh(new T.BoxGeometry(1.5, 1.05, 1.5), M.darkMarble);
    ped.position.y = .52; g.add(ped);
    const cap = new T.Mesh(new T.BoxGeometry(1.66, .12, 1.66), M.marble);
    cap.position.y = 1.09; g.add(cap);
    const figure = new T.Group();
    figure.position.y = 1.15;
    g.add(figure);
    const mat = art.scene === 'bastet' || art.scene === 'jars' ? M.bronze : (art.scene === 'scribe' ? M.sandstone : M.marble);
    const sph = (r, x, y, z, sx, sy, sz) => {
      const m = new T.Mesh(new T.SphereGeometry(r, 16, 12), mat);
      m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz);
      figure.add(m); return m;
    };
    const cyl = (rt, rb, h, x, y, z, rx, rz) => {
      const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, 14), mat);
      m.position.set(x, y, z); if (rx) m.rotation.x = rx; if (rz) m.rotation.z = rz;
      figure.add(m); return m;
    };

    if (art.scene === 'venus') {
      cyl(.34, .46, 1.25, 0, .7, 0);
      sph(.33, 0, 1.42, 0, 1, 1.15, .9);
      sph(.2, 0, 1.78, .04, 1, 1.15, 1);
      sph(.16, -.14, 1.9, -.06);
      cyl(.09, .12, .7, -.42, .95, .05, 0, .5);
      cyl(.09, .11, .5, .42, 1.05, .02, 0, -.4);
      const drape = new T.Mesh(new T.ConeGeometry(.52, .95, 14, 1, true), mat);
      drape.position.set(0, .42, .06); drape.rotation.x = Math.PI; figure.add(drape);
    } else if (art.scene === 'victory') {
      cyl(.26, .44, 1.5, 0, .82, 0, -.12);
      sph(.19, 0, 1.66, .1);
      // wings
      [-1, 1].forEach((s) => {
        const wing = new T.Mesh(new T.BoxGeometry(.12, 1.5, .72), mat);
        wing.position.set(s * .42, 1.35, -.24);
        wing.rotation.z = s * .42; wing.rotation.y = s * .3;
        figure.add(wing);
      });
      // ship prow
      const prow = new T.Mesh(new T.ConeGeometry(.55, .9, 4), M.darkMarble);
      prow.position.set(0, -.45, .35); prow.rotation.x = Math.PI / 2; figure.add(prow);
      const lower = new T.Mesh(new T.BoxGeometry(1.2, .7, 1.5), M.darkMarble);
      lower.position.set(0, -.6, 0); figure.add(lower);
    } else if (art.scene === 'bust') {
      cyl(.34, .5, .75, 0, .42, 0);
      sph(.24, 0, 1.0, .03, 1, 1.1, 1);
      sph(.1, 0, 1.12, .25);
      sph(.1, -.18, 1.04, .15);
      sph(.1, .18, 1.04, .15);
      const toga = new T.Mesh(new T.ConeGeometry(.56, .7, 12, 1, true), mat);
      toga.position.y = .4; figure.add(toga);
    } else if (art.scene === 'scribe') {
      const legs = new T.Mesh(new T.BoxGeometry(1.1, .3, .85), mat);
      legs.position.set(0, .25, .1); figure.add(legs);
      const torso = new T.Mesh(new T.BoxGeometry(.78, .95, .46), mat);
      torso.position.set(0, .85, -.08); torso.rotation.x = -.08; figure.add(torso);
      sph(.26, 0, 1.52, -.1, 1, 1.05, 1);
      // inlaid eyes
      [-.12, .12].forEach((ex) => {
        const eye = new T.Mesh(new T.SphereGeometry(.045, 8, 6), new T.MeshStandardMaterial({ color: 0xece5d2, emissive: 0x8a7f66, emissiveIntensity: .4 }));
        eye.position.set(ex, 1.56, .13); figure.add(eye);
      });
      const roll = new T.Mesh(new T.CylinderGeometry(.07, .07, .62, 10), M.sandstone);
      roll.position.set(.18, .48, .42); roll.rotation.x = Math.PI / 2; figure.add(roll);
    } else if (art.scene === 'bastet') {
      cyl(.22, .34, .85, 0, .48, 0);
      sph(.3, 0, 1.05, 0, 1, 1.05, .9);
      [-.17, .17].forEach((ex) => {
        const ear = new T.Mesh(new T.ConeGeometry(.12, .32, 4), mat);
        ear.position.set(ex, 1.38, 0); figure.add(ear);
      });
      sph(.05, -.11, 1.08, .26); sph(.05, .11, 1.08, .26);
      const tail = new T.Mesh(new T.TorusGeometry(.3, .045, 6, 16, Math.PI), mat);
      tail.position.set(.3, .3, -.18); tail.rotation.z = -.4; figure.add(tail);
    } else {
      const positions = [-.48, -.16, .16, .48];
      const heads = ['human', 'baboon', 'jackal', 'falcon'];
      positions.forEach((px, i) => {
        const jar = new T.Mesh(new T.CylinderGeometry(.16, .2, .62, 12), M.sandstone);
        jar.position.set(px, .4, 0); figure.add(jar);
        if (heads[i] === 'human') sph(.16, px, .84, 0);
        else if (heads[i] === 'baboon') { sph(.14, px, .82, 0, 1, 1.1, 1); sph(.08, px, .84, .14); }
        else if (heads[i] === 'jackal') { sph(.13, px, .82, 0, 1, 1, 1.2); const ear = new T.Mesh(new T.ConeGeometry(.07, .25, 4), mat); ear.position.set(px, 1.0, 0); figure.add(ear); }
        else { sph(.13, px, .82, 0); const beak = new T.Mesh(new T.ConeGeometry(.06, .2, 4), mat); beak.position.set(px, .82, .17); beak.rotation.x = Math.PI / 2; figure.add(beak); }
      });
    }

    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    if (scale) g.scale.setScalar(scale);
    scene.add(g);
    addCollider(x, z, 1.7, 1.7);
    interactables.push({ art: art, pos: new T.Vector3(x, 2.0, z), normal: new T.Vector3(Math.sin(yaw || 0), 0, Math.cos(yaw || 0)) });
  }

  function placeArtworks() {
    const byId = {};
    (window.LOUVRE_ARTWORKS || []).forEach((a) => { byId[a.id] = a; });
    const put = (id, x, z, ry, w) => { if (byId[id]) addPainting(byId[id], x, z, ry, w); };

    // Grande Galerie
    put('mona-lisa', -2.78, 3, Math.PI / 2, 2.2);
    put('wedding-cana', 2.78, -12, -Math.PI / 2, 3.4);
    put('raft-medusa', -2.78, -22, Math.PI / 2, 3.2);

    // Italian
    put('bella-simonetta', -17.78, -18.5, Math.PI / 2, 2.2);
    put('virgin-rocks', -17.78, -10, Math.PI / 2, 2.4);
    put('death-virgin', -10.5, -21.78, 0, 2.6);

    // French
    put('odalisque', -17.78, 10.5, Math.PI / 2, 2.3);
    put('consecration', -17.78, 19.5, Math.PI / 2, 3.4);
    put('liberty', -10.5, 23.78, Math.PI, 3.4);

    // Sculptures
    addSculpture(byId['venus-de-milo'], 8.4, -10.3, .45);
    addSculpture(byId['winged-victory'], 13.4, -1.6, -.5);
    addSculpture(byId['bust-roman'], 7.7, 1.4, .2);

    // Egypt
    addSculpture(byId['seated-scribe'], 8.2, 14, .3);
    addSculpture(byId['bastet'], 13.6, 18.6, -.6);
    addSculpture(byId['canopic-jars'], 8.4, 23.4, .1);

    // dramatic accents
    [[-2.4, 3, 2.65], [13.4, -1.6, 3]].forEach((a) => {
      const l = new T.SpotLight(0xffe0ad, 1.1, 12, .55, .55);
      l.position.set(a[0], 5.4, a[1]);
      l.target.position.set(a[0] + (a[0] < 0 ? 1 : -1), 2.2, a[1]);
      scene.add(l); scene.add(l.target);
    });
  }

  /* ============================================================
     Exterior courtyard + glass pyramid
     ============================================================ */
  function addPyramid() {
    const baseY = 0, size = 9, h = 8.5, cz = 45;
    const corners = [[-size / 2, -size / 2], [size / 2, -size / 2], [size / 2, size / 2], [-size / 2, size / 2]];
    const pos = [];
    corners.forEach((c, i) => {
      const n = corners[(i + 1) % 4];
      pos.push(c[0], baseY, cz + c[1], n[0], baseY, cz + n[1], 0, h, cz);
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const glass = new T.Mesh(geo, new T.MeshStandardMaterial({
      color: 0x9fc4d6, transparent: true, opacity: .26, roughness: .1, metalness: .2,
      side: T.DoubleSide, depthWrite: false
    }));
    scene.add(glass);
    // edges
    const lines = [];
    corners.forEach((c, i) => {
      const n = corners[(i + 1) % 4];
      lines.push(c[0], baseY, cz + c[1], 0, h, cz);
      lines.push(c[0], baseY, cz + c[1], n[0], baseY, cz + n[1]);
      const mid = [(c[0] + n[0]) / 2, (c[1] + n[1]) / 2];
      lines.push(mid[0], baseY, cz + mid[1], 0, h, cz);
      lines.push(0, baseY, cz, 0, h, cz);
    });
    const lg = new T.BufferGeometry();
    lg.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
    scene.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xd9c187, transparent: true, opacity: .75 })));

    // plaza & pools
    [[-9, 38], [9, 38]].forEach((p) => {
      const pool = new T.Mesh(new T.BoxGeometry(3.2, .12, 5), new T.MeshStandardMaterial({ color: 0x243a46, roughness: .2, metalness: .3, emissive: 0x0d1a22, emissiveIntensity: .5 }));
      pool.position.set(p[0], .06, p[1]); scene.add(pool);
    });
    const glow = new T.PointLight(0xffd8a0, 1.4, 22, 2);
    glow.position.set(0, 7, 45); scene.add(glow);
  }

  /* ============================================================
     Build scene
     ============================================================ */
  function build() {
    scene = new T.Scene();
    scene.background = new T.Color(0x111018);
    scene.fog = new T.FogExp2(0x14121a, 0.0055);

    const sky = new T.Mesh(new T.SphereGeometry(180, 24, 16), new T.MeshBasicMaterial({ map: skyTexture(), side: T.BackSide, depthWrite: false, fog: false }));
    scene.add(sky);

    scene.add(new T.AmbientLight(0xd9cdb8, 1.55));
    scene.add(new T.HemisphereLight(0xa4b2c8, 0x534434, .8));
    const sun = new T.DirectionalLight(0xffe3b8, .7);
    sun.position.set(12, 24, 18); scene.add(sun);

    buildMaterials();
    ROOMS.forEach(addRoom);

    // corridor walls with doorway gaps to the four side galleries + entrance
    addWallLine(-3, -30, -3, 30, [{ c: -14, w: 4.4 }, { c: 15, w: 4.4 }]);
    addWallLine(3, -30, 3, 30, [{ c: -5, w: 4.4 }, { c: 18, w: 4.4 }]);
    addWallLine(-3, -30, 3, -30, []);
    addWallLine(-3, 30, 3, 30, [{ c: 0, w: 4.4 }]);

    // Italian room
    addWallLine(-18, -22, -18, -6, []);
    addWallLine(-18, -22, -3, -22, []);
    addWallLine(-18, -6, -3, -6, []);
    // French room
    addWallLine(-18, 6, -18, 24, []);
    addWallLine(-18, 6, -3, 6, []);
    addWallLine(-18, 24, -3, 24, []);
    // Sculpture court
    addWallLine(18, -14, 18, 4, []);
    addWallLine(3, -14, 18, -14, []);
    addWallLine(3, 4, 18, 4, []);
    // Egyptian hall
    addWallLine(18, 10, 18, 26, []);
    addWallLine(3, 10, 18, 10, []);
    addWallLine(3, 26, 18, 26, []);

    // courtyard walls
    addWallLine(-14, 30, -14, 54, [], { decorate: false });
    addWallLine(14, 30, 14, 54, [], { decorate: false });
    addWallLine(-14, 54, 14, 54, [], { decorate: false });

    // columns
    for (let z = -26; z <= 26; z += 6.5) {
      if (Math.abs(z + 14) < 2.6 || Math.abs(z - 15) < 2.6) continue;
      addColumn(-2.45, z, 5.6);
      if (!(Math.abs(z + 5) < 2.6 || Math.abs(z - 18) < 2.6)) addColumn(2.45, z, 5.6);
    }
    [[-15, -19], [-6, -19], [-15, -9], [-6, -9]].forEach((p) => addColumn(p[0], p[1], 5.3));
    [[-15, 9], [-6, 9], [-15, 21], [-6, 21]].forEach((p) => addColumn(p[0], p[1], 5.3));

    [-18, 18].forEach((z) => {
      const fill = new T.PointLight(0xffdcae, 1.1, 22, 2);
      fill.position.set(0, 5.3, z);
      scene.add(fill);
    });

    placeArtworks();
    addPyramid();

    camera = new T.PerspectiveCamera(72, 1, .05, 400);
    camera.rotation.order = 'YXZ';
    camera.position.set(0, EYE, 27);
    yaw = 0; pitch = 0;
    applyRotation();

    renderer = new T.WebGLRenderer({ canvas: document.getElementById('scene-canvas'), antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    resize();
    window.addEventListener('resize', resize);
    clock = new T.Clock();
  }

  function applyRotation() { camera.rotation.set(pitch, yaw, 0); }
  function resize() {
    if (!renderer || !camera) return;
    const el = document.getElementById('viewport');
    const w = el.clientWidth || window.innerWidth;
    const h = el.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /* ============================================================
     Navigation
     ============================================================ */
  function zoneAt(x, z) {
    const z0 = LOUVRE_ZONES.find((q) => {
      const r = ROOMS.find((rr) => rr.id === q.id);
      return r && x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2;
    });
    return z0 || null;
  }

  function blocked(x, z) {
    return colliders.some((c) => x > c.minX - RADIUS && x < c.maxX + RADIUS && z > c.minZ - RADIUS && z < c.maxZ + RADIUS);
  }

  function move(dt) {
    if (!active) return;
    let turn = 0;
    if (keys['q'] || keys['arrowleft']) turn += 1;
    if (keys['e'] || keys['arrowright']) turn -= 1;
    if (turn) { yaw += turn * TURN * dt; applyRotation(); }

    let f = 0, s = 0;
    if (keys['w'] || keys['arrowup']) f += 1;
    if (keys['s'] || keys['arrowdown']) f -= 1;
    if (keys['d']) s += 1;
    if (keys['a']) s -= 1;
    if (!f && !s) return;

    const len = Math.hypot(f, s) || 1;
    const speed = (keys['shift'] ? RUN : SPEED) * dt;
    const dx = (-Math.sin(yaw) * f + Math.cos(yaw) * s) / len * speed;
    const dz = (-Math.cos(yaw) * f - Math.sin(yaw) * s) / len * speed;
    const p = camera.position;
    if (!blocked(p.x + dx, p.z)) p.x += dx;
    if (!blocked(p.x, p.z + dz)) p.z += dz;

    bobTime += dt * (keys['shift'] ? 13 : 9);
    p.y = EYE + Math.sin(bobTime) * .035;
  }

  function teleportTo(id) {
    const zone = window.LOUVRE_ZONES.find((z) => z.id === id);
    if (!zone) return;
    camera.position.set(zone.teleport.x, EYE, zone.teleport.z);
    yaw = zone.teleport.yaw; pitch = 0; applyRotation();
    announceZone(true);
  }

  function announceZone(force) {
    const z = zoneAt(camera.position.x, camera.position.z);
    if (z && (force || !currentZone || z.id !== currentZone.id)) {
      currentZone = z;
      if (cb.onZoneChange) cb.onZoneChange(z);
    } else if (!z && currentZone) {
      currentZone = null;
      if (cb.onZoneChange) cb.onZoneChange(null);
    }
  }

  function inspect() {
    if (!active || !camera) return;
    const dir = new T.Vector3();
    camera.getWorldDirection(dir);
    let best = null, bestScore = 0;
    for (const it of interactables) {
      const dist = camera.position.distanceTo(it.pos);
      if (dist > 6.2) continue;
      const to = it.pos.clone().sub(camera.position).normalize();
      const dot = to.dot(dir);
      if (dot < .62) continue;
      const score = dot * (1 - dist / 7);
      if (score > bestScore) { bestScore = score; best = it; }
    }
    if (best && (!hovered || hovered.art.id !== best.art.id)) {
      hovered = best;
      if (cb.onArtwork) cb.onArtwork(best.art);
    } else if (!best && hovered) {
      hovered = null;
      if (cb.onArtwork) cb.onArtwork(null);
    }
  }

  /* ============================================================
     Loop
     ============================================================ */
  function loop() {
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), .05);
    move(dt);
    inspect();
    lastZoneCheck += dt;
    if (lastZoneCheck > .25) { lastZoneCheck = 0; announceZone(false); }
    renderer.render(scene, camera);
  }

  /* ============================================================
     Input
     ============================================================ */
  function bindInput() {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!active) return;
      if (k >= '1' && k <= '5') {
        const z = window.LOUVRE_ZONES[parseInt(k, 10) - 1];
        if (z) teleportTo(z.id);
      }
    });
    window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
    window.addEventListener('blur', () => { keys = Object.create(null); });

    const canvas = document.getElementById('scene-canvas');
    canvas.addEventListener('click', () => {
      if (active && !pointerLocked) canvas.requestPointerLock && canvas.requestPointerLock();
    });
    document.addEventListener('pointerlockchange', () => {
      pointerLocked = document.pointerLockElement === canvas;
      const cross = document.getElementById('crosshair');
      if (cross) cross.style.opacity = pointerLocked ? '1' : '.5';
    });
    document.addEventListener('mousemove', (e) => {
      if (!pointerLocked || !active) return;
      yaw -= e.movementX * .0023;
      pitch -= e.movementY * .0023;
      pitch = Math.max(-1.2, Math.min(1.2, pitch));
      applyRotation();
    });
  }

  /* ============================================================
     Public API
     ============================================================ */
  window.LouvreMuseum = {
    init: function (options) {
      cb = options || {};
      build();
      bindInput();
      loop();
      if (cb.onReady) cb.onReady();
    },
    setActive: function (v) {
      active = !!v;
      if (!active && document.pointerLockElement) document.exitPointerLock && document.exitPointerLock();
    },
    teleportTo: teleportTo,
    recenter: function () {
      camera.position.set(0, EYE, 27); yaw = 0; pitch = 0; applyRotation(); announceZone(true);
    },
    getState: function () {
      if (!camera) return { x: 0, z: 27, yaw: 0, zone: null };
      return { x: camera.position.x, z: camera.position.z, yaw: yaw, zone: zoneAt(camera.position.x, camera.position.z) };
    },
    getMarkers: function () {
      return interactables.map(function (it) {
        return { id: it.art.id, zone: it.art.zone, type: it.art.type, x: it.pos.x, z: it.pos.z };
      });
    },
    rooms: ROOMS
  };
})();
