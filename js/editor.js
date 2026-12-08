/* ============================================================
   LE LOUVRE STUDIO — gallery editor UI
   ============================================================ */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const PLANS = () => window.LOUVRE_PLANS || {};
  let galleries = [];
  let current = null;
  let selectedRoom = 0;
  let opened = false;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function note(text, kind) {
    const el = $('studio-notice');
    el.textContent = text;
    el.className = 'studio-notice ' + (kind || '');
  }
  function planInfo(plan) { return PLANS()[plan] || PLANS().free; }
  function flatRooms(doc) {
    const out = [];
    (doc.floors || []).forEach((f, fi) => (f.rooms || []).forEach((r, ri) => out.push({ floor: fi + 1, index: out.length, room: r, ri: ri, fi: fi })));
    return out;
  }
  function countPhotos(doc) {
    return flatRooms(doc).reduce((n, x) => n + ((x.room.photos || []).length), 0);
  }

  async function load() {
    const data = await window.LouvreStudio.list();
    galleries = data.galleries || [];
    if (!current && galleries.length) current = galleries[0];
    if (current) {
      const fresh = galleries.find((g) => g.id === current.id);
      if (fresh) current = fresh;
      try {
        const full = await window.LouvreStudio.get(current.id);
        current = Object.assign({}, full.gallery, { plan: full.plan });
      } catch (e) { /* keep the summary */ }
    }
    render();
  }

  async function loadCurrent() {
    if (!current) return;
    const data = await window.LouvreStudio.get(current.id);
    current = Object.assign({}, data.gallery, { plan: data.plan });
    render();
  }

  function render() {
    renderList();
    if (!current) {
      $('studio-name').textContent = 'No gallery yet';
      $('studio-desc').textContent = 'Create a gallery to start customising your space.';
      $('studio-stats').innerHTML = '';
      $('studio-rooms').innerHTML = '<tr><td colspan="6">No rooms yet.</td></tr>';
      $('studio-detail').innerHTML = '';
      $('studio-publish-copy').textContent = 'Publish becomes available on a paid plan.';
      return;
    }
    const limits = planInfo(current.plan);
    $('studio-kicker').textContent = (current.plan || 'free').toUpperCase() + ' PLAN · ' + (current.status || 'active').toUpperCase();
    $('studio-name').textContent = current.name;
    $('studio-desc').textContent = current.starter && current.curatorNote
      ? current.curatorNote
      : 'Customise the walls, place your photos and share a read-only walkthrough.';
    const states = [
      ['Rooms', flatRooms(current).length, limits.rooms],
      ['Floors', (current.floors || []).length, limits.floors],
      ['Photos', countPhotos(current), limits.photos],
      ['Public link', current.published ? 1 : 0, 1]
    ];
    $('studio-stats').innerHTML = states.map(([label, used, max]) => {
      const tone = used > max ? 'bad' : used === max ? '' : 'ok';
      const text = used > max ? '● Over limit' : used === max ? '■ At plan max' : '✓ Within plan';
      return '<div class="studio-stat"><div class="lbl">' + label + '</div><div class="val">' + (label === 'Public link' ? (used ? 'On' : 'Off') : used + '<small> / ' + max + '</small>') + '</div><div class="st ' + tone + '">' + text + '</div></div>';
    }).join('');
    $('studio-room-head').textContent = flatRooms(current).length + ' of ' + limits.rooms + ' rooms · ' + (current.floors || []).length + ' of ' + limits.floors + ' floors';
    renderRooms();
    renderDetail();
    renderPublish();
  }

  function renderList() {
    $('studio-gallery-list').innerHTML = galleries.map((g) =>
      '<button class="g-item ' + (current && g.id === current.id ? 'sel' : '') + '" data-id="' + esc(g.id) + '">' +
      '<span class="nm">' + esc(g.name) + '</span>' +
      '<span class="meta">' + g.rooms + '/' + planInfo(g.plan).rooms + ' rooms · ' + g.photos + '/' + planInfo(g.plan).photos + ' photos</span>' +
      '<span class="tag ' + (g.status === 'past_due' ? 'neg' : '') + '">' + esc(String(g.plan).toUpperCase()) + ' · ' + esc(String(g.status).toUpperCase()) + '</span></button>'
    ).join('');
    $('studio-gallery-list').querySelectorAll('.g-item').forEach((b) => b.onclick = async () => {
      current = galleries.find((g) => g.id === b.dataset.id);
      selectedRoom = 0;
      await loadCurrent();
      note(current.name + ' selected.', '');
    });
  }

  function renderRooms() {
    const rows = flatRooms(current);
    $('studio-rooms').innerHTML = rows.map((x) => {
      const full = (x.room.photos || []).length >= 5;
      return '<tr data-i="' + x.index + '" class="' + (selectedRoom === x.index ? 'sel' : '') + '">' +
        '<td>' + String(x.floor).padStart(2, '0') + ' · ' + esc(x.room.name) + '</td><td>Floor ' + x.floor + '</td>' +
        '<td>' + esc(x.room.wall) + '</td><td>' + esc(x.room.decor) + '</td><td>' + (x.room.photos || []).length + '</td>' +
        '<td class="' + (full ? 'bad' : 'ok') + '">' + (full ? '● At limit' : '✓ Ready') + '</td></tr>';
    }).join('') || '<tr><td colspan="6">No rooms yet.</td></tr>';
    $('studio-rooms').querySelectorAll('tr[data-i]').forEach((tr) => tr.onclick = () => {
      selectedRoom = Number(tr.dataset.i);
      renderRooms(); renderDetail();
    });
  }

  function renderDetail() {
    const rows = flatRooms(current);
    const target = rows[selectedRoom] || rows[0];
    if (!target) { $('studio-detail-title').textContent = 'Room detail'; $('studio-detail').innerHTML = ''; return; }
    $('studio-detail-title').textContent = target.room.name;
    const palettes = (window.LOUVRE_PALETTES || []).map((p) =>
      '<span class="swatch ' + (target.room.wall === p.id ? 'on' : '') + '" data-wall="' + esc(p.id) + '" title="' + esc(p.name) + '" style="background:' + p.color + '"></span>').join('');
    const decors = (window.LOUVRE_DECOR_PRESETS || []).map((d) => '<option ' + (target.room.decor === d ? 'selected' : '') + '>' + esc(d) + '</option>').join('');
    const slots = Array.from({ length: 5 }, (_, i) => {
      const photo = (target.room.photos || [])[i];
      const label = photo ? (photo.title ? photo.title + (photo.artist ? ' — ' + photo.artist : '') : photo.assetId) : 'Empty slot';
      return '<button type="button" class="slot ' + (photo ? 'full' : '') + '" data-slot="' + i + '" title="' + esc(photo ? label + ' — click to remove' : 'Empty slot') + '">' + (photo ? (photo.starter ? '◇' : '▣') : '·') + '</button>';
    }).join('');
    const claim = current.starter
      ? '<button type="button" class="studio-claim" id="studio-claim">MAKE THIS GALLERY MINE — CLEAR CURATED WORKS</button>'
      : '';
    $('studio-detail').innerHTML = '<div class="studio-detail-body"><h4>' + esc(target.room.name) + '</h4>' +
      '<div class="studio-row"><span>Floor</span><strong>' + target.floor + '</strong></div>' +
      '<div class="studio-row"><span>Photos placed</span><strong>' + (target.room.photos || []).length + '</strong></div>' +
      '<div style="margin-top:10px;color:var(--muted)">Wall colour</div><div class="swatches">' + palettes + '</div>' +
      '<div style="margin-top:10px;color:var(--muted)">Wall decor</div><select id="studio-decor" class="select-mini">' + decors + '</select>' +
      '<div style="margin-top:10px;color:var(--muted)">Photo slots</div><div class="slots">' + slots + '</div>' + claim + '</div>';
    $('studio-detail').querySelectorAll('.swatch').forEach((el) => el.onclick = async () => {
      target.room.wall = el.dataset.wall;
      await persist('Wall colour changed.');
    });
    $('studio-decor').onchange = async (e) => { target.room.decor = e.target.value; await persist('Wall decor changed.'); };
    $('studio-detail').querySelectorAll('.slot.full').forEach((el) => { el.onclick = async () => {
      const i = Number(el.dataset.slot);
      const photo = (target.room.photos || [])[i];
      if (!photo) return;
      if (photo.assetId) {
        try { await window.LouvreStudio.deleteAsset(photo.assetId); await loadCurrent(); note('Photo removed.', 'good'); }
        catch (err) { note(err.message || 'Could not remove the photo.', 'err'); }
      } else {
        target.room.photos.splice(i, 1);
        await persist('Curated work removed.');
      }
    }; });
    const claimBtn = $('studio-claim');
    if (claimBtn) claimBtn.onclick = async () => {
      for (const floor of current.floors || []) {
        for (const room of floor.rooms || []) room.photos = (room.photos || []).filter((p) => !p.starter);
      }
      current.starter = false;
      await persist('Your gallery is yours now — curated labels cleared.');
    };
  }

  function renderPublish() {
    $('studio-share-consent').checked = !!current.published;
    $('studio-publish-copy').textContent = current.published
      ? 'Published. Visitors can walk this gallery read-only through its link.'
      : current.status === 'past_due'
        ? 'Links disabled while this gallery is past due.'
        : current.plan === 'free'
          ? 'Private. Publishing requires a paid plan for this gallery.'
          : 'Private. Publishing makes a read-only link available.';
    $('studio-link').textContent = current.published && current.slug ? '/g/' + current.slug : 'No public link';
    $('studio-publish-btn').textContent = current.published ? 'Unpublish gallery' : 'Publish gallery';
  }

  async function persist(message) {
    try {
      const res = await window.LouvreStudio.save(current.id, current, current.updatedAt);
      current = Object.assign({}, res.gallery, { plan: res.plan });
      render();
      note(message || 'Saved.', 'good');
    } catch (err) { note(err.message || 'Could not save.', 'err'); await loadCurrent(); }
  }

  function bind() {
    $('studio-btn').onclick = () => open();
    $('studio-back').onclick = () => close();
    $('studio-open').onclick = () => {
      if (!current) return note('Create a gallery first.', 'err');
      close();
      window.LouvreGalleryViewer.open(current, false, 'scene-canvas');
      note('Opened in 3D.', 'good');
    };
    $('studio-new-free').onclick = () => create('free');
    $('studio-new-creator').onclick = () => create('creator');
    $('studio-new-studio').onclick = () => create('studio');
    $('studio-add-room').onclick = () => addRoom();
    $('studio-add-floor').onclick = () => addFloor();
    $('studio-upload').onclick = () => upload();
    $('studio-publish-btn').onclick = () => publish();
    $('studio-billing').onclick = async () => {
      try {
        const res = await window.LouvreStudio.portal(window.location.origin);
        window.location.href = res.url;
      } catch (err) { note(err.message, 'err'); }
    };
    $('studio-export').onclick = async () => {
      try {
        const data = await window.LouvreStudio.exportData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'louvre-studio-export.json'; a.click();
        URL.revokeObjectURL(a.href);
        note('Your data export is ready.', 'good');
      } catch (err) { note(err.message, 'err'); }
    };
    $('studio-erase').onclick = async () => {
      if (!window.confirm('Permanently erase your account, galleries and photos? This cannot be undone.')) return;
      try { await window.LouvreStudio.erase(); window.location.reload(); }
      catch (err) { note(err.message, 'err'); }
    };
    $('studio-consent').onclick = async () => {
      const purposes = ['marketing', 'sharing'];
      const purpose = window.prompt('Withdraw which optional consent? (marketing / sharing / cancel)', 'marketing');
      if (!purpose || purpose === 'cancel' || !purposes.includes(purpose)) return;
      try { await window.LouvreStudio.withdraw(purpose); note(purpose + ' consent withdrawn.', 'good'); }
      catch (err) { note(err.message, 'err'); }
    };
    $('studio-share-consent').onchange = () => note($('studio-share-consent').checked ? 'Sharing consent recorded on publish.' : 'Sharing consent not given.');
  }

  async function create(plan) {
    try {
      const name = window.prompt('Name your gallery', 'My Gallery') || 'My Gallery';
      const res = await window.LouvreStudio.create(plan, name);
      current = Object.assign({}, res.gallery, { plan: plan });
      selectedRoom = 0;
      await load();
      if (res.checkoutUrl) {
        note('Checkout opened. Your gallery activates after payment.', 'good');
        window.location.href = res.checkoutUrl;
      } else note('Gallery created.', 'good');
    } catch (err) { note(err.message, 'err'); }
  }

  async function addRoom() {
    const limits = planInfo(current.plan);
    const rows = flatRooms(current);
    if (rows.length >= limits.rooms) return note('Room limit reached: ' + current.plan + ' allows ' + limits.rooms + '. Upgrade this gallery to Studio for 8 rooms.', 'err');
    const last = (current.floors || [])[current.floors.length - 1];
    last.rooms.push({ id: 'room_' + Date.now(), name: 'Room ' + String(rows.length + 1).padStart(2, '0'), wall: 'Linen', decor: 'None', photos: [] });
    await persist('Room added.');
  }

  async function addFloor() {
    const limits = planInfo(current.plan);
    if ((current.floors || []).length >= limits.floors) return note('Floor limit reached: ' + current.plan + ' allows ' + limits.floors + ' floor(s).', 'err');
    const index = current.floors.length + 1;
    current.floors.push({ id: 'flr_' + Date.now(), index: index, name: 'Floor ' + index, rooms: [] });
    await persist('Floor added.');
  }

  async function upload() {
    const file = $('studio-file').files && $('studio-file').files[0];
    if (!file) return note('Choose an image first.', 'err');
    try {
      await window.LouvreStudio.upload(current.id, file);
      await loadCurrent();
      note('Photo added to the least-filled room.', 'good');
    } catch (err) { note(err.message, 'err'); }
  }

  async function publish() {
    if (!current) return note('Create a gallery first.', 'err');
    if (current.published) {
      try { await window.LouvreStudio.publish(current.id, false); await load(); note('Gallery unpublished. The old link is revoked.', 'err'); }
      catch (err) { note(err.message, 'err'); }
      return;
    }
    if (!$('studio-share-consent').checked) return note('Public sharing consent is required before publishing.', 'err');
    try {
      const res = await window.LouvreStudio.publish(current.id, true);
      await load();
      note('Your gallery is live at /g/' + res.slug, 'good');
    } catch (err) { note(err.message, 'err'); }
  }

  async function open() {
    if (!opened) { opened = true; bind(); }
    $('start-overlay').classList.add('done');
    $('viewport').classList.add('hidden');
    $('guide-panel').classList.remove('open');
    $('help-panel').classList.remove('open');
    $('studio-view').classList.remove('hidden');
    try { await load(); } catch (err) { note(err.message, 'err'); }
  }

  function close() {
    $('studio-view').classList.add('hidden');
    $('viewport').classList.remove('hidden');
    $('studio-btn').classList.remove('active');
  }

  document.addEventListener('DOMContentLoaded', () => { bind(); });
  window.LouvreEditor = { open: open, close: close, load: load };
})();
