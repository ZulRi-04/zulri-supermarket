/* ZulRi Supermarket — Mismo estilo que Admin */
(function() {
  'use strict';
  const $ = id => document.getElementById(id);
  let DATA = null;
  let cart = JSON.parse(localStorage.getItem('zulri_cart') || '{}');
  let dQty = 1, dId = null, lastFocus = null, undoCart = null;
  let currentPhotos = [];
  let currentPhotoIndex = 0;

  const MUNICIPIOS = [
    'Artemisa', 'Alquízar', 'Bauta', 'Caimito', 'Candelaria',
    'Guanajay', 'Güira de Melena', 'Mariel', 'San Antonio de los Baños',
    'San Cristóbal', 'Bahía Honda'
  ];

  const savedDark = localStorage.getItem('zulri_dark_mode') === 'true';
  if (savedDark) applyDark(true);
  const darkToggle = $('dark-toggle');
  if (darkToggle) darkToggle.checked = savedDark;
  if (darkToggle) darkToggle.addEventListener('change', () => {
    const isDark = darkToggle.checked;
    localStorage.setItem('zulri_dark_mode', isDark ? 'true' : 'false');
    applyDark(isDark);
  });

  function applyDark(isDark) {
    const root = document.documentElement;
    if (isDark) {
      root.style.setProperty('--bg', '#0a0e1a');
      root.style.setProperty('--bg-soft', '#0f1525');
      root.style.setProperty('--bg-card', '#141c2e');
      root.style.setProperty('--bg-elevated', '#1a2440');
      root.style.setProperty('--header-bg', 'rgba(15,21,37,.85)');
      root.style.setProperty('--text', '#f1f5f9');
      root.style.setProperty('--text-soft', '#cbd5e1');
      root.style.setProperty('--text-muted', '#94a3b8');
      root.style.setProperty('--border', 'rgba(148,163,184,.12)');
      root.style.setProperty('--border-strong', 'rgba(148,163,184,.22)');
    } else {
      root.style.setProperty('--bg', '#e8e8ed');
      root.style.setProperty('--bg-soft', '#f5f5f7');
      root.style.setProperty('--bg-card', '#f5f5f7');
      root.style.setProperty('--bg-elevated', '#e8e8ed');
      root.style.setProperty('--header-bg', 'rgba(245,245,247,.85)');
      root.style.setProperty('--text', '#1d1d1f');
      root.style.setProperty('--text-soft', '#6e6e73');
      root.style.setProperty('--text-muted', '#86868b');
      root.style.setProperty('--border', 'rgba(0,0,0,.08)');
      root.style.setProperty('--border-strong', 'rgba(0,0,0,.15)');
    }
  }

  async function loadCatalog() {
    try {
      const response = await fetch('data/products.json?t=' + Date.now());
      if (!response.ok) throw new Error('HTTP ' + response.status);
      DATA = await response.json();
      renderStore();
      renderCategorias();
      renderBadge();
    } catch (error) { console.error('Error cargando catálogo:', error); }
  }

  function renderStore() {
    const t = DATA.tienda || {};
    const wa = t.whatsapp || '';
    if (wa) {
      const msg = 'Hola ' + t.nombre + ' 👋 Vengo de su catálogo web y quiero hacer un pedido.';
      const link = 'https://wa.me/' + wa + '?text=' + encodeURIComponent(msg);
      const hwa = $('h-wa'); if (hwa) { hwa.href = link; hwa.hidden = false; }
      const fwa = $('f-wa'); if (fwa) { fwa.href = link; fwa.hidden = false; }
    }
    const ubic = $('f-ubic'); if (ubic) ubic.textContent = t.ubicacion || '';
    const horario = $('f-horario'); if (horario) horario.textContent = t.horario || '';
  }

  function getPhotos(p) {
    if (Array.isArray(p.fotos) && p.fotos.length) return p.fotos;
    if (typeof p.foto === 'string' && p.foto) return [p.foto];
    return [];
  }

  function renderCategorias() {
    const container = $('categorias-container');
    if (!container) return;
    const cats = [...new Set(DATA.productos.map(p => p.categoria).filter(Boolean))].sort();
    container.innerHTML = cats.map(cat => {
      const productos = DATA.productos.filter(p => p.categoria === cat);
      return '<section class="categoria-section"><div class="categoria-header"><h2 class="categoria-titulo">' + cat + '</h2><p class="categoria-subtitulo">' + productos.length + ' producto' + (productos.length !== 1 ? 's' : '') + '</p></div><div class="categoria-scroll">' + productos.map(p => {
        const photos = getPhotos(p);
        const firstPhoto = photos[0] || '';
        const a = p.precio_anterior && p.precio_anterior > p.precio ? Math.round((1 - p.precio / p.precio_anterior) * 100) : 0;
        const badge = !p.disponible ? '<span class="product-badge agotado">AGOTADO</span>' : a > 0 ? '<span class="product-badge offer">−' + a + '%</span>' : '';
        return '<article class="product-card ' + (p.disponible ? '' : 'agotada') + '" data-id="' + p.id + '"><div class="product-image">' + (firstPhoto ? '<img src="' + firstPhoto + '" alt="' + p.nombre + '">' : '<svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg>') + badge + '</div><div class="product-info"><div class="product-cat">' + p.categoria + '</div><h3 class="product-name">' + p.nombre + '</h3><p class="product-desc">' + (p.descripcion || '') + '</p><div class="product-price">' + p.precio + ' USD' + (a > 0 ? '<span class="antes">' + p.precio_anterior + ' USD</span>' : '') + '</div><div class="product-actions"><button class="btn oro" data-add="' + p.id + '" ' + (p.disponible ? '' : 'disabled') + '>' + (p.disponible ? 'Añadir 🛒' : 'Agotado') + '</button><button class="icon-btn" data-info="' + p.id + '">👁</button></div></div></article>';
      }).join('') + '</div></section>';
    }).join('');
    attachCardEvents();
  }

  function attachCardEvents() {
    document.querySelectorAll('[data-add]').forEach(btn => { btn.addEventListener('click', e => { e.stopPropagation(); addToCart(btn.dataset.add, 1, btn); }); });
    document.querySelectorAll('[data-info]').forEach(btn => { btn.addEventListener('click', e => { e.stopPropagation(); openDetail(btn.dataset.info); }); });
    document.querySelectorAll('.product-card').forEach(card => { card.addEventListener('click', () => openDetail(card.dataset.id)); });
  }

  function addToCart(id, qty, src) {
    const p = DATA.productos.find(x => x.id === id);
    if (!p) return;
    if (!p.disponible) return toast('Ese producto está agotado');
    cart[id] = Math.min(99, (cart[id] || 0) + (qty || 1));
    localStorage.setItem('zulri_cart', JSON.stringify(cart));
    renderBadge();
    fly(src);
    toast('Añadido: ' + p.nombre, {label: 'Ver carrito', fn: openCart});
  }

  function setQty(id, q) {
    if (q <= 0) return removeLine(id);
    cart[id] = Math.min(99, q);
    localStorage.setItem('zulri_cart', JSON.stringify(cart));
    renderBadge();
    renderCart();
  }

  function removeLine(id) {
    const p = DATA.productos.find(x => x.id === id);
    undoCart = {items: {[id]: cart[id]}};
    delete cart[id];
    localStorage.setItem('zulri_cart', JSON.stringify(cart));
    renderBadge();
    renderCart();
    toast('Quitado: ' + (p ? p.nombre : 'producto'), {label: 'Deshacer', fn: () => { Object.assign(cart, undoCart.items); localStorage.setItem('zulri_cart', JSON.stringify(cart)); renderBadge(); renderCart(); }});
  }

  function clearCart() {
    if (!units()) return;
    undoCart = {items: {...cart}};
    cart = {};
    localStorage.setItem('zulri_cart', JSON.stringify(cart));
    renderBadge();
    renderCart();
    toast('Carrito vaciado', {label: 'Deshacer', fn: () => { cart = {...undoCart.items}; localStorage.setItem('zulri_cart', JSON.stringify(cart)); renderBadge(); renderCart(); }});
  }

  function units() { return Object.values(cart).reduce((a, b) => a + b, 0); }
  function total() { return Object.entries(cart).reduce((a, [id, q]) => { const p = DATA.productos.find(x => x.id === id); return a + (p ? p.precio * q : 0); }, 0); }

  function renderBadge() {
    const n = units();
    const b = $('cart-count');
    if (b) { b.textContent = n; b.hidden = n === 0; }
  }

  function fly(src) {
    if (!src || !src.animate) return;
    const a = src.getBoundingClientRect();
    const b = $('cart-btn').getBoundingClientRect();
    const d = document.createElement('i');
    d.style.cssText = 'position:fixed;z-index:105;width:14px;height:14px;border-radius:50%;background:var(--accent);box-shadow:0 0 20px rgba(0,113,227,.8);pointer-events:none;left:' + (a.left + a.width/2) + 'px;top:' + (a.top + a.height/2) + 'px';
    document.body.appendChild(d);
    d.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+(b.left+b.width/2-a.left-a.width/2)+'px,'+(b.top+b.height/2-a.top-a.height/2)+'px) scale(.4)',opacity:.6}],{duration:550,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish = () => d.remove();
  }

  function openPhotoModal(photos, index) {
    currentPhotos = photos;
    currentPhotoIndex = index;
    updatePhotoModal();
    $('photo-modal').hidden = false;
    document.body.classList.add('lock');
  }

  function closePhotoModal() {
    $('photo-modal').hidden = true;
    document.body.classList.remove('lock');
    currentPhotos = [];
    currentPhotoIndex = 0;
  }

  function updatePhotoModal() {
    if (!currentPhotos.length) return;
    $('photo-modal-img').src = currentPhotos[currentPhotoIndex];
    $('photo-counter').textContent = (currentPhotoIndex + 1) + ' / ' + currentPhotos.length;
    $('photo-prev').style.display = currentPhotoIndex > 0 ? '' : 'none';
    $('photo-next').style.display = currentPhotoIndex < currentPhotos.length - 1 ? '' : 'none';
  }

  function photoPrev() { if (currentPhotoIndex > 0) { currentPhotoIndex--; updatePhotoModal(); } }
  function photoNext() { if (currentPhotoIndex < currentPhotos.length - 1) { currentPhotoIndex++; updatePhotoModal(); } }

  $('photo-modal-close').addEventListener('click', closePhotoModal);
  $('photo-modal-overlay').addEventListener('click', closePhotoModal);
  $('photo-prev').addEventListener('click', photoPrev);
  $('photo-next').addEventListener('click', photoNext);

  function openDrawer(el) {
    lastFocus = document.activeElement;
    $('detail').hidden = true;
    $('cart').hidden = true;
    $('scrim').hidden = false;
    el.hidden = false;
    document.body.classList.add('lock');
  }

  function closeDrawers() {
    $('detail').hidden = true;
    $('cart').hidden = true;
    $('scrim').hidden = true;
    document.body.classList.remove('lock');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function openCart() { renderCart(); openDrawer($('cart')); }

  function openDetail(id) {
    const p = DATA.productos.find(x => x.id === id);
    if (!p) return;
    dId = id; dQty = 1;
    const a = p.precio_anterior && p.precio_anterior > p.precio ? Math.round((1 - p.precio / p.precio_anterior) * 100) : 0;
    const photos = getPhotos(p);
    const body = $('d-body');
    if (!body) return;
    let html = '';
    if (photos.length) {
      html += '<div class="detail-carousel" id="detail-carousel">';
      photos.forEach((url, i) => { html += '<img src="' + url + '" alt="' + p.nombre + '" data-photo-idx="' + i + '">'; });
      html += '</div>';
      if (photos.length > 1) {
        html += '<div class="detail-dots" id="detail-dots">';
        photos.forEach((_, i) => { html += '<span class="' + (i === 0 ? 'active' : '') + '"></span>'; });
        html += '</div>';
      }
    } else {
      html += '<div style="aspect-ratio:16/10;background:var(--bg-elevated);border-radius:16px;display:flex;align-items:center;justify-content:center;margin-bottom:18px"><svg viewBox="0 0 64 64" style="width:50%;height:50%;opacity:.3"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg></div>';
    }
    html += '<span class="d-cat">' + (p.categoria || '') + '</span><h3 class="d-name">' + p.nombre + '</h3><p class="d-desc">' + (p.descripcion || '') + '</p><div class="d-price">' + p.precio + ' USD' + (a > 0 ? '<span class="antes">' + p.precio_anterior + ' USD</span>' : '') + '</div><div><span class="pill ' + (p.disponible ? 'ok' : 'off') + '"><i></i>' + (p.disponible ? 'Disponible' : 'Agotado') + '</span></div><div class="d-acts"><div class="qty"><button class="qty-btn" data-dq="-1">−</button><span class="qty-val" id="d-qty">1</span><button class="qty-btn" data-dq="1">+</button></div><button class="btn oro" id="d-add" ' + (p.disponible ? '' : 'disabled') + '>' + (p.disponible ? 'Añadir al carrito 🛒' : 'No disponible') + '</button></div>';
    body.innerHTML = html;

    body.querySelectorAll('.detail-carousel img').forEach(img => {
      img.addEventListener('click', () => { openPhotoModal(photos, parseInt(img.dataset.photoIdx)); });
    });

    const qtyBtns = body.querySelectorAll('[data-dq]');
    qtyBtns.forEach(btn => btn.addEventListener('click', () => { dQty = Math.min(99, Math.max(1, dQty + parseInt(btn.dataset.dq))); $('d-qty').textContent = dQty; }));
    const addBtn = $('d-add');
    if (addBtn) addBtn.addEventListener('click', () => { addToCart(dId, dQty, addBtn); closeDrawers(); });

    const carousel = $('detail-carousel');
    const dots = $('detail-dots');
    if (carousel && dots && photos.length > 1) {
      carousel.addEventListener('scroll', () => {
        const idx = Math.round(carousel.scrollLeft / carousel.offsetWidth);
        const dotEls = dots.querySelectorAll('span');
        dotEls.forEach((d, i) => { d.classList.toggle('active', i === idx); });
      });
    }

    openDrawer($('detail'));
  }

  function renderCart() {
    const body = $('cart-body');
    const foot = $('cart-foot');
    if (!body || !foot) return;
    const ids = Object.keys(cart);
    if (!ids.length) {
      body.innerHTML = '<div class="cart-empty"><span class="big">🛒</span><p>Tu carrito está vacío.<br>Añade productos del catálogo.</p><button class="btn oro" data-close>Ver productos</button></div>';
      foot.innerHTML = '';
      return;
    }
    body.innerHTML = ids.map(id => {
      const p = DATA.productos.find(x => x.id === id);
      if (!p) return '';
      const q = cart[id];
      const photos = getPhotos(p);
      const firstPhoto = photos[0] || '';
      return '<div class="cart-line"><div class="cl-thumb">' + (firstPhoto ? '<img src="' + firstPhoto + '">' : '<div style="width:100%;height:100%;background:var(--bg-elevated);display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 64 64" style="width:56%;height:56%;opacity:.3"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg></div>') + '</div><div class="cl-info"><span class="cl-name">' + p.nombre + '</span><span class="cl-price">' + p.precio + ' USD c/u</span><div class="qty"><button class="qty-btn" data-cq="-1" data-id="' + id + '">−</button><span class="qty-val">' + q + '</span><button class="qty-btn" data-cq="1" data-id="' + id + '">+</button></div></div><span class="cl-total">' + (p.precio * q) + ' USD</span><button class="cl-rm" data-crm="' + id + '">🗑</button></div>';
    }).join('');
    const t = Number(DATA.tienda.tasa_cup) || 0;
    foot.innerHTML = '<div class="tot-row"><span class="muted">' + units() + ' artículo' + (units() === 1 ? '' : 's') + '</span><span class="tot">' + total() + ' USD</span></div>' + (t > 0 ? '<div class="tot-row"><span class="muted">Aprox. en CUP</span><span class="muted">≈ ' + Math.round(total() * t) + ' CUP</span></div>' : '') + '<button class="btn oro grande" id="go-check">Finalizar pedido →</button><div class="foot-links"><button class="btn ghost" id="clear-cart">Vaciar</button><button class="btn ghost" data-close>Seguir comprando</button></div>';
    body.querySelectorAll('[data-cq]').forEach(btn => btn.addEventListener('click', () => { const id = btn.dataset.id; setQty(id, (cart[id] || 0) + parseInt(btn.dataset.cq)); }));
    body.querySelectorAll('[data-crm]').forEach(btn => btn.addEventListener('click', () => removeLine(btn.dataset.crm)));
    $('go-check')?.addEventListener('click', () => { renderCheckout(body, foot); });
    $('clear-cart')?.addEventListener('click', clearCart);
  }

  function renderCheckout(body, foot) {
    const c = JSON.parse(localStorage.getItem('zulri_checkout') || '{}');
    const muniOptions = '<option value="">Selecciona un municipio...</option>' + MUNICIPIOS.map(m => '<option value="' + m + '"' + (c.muni === m ? ' selected' : '') + '>' + m + '</option>').join('');

    body.innerHTML = '<h3 style="color:var(--accent);margin-bottom:20px">Datos del pedido</h3>' +
      '<label class="field">Nombre y apellidos *<input id="ck-nombre" value="' + (c.nombre || '') + '" autocomplete="name" placeholder="Tu nombre completo"></label>' +
      '<label class="field">Número de carnet de identidad *<input id="ck-carnet" value="' + (c.carnet || '') + '" inputmode="numeric" placeholder="11 dígitos" maxlength="11"></label>' +
      '<div class="radios"><label class="radio"><input type="radio" name="ck-entrega" value="domicilio" checked> 🚚 Domicilio</label><label class="radio"><input type="radio" name="ck-entrega" value="recogida"> 🏬 Recogida</label></div>' +
      '<div id="ck-addr">' +
        '<label class="field">Municipio *<select id="ck-muni">' + muniOptions + '</select></label>' +
        '<label class="field">Dirección / referencia *<input id="ck-dir" value="' + (c.dir || '') + '" placeholder="Calle, número, entre calles, reparto…"></label>' +
      '</div>' +
      '<label class="field">Nota (opcional)<textarea id="ck-nota" rows="2" placeholder="Horario preferido, dudas…"></textarea></label>' +
      '<p class="muted" style="font-size:.85rem">El pago se coordina contigo por WhatsApp.</p>';

    const t = Number(DATA.tienda.tasa_cup) || 0;
    foot.innerHTML = '<div class="tot-row"><span class="muted">Total</span><span class="tot">' + total() + ' USD</span></div>' + (t > 0 ? '<div class="tot-row"><span class="muted">Aprox. en CUP</span><span class="muted">≈ ' + Math.round(total() * t) + ' CUP</span></div>' : '') + '<button class="btn oro grande" id="ck-send">💬 Enviar pedido por WhatsApp</button><div class="foot-links"><button class="btn ghost" id="ck-back">← Volver</button><button class="btn ghost" id="ck-copy">Copiar mensaje</button></div>';

    $('ck-send')?.addEventListener('click', sendOrder);
    $('ck-back')?.addEventListener('click', () => renderCart());
    $('ck-copy')?.addEventListener('click', copyMsg);

    document.querySelectorAll('input[name="ck-entrega"]').forEach(r => r.addEventListener('change', e => {
      const addr = $('ck-addr');
      if (addr) addr.style.display = e.target.value === 'domicilio' ? '' : 'none';
    }));
  }

  function buildMsg() {
    const t = DATA.tienda || {};
    const nombre = ($('ck-nombre')?.value || '').trim();
    const carnet = ($('ck-carnet')?.value || '').trim();
    const entrega = document.querySelector('input[name="ck-entrega"]:checked')?.value || 'domicilio';
    const muni = ($('ck-muni')?.value || '').trim();
    const dir = ($('ck-dir')?.value || '').trim();
    const nota = ($('ck-nota')?.value || '').trim();
    const lines = Object.entries(cart).map(([id, q], i) => { const p = DATA.productos.find(x => x.id === id); return (i + 1) + ') ' + p.nombre + ' ×' + q + ' — ' + p.precio + ' USD c/u = ' + (p.precio * q) + ' USD'; });
    const tasa = Number(t.tasa_cup) || 0;
    let msg = '🛒 *PEDIDO — ' + t.nombre + '*\n━━━━━━━━━━━━\n' + lines.join('\n') + '\n━━━━━━━━━━━━\n*Total: ' + total() + ' USD*';
    if (tasa > 0) msg += ' (≈ ' + Math.round(total() * tasa) + ' CUP)';
    msg += '\n\n👤 ' + nombre;
    if (carnet) msg += '\n🆔 Carnet: ' + carnet;
    msg += entrega === 'domicilio' ? '\n🚚 Entrega a domicilio: ' + muni + ', ' + dir : '\n🏬 Recogida en tienda';
    if (nota) msg += '\n📝 ' + nota;
    msg += '\n\nEnviado desde ' + location.origin + location.pathname;
    return {msg, nombre, carnet, entrega, muni, dir};
  }

  function validCk(d) {
    if (!d.nombre) { toast('Escribe tu nombre y apellidos'); $('ck-nombre')?.focus(); return false; }
    if (!d.carnet || d.carnet.length < 5) { toast('Escribe tu número de carnet'); $('ck-carnet')?.focus(); return false; }
    if (d.entrega === 'domicilio' && (!d.muni || !d.dir)) { toast('Selecciona municipio y escribe la dirección'); return false; }
    return true;
  }

  function sendOrder() {
    const d = buildMsg();
    if (!validCk(d)) return;
    localStorage.setItem('zulri_checkout', JSON.stringify({nombre: d.nombre, carnet: d.carnet, muni: d.muni, dir: d.dir}));
    const wa = DATA.tienda.whatsapp || '';
    if (wa) window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(d.msg), '_blank', 'noopener');
    renderDone();
  }

  async function copyMsg() {
    const d = buildMsg();
    if (!validCk(d)) return;
    try { await navigator.clipboard.writeText(d.msg); toast('Mensaje copiado ✓'); }
    catch { const ta = document.createElement('textarea'); ta.value = d.msg; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Mensaje copiado ✓'); } catch { toast('No se pudo copiar'); } ta.remove(); }
  }

  function renderDone() {
    const body = $('cart-body');
    const foot = $('cart-foot');
    body.innerHTML = '<div class="done"><div class="done-ico">✓</div><h3>¡Pedido abierto en WhatsApp!</h3><p class="muted">Envía el mensaje y coordinamos contigo el pago y la entrega.</p></div>';
    foot.innerHTML = '<button class="btn oro grande" id="ck-copy2">Copiar mensaje del pedido</button><div class="foot-links"><button class="btn ghost" id="done-clear">Vaciar carrito</button><button class="btn ghost" data-close>Seguir comprando</button></div>';
    $('ck-copy2')?.addEventListener('click', copyMsg);
    $('done-clear')?.addEventListener('click', () => { clearCart(); renderCart(); });
  }

  let toastTimer = null;
  function toast(msg, action) {
    const t = $('toast'); const b = $('toast-act');
    if (!t || !b) return;
    $('toast-msg').textContent = msg;
    if (action) { b.textContent = action.label; b.hidden = false; b.onclick = () => { t.hidden = true; action.fn(); }; }
    else { b.hidden = true; b.onclick = null; }
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 4200);
  }

  const shareBtn = $('share-btn');
  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      const shareData = { title: 'ZulRi Supermarket', text: 'Electrodomésticos en Guanajay, Artemisa. Pide por WhatsApp.', url: window.location.href };
      try {
        if (navigator.share) { await navigator.share(shareData); }
        else { await navigator.clipboard.writeText(window.location.href); toast('🔗 Enlace copiado al portapapeles'); }
      } catch (err) {
        if (err.name !== 'AbortError') {
          try { await navigator.clipboard.writeText(window.location.href); toast('🔗 Enlace copiado'); }
          catch { toast('No se pudo compartir'); }
        }
      }
    });
  }

  let drawerWasOpen = false;
  const _openDrawer = openDrawer;
  openDrawer = function(el) {
    drawerWasOpen = true;
    history.pushState({drawer: true}, '');
    _openDrawer(el);
  };
  const _closeDrawers = closeDrawers;
  closeDrawers = function() {
    drawerWasOpen = false;
    _closeDrawers();
  };
  window.addEventListener('popstate', e => {
    if (drawerWasOpen) {
      e.preventDefault();
      closeDrawers();
    }
  });

  $('cart-btn').addEventListener('click', openCart);
  $('scrim').addEventListener('click', closeDrawers);
  document.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', closeDrawers));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!$('photo-modal').hidden) closePhotoModal();
      else if (!$('scrim').hidden) closeDrawers();
    }
  });

  loadCatalog();
})();