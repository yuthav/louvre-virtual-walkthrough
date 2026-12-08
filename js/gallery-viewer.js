/* ============================================================
   LE LOUVRE STUDIO — read/write 3D viewer for gallery documents
   ============================================================ */
(function () {
  'use strict';
  const T = window.THREE;
  let renderer, scene, camera, raf = null;
  let keys = {};
  let yaw = 0, pitch = 0;
  let doc = null;
  let readOnly = false;
  let hostId = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  const WALL = new T.MeshStandardMaterial({ color: 0xF1EEE4, roughness: .95 });
  const FLOOR = new T.MeshStandardMaterial({ color: 0x2B3E68, roughness: .8 });
  const TRIM = new T.MeshStandardMaterial({ color: 0xC8102E, roughness: .4, metalness: .5 });
  const PED = new T.MeshStandardMaterial({ color: 0x16264D, roughness: .7 });

  function addBox(w, h, d, mat, x, y, z, parent) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    (parent || scene).add(m);
    return m;
  }

  /* Curated starter works have no uploaded asset — draw a museum label locally. */
  function starterTexture(photo) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 384;
    const c = canvas.getContext('2d');
    const grad = c.createLinearGradient(0, 0, 512, 384);
    grad.addColorStop(0, '#0B1B39');
    grad.addColorStop(1, '#1E335E');
    c.fillStyle = grad; c.fillRect(0, 0, 512, 384);
    c.strokeStyle = '#F7F4EC'; c.lineWidth = 3; c.strokeRect(18, 18, 476, 348);
    c.fillStyle = '#C8102E'; c.fillRect(32, 32, 64, 4);
    c.fillStyle = '#B9C4D8';
    c.font = '600 15px Georgia, serif';
    c.fillText('THE PRIVATE COLLECTION', 32, 62);
    c.fillStyle = '#D8B15A';
    c.font = '600 13px Arial, sans-serif';
    c.fillText('CURATED · ' + String(photo.country || 'COLLECTION'), 32, 90);
    c.fillStyle = '#F7F4EC';
    c.font = 'italic 30px Georgia, serif';
    const words = String(photo.title || 'Untitled').split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (c.measureText(test).width > 420 && line) { lines.push(line); line = w; }
      else line = test;
    }
    if (line) lines.push(line);
    lines.slice(0, 4).forEach((l, i) => c.fillText(l, 32, 130 + i * 44));
    c.fillStyle = '#D8B15A';
    c.font = '18px Georgia, serif';
    c.fillText(String(photo.artist || ''), 32, 332);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  function build() {
    scene = new T.Scene();
    scene.background = new T.Color(0x0e0d12);
    scene.fog = new T.FogExp2(0x121018, .012);
    scene.add(new T.AmbientLight(0xd9cdb8, 1.5));
    scene.add(new T.HemisphereLight(0xa4b2c8, 0x534434, .8));
    const sun = new T.DirectionalLight(0xffe3b8, .7);
    sun.position.set(10, 20, 12); scene.add(sun);

    const palettes = window.LOUVRE_PALETTES || [];
    const slots = window.LOUVRE_SLOT_COORDS || [];
    (doc.floors || []).forEach((floor, fi) => {
      const baseY = fi * 4.2;
      const rooms = floor.rooms || [];
      const cols = Math.min(4, Math.max(1, rooms.length));
      rooms.forEach((room, ri) => {
        const cx = (ri % cols) * 6 - (cols - 1) * 3;
        const cz = Math.floor(ri / cols) * 9;
        addBox(5.6, .16, 7.6, FLOOR, cx, baseY, cz);
        const backWall = addBox(5.6, 3.4, .16, WALL, cx, baseY + 1.7, cz - 3.7);
        addBox(.16, 3.4, 7.6, WALL, cx - 2.8, baseY + 1.7, cz);
        addBox(.16, 3.4, 7.6, WALL, cx + 2.8, baseY + 1.7, cz);
        addBox(5.6, .14, .2, TRIM, cx, baseY + 3.4, cz - 3.7);
        const palette = palettes.find((p) => p.id === room.wall);
        if (palette) backWall.material = new T.MeshStandardMaterial({ color: palette.color, roughness: .95 });
        (room.photos || []).forEach((photo, pi) => {
          const slot = slots[pi % slots.length] || { x: 0, y: 2.4 };
          addBox(1.1, .9, .18, PED, cx + slot.x, baseY + .45, cz - 3.1);
          const plane = new T.Mesh(new T.PlaneGeometry(1.4, 1), new T.MeshBasicMaterial({ color: 0x8a7f6e }));
          plane.position.set(cx + slot.x, baseY + slot.y, cz - 3.55);
          scene.add(plane);
          if (photo.starter) {
            plane.material.map = starterTexture(photo);
            plane.material.needsUpdate = true;
          } else {
            new T.TextureLoader().load('/api/assets/' + encodeURIComponent(photo.assetId), (tex) => {
              tex.colorSpace = T.SRGBColorSpace;
              plane.material.map = tex; plane.material.needsUpdate = true;
            });
          }
        });
      });
      const light = new T.PointLight(0xffd9a0, 1.2, 18, 2);
      light.position.set(0, baseY + 3, 0); scene.add(light);
    });

    camera = new T.PerspectiveCamera(72, 1, .05, 300);
    camera.rotation.order = 'YXZ';
    camera.position.set(0, 1.7, 5);
    applyRotation();
  }

  function applyRotation() { camera.rotation.set(pitch, yaw, 0); }
  function resize() {
    if (!renderer) return;
    const el = document.getElementById(hostId);
    const w = el.clientWidth || window.innerWidth, h = el.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    const dir = new T.Vector3(); camera.getWorldDirection(dir);
    let f = 0, s = 0;
    if (keys.w) f += 1; if (keys.s) f -= 1; if (keys.d) s += 1; if (keys.a) s -= 1;
    if (keys.q) yaw += .03; if (keys.e) yaw -= .03;
    if (keys.r) camera.position.y += .08; if (keys.f) camera.position.y -= .08;
    if (f || s) {
      const speed = keys.shift ? .32 : .16;
      camera.position.x += (-Math.sin(yaw) * f + Math.cos(yaw) * s) * speed;
      camera.position.z += (-Math.cos(yaw) * f - Math.sin(yaw) * s) * speed;
      applyRotation();
    }
    renderer.render(scene, camera);
  }

  function bind() {
    const canvas = document.getElementById(hostId);
    window.addEventListener('keydown', (e) => {
      if (canvas.offsetParent === null) return;
      keys[e.key.toLowerCase()] = true;
      if (['arrowup', 'arrowdown', ' '].includes(e.key.toLowerCase())) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
    let dragging = false, lx = 0, ly = 0;
    canvas.addEventListener('mousedown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; });
    window.addEventListener('mouseup', () => { dragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (!dragging || canvas.offsetParent === null) return;
      yaw -= (e.clientX - lx) * .004; pitch -= (e.clientY - ly) * .004;
      pitch = Math.max(-1.1, Math.min(1.1, pitch));
      lx = e.clientX; ly = e.clientY; applyRotation();
    });
    window.addEventListener('resize', resize);
  }

  function open(documentDoc, isReadOnly, canvasId) {
    doc = documentDoc; readOnly = !!isReadOnly; hostId = canvasId || 'scene-canvas';
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    const canvas = document.getElementById(hostId);
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    build(); resize(); bind(); loop();
    if (doc.starter && doc.curatorNote && window.LouvreUI && window.LouvreUI.toast) {
      window.LouvreUI.toast('<b>' + esc(doc.name) + '</b> — ' + esc(doc.curatorNote));
    }
  }
})();
