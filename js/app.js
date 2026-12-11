/* ZulRi Supermarket — catálogo + carrito (sin dependencias) */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const money = n => Number(n || 0).toLocaleString('es-ES', {maximumFractionDigits: 2}) + ' USD';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LS_CART = 'zulri_cart_v1', LS_CK = 'zulri_checkout_v1';

let DATA = null, cart = {}, step = 'list', dQty = 1, dId = null, lastFocus = null, undoCart = null;
const F = {q: '', cat: '', ofertas: false, solo: false, sort: 'rel'};

/* ---------- ilustraciones por categoría (cuando aún no hay foto) ---------- */
const G = {
  climatizacion: '<rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36M18 38c0 4-3 4-3 8M32 38c0 4-3 4-3 8M46 38c0 4-3 4-3 8"/>',
  refrigeracion: '<rect x="16" y="6" width="32" height="52" rx="5"/><path d="M16 26h32M23 14v6M23 32v8"/>',
  cocina: '<path d="M12 28h40v14a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10z"/><path d="M8 28h48M24 20c0-4 4-4 4-8M36 20c0-4 4-4 4-8"/>',
  lavado: '<rect x="12" y="8" width="40" height="48" rx="6"/><circle cx="32" cy="34" r="12"/><path d="M24 34c4-3 12-3 16 0M18 15h6"/>',
  tv: '<rect x="8" y="12" width="48" height="32" rx="4"/><path d="M24 52h16M32 44v8"/>',
  energia: '<circle cx="32" cy="20" r="8"/><path d="M32 4v4M32 32v4M16 20h4M44 20h4M20 8l3 3M44 8l-3 3"/><rect x="14" y="40" width="36" height="16" rx="3"/><path d="M26 40v16M38 40v16M14 48h36"/>',
  default: '<path d="M14 22h36l-4 30a6 6 0 0 1-6 5H24a6 6 0 0 1-6-5z"/><path d="M24 22v-4a8 8 0 0 1 16 0v4"/>'
};
function glyph(cat) {
  const k = norm(cat).replace(/[^a-z]/g, '');
  const body = G[k] || G.default;
  return `<svg viewBox="0 0 64 64" fill="none" stroke="#f5b83d" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
function tileHTML(p) {
  return p.foto
    ? `<img loading="lazy" decoding="async" src="${esc(p.foto)}" alt="${esc(p.nombre)}">`
    : `<div class="tile">${glyph(p.categoria)}</div>`;
}

/* ---------- WhatsApp ---------- */
const waNum = () => (DATA?.tienda?.whatsapp || '').replace(/\D/g, '');
const waLink = txt => `https://wa.me/${waNum()}?text=${encodeURIComponent(txt)}`;
const cup = n => {
  const t = Number(DATA?.tienda?.tasa_cup) || 0;
  return t > 0 ? `<div class="cup">≈ ${Math.round(n * t).toLocaleString('es-ES')} CUP</div>` : '';
};
const ahorro = p => (p.precio_anterior && p.precio_anterior > p.precio) ? Math.round((1 - p.precio / p.precio_anterior) * 100) : 0;

/* ---------- carga ---------- */
async function load() {
  try {
    const r = await fetch('data/products.json', {cache: 'no-store'});
    if (!r.ok) throw new Error(r.status);
    DATA = await r.json();
    try { cart = JSON.parse(localStorage.getItem(LS_CART)) || {}; } catch { cart = {}; }
    const ids = new Set(DATA.productos.map(p => p.id));
    for (const id of Object.keys(cart)) {
      if (!ids.has(id)) delete cart[id];
      else cart[id] = Math.min(99, Math.max(1, parseInt(cart[id]) || 1));
    }
    renderStore(); renderChips(); renderGrid(); renderBadge();
  } catch (e) {
    $('#estado').textContent = 'No se pudo cargar el catálogo. Revisa que exista data/products.json en el repositorio.';
    $('#estado').hidden = false;
  }
}

function renderStore() {
  const t = DATA.tienda || {};
  const parts = (t.nombre || 'ZulRi Supermarket').split(' ');
  const last = parts.pop();
  $('#h-nombre').innerHTML = esc(parts.join(' ')) + ' <span class="oro">' + esc(last) + '</span>';
  $('#h-eslogan').textContent = t.eslogan || '';
  $('#f-ubic').textContent = t.ubicacion || '';
  $('#f-horario').textContent = t.horario || '';
  document.title = (t.nombre || 'Catálogo') + ' — Catálogo';
  $('#year').textContent = new Date().getFullYear();
  $('#st-prod').textContent = DATA.productos.length;
  $('#st-cat').textContent = new Set(DATA.productos.map(p => p.categoria).filter(Boolean)).size;
  if (waNum()) {
    const hello = `Hola ${t.nombre} 👋 Vengo de su catálogo web y quiero hacer un pedido.`;
    for (const id of ['#h-wa', '#f-wa']) { const a = $(id); a.href = waLink(hello); a.hidden = false; }
  }
  const feat = DATA.productos.find(p => p.destacado && p.disponible) || DATA.productos.find(p => p.disponible);
  $('#hero-feat').innerHTML = feat ? `
    <div class="feat-card">
      <span class="feat-tag">★ DESTACADO</span>
      <div class="feat-tile">${tileHTML(feat)}</div>
      <div class="feat-info">
        <span class="cat-lbl">${esc(feat.categoria || '')}</span>
        <h3>${esc(feat.nombre)}</h3>
        <div class="feat-price">${money(feat.precio)}${ahorro(feat) ? `<span class="antes">${money(feat.precio_anterior)}</span>` : ''}</div>
        ${cup(feat.precio)}
        <button class="btn oro" data-add="${esc(feat.id)}">Añadir al carrito 🛒</button>
      </div>
    </div>` : '';
}

/* ---------- filtros y grid ---------- */
function renderChips() {
  const cats = [...new Set(DATA.productos.map(p => p.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  if (F.cat && !cats.includes(F.cat)) F.cat = '';
  $('#cats').innerHTML = ['', ...cats].map(c =>
    `<button class="chip ${c === F.cat ? 'activa' : ''}" data-cat="${esc(c)}" role="tab" aria-selected="${c === F.cat}">${c ? esc(c) : 'Todas'}</button>`).join('');
}
function visible() {
  let list = DATA.productos.filter(p => {
    if (F.solo && !p.disponible) return false;
    if (F.ofertas && !ahorro(p)) return false;
    if (F.cat && p.categoria !== F.cat) return false;
    if (F.q && !norm(p.nombre + ' ' + (p.categoria || '') + ' ' + (p.descripcion || '')).includes(norm(F.q))) return false;
    return true;
  });
  if (F.sort === 'nombre') list = [...list].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  if (F.sort === 'precio-asc') list = [...list].sort((a, b) => a.precio - b.precio);
  if (F.sort === 'precio-desc') list = [...list].sort((a, b) => b.precio - a.precio);
  if (F.sort === 'descuento') list = [...list].sort((a, b) => ahorro(b) - ahorro(a));
  return list;
}
function cardHTML(p) {
  const a = ahorro(p);
  const badge = !p.disponible ? '<span class="badge agotado">AGOTADO</span>' : a ? `<span class="badge offer">−${a}%</span>` : '';
  return `<article class="card reveal ${p.disponible ? '' : 'agotada'}" data-id="${esc(p.id)}" tabindex="0" aria-label="${esc(p.nombre)}">
    ${badge}
    ${tileHTML(p)}
    <div class="card-body">
      <span class="cat-lbl">${esc(p.categoria || '')}</span>
      <h3>${esc(p.nombre)}</h3>
      ${p.descripcion ? `<p class="desc">${esc(p.descripcion)}</p>` : ''}
      <div class="precio">${money(p.precio)}${a ? `<span class="antes">${money(p.precio_anterior)}</span>` : ''}</div>
      ${cup(p.precio)}
      <div class="card-acts">
        <button class="btn oro add" data-add="${esc(p.id)}" ${p.disponible ? '' : 'disabled'}>${p.disponible ? 'Añadir 🛒' : 'Agotado'}</button>
        <button class="icon-btn" data-info="${esc(p.id)}" aria-label="Ver detalle de ${esc(p.nombre)}">👁</button>
      </div>
    </div>
  </article>`;
}
function renderGrid() {
  const list = visible();
  $('#grid').innerHTML = list.map(cardHTML).join('');
  $('#count').textContent = `${list.length} de ${DATA.productos.length} productos`;
  const est = $('#estado');
  if (!list.length) { est.textContent = 'No hay productos que coincidan. Prueba otra búsqueda o quita filtros.'; est.hidden = false; }
  else est.hidden = true;
  observeReveals();
}

/* ---------- reveal / nav / parallax ---------- */
let io = null;
function observeReveals() {
  const els = document.querySelectorAll('.reveal:not(.in)');
  if (reduced || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  if (!io) io = new IntersectionObserver(en => en.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), {threshold: .12});
  els.forEach(e => io.observe(e));
}
if ('IntersectionObserver' in window) {
  const nav = new IntersectionObserver(en => en.forEach(x => {
    if (x.isIntersecting) document.querySelectorAll('[data-nav]').forEach(a =>
      a.classList.toggle('activa', a.dataset.nav === x.target.id || (a.dataset.nav === 'ofertas' && x.target.id === 'catalogo' && F.ofertas)));
  }), {rootMargin: '-40% 0px -55% 0px'});
  ['catalogo', 'contacto'].forEach(id => { const el = document.getElementById(id); if (el) nav.observe(el); });
}
let ticking = false;
addEventListener('scroll', () => {
  if (ticking || reduced) return;
  ticking = true;
  requestAnimationFrame(() => {
    const y = scrollY;
    const g1 = document.querySelector('.g1'), g2 = document.querySelector('.g2');
    if (g1) g1.style.marginTop = (y * .06) + 'px';
    if (g2) g2.style.marginTop = (-y * .04) + 'px';
    ticking = false;
  });
}, {passive: true});

/* ---------- carrito ---------- */
const saveCart = () => localStorage.setItem(LS_CART, JSON.stringify(cart));
const units = () => Object.values(cart).reduce((a, b) => a + b, 0);
const total = () => Object.entries(cart).reduce((a, [id, q]) => {
  const p = DATA.productos.find(x => x.id === id); return a + (p ? p.precio * q : 0);
}, 0);
function renderBadge() {
  const n = units(), b = $('#cart-count');
  b.textContent = n; b.hidden = n === 0;
  b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
  $('#cart-sub').textContent = n ? `· ${n} artículo${n === 1 ? '' : 's'}` : '';
}
function fly(src) {
  if (reduced || !src || !src.animate) return;
  const a = src.getBoundingClientRect(), b = $('#cart-btn').getBoundingClientRect();
  const d = document.createElement('i'); d.className = 'fly';
  d.style.left = (a.left + a.width / 2) + 'px'; d.style.top = (a.top + a.height / 2) + 'px';
  document.body.appendChild(d);
  d.animate([
    {transform: 'translate(0,0) scale(1)', opacity: 1},
    {transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.4)`, opacity: .6}
  ], {duration: 550, easing: 'cubic-bezier(.2,.8,.3,1)'}).onfinish = () => d.remove();
}
function addToCart(id, qty, src) {
  const p = DATA.productos.find(x => x.id === id);
  if (!p) return;
  if (!p.disponible) return toast('Ese producto está agotado');
  cart[id] = Math.min(99, (cart[id] || 0) + (qty || 1));
  saveCart(); renderBadge(); fly(src);
  toast(`Añadido: ${p.nombre}`, {label: 'Ver carrito', fn: openCart});
  if (!$('#cart').hidden) renderCart();
}
function setQty(id, q) {
  if (q <= 0) return removeLine(id);
  cart[id] = Math.min(99, q);
  saveCart(); renderBadge(); renderCart();
}
function removeLine(id) {
  const p = DATA.productos.find(x => x.id === id);
  undoCart = {items: {[id]: cart[id]}};
  delete cart[id]; saveCart(); renderBadge(); renderCart();
  toast(`Quitado: ${p ? p.nombre : 'producto'}`, {label: 'Deshacer', fn: () => { Object.assign(cart, undoCart.items); saveCart(); renderBadge(); renderCart(); }});
}
function clearCart() {
  if (!units()) return;
  undoCart = {items: {...cart}};
  cart = {}; saveCart(); renderBadge(); renderCart();
  toast('Carrito vaciado', {label: 'Deshacer', fn: () => { cart = {...undoCart.items}; saveCart(); renderBadge(); renderCart(); }});
}

/* ---------- drawers ---------- */
function openDrawer(el) {
  lastFocus = document.activeElement;
  $('#detail').hidden = true; $('#cart').hidden = true;
  $('#scrim').hidden = false; el.hidden = false;
  document.body.classList.add('lock');
  const f = el.querySelector('button, input, a'); if (f) f.focus();
}
function closeDrawers() {
  $('#detail').hidden = true; $('#cart').hidden = true; $('#scrim').hidden = true;
  document.body.classList.remove('lock');
  step = 'list';
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
function openCart() { step = 'list'; renderCart(); openDrawer($('#cart')); }

function openDetail(id) {
  const p = DATA.productos.find(x => x.id === id); if (!p) return;
  dId = id; dQty = 1;
  const a = ahorro(p);
  $('#d-cat').textContent = p.categoria || 'Producto';
  $('#d-body').innerHTML = `
    <div class="d-tile">${tileHTML(p)}</div>
    <span class="d-cat">${esc(p.categoria || '')}</span>
    <h3 class="d-name">${esc(p.nombre)}</h3>
    ${p.descripcion ? `<p class="d-desc">${esc(p.descripcion)}</p>` : ''}
    <div class="d-price">${money(p.precio)}${a ? `<span class="antes">${money(p.precio_anterior)}</span>` : ''}</div>
    ${cup(p.precio)}
    <div><span class="pill ${p.disponible ? 'ok' : 'off'}"><i></i>${p.disponible ? 'Disponible' : 'Agotado'}</span></div>
    <div class="d-acts">
      <div class="qty" aria-label="Cantidad">
        <button class="qty-btn" data-dq="-1" aria-label="Menos">−</button>
        <span class="qty-val" id="d-qty">1</span>
        <button class="qty-btn" data-dq="1" aria-label="Más">+</button>
      </div>
      <button class="btn oro" id="d-add" ${p.disponible ? '' : 'disabled'}>${p.disponible ? 'Añadir al carrito 🛒' : 'No disponible'}</button>
    </div>
    ${waNum() ? `<p style="margin-top:16px"><a class="btn ghost" style="width:100%" target="_blank" rel="noopener" href="${waLink(`Hola ${DATA.tienda.nombre} 👋 Me interesa *${p.nombre}* (${money(p.precio)}) que vi en su catálogo web. ¿Está disponible?`)}">💬 Consultar por WhatsApp</a></p>` : ''}`;
  openDrawer($('#detail'));
}

/* ---------- render carrito ---------- */
function renderCart() {
  const body = $('#cart-body'), foot = $('#cart-foot');
  if (step === 'form') return renderCheckout(body, foot);
  if (step === 'done') return renderDone(body, foot);
  const ids = Object.keys(cart);
  if (!ids.length) {
    body.innerHTML = `<div class="cart-empty"><span class="big">🛒</span><p>Tu carrito está vacío.<br>Añade productos del catálogo.</p><button class="btn oro" data-close>Ver productos</button></div>`;
    foot.innerHTML = ''; return;
  }
  body.innerHTML = ids.map(id => {
    const p = DATA.productos.find(x => x.id === id); if (!p) return '';
    const q = cart[id];
    return `<div class="cart-line">
      <div class="cl-thumb">${tileHTML(p)}</div>
      <div class="cl-info">
        <span class="cl-name">${esc(p.nombre)}</span>
        <span class="cl-price">${money(p.precio)} c/u</span>
        <div class="qty">
          <button class="qty-btn" data-cq="-1" data-id="${esc(id)}" aria-label="Menos">−</button>
          <span class="qty-val">${q}</span>
          <button class="qty-btn" data-cq="1" data-id="${esc(id)}" aria-label="Más">+</button>
        </div>
      </div>
      <span class="cl-total">${money(p.precio * q)}</span>
      <button class="cl-rm" data-crm="${esc(id)}" aria-label="Quitar ${esc(p.nombre)}">🗑</button>
    </div>`;
  }).join('');
  const t = Number(DATA.tienda.tasa_cup) || 0;
  foot.innerHTML = `
    <div class="tot-row"><span class="muted">${units()} artículo${units() === 1 ? '' : 's'}</span><span class="tot">${money(total())}</span></div>
    ${t > 0 ? `<div class="tot-row"><span class="muted chico">Aprox. en CUP</span><span class="muted chico">≈ ${Math.round(total() * t).toLocaleString('es-ES')} CUP</span></div>` : ''}
    <button class="btn oro grande" id="go-check">Finalizar pedido →</button>
    <div class="foot-links">
      <button class="btn ghost" id="clear-cart">Vaciar</button>
      <button class="btn ghost" data-close>Seguir comprando</button>
    </div>`;
}

function ckPrefs() { try { return JSON.parse(localStorage.getItem(LS_CK)) || {}; } catch { return {}; } }
function renderCheckout(body, foot) {
  const c = ckPrefs();
  body.innerHTML = `
    <h3 style="color:var(--oro)">Datos del pedido</h3>
    <label class="field">Tu nombre *<input id="ck-nombre" value="${esc(c.nombre || '')}" autocomplete="name"></label>
    <label class="field">Teléfono (opcional)<input id="ck-tel" value="${esc(c.tel || '')}" inputmode="tel" autocomplete="tel"></label>
    <div class="radios">
      <label class="radio"><input type="radio" name="ck-entrega" value="domicilio" checked> 🚚 Domicilio</label>
      <label class="radio"><input type="radio" name="ck-entrega" value="recogida"> 🏬 Recogida</label>
    </div>
    <div id="ck-addr">
      <label class="field">Municipio *<input id="ck-muni" value="${esc(c.muni || '')}" placeholder="Guanajay, Artemisa…"></label>
      <label class="field">Dirección / referencia *<input id="ck-dir" value="${esc(c.dir || '')}" placeholder="Calle, número, reparto…"></label>
    </div>
    <label class="field">Nota (opcional)<textarea id="ck-nota" rows="2" placeholder="Horario preferido, dudas…"></textarea></label>
    <p class="muted chico">El pago se coordina contigo por WhatsApp (efectivo, transferencia…). No se cobra nada en esta página.</p>`;
  foot.innerHTML = `
    <div class="tot-row"><span class="muted">Total</span><span class="tot">${money(total())}</span></div>
    <button class="btn oro grande" id="ck-send">💬 Enviar pedido por WhatsApp</button>
    <div class="foot-links">
      <button class="btn ghost" id="ck-back">← Volver</button>
      <button class="btn ghost" id="ck-copy">Copiar mensaje</button>
    </div>`;
}
function buildMsg() {
  const t = DATA.tienda || {};
  const nombre = ($('#ck-nombre')?.value || '').trim();
  const tel = ($('#ck-tel')?.value || '').trim();
  const entrega = document.querySelector('input[name="ck-entrega"]:checked')?.value || 'domicilio';
  const muni = ($('#ck-muni')?.value || '').trim();
  const dir = ($('#ck-dir')?.value || '').trim();
  const nota = ($('#ck-nota')?.value || '').trim();
  const lines = Object.entries(cart).map(([id, q], i) => {
    const p = DATA.productos.find(x => x.id === id);
    return `${i + 1}) ${p.nombre} ×${q} — ${money(p.precio)} c/u = ${money(p.precio * q)}`;
  });
  const tasa = Number(t.tasa_cup) || 0;
  let msg = `🛒 *PEDIDO — ${t.nombre}*\n━━━━━━━━━━━━\n${lines.join('\n')}\n━━━━━━━━━━━━\n*Total: ${money(total())}*`;
  if (tasa > 0) msg += ` (≈ ${Math.round(total() * tasa).toLocaleString('es-ES')} CUP)`;
  msg += `\n\n👤 ${nombre}`;
  if (tel) msg += `\n📞 ${tel}`;
  msg += entrega === 'domicilio' ? `\n🚚 Entrega a domicilio: ${muni}, ${dir}` : `\n🏬 Recogida en tienda`;
  if (nota) msg += `\n📝 ${nota}`;
  msg += `\n\nEnviado desde ${location.origin}${location.pathname}`;
  return {msg, nombre, entrega, muni, dir, tel};
}
function validCk(d) {
  if (!d.nombre) { toast('Escribe tu nombre'); $('#ck-nombre')?.focus(); return false; }
  if (d.entrega === 'domicilio' && (!d.muni || !d.dir)) { toast('Completa municipio y dirección'); return false; }
  return true;
}
function sendOrder() {
  const d = buildMsg();
  if (!validCk(d)) return;
  localStorage.setItem(LS_CK, JSON.stringify({nombre: d.nombre, tel: d.tel, muni: d.muni, dir: d.dir}));
  window.open(waLink(d.msg), '_blank', 'noopener');
  step = 'done'; renderCart();
}
function renderDone(body, foot) {
  body.innerHTML = `<div class="done">
    <div class="done-ico">✓</div>
    <h3>¡Pedido abierto en WhatsApp!</h3>
    <p class="muted">Envía el mensaje que se preparó y coordinamos contigo el pago y la entrega.</p>
    <p class="muted chico">¿No se abrió WhatsApp? Usa «Copiar mensaje» y pégalo en el chat con ${esc(DATA.tienda.nombre)}.</p>
  </div>`;
  foot.innerHTML = `
    <button class="btn oro grande" id="ck-copy2">Copiar mensaje del pedido</button>
    <div class="foot-links">
      <button class="btn ghost" id="done-clear">Vaciar carrito</button>
      <button class="btn ghost" id="done-close">Seguir comprando</button>
    </div>`;
}
async function copyMsg() {
  const d = buildMsg();
  if (!validCk(d)) return;
  try { await navigator.clipboard.writeText(d.msg); toast('Mensaje copiado ✓'); }
  catch {
    const ta = document.createElement('textarea'); ta.value = d.msg; document.body.appendChild(ta);
    ta.select(); try { document.execCommand('copy'); toast('Mensaje copiado ✓'); } catch { toast('No se pudo copiar'); }
    ta.remove();
  }
}

/* ---------- toast ---------- */
let toastTimer = null;
function toast(msg, action) {
  const t = $('#toast'), b = $('#toast-act');
  $('#toast-msg').textContent = msg;
  if (action) { b.textContent = action.label; b.hidden = false; b.onclick = () => { t.hidden = true; action.fn(); }; }
  else { b.hidden = true; b.onclick = null; }
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 4200);
}

/* ---------- eventos ---------- */
$('#busca').addEventListener('input', e => { F.q = e.target.value; renderGrid(); });
$('#sort').addEventListener('change', e => { F.sort = e.target.value; renderGrid(); });
$('#soloDisp').addEventListener('change', e => { F.solo = e.target.checked; renderGrid(); });
$('#chip-ofertas').addEventListener('click', e => {
  F.ofertas = !F.ofertas;
  e.currentTarget.setAttribute('aria-pressed', F.ofertas);
  renderGrid();
});
$('#nav-ofertas').addEventListener('click', () => {
  F.ofertas = true; $('#chip-ofertas').setAttribute('aria-pressed', 'true'); renderGrid();
});
$('#cats').addEventListener('click', e => {
  const b = e.target.closest('[data-cat]'); if (!b) return;
  F.cat = b.dataset.cat; renderChips(); renderGrid();
});
$('#grid').addEventListener('click', e => {
  if (e.target.closest('button, a')) return;
  const c = e.target.closest('.card'); if (c) openDetail(c.dataset.id);
});
$('#grid').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.classList.contains('card')) openDetail(e.target.dataset.id);
});
document.addEventListener('click', e => {
  const add = e.target.closest('[data-add]');
  if (add) { addToCart(add.dataset.add, 1, add); return; }
  const info = e.target.closest('[data-info]');
  if (info) { openDetail(info.dataset.info); return; }
  if (e.target.closest('[data-close]')) { closeDrawers(); return; }
});
$('#cart-btn').addEventListener('click', openCart);
$('#scrim').addEventListener('click', closeDrawers);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#scrim').hidden) closeDrawers(); });

$('#detail').addEventListener('click', e => {
  const q = e.target.closest('[data-dq]');
  if (q) { dQty = Math.min(99, Math.max(1, dQty + Number(q.dataset.dq))); $('#d-qty').textContent = dQty; return; }
  if (e.target.closest('#d-add')) { addToCart(dId, dQty, e.target.closest('#d-add')); closeDrawers(); }
});
$('#cart').addEventListener('click', e => {
  const cq = e.target.closest('[data-cq]');
  if (cq) { const id = cq.dataset.id; setQty(id, (cart[id] || 0) + Number(cq.dataset.cq)); return; }
  const rm = e.target.closest('[data-crm]');
  if (rm) { removeLine(rm.dataset.crm); return; }
  if (e.target.closest('#go-check')) { step = 'form'; renderCart(); return; }
  if (e.target.closest('#clear-cart')) { clearCart(); return; }
  if (e.target.closest('#ck-back')) { step = 'list'; renderCart(); return; }
  if (e.target.closest('#ck-send')) { sendOrder(); return; }
  if (e.target.closest('#ck-copy') || e.target.closest('#ck-copy2')) { copyMsg(); return; }
  if (e.target.closest('#done-clear')) { clearCart(); step = 'list'; renderCart(); return; }
  if (e.target.closest('#done-close')) { closeDrawers(); return; }
});
$('#cart').addEventListener('change', e => {
  if (e.target.name === 'ck-entrega') {
    const addr = $('#ck-addr'); if (addr) addr.style.display = e.target.value === 'domicilio' ? '' : 'none';
  }
});

window.ZR = {esc, norm, money, glyph, tileHTML, toast, waNum, waLink, get data() { return DATA; }, reload: load};
load();
observeReveals();
})();