/* ZulRi Supermarket — catálogo + carrito */
(function() {
  'use strict';
  
  const $ = id => document.getElementById(id);
  let DATA = null;
  let cart = JSON.parse(localStorage.getItem('zulri_cart') || '{}');
  
  // Cargar catálogo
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
    if (!p.disponible) return alert('Ese producto está agotado');
    cart[id] = Math.min(99, (cart[id] || 0) + (qty || 1));
    localStorage.setItem('zulri_cart', JSON.stringify(cart));
    renderBadge();
    fly(src);
    alert('Añadido: ' + p.nombre);
  }
  
  function renderBadge() {
    const n = Object.values(cart).reduce((a, b) => a + b, 0);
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
  
  function openDetail(id) {
    const p = DATA.productos.find(x => x.id === id);
    if (!p) return;
    const a = p.precio_anterior && p.precio_anterior > p.precio ? Math.round((1 - p.precio / p.precio_anterior) * 100) : 0;
    const body = $('d-body');
    if (!body) return;
    body.innerHTML = '<div class="d-tile"><div class="tile"><svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg></div></div><span class="d-cat">' + (p.categoria || '') + '</span><h3 class="d-name">' + p.nombre + '</h3><p class="d-desc">' + (p.descripcion || '') + '</p><div class="d-price">' + p.precio + ' USD' + (a > 0 ? '<span class="antes">' + p.precio_anterior + ' USD</span>' : '') + '</div><div><span class="pill ' + (p.disponible ? 'ok' : 'off') + '"><i></i>' + (p.disponible ? 'Disponible' : 'Agotado') + '</span></div><div class="d-acts"><button class="btn oro" id="d-add" ' + (p.disponible ? '' : 'disabled') + '>' + (p.disponible ? 'Añadir al carrito 🛒' : 'No disponible') + '</button></div>';
    const addBtn = $('d-add');
    if (addBtn) addBtn.addEventListener('click', () => { addToCart(id, 1, addBtn); closeDrawers(); });
    openDrawer($('detail'));
  }
  
  function openDrawer(el) {
    $('scrim').hidden = false;
    el.hidden = false;
    document.body.classList.add('lock');
  }
  
  function closeDrawers() {
    $('detail').hidden = true;
    $('cart').hidden = true;
    $('scrim').hidden = true;
    document.body.classList.remove('lock');
  }
  
  $('cart-btn').addEventListener('click', () => {
    alert('Carrito: ' + Object.keys(cart).length + ' productos. Total: ' + Object.entries(cart).reduce((sum, [id, q]) => {
      const p = DATA.productos.find(x => x.id === id);
      return sum + (p ? p.precio * q : 0);
    }, 0) + ' USD');
  });
  
  $('scrim').addEventListener('click', closeDrawers);
  document.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', closeDrawers));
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