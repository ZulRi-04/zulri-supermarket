/* ZulRi — panel del vendedor: CRUD, fotos, reordenar, lotes, publicar en GitHub */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const K = {pass: 'zulri_pass', draft: 'zulri_draft', gh: 'zulri_gh', pend: 'zulri_pend', dirty: 'zulri_dirty', view: 'zulri_aview'};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'producto';
const clone = o => JSON.parse(JSON.stringify(o));
const toast = (m, a) => window.ZR ? ZR.toast(m, a) : alert(m);

let draft = null, pend = {}, editId = null, sel = new Set(), undoBuf = null, dragId = null;
let AF = {q: '', estado: 'todos', sort: 'manual'};
try { Object.assign(AF, JSON.parse(localStorage.getItem(K.view)) || {}); } catch {}

const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
function saveDraft() {
  localStorage.setItem(K.draft, JSON.stringify(draft));
  localStorage.setItem(K.pend, JSON.stringify(pend));
  localStorage.setItem(K.dirty, '1');
  $('#borrador-aviso').hidden = false;
}

/* ---------- acceso ---------- */
function ruta() {
  const abierto = location.hash === '#admin';
  $('#admin').hidden = !abierto;
  document.body.classList.toggle('lock', abierto);
  if (abierto) puerta();
}
function puerta() {
  const ok = sessionStorage.getItem('zulri_unlock') === '1';
  $('#gate').hidden = ok; $('#panel').hidden = !ok; $('#a-bloquear').hidden = !ok;
  if (ok) { iniciar(); return; }
  const hay = !!localStorage.getItem(K.pass);
  $('#gate-msg').textContent = hay ? 'Introduce tu clave del panel.' : 'Primera vez en este dispositivo: crea una clave (mín. 4 caracteres).';
  $('#gate-btn').textContent = hay ? 'Entrar' : 'Crear clave y entrar';
}
$('#gate-form').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('#gate-pass').value, g = localStorage.getItem(K.pass);
  if (!g) { if (v.length < 4) return toast('La clave debe tener al menos 4 caracteres.'); localStorage.setItem(K.pass, v); }
  else if (v !== g) return toast('Clave incorrecta.');
  sessionStorage.setItem('zulri_unlock', '1');
  $('#gate-pass').value = ''; puerta();
});
$('#a-bloquear').addEventListener('click', () => { sessionStorage.removeItem('zulri_unlock'); puerta(); });

/* ---------- datos ---------- */
async function iniciar() {
  if (!draft) {
    draft = leer(K.draft, null);
    pend = leer(K.pend, {});
    if (!draft) {
      if (window.ZR && ZR.data) draft = clone(ZR.data);
      else {
        try { const r = await fetch('data/products.json', {cache: 'no-store'}); draft = await r.json(); }
        catch { draft = {tienda: {nombre: 'ZulRi Supermarket', whatsapp: '5353745048', tasa_cup: 0}, productos: []}; }
      }
    }
    $('#borrador-aviso').hidden = localStorage.getItem(K.dirty) !== '1';
  }
  const g = leer(K.gh, {});
  $('#g-usuario').value = g.usuario || ''; $('#g-repo').value = g.repo || '';
  $('#g-rama').value = g.rama || 'main'; $('#g-token').value = g.token || '';
  $('#a-busca').value = AF.q; $('#a-sort').value = AF.sort;
  renderFiltros(); renderLista(); renderTienda(); renderPend();
}

/* ---------- pestañas ---------- */
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('activa', x === b));
  document.querySelectorAll('.tab-cuerpo').forEach(c => c.hidden = c.id !== 'tab-' + b.dataset.tab);
}));

/* ---------- lista admin ---------- */
function adminVisible() {
  let list = draft.productos.map((p, i) => ({p, i}));
  if (AF.estado === 'disponibles') list = list.filter(x => x.p.disponible);
  if (AF.estado === 'agotados') list = list.filter(x => !x.p.disponible);
  if (AF.estado === 'sinfoto') list = list.filter(x => !x.p.foto && !pend[x.p.id]);
  if (AF.q) list = list.filter(x => norm(x.p.nombre + ' ' + (x.p.categoria || '')).includes(norm(AF.q)));
  if (AF.sort === 'nombre') list.sort((a, b) => a.p.nombre.localeCompare(b.p.nombre, 'es'));
  if (AF.sort === 'precio-asc') list.sort((a, b) => a.p.precio - b.p.precio);
  if (AF.sort === 'precio-desc') list.sort((a, b) => b.p.precio - a.p.precio);
  return list;
}
function renderFiltros() {
  const n = draft.productos.length;
  const c = {
    todos: n,
    disponibles: draft.productos.filter(p => p.disponible).length,
    agotados: draft.productos.filter(p => !p.disponible).length,
    sinfoto: draft.productos.filter(p => !p.foto && !pend[p.id]).length
  };
  const lbl = {todos: 'Todos', disponibles: 'Disponibles', agotados: 'Agotados', sinfoto: 'Sin foto'};
  $('#a-filtros').innerHTML = Object.keys(lbl).map(k =>
    `<button class="chip ${AF.estado === k ? 'activa' : ''}" data-af="${k}">${lbl[k]} (${c[k]})</button>`).join('');
}
function renderLista() {
  $('#cats-dl').innerHTML = [...new Set(draft.productos.map(p => p.categoria).filter(Boolean))].map(c => `<option value="${esc(c)}">`).join('');
  const list = adminVisible();
  const canDrag = AF.sort === 'manual' && AF.estado === 'todos' && !AF.q;
  $('#a-lista').innerHTML = list.map(({p}) => {
    const img = pend[p.id] || p.foto;
    return `<div class="prod-row" data-id="${esc(p.id)}" ${canDrag ? 'draggable="true"' : ''}>
      ${canDrag ? '<span class="pr-grip" title="Arrastra para reordenar">⠿</span>' : ''}
      <input type="checkbox" class="pr-check" data-sel="${esc(p.id)}" ${sel.has(p.id) ? 'checked' : ''} aria-label="Seleccionar ${esc(p.nombre)}" style="accent-color:var(--oro)">
      <div class="pr-thumb">${img ? `<img src="${esc(img)}" alt="">` : `<div class="tile">${ZR.glyph(p.categoria)}</div>`}</div>
      <span class="pr-info"><b>${esc(p.nombre)}</b><span>${Number(p.precio).toLocaleString('es-ES')} USD · ${esc(p.categoria || 'sin categoría')}${p.disponible ? '' : ' · <span class="off">AGOTADO</span>'}${p.destacado ? ' · ★' : ''}</span></span>
      <span class="pr-acts">
        ${canDrag ? `<button class="btn mini gris" data-mv="-1" data-id="${esc(p.id)}" aria-label="Subir">▲</button><button class="btn mini gris" data-mv="1" data-id="${esc(p.id)}" aria-label="Bajar">▼</button>` : ''}
        <button class="btn mini gris" data-edit="${esc(p.id)}">Editar</button>
        <button class="btn mini danger" data-del="${esc(p.id)}">✕</button>
      </span>
    </div>`;
  }).join('') || '<p class="muted" style="padding:14px 4px">No hay productos que coincidan.</p>';
  renderBulk();
}
function renderBulk() {
  const bar = $('#bulk-bar');
  bar.hidden = sel.size === 0;
  $('#bulk-count').textContent = `${sel.size} seleccionado${sel.size === 1 ? '' : 's'}`;
  const vis = adminVisible().map(x => x.p.id);
  $('#sel-all').checked = vis.length > 0 && vis.every(id => sel.has(id));
}
$('#a-busca').addEventListener('input', e => { AF.q = e.target.value; localStorage.setItem(K.view, JSON.stringify(AF)); renderLista(); });
$('#a-sort').addEventListener('change', e => { AF.sort = e.target.value; localStorage.setItem(K.view, JSON.stringify(AF)); renderLista(); });
$('#a-filtros').addEventListener('click', e => {
  const b = e.target.closest('[data-af]'); if (!b) return;
  AF.estado = b.dataset.af; localStorage.setItem(K.view, JSON.stringify(AF));
  renderFiltros(); renderLista();
});
$('#sel-all').addEventListener('change', e => {
  adminVisible().forEach(x => e.target.checked ? sel.add(x.p.id) : sel.delete(x.p.id));
  renderLista();
});
$('#bulk-clear').addEventListener('click', () => { sel.clear(); renderLista(); });
$('#bulk-on').addEventListener('click', () => bulkSet(true));
$('#bulk-off').addEventListener('click', () => bulkSet(false));
function bulkSet(v) {
  draft.productos.forEach(p => { if (sel.has(p.id)) p.disponible = v; });
  saveDraft(); renderFiltros(); renderLista();
  toast(`${sel.size} producto(s) marcados ${v ? 'disponibles' : 'agotados'}`);
}
$('#bulk-del').addEventListener('click', () => {
  const items = [];
  draft.productos.forEach((p, i) => { if (sel.has(p.id)) items.push({p: clone(p), i}); });
  if (!items.length) return;
  if (!confirm(`¿Borrar ${items.length} producto(s)?`)) return;
  undoBuf = items;
  draft.productos = draft.productos.filter(p => !sel.has(p.id));
  items.forEach(x => delete pend[x.p.id]);
  sel.clear(); saveDraft(); renderFiltros(); renderLista();
  toast(`${items.length} producto(s) borrados`, {label: 'Deshacer', fn: undoDelete});
});
function undoDelete() {
  if (!undoBuf) return;
  undoBuf.sort((a, b) => a.i - b.i).forEach(x => draft.productos.splice(Math.min(x.i, draft.productos.length), 0, x.p));
  undoBuf = null; saveDraft(); renderFiltros(); renderLista();
}
$('#a-lista').addEventListener('click', e => {
  const mv = e.target.closest('[data-mv]');
  if (mv) {
    const i = draft.productos.findIndex(p => p.id === mv.dataset.id);
    const j = i + Number(mv.dataset.mv);
    if (j < 0 || j >= draft.productos.length) return;
    [draft.productos[i], draft.productos[j]] = [draft.productos[j], draft.productos[i]];
    saveDraft(); renderLista(); return;
  }
  const ed = e.target.closest('[data-edit]');
  if (ed) { abrirForm(draft.productos.find(p => p.id === ed.dataset.edit)); return; }
  const del = e.target.closest('[data-del]');
  if (del) {
    const i = draft.productos.findIndex(p => p.id === del.dataset.del);
    if (i < 0) return;
    const p = draft.productos[i];
    if (!confirm(`¿Borrar "${p.nombre}"?`)) return;
    undoBuf = [{p: clone(p), i}];
    draft.productos.splice(i, 1); delete pend[p.id]; sel.delete(p.id);
    saveDraft(); renderFiltros(); renderLista();
    toast('Producto borrado', {label: 'Deshacer', fn: undoDelete});
  }
});
$('#a-lista').addEventListener('change', e => {
  const c = e.target.closest('[data-sel]'); if (!c) return;
  c.checked ? sel.add(c.dataset.sel) : sel.delete(c.dataset.sel);
  renderBulk();
});

/* ---------- arrastrar para reordenar ---------- */
$('#a-lista').addEventListener('dragstart', e => {
  const row = e.target.closest('.prod-row'); if (!row) return;
  dragId = row.dataset.id; row.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  try { e.dataTransfer.setData('text/plain', dragId); } catch {}
});
$('#a-lista').addEventListener('dragover', e => {
  if (!dragId) return;
  e.preventDefault();
  const row = e.target.closest('.prod-row');
  document.querySelectorAll('.prod-row').forEach(r => r.classList.remove('drop-before', 'drop-after'));
  if (!row || row.dataset.id === dragId) return;
  const r = row.getBoundingClientRect();
  row.classList.add(e.clientY < r.top + r.height / 2 ? 'drop-before' : 'drop-after');
});
$('#a-lista').addEventListener('drop', e => {
  e.preventDefault();
  const row = e.target.closest('.prod-row');
  if (!row || !dragId || row.dataset.id === dragId) return;
  const r = row.getBoundingClientRect();
  const before = e.clientY < r.top + r.height / 2;
  const from = draft.productos.findIndex(p => p.id === dragId);
  const item = draft.productos.splice(from, 1)[0];
  let to = draft.productos.findIndex(p => p.id === row.dataset.id);
  if (!before) to++;
  draft.productos.splice(to, 0, item);
  dragId = null; saveDraft(); renderLista();
});
$('#a-lista').addEventListener('dragend', () => {
  dragId = null;
  document.querySelectorAll('.prod-row').forEach(r => r.classList.remove('dragging', 'drop-before', 'drop-after'));
});

/* ---------- formulario producto ---------- */
function abrirForm(p) {
  editId = p ? p.id : null;
  $('#f-titulo').textContent = p ? 'Editar producto' : 'Nuevo producto';
  $('#f-nombre').value = p?.nombre || '';
  $('#f-precio').value = p?.precio ?? '';
  $('#f-anterior').value = p?.precio_anterior ?? '';
  $('#f-categoria').value = p?.categoria || '';
  $('#f-descripcion').value = p?.descripcion || '';
  $('#f-disponible').checked = p ? p.disponible !== false : true;
  $('#f-destacado').checked = !!p?.destacado;
  $('#f-foto').value = '';
  const img = p ? (pend[p.id] || p.foto) : '';
  $('#f-preview').hidden = !img; if (img) $('#f-preview').src = img;
  $('#f-quitarfoto').hidden = !img;
  $('#a-form').hidden = false;
  $('#a-form').scrollIntoView({behavior: 'smooth', block: 'nearest'});
  $('#f-nombre').focus();
}
$('#a-nuevo').addEventListener('click', () => abrirForm(null));
$('#f-cancelar').addEventListener('click', () => { $('#a-form').hidden = true; editId = null; delete pend.__nuevo; });

const comprimir = file => new Promise((res, rej) => {
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const max = 1200, k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    res(c.toDataURL('image/jpeg', 0.82));
  };
  img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('imagen')); };
  img.src = url;
});
$('#f-foto').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = await comprimir(f);
    pend[editId || '__nuevo'] = d;
    $('#f-preview').src = d; $('#f-preview').hidden = false; $('#f-quitarfoto').hidden = false;
  } catch { toast('No se pudo leer esa imagen.'); }
});
$('#f-quitarfoto').addEventListener('click', () => {
  delete pend[editId || '__nuevo'];
  if (editId) { const p = draft.productos.find(x => x.id === editId); if (p) p.foto = ''; }
  $('#f-preview').hidden = true; $('#f-quitarfoto').hidden = true; $('#f-foto').value = '';
});
$('#a-form').addEventListener('submit', e => {
  e.preventDefault();
  const nombre = $('#f-nombre').value.trim();
  const precio = parseFloat($('#f-precio').value);
  if (!nombre || !(precio >= 0)) return toast('Pon nombre y precio.');
  const anterior = parseFloat($('#f-anterior').value);
  const id = editId || slug(nombre) + '-' + Date.now().toString(36);
  if (pend.__nuevo) { pend[id] = pend.__nuevo; delete pend.__nuevo; }
  const prod = {
    id, nombre, precio,
    precio_anterior: (anterior > precio) ? anterior : null,
    categoria: $('#f-categoria').value.trim(),
    descripcion: $('#f-descripcion').value.trim(),
    foto: pend[id] ? `images/${id}.jpg` : (draft.productos.find(x => x.id === id)?.foto || ''),
    disponible: $('#f-disponible').checked,
    destacado: $('#f-destacado').checked
  };
  if (prod.destacado) draft.productos.forEach(p => { if (p.id !== id) p.destacado = false; });
  const i = draft.productos.findIndex(x => x.id === id);
  if (i >= 0) draft.productos[i] = prod; else draft.productos.unshift(prod);
  saveDraft(); renderFiltros(); renderLista();
  $('#a-form').hidden = true; editId = null;
  toast('Guardado en borrador. Recuerda Publicar.');
});

/* ---------- tienda ---------- */
function renderTienda() {
  const t = draft.tienda || {};
  $('#s-nombre').value = t.nombre || ''; $('#s-eslogan').value = t.eslogan || '';
  $('#s-whatsapp').value = t.whatsapp || ''; $('#s-ubicacion').value = t.ubicacion || '';
  $('#s-horario').value = t.horario || ''; $('#s-tasa').value = t.tasa_cup ?? 0;
}
$('#s-form').addEventListener('submit', e => {
  e.preventDefault();
  draft.tienda = {
    nombre: $('#s-nombre').value.trim(), eslogan: $('#s-eslogan').value.trim(),
    whatsapp: $('#s-whatsapp').value.replace(/\D/g, ''), ubicacion: $('#s-ubicacion').value.trim(),
    horario: $('#s-horario').value.trim(), tasa_cup: Number($('#s-tasa').value) || 0
  };
  saveDraft(); toast('Datos guardados. Publica para que se vean.');
});

/* ---------- GitHub ---------- */
const ghConf = () => ({
  usuario: $('#g-usuario').value.trim(), repo: $('#g-repo').value.trim(),
  rama: $('#g-rama').value.trim() || 'main', token: $('#g-token').value.trim()
});
const ghH = t => ({Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json'});
const b64utf8 = s => {
  const b = new TextEncoder().encode(s); let bin = '';
  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(bin);
};
async function shaDe(g, path) {
  const r = await fetch(`https://api.github.com/repos/${g.usuario}/${g.repo}/contents/${path}?ref=${g.rama}`, {headers: ghH(g.token)});
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('GET ' + path + ' → ' + r.status);
  return (await r.json()).sha;
}
async function subirArchivo(g, path, b64, mensaje) {
  for (let intento = 0; intento < 2; intento++) {
    const sha = await shaDe(g, path);
    const body = {message: mensaje, content: b64, branch: g.rama};
    if (sha) body.sha = sha;
    const r = await fetch(`https://api.github.com/repos/${g.usuario}/${g.repo}/contents/${path}`, {
      method: 'PUT', headers: {...ghH(g.token), 'Content-Type': 'application/json'}, body: JSON.stringify(body)
    });
    if (r.ok) return;
    if (r.status === 409 && intento === 0) continue;
    const d = await r.json().catch(() => ({}));
    throw new Error(`${r.status}: ${d.message || 'error de GitHub'}`);
  }
}
$('#g-form').addEventListener('submit', e => {
  e.preventDefault(); localStorage.setItem(K.gh, JSON.stringify(ghConf())); toast('Conexión guardada en este dispositivo.');
});
$('#g-probar').addEventListener('click', async () => {
  const g = ghConf(), est = $('#g-estado');
  if (!g.usuario || !g.repo || !g.token) return est.textContent = 'Completa usuario, repo y token.';
  est.textContent = 'Probando…';
  try {
    const r = await fetch(`https://api.github.com/repos/${g.usuario}/${g.repo}`, {headers: ghH(g.token)});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    est.textContent = `✅ Conectado a ${j.full_name} (rama por defecto: ${j.default_branch}).`;
  } catch (e) { est.textContent = '❌ ' + e.message + '. Revisa usuario, repo y que el token tenga Contents: Read and write.'; }
});
$('#pub-github').addEventListener('click', async () => {
  const g = leer(K.gh, null) || ghConf();
  if (!g.token || !g.usuario || !g.repo) return toast('Primero configura y guarda la conexión con GitHub.');
  const btn = $('#pub-github'); btn.disabled = true; const txt = btn.textContent;
  try {
    const ids = Object.keys(pend);
    for (let i = 0; i < ids.length; i++) {
      btn.textContent = `Subiendo foto ${i + 1}/${ids.length}…`;
      await subirArchivo(g, `images/${ids[i]}.jpg`, pend[ids[i]].split(',')[1], `Foto ${ids[i]}`);
    }
    btn.textContent = 'Subiendo catálogo…';
    await subirArchivo(g, 'data/products.json', b64utf8(JSON.stringify(draft, null, 2)), 'Actualiza catálogo ZulRi');
    pend = {}; localStorage.setItem(K.pend, '{}'); localStorage.removeItem(K.dirty);
    $('#borrador-aviso').hidden = true; renderPend();
    $('#pub-msg').textContent = '✅ Publicado. GitHub Pages tarda ~1 minuto. Recarga la tienda para verlo.';
    toast('✅ Publicado en GitHub');
  } catch (e) { toast('❌ Error al publicar: ' + e.message); }
  btn.disabled = false; btn.textContent = txt;
});
const descargar = (nombre, blob) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$('#pub-json').addEventListener('click', () => descargar('products.json', new Blob([JSON.stringify(draft, null, 2)], {type: 'application/json'})));
function renderPend() {
  $('#pub-imgs').innerHTML = Object.keys(pend).map(id =>
    `<p><button class="btn mini gris" data-img="${esc(id)}">⬇ Foto ${esc(id)}.jpg</button></p>`).join('');
}
$('#pub-imgs').addEventListener('click', async e => {
  const b = e.target.closest('[data-img]'); if (!b) return;
  const blob = await (await fetch(pend[b.dataset.img])).blob();
  descargar(b.dataset.img + '.jpg', blob);
});
$('#a-recargar').addEventListener('click', async () => {
  if (!confirm('¿Descartar el borrador local y recargar lo publicado en el sitio?')) return;
  localStorage.removeItem(K.draft); localStorage.removeItem(K.pend); localStorage.removeItem(K.dirty);
  draft = null; pend = {}; sel.clear();
  await iniciar(); $('#borrador-aviso').hidden = true;
  toast('Borrador descartado. Datos recargados del sitio.');
});

addEventListener('hashchange', ruta);
ruta();
})();