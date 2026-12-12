/* ZulRi Supermarket — catálogo + carrito completo */
(function() {
  'use strict';
  
  const $ = id => document.getElementById(id);
  let DATA = null;
  let cart = JSON.parse(localStorage.getItem('zulri_cart') || '{}');
  let step = 'list';
  let dQty = 1, dId = null, lastFocus = null, undoCart = null;
  
  async function loadCatalog() {
    try {
      console.log('Cargando catálogo...');
      const response = await fetch('data/products.json?t=' + Date.now());
      if (!response.ok) throw new Error('HTTP ' + response.status);
      DATA = await response.json();
      console.log('Catálogo cargado:', DATA.productos.length, 'productos');
      renderStore();
      renderChips();
      renderGrid();
      renderBadge();
    } catch (error) {
      console.error('Error cargando catálogo:', error);
      const estado = $('estado');
      if (estado) {
        estado.textContent = 'No se pudo cargar el catálogo: ' + error.message;
        estado.style.display = 'block';
      }
    }
  }
  
  function renderStore() {
    const t = DATA.tienda || {};
    const parts = (t.nombre || 'ZulRi Supermarket').split(' ');
    const last = parts.pop();
    const h1 = $('h-nombre');
    if (h1) h1.innerHTML = parts.join(' ') + ' <span class="oro">' + last + '</span>';
    const eslogan = $('h-eslogan');
    if (eslogan) eslogan.textContent = t.eslogan || '';
    const ubic = $('f-ubic');
    if (ubic) ubic.textContent = t.ubicacion || '';
    const horario = $('f-horario');
    if (horario) horario.textContent = t.horario || '';
    $('year').textContent = new Date().getFullYear();
    $('st-prod').textContent = DATA.productos.length;
    const cats = new Set(DATA.productos.map(p => p.categoria).filter(Boolean));
    $('st-cat').textContent = cats.size;
    const wa = t.whatsapp || '';
    if (wa) {
      const msg = 'Hola ' + t.nombre + ' 👋 Vengo de su catálogo web y quiero hacer un pedido.';
      const link = 'https://wa.me/' + wa + '?text=' + encodeURIComponent(msg);
      const hwa = $('h-wa');
      if (hwa) { hwa.href = link; hwa.hidden = false; }
      const fwa = $('f-wa');
      if (fwa) { fwa.href = link; fwa.hidden = false; }
    }
    const feat = DATA.productos.find(p => p.destacado && p.disponible) || DATA.productos.find(p => p.disponible);
    const heroFeat = $('hero-feat');
    if (heroFeat && feat) {
      const a = feat.precio_anterior && feat.precio_anterior > feat.precio ? Math.round((1 - feat.precio / feat.precio_anterior) * 100) : 0;
      heroFeat.innerHTML = '<div class="feat-card"><span class="feat-tag">★ DESTACADO</span><div class="feat-tile"><div class="tile"><svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36M18 38c0 4-3 4-3 8M32 38c0 4-3 4-3 8M46 38c0 4-3 4-3 8"/></svg></div></div><div class="feat-info"><span class="cat-lbl">' + (feat.categoria || '') + '</span><h3>' + feat.nombre + '</h3><div class="feat-price">' + feat.precio + ' USD' + (a ? '<span class="antes">' + feat.precio_anterior + ' USD</span>' : '') + '</div><button class="btn oro" data-add="' + feat.id + '">Añadir al carrito 🛒</button></div></div>';
    }
  }
  
  function renderChips() {
    const cats = [...new Set(DATA.productos.map(p => p.categoria).filter(Boolean))].sort();
    const container = $('cats');
    if (!container) return;
    container.innerHTML = '<button class="chip activa" data-cat="">Todas</button>' + cats.map(c => '<button class="chip" data-cat="' + c + '">' + c + '</button>').join('');
    container.querySelectorAll('.chip').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.chip').forEach(b => b.classList.remove('activa'));
        btn.classList.add('activa');
        window._filterCat = btn.dataset.cat;
        renderGrid();
      });
    });
  }
  
  function renderGrid() {
    const grid = $('grid');
    const estado = $('estado');
    const count = $('count');
    if (!grid) return;
    const cat = window._filterCat || '';
    const q = ($('busca')?.value || '').toLowerCase();
    const ofertas = $('chip-ofertas')?.getAttribute('aria-pressed') === 'true';
    const solo = $('soloDisp')?.checked || false;
    const sort = $('sort')?.value || 'rel';
    let list = DATA.productos.filter(p => {
      if (cat && p.categoria !== cat) return false;
      if (q && !p.nombre.toLowerCase().includes(q) && !(p.categoria || '').toLowerCase().includes(q)) return false;
      if (ofertas && (!p.precio_anterior || p.precio_anterior <= p.precio)) return false;
      if (solo && !p.disponible) return false;
      return true;
    });
    if (sort === 'nombre') list.sort((a, b) => a.nombre.localeCompare(b.nombre));
    if (sort === 'precio-asc') list.sort((a, b) => a.precio - b.precio);
    if (sort === 'precio-desc') list.sort((a, b) => b.precio - a.precio);
    if (count) count.textContent = list.length + ' de ' + DATA.productos.length + ' productos';
    if (list.length === 0) {
      grid.innerHTML = '';
      if (estado) { estado.textContent = 'No hay productos que coincidan.'; estado.style.display = 'block'; }
      return;
    }
    if (estado) estado.style.display = 'none';
    grid.innerHTML = list.map(p => {
      const a = p.precio_anterior && p.precio_anterior > p.precio ? Math.round((1 - p.precio / p.precio_anterior) * 100) : 0;
      const badge = !p.disponible ? '<span class="badge agotado">AGOTADO</span>' : a > 0 ? '<span class="badge offer">−' + a + '%</span>' : '';
      return '<article class="card" data-id="' + p.id + '"><div class="tile"><svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg></div><div class="card-body"><span class="cat-lbl">' + (p.categoria || '') + '</span><h3>' + p.nombre + '</h3><p class="desc">' + (p.descripcion || '') + '</p><div class="precio">' + p.precio + ' USD' + (a > 0 ? '<span class="antes">' + p.precio_anterior + ' USD</span>' : '') + '</div><div class="card-acts"><button class="btn oro add" data-add="' + p.id + '" ' + (p.disponible ? '' : 'disabled') + '>' + (p.disponible ? 'Añadir 🛒' : 'Agotado') + '</button><button class="icon-btn" data-info="' + p.id + '">👁</button></div></div>' + badge + '</article>';
    }).join('');
    grid.querySelectorAll('[data-add]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        addToCart(btn.dataset.add, 1, btn);
      });
    });
    grid.querySelectorAll('[data-info]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        openDetail(btn.dataset.info);
      });
    });
    grid.querySelectorAll('.card').forEach(card => {
      card.addEventListener('click', () => openDetail(card.dataset.id));
    });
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
    if (b) {
      b.textContent = n;
      b.hidden = n === 0;
    }
  }
  
  function fly(src) {
    if (!src || !src.animate) return;
    const a = src.getBoundingClientRect();
    const b = $('cart-btn').getBoundingClientRect();
    const d = document.createElement('i');
    d.style.cssText = 'position:fixed;z-index:65;width:16px;height:16px;border-radius:50%;background:radial-gradient(circle,#ffd98a,#e8a020);box-shadow:0 0 14px rgba(245,184,61,.8);pointer-events:none;left:' + (a.left + a.width/2) + 'px;top:' + (a.top + a.height/2) + 'px';
    document.body.appendChild(d);
    d.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+(b.left+b.width/2-a.left-a.width/2)+'px,'+(b.top+b.height/2-a.top-a.height/2)+'px) scale(.4)',opacity:.6}],{duration:550,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish = () => d.remove();
  }
  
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
    step = 'list';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  
  function openCart() { step = 'list'; renderCart(); openDrawer($('cart')); }
  
  function openDetail(id) {
    const p = DATA.productos.find(x => x.id === id);
    if (!p) return;
    dId = id;
    dQty = 1;
    const a = p.precio_anterior && p.precio_anterior > p.precio ? Math.round((1 - p.precio / p.precio_anterior) * 100) : 0;
    const body = $('d-body');
    if (!body) return;
    body.innerHTML = '<div class="d-tile"><div class="tile"><svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg></div></div><span class="d-cat">' + (p.categoria || '') + '</span><h3 class="d-name">' + p.nombre + '</h3><p class="d-desc">' + (p.descripcion || '') + '</p><div class="d-price">' + p.precio + ' USD' + (a > 0 ? '<span class="antes">' + p.precio_anterior + ' USD</span>' : '') + '</div><div><span class="pill ' + (p.disponible ? 'ok' : 'off') + '"><i></i>' + (p.disponible ? 'Disponible' : 'Agotado') + '</span></div><div class="d-acts"><div class="qty"><button class="qty-btn" data-dq="-1">−</button><span class="qty-val" id="d-qty">1</span><button class="qty-btn" data-dq="1">+</button></div><button class="btn oro" id="d-add" ' + (p.disponible ? '' : 'disabled') + '>' + (p.disponible ? 'Añadir al carrito 🛒' : 'No disponible') + '</button></div>';
    const qtyBtns = body.querySelectorAll('[data-dq]');
    qtyBtns.forEach(btn => btn.addEventListener('click', () => {
      dQty = Math.min(99, Math.max(1, dQty + parseInt(btn.dataset.dq)));
      $('d-qty').textContent = dQty;
    }));
    const addBtn = $('d-add');
    if (addBtn) addBtn.addEventListener('click', () => { addToCart(dId, dQty, addBtn); closeDrawers(); });
    openDrawer($('detail'));
  }
  
  function renderCart() {
    const body = $('cart-body');
    const foot = $('cart-foot');
    if (!body || !foot) return;
    if (step === 'form') return renderCheckout(body, foot);
    if (step === 'done') return renderDone(body, foot);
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
      return '<div class="cart-line"><div class="cl-thumb"><div class="tile"><svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg></div></div><div class="cl-info"><span class="cl-name">' + p.nombre + '</span><span class="cl-price">' + p.precio + ' USD c/u</span><div class="qty"><button class="qty-btn" data-cq="-1" data-id="' + id + '">−</button><span class="qty-val">' + q + '</span><button class="qty-btn" data-cq="1" data-id="' + id + '">+</button></div></div><span class="cl-total">' + (p.precio * q) + ' USD</span><button class="cl-rm" data-crm="' + id + '">🗑</button></div>';
    }).join('');
    const t = Number(DATA.tienda.tasa_cup) || 0;
    foot.innerHTML = '<div class="tot-row"><span class="muted">' + units() + ' artículo' + (units() === 1 ? '' : 's') + '</span><span class="tot">' + total() + ' USD</span></div>' + (t > 0 ? '<div class="tot-row"><span class="muted chico">Aprox. en CUP</span><span class="muted chico">≈ ' + Math.round(total() * t) + ' CUP</span></div>' : '') + '<button class="btn oro grande" id="go-check">Finalizar pedido →</button><div class="foot-links"><button class="btn ghost" id="clear-cart">Vaciar</button><button class="btn ghost" data-close>Seguir comprando</button></div>';
    body.querySelectorAll('[data-cq]').forEach(btn => btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      setQty(id, (cart[id] || 0) + parseInt(btn.dataset.cq));
    }));
    body.querySelectorAll('[data-crm]').forEach(btn => btn.addEventListener('click', () => removeLine(btn.dataset.crm)));
    $('go-check')?.addEventListener('click', () => { step = 'form'; renderCart(); });
    $('clear-cart')?.addEventListener('click', clearCart);
  }
  
  function ckPrefs() { try { return JSON.parse(localStorage.getItem('zulri_checkout') || '{}'); } catch { return {}; } }
  
  function renderCheckout(body, foot) {
    const c = ckPrefs();
    body.innerHTML = '<h3 style="color:var(--oro)">Datos del pedido</h3><label class="field">Tu nombre *<input id="ck-nombre" value="' + (c.nombre || '') + '" autocomplete="name"></label><label class="field">Teléfono (opcional)<input id="ck-tel" value="' + (c.tel || '') + '" inputmode="tel" autocomplete="tel"></label><div class="radios"><label class="radio"><input type="radio" name="ck-entrega" value="domicilio" checked> 🚚 Domicilio</label><label class="radio"><input type="radio" name="ck-entrega" value="recogida"> 🏬 Recogida</label></div><div id="ck-addr"><label class="field">Municipio *<input id="ck-muni" value="' + (c.muni || '') + '" placeholder="Guanajay, Artemisa…"></label><label class="field">Dirección / referencia *<input id="ck-dir" value="' + (c.dir || '') + '" placeholder="Calle, número, reparto…"></label></div><label class="field">Nota (opcional)<textarea id="ck-nota" rows="2" placeholder="Horario preferido, dudas…"></textarea></label><p class="muted chico">El pago se coordina contigo por WhatsApp (efectivo, transferencia…). No se cobra nada en esta página.</p>';
    const t = Number(DATA.tienda.tasa_cup) || 0;
    foot.innerHTML = '<div class="tot-row"><span class="muted">Total</span><span class="tot">' + total() + ' USD</span></div>' + (t > 0 ? '<div class="tot-row"><span class="muted chico">Aprox. en CUP</span><span class="muted chico">≈ ' + Math.round(total() * t) + ' CUP</span></div>' : '') + '<button class="btn oro grande" id="ck-send">💬 Enviar pedido por WhatsApp</button><div class="foot-links"><button class="btn ghost" id="ck-back">← Volver</button><button class="btn ghost" id="ck-copy">Copiar mensaje</button></div>';
    $('ck-send')?.addEventListener('click', sendOrder);
    $('ck-back')?.addEventListener('click', () => { step = 'list'; renderCart(); });
    $('ck-copy')?.addEventListener('click', copyMsg);
    document.querySelectorAll('input[name="ck-entrega"]').forEach(r => r.addEventListener('change', e => {
      const addr = $('ck-addr');
      if (addr) addr.style.display = e.target.value === 'domicilio' ? '' : 'none';
    }));
  }
  
  function buildMsg() {
    const t = DATA.tienda || {};
    const nombre = ($('ck-nombre')?.value || '').trim();
    const tel = ($('ck-tel')?.value || '').trim();
    const entrega = document.querySelector('input[name="ck-entrega"]:checked')?.value || 'domicilio';
    const muni = ($('ck-muni')?.value || '').trim();
    const dir = ($('ck-dir')?.value || '').trim();
    const nota = ($('ck-nota')?.value || '').trim();
    const lines = Object.entries(cart).map(([id, q], i) => {
      const p = DATA.productos.find(x => x.id === id);
      return (i + 1) + ') ' + p.nombre + ' ×' + q + ' — ' + p.precio + ' USD c/u = ' + (p.precio * q) + ' USD';
    });
    const tasa = Number(t.tasa_cup) || 0;
    let msg = '🛒 *PEDIDO — ' + t.nombre + '*\n━━━━━━━━━━━━\n' + lines.join('\n') + '\n━━━━━━━━━━━━\n*Total: ' + total() + ' USD*';
    if (tasa > 0) msg += ' (≈ ' + Math.round(total() * tasa) + ' CUP)';
    msg += '\n\n👤 ' + nombre;
    if (tel) msg += '\n📞 ' + tel;
    msg += entrega === 'domicilio' ? '\n🚚 Entrega a domicilio: ' + muni + ', ' + dir : '\n🏬 Recogida en tienda';
    if (nota) msg += '\n📝 ' + nota;
    msg += '\n\nEnviado desde ' + location.origin + location.pathname;
    return {msg, nombre, entrega, muni, dir, tel};
  }
  
  function validCk(d) {
    if (!d.nombre) { toast('Escribe tu nombre'); $('ck-nombre')?.focus(); return false; }
    if (d.entrega === 'domicilio' && (!d.muni || !d.dir)) { toast('Completa municipio y dirección'); return false; }
    return true;
  }
  
  function sendOrder() {
    const d = buildMsg();
    if (!validCk(d)) return;
    localStorage.setItem('zulri_checkout', JSON.stringify({nombre: d.nombre, tel: d.tel, muni: d.muni, dir: d.dir}));
    const wa = DATA.tienda.whatsapp || '';
    if (wa) window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(d.msg), '_blank', 'noopener');
    step = 'done';
    renderCart();
  }
  
  async function copyMsg() {
    const d = buildMsg();
    if (!validCk(d)) return;
    try {
      await navigator.clipboard.writeText(d.msg);
      toast('Mensaje copiado ✓');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = d.msg;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast('Mensaje copiado ✓'); } catch { toast('No se pudo copiar'); }
      ta.remove();
    }
  }
  
  function renderDone(body, foot) {
    body.innerHTML = '<div class="done"><div class="done-ico">✓</div><h3>¡Pedido abierto en WhatsApp!</h3><p class="muted">Envía el mensaje que se preparó y coordinamos contigo el pago y la entrega.</p><p class="muted chico">¿No se abrió WhatsApp? Usa «Copiar mensaje» y pégalo en el chat con ' + (DATA.tienda.nombre || '') + '.</p></div>';
    foot.innerHTML = '<button class="btn oro grande" id="ck-copy2">Copiar mensaje del pedido</button><div class="foot-links"><button class="btn ghost" id="done-clear">Vaciar carrito</button><button class="btn ghost" id="done-close">Seguir comprando</button></div>';
    $('ck-copy2')?.addEventListener('click', copyMsg);
    $('done-clear')?.addEventListener('click', () => { clearCart(); step = 'list'; renderCart(); });
    $('done-close')?.addEventListener('click', closeDrawers);
  }
  
  let toastTimer = null;
  function toast(msg, action) {
    const t = $('toast');
    const b = $('toast-act');
    if (!t || !b) return;
    $('toast-msg').textContent = msg;
    if (action) {
      b.textContent = action.label;
      b.hidden = false;
      b.onclick = () => { t.hidden = true; action.fn(); };
    } else {
      b.hidden = true;
      b.onclick = null;
    }
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 4200);
  }
  
  $('cart-btn').addEventListener('click', openCart);
  $('scrim').addEventListener('click', closeDrawers);
  document.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', closeDrawers));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('scrim').hidden) closeDrawers(); });
  $('busca')?.addEventListener('input', renderGrid);
  $('sort')?.addEventListener('change', renderGrid);
  $('soloDisp')?.addEventListener('change', renderGrid);
  $('chip-ofertas')?.addEventListener('click', e => {
    const pressed = e.currentTarget.getAttribute('aria-pressed') === 'true';
    e.currentTarget.setAttribute('aria-pressed', !pressed);
    renderGrid();
  });
  
  loadCatalog();
})();