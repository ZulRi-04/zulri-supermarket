(function(){
'use strict';
const $=id=>document.getElementById(id);
const MUNICIPIOS=['Artemisa','Alquízar','Bauta','Caimito','Candelaria','Guanajay','Güira de Melena','Mariel','San Antonio de los Baños','San Cristóbal','Bahía Honda'];
let DATA=null,cart=JSON.parse(localStorage.getItem('zulri_cart')||'{}');
let dQty=1,dId=null,lastFocus=null,undoCart=null,curPhotos=[],curIdx=0,started=false;
let cartView='list',drawerOpen=false;

function setDark(d){document.documentElement.classList.toggle('dark',d);localStorage.setItem('zulri_dark_mode',d?'true':'false');const t=$('dark-toggle');if(t)t.checked=d;}
setDark(localStorage.getItem('zulri_dark_mode')==='true');
const dt=$('dark-toggle');if(dt)dt.addEventListener('change',()=>setDark(dt.checked));
function photosOf(p){if(Array.isArray(p.fotos)&&p.fotos.length)return p.fotos;if(typeof p.foto==='string'&&p.foto)return[p.foto];return[];}
async function loadCatalog(){
  try{const r=await fetch('data/products.json?t='+Date.now());if(!r.ok)throw new Error('HTTP '+r.status);
    DATA=await r.json();renderStore();renderCategorias();renderBadge();}catch(e){console.error(e);toast('No se pudo cargar el catálogo');}
}
window.zulriStart=function(){if(started)return;started=true;loadCatalog();};
function renderStore(){
  const t=DATA.tienda||{},wa=t.whatsapp||'';
  if(wa){const link='https://wa.me/'+wa+'?text='+encodeURIComponent('Hola '+t.nombre+' 👋 Vengo de su catálogo web y quiero hacer un pedido.');
    ['h-wa','f-wa'].forEach(i=>{const e=$(i);if(e){e.href=link;e.hidden=false;}});}
  const u=$('f-ubic');if(u)u.textContent=t.ubicacion||'';
  const h=$('f-horario');if(h)h.textContent=t.horario||'';
}
function renderCategorias(){
  const c=$('categorias-container');if(!c)return;
  const cats=[...new Set(DATA.productos.map(p=>p.categoria).filter(Boolean))].sort();
  c.innerHTML=cats.map(cat=>{
    const ps=DATA.productos.filter(p=>p.categoria===cat);
    return '<section class="categoria-section"><div class="categoria-header"><h2 class="categoria-titulo">'+cat+'</h2><p class="categoria-subtitulo">'+ps.length+' producto'+(ps.length!==1?'s':'')+'</p></div><div class="categoria-scroll">'+ps.map(p=>{
      const ph=photosOf(p)[0]||'';
      const a=p.precio_anterior&&p.precio_anterior>p.precio?Math.round((1-p.precio/p.precio_anterior)*100):0;
      const badge=!p.disponible?'<span class="product-badge agotado">AGOTADO</span>':a>0?'<span class="product-badge offer">−'+a+'%</span>':'';
      return '<article class="product-card '+(p.disponible?'':'agotada')+'" data-id="'+p.id+'"><div class="product-image">'+(ph?'<img src="'+ph+'" alt="'+p.nombre+'">':'<svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg>')+badge+'</div><div class="product-info"><div class="product-cat">'+p.categoria+'</div><h3 class="product-name">'+p.nombre+'</h3><p class="product-desc">'+(p.descripcion||'')+'</p><div class="product-price">'+p.precio+' USD'+(a>0?'<span class="antes">'+p.precio_anterior+'</span>':'')+'</div><div class="product-actions"><button class="btn oro" data-add="'+p.id+'" '+(p.disponible?'':'disabled')+'>'+(p.disponible?'Añadir 🛒':'Agotado')+'</button><button class="icon-btn" data-info="'+p.id+'">👁</button></div></div></article>';
    }).join('')+'</div></section>';
  }).join('');
  document.querySelectorAll('[data-add]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();addToCart(b.dataset.add,1,b);}));
  document.querySelectorAll('[data-info]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();openDetail(b.dataset.info);}));
  document.querySelectorAll('.product-card').forEach(c=>c.addEventListener('click',()=>openDetail(c.dataset.id)));
}
function addToCart(id,q,src){
  const p=DATA.productos.find(x=>x.id===id);if(!p)return;
  if(!p.disponible)return toast('Ese producto está agotado');
  cart[id]=Math.min(99,(cart[id]||0)+(q||1));localStorage.setItem('zulri_cart',JSON.stringify(cart));
  renderBadge();fly(src);toast('Añadido: '+p.nombre,{label:'Ver carrito',fn:openCart});
}
function setQty(id,q){if(q<=0)return removeLine(id);cart[id]=Math.min(99,q);localStorage.setItem('zulri_cart',JSON.stringify(cart));renderBadge();renderCart();}
function removeLine(id){
  const p=DATA.productos.find(x=>x.id===id);undoCart={items:{[id]:cart[id]}};delete cart[id];
  localStorage.setItem('zulri_cart',JSON.stringify(cart));renderBadge();renderCart();
  toast('Quitado: '+(p?p.nombre:'producto'),{label:'Deshacer',fn:()=>{Object.assign(cart,undoCart.items);localStorage.setItem('zulri_cart',JSON.stringify(cart));renderBadge();renderCart();}});
}
function clearCart(){if(!units())return;undoCart={items:Object.assign({},cart)};cart={};localStorage.setItem('zulri_cart',JSON.stringify(cart));renderBadge();renderCart();
  toast('Carrito vaciado',{label:'Deshacer',fn:()=>{cart=Object.assign({},undoCart.items);localStorage.setItem('zulri_cart',JSON.stringify(cart));renderBadge();renderCart();}});}
function units(){return Object.values(cart).reduce((a,b)=>a+b,0);}
function total(){return Object.entries(cart).reduce((a,[id,q])=>{const p=DATA.productos.find(x=>x.id===id);return a+(p?p.precio*q:0);},0);}
function renderBadge(){const n=units(),b=$('cart-count');if(b){b.textContent=n;b.hidden=n===0;}}
function fly(src){
  if(!src||!src.animate)return;const a=src.getBoundingClientRect(),b=$('cart-btn').getBoundingClientRect();
  const d=document.createElement('i');
  d.style.cssText='position:fixed;z-index:105;width:11px;height:11px;border-radius:50%;background:linear-gradient(140deg,#2997ff,#00c9b7);box-shadow:0 0 16px rgba(41,151,255,.9);pointer-events:none;left:'+(a.left+a.width/2)+'px;top:'+(a.top+a.height/2)+'px';
  document.body.appendChild(d);
  d.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+(b.left+b.width/2-a.left-a.width/2)+'px,'+(b.top+b.height/2-a.top-a.height/2)+'px) scale(.4)',opacity:.6}],{duration:550,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish=()=>d.remove();
}
function openPhotoModal(ph,i){curPhotos=ph;curIdx=i;paintPhoto();$('photo-modal').hidden=false;document.body.classList.add('lock');history.pushState({photo:true},'');}
function closePhotoModal(){$('photo-modal').hidden=true;if($('scrim').hidden)document.body.classList.remove('lock');}
function paintPhoto(){$('photo-modal-img').src=curPhotos[curIdx];$('photo-counter').textContent=(curIdx+1)+' / '+curPhotos.length;
  $('photo-prev').style.visibility=curIdx>0?'visible':'hidden';$('photo-next').style.visibility=curIdx<curPhotos.length-1?'visible':'hidden';}
$('photo-modal-close').addEventListener('click',()=>{closePhotoModal();if(history.state&&history.state.photo)history.back();});
$('photo-modal-overlay').addEventListener('click',()=>{closePhotoModal();if(history.state&&history.state.photo)history.back();});
$('photo-prev').addEventListener('click',()=>{if(curIdx>0){curIdx--;paintPhoto();}});
$('photo-next').addEventListener('click',()=>{if(curIdx<curPhotos.length-1){curIdx++;paintPhoto();}});
function openDrawer(el){lastFocus=document.activeElement;$('detail').hidden=true;$('cart').hidden=true;$('scrim').hidden=false;el.hidden=false;document.body.classList.add('lock');drawerOpen=true;history.pushState({drawer:true},'');}
function closeDrawers(){$('detail').hidden=true;$('cart').hidden=true;$('scrim').hidden=true;document.body.classList.remove('lock');drawerOpen=false;cartView='list';if(lastFocus&&lastFocus.focus)lastFocus.focus();}
function openCart(){cartView='list';renderCart();openDrawer($('cart'));}
function openDetail(id){
  const p=DATA.productos.find(x=>x.id===id);if(!p)return;dId=id;dQty=1;
  const a=p.precio_anterior&&p.precio_anterior>p.precio?Math.round((1-p.precio/p.precio_anterior)*100):0;
  const ph=photosOf(p),b=$('d-body');let h='';
  $('d-cat').textContent=p.nombre;
  if(ph.length){h+='<div class="detail-carousel" id="detail-carousel">'+ph.map((u,i)=>'<img src="'+u+'" alt="'+p.nombre+'" data-pi="'+i+'">').join('')+'</div>';
    if(ph.length>1)h+='<div class="detail-dots" id="detail-dots">'+ph.map((_,i)=>'<span class="'+(i===0?'active':'')+'"></span>').join('')+'</div>';}
  else h+='<div style="aspect-ratio:16/10;background:var(--surface-2);border-radius:12px;display:grid;place-items:center;margin-bottom:14px"><svg viewBox="0 0 64 64" style="width:46%;height:46%;opacity:.28"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg></div>';
  h+='<span class="d-cat">'+(p.categoria||'')+'</span><h3 class="d-name">'+p.nombre+'</h3><p class="d-desc">'+(p.descripcion||'')+'</p><div class="d-price">'+p.precio+' USD'+(a>0?'<span class="antes">'+p.precio_anterior+'</span>':'')+'</div><div><span class="pill '+(p.disponible?'ok':'off')+'"><i></i>'+(p.disponible?'Disponible':'Agotado')+'</span></div><div class="d-acts"><div class="qty"><button class="qty-btn" data-dq="-1">−</button><span class="qty-val" id="d-qty">1</span><button class="qty-btn" data-dq="1">+</button></div><button class="btn oro" id="d-add" '+(p.disponible?'':'disabled')+'>'+(p.disponible?'Añadir al carrito 🛒':'No disponible')+'</button></div>';
  b.innerHTML=h;
  b.querySelectorAll('.detail-carousel img').forEach(im=>im.addEventListener('click',()=>openPhotoModal(ph,+im.dataset.pi)));
  b.querySelectorAll('[data-dq]').forEach(x=>x.addEventListener('click',()=>{dQty=Math.min(99,Math.max(1,dQty+ +x.dataset.dq));$('d-qty').textContent=dQty;}));
  const ab=$('d-add');if(ab)ab.addEventListener('click',()=>{addToCart(dId,dQty,ab);closeDrawers();});
  const car=$('detail-carousel'),dots=$('detail-dots');
  if(car&&dots&&ph.length>1)car.addEventListener('scroll',()=>{const i=Math.round(car.scrollLeft/car.offsetWidth);dots.querySelectorAll('span').forEach((d,j)=>d.classList.toggle('active',j===i));});
  openDrawer($('detail'));
}
function cartBack(){
  if(cartView==='checkout'){cartView='list';renderCart();return;}
  if(cartView==='done'){cartView='list';renderCart();return;}
  closeDrawers();if(history.state&&history.state.drawer)history.back();
}
$('cart-back').addEventListener('click',cartBack);
function renderCart(){
  cartView='list';$('cart-title').textContent='🛒 Tu carrito';
  const b=$('cart-body'),f=$('cart-foot');if(!b||!f)return;const ids=Object.keys(cart);
  if(!ids.length){b.innerHTML='<div class="cart-empty"><span class="big">🛒</span><p>Tu carrito está vacío.<br>Añade productos del catálogo.</p><button class="btn oro" data-close>Ver productos</button></div>';f.innerHTML='';bindClose();return;}
  b.innerHTML=ids.map(id=>{const p=DATA.productos.find(x=>x.id===id);if(!p)return '';const q=cart[id],ph=photosOf(p)[0]||'';
    return '<div class="cart-line"><div class="cl-thumb">'+(ph?'<img src="'+ph+'">':'📷')+'</div><div class="cl-info"><span class="cl-name">'+p.nombre+'</span><span class="cl-price">'+p.precio+' USD c/u</span><div class="qty"><button class="qty-btn" data-cq="-1" data-id="'+id+'">−</button><span class="qty-val">'+q+'</span><button class="qty-btn" data-cq="1" data-id="'+id+'">+</button></div></div><span class="cl-total">'+(p.precio*q)+' USD</span><button class="cl-rm" data-crm="'+id+'">🗑</button></div>';}).join('');
  const t=Number(DATA.tienda.tasa_cup)||0;
  f.innerHTML='<div class="tot-row"><span class="muted">'+units()+' artículo'+(units()===1?'':'s')+'</span><span class="tot">'+total()+' USD</span></div>'+(t>0?'<div class="tot-row"><span class="muted">Aprox. en CUP</span><span class="muted">≈ '+Math.round(total()*t)+' CUP</span></div>':'')+'<button class="btn oro grande" id="go-check">Finalizar pedido →</button><div class="foot-links"><button class="btn ghost" id="clear-cart">Vaciar</button><button class="btn ghost" data-close>Seguir comprando</button></div>';
  b.querySelectorAll('[data-cq]').forEach(x=>x.addEventListener('click',()=>setQty(x.dataset.id,(cart[x.dataset.id]||0)+ +x.dataset.cq)));
  b.querySelectorAll('[data-crm]').forEach(x=>x.addEventListener('click',()=>removeLine(x.dataset.crm)));
  const g=$('go-check');if(g)g.addEventListener('click',()=>renderCheckout(b,f));
  const c=$('clear-cart');if(c)c.addEventListener('click',clearCart);
  bindClose();
}
function renderCheckout(b,f){
  cartView='checkout';$('cart-title').textContent='Datos del pedido';
  const c=JSON.parse(localStorage.getItem('zulri_checkout')||'{}');
  const opts='<option value="">Selecciona un municipio…</option>'+MUNICIPIOS.map(m=>'<option value="'+m+'"'+(c.muni===m?' selected':'')+'>'+m+'</option>').join('');
  b.innerHTML='<label class="field">Nombre y apellidos *<input id="ck-nombre" value="'+(c.nombre||'')+'" placeholder="Tu nombre completo"></label>'+
    '<label class="field">Número de carnet de identidad *<input id="ck-carnet" value="'+(c.carnet||'')+'" inputmode="numeric" maxlength="11" placeholder="11 dígitos"></label>'+
    '<div class="radios"><label class="radio"><input type="radio" name="ck-entrega" value="domicilio" checked> 🚚 Domicilio</label><label class="radio"><input type="radio" name="ck-entrega" value="recogida"> 🏬 Recogida</label></div>'+
    '<div id="ck-addr"><label class="field">Municipio *<select id="ck-muni">'+opts+'</select></label><label class="field">Dirección / referencia *<input id="ck-dir" value="'+(c.dir||'')+'" placeholder="Calle, número, entre calles, reparto…"></label></div>'+
    '<label class="field">Nota (opcional)<textarea id="ck-nota" rows="2" placeholder="Horario preferido, dudas…"></textarea></label>'+
    '<p class="muted" style="font-size:.78rem">El pago se coordina contigo por WhatsApp.</p>';
  const t=Number(DATA.tienda.tasa_cup)||0;
  f.innerHTML='<div class="tot-row"><span class="muted">Total</span><span class="tot">'+total()+' USD</span></div>'+(t>0?'<div class="tot-row"><span class="muted">Aprox. en CUP</span><span class="muted">≈ '+Math.round(total()*t)+' CUP</span></div>':'')+'<button class="btn oro grande" id="ck-send">💬 Enviar pedido por WhatsApp</button><div class="foot-links"><button class="btn ghost" id="ck-copy">Copiar mensaje</button></div>';
  $('ck-send').addEventListener('click',sendOrder);
  $('ck-copy').addEventListener('click',copyMsg);
  document.querySelectorAll('input[name="ck-entrega"]').forEach(r=>r.addEventListener('change',e=>{const a=$('ck-addr');if(a)a.style.display=e.target.value==='domicilio'?'':'none';}));
  b.scrollTop=0;
}
function buildMsg(){
  const t=DATA.tienda||{};
  const nombre=($('ck-nombre')?$('ck-nombre').value:'').trim(),carnet=($('ck-carnet')?$('ck-carnet').value:'').trim();
  const el=document.querySelector('input[name="ck-entrega"]:checked'),entrega=el?el.value:'domicilio';
  const muni=($('ck-muni')?$('ck-muni').value:'').trim(),dir=($('ck-dir')?$('ck-dir').value:'').trim(),nota=($('ck-nota')?$('ck-nota').value:'').trim();
  const lines=Object.entries(cart).map(([id,q],i)=>{const p=DATA.productos.find(x=>x.id===id);return (i+1)+') '+p.nombre+' ×'+q+' — '+p.precio+' USD c/u = '+(p.precio*q)+' USD';});
  const tasa=Number(t.tasa_cup)||0;
  let m='🛒 *PEDIDO — '+t.nombre+'*\n━━━━━━━━━━━━\n'+lines.join('\n')+'\n━━━━━━━━━━━━\n*Total: '+total()+' USD*';
  if(tasa>0)m+=' (≈ '+Math.round(total()*tasa)+' CUP)';
  m+='\n\n👤 '+nombre;if(carnet)m+='\n🆔 Carnet: '+carnet;
  m+=entrega==='domicilio'?'\n🚚 Entrega a domicilio: '+muni+', '+dir:'\n🏬 Recogida en tienda';
  if(nota)m+='\n📝 '+nota;
  return {msg:m,nombre,carnet,entrega,muni,dir};
}
function validCk(d){
  if(!d.nombre){toast('Escribe tu nombre y apellidos');const e=$('ck-nombre');if(e)e.focus();return false;}
  if(!d.carnet||d.carnet.length<5){toast('Escribe tu número de carnet');const e=$('ck-carnet');if(e)e.focus();return false;}
  if(d.entrega==='domicilio'&&(!d.muni||!d.dir)){toast('Selecciona municipio y escribe la dirección');return false;}
  return true;
}
function sendOrder(){
  const d=buildMsg();if(!validCk(d))return;
  localStorage.setItem('zulri_checkout',JSON.stringify({nombre:d.nombre,carnet:d.carnet,muni:d.muni,dir:d.dir}));
  const wa=DATA.tienda.whatsapp||'';if(wa)window.open('https://wa.me/'+wa+'?text='+encodeURIComponent(d.msg),'_blank','noopener');
  renderDone();
}
async function copyMsg(){
  const d=buildMsg();if(!validCk(d))return;
  try{await navigator.clipboard.writeText(d.msg);toast('Mensaje copiado ✓');}
  catch(e){const ta=document.createElement('textarea');ta.value=d.msg;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Mensaje copiado ✓');}catch(x){toast('No se pudo copiar');}ta.remove();}
}
function renderDone(){
  cartView='done';$('cart-title').textContent='Pedido enviado';
  const b=$('cart-body'),f=$('cart-foot');
  b.innerHTML='<div class="done"><div class="done-ico">✓</div><h3>¡Pedido abierto en WhatsApp!</h3><p class="muted">Envía el mensaje y coordinamos contigo el pago y la entrega.</p></div>';
  f.innerHTML='<button class="btn oro grande" id="ck-copy2">Copiar mensaje del pedido</button><div class="foot-links"><button class="btn ghost" id="done-clear">Vaciar carrito</button><button class="btn ghost" data-close>Seguir comprando</button></div>';
  $('ck-copy2').addEventListener('click',copyMsg);
  $('done-clear').addEventListener('click',()=>{clearCart();renderCart();});
  bindClose();
}
let tt=null;
function toast(msg,action){
  const t=$('toast'),b=$('toast-act');if(!t||!b)return;
  $('toast-msg').textContent=msg;
  if(action){b.textContent=action.label;b.hidden=false;b.onclick=()=>{t.hidden=true;action.fn();};}else{b.hidden=true;b.onclick=null;}
  t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>{t.hidden=true;},4200);
}
const sb=$('share-btn');
if(sb)sb.addEventListener('click',()=>{
  const d={title:'ZulRi Supermarket',text:'Electrodomésticos en Guanajay, Artemisa. Pide por WhatsApp.',url:location.href};
  if(navigator.share)navigator.share(d).catch(()=>{});
  else navigator.clipboard.writeText(location.href).then(()=>toast('🔗 Enlace copiado')).catch(()=>toast('No se pudo compartir'));
});
function bindClose(){document.querySelectorAll('[data-close]').forEach(b=>{b.onclick=()=>{closeDrawers();if(history.state&&history.state.drawer)history.back();};});}
$('cart-btn').addEventListener('click',openCart);
$('scrim').addEventListener('click',()=>{closeDrawers();if(history.state&&history.state.drawer)history.back();});
bindClose();
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('photo-modal').hidden){closePhotoModal();if(history.state&&history.state.photo)history.back();}else if(!$('scrim').hidden)cartBack();}});
addEventListener('popstate',()=>{
  if(!$('photo-modal').hidden){closePhotoModal();return;}
  if(drawerOpen){if(cartView!=='list'){cartView='list';renderCart();return;}closeDrawers();}
});
})();