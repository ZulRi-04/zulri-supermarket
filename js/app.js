/* ZulRi Supermarket · catálogo, carrito, pedido y navegación atrás blindada */
(function(){
'use strict';
var $=function(i){return document.getElementById(i);};
var MUNICIPIOS=['Artemisa','Alquízar','Bauta','Caimito','Candelaria','Guanajay','Güira de Melena','Mariel','San Antonio de los Baños','San Cristóbal','Bahía Honda'];
var DATA=null,cart={},started=false;
try{cart=JSON.parse(localStorage.getItem('zulri_cart')||'{}');}catch(e){cart={};}
var dQty=1,dId=null,lastFocus=null,undoCart=null,curPhotos=[],curIdx=0;
var cartView='list',drawerOpen=false;

var BACK_STYLE='display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;min-width:40px;flex:0 0 40px;padding:0;margin:0;border-radius:50%;border:1px solid rgba(255,255,255,.42);background:linear-gradient(140deg,#3aa0ff,#00c2b2);color:#fff;box-shadow:0 6px 16px rgba(10,132,255,.38);cursor:pointer;opacity:1;visibility:visible;position:relative;z-index:6;overflow:visible';
var BACK_STYLE_DARK='display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;min-width:40px;padding:0;margin:0;border-radius:50%;border:1px solid rgba(255,255,255,.34);background:rgba(255,255,255,.16);color:#fff;box-shadow:0 6px 18px rgba(0,0,0,.4);cursor:pointer;opacity:1;visibility:visible;position:absolute;top:-14px;left:-14px;z-index:12;overflow:visible';
var BACK_SVG='<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" style="display:block;width:19px;height:19px;min-width:19px"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function ensureBack(headId,btnId,handler,dark){
  var head=$(headId);if(!head)return null;
  if(!dark)head.setAttribute('style','display:flex;align-items:center;gap:11px;overflow:visible');
  var b=$(btnId);
  if(!b){b=document.createElement('button');b.id=btnId;b.type='button';head.insertBefore(b,head.firstChild);}
  b.type='button';
  b.className='backbtn'+(dark?' on-dark':'');
  b.setAttribute('aria-label','Volver');
  b.setAttribute('style',dark?BACK_STYLE_DARK:BACK_STYLE);
  b.innerHTML=BACK_SVG;
  b.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation();}handler();};
  return b;
}
function fixBack(){
  ensureBack('detail-head','detail-back',detailBack,false);
  ensureBack('cart-head','cart-back',cartBack,false);
  var pm=$('photo-modal-close');
  if(pm){
    pm.type='button';pm.className='backbtn on-dark photo-modal-close';
    pm.setAttribute('aria-label','Volver');pm.setAttribute('style',BACK_STYLE_DARK);
    pm.innerHTML=BACK_SVG;
    pm.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation();}closePhotoModal();if(history.state&&history.state.photo)history.back();};
  }
}
window.zulriFixBack=fixBack;

function setDark(d){
  document.documentElement.classList.toggle('dark',d);
  try{localStorage.setItem('zulri_dark_mode',d?'true':'false');}catch(e){}
  var t=$('dark-toggle');if(t)t.checked=d;
  try{dispatchEvent(new Event('zulri:theme'));}catch(e){}
}
setDark(localStorage.getItem('zulri_dark_mode')==='true');
$('dark-toggle').addEventListener('change',function(){setDark(this.checked);});

function photosOf(p){if(Array.isArray(p.fotos)&&p.fotos.length)return p.fotos;if(typeof p.foto==='string'&&p.foto)return[p.foto];return[];}
function offOf(p){return p.precio_anterior&&p.precio_anterior>p.precio?Math.round((1-p.precio/p.precio_anterior)*100):0;}

window.zulriStart=function(){if(started)return;started=true;loadCatalog();};
async function loadCatalog(){
  try{
    var r=await fetch('data/products.json?t='+Date.now(),{cache:'no-store'});
    if(!r.ok)throw new Error('HTTP '+r.status);
    DATA=await r.json();
    if(!DATA||!Array.isArray(DATA.productos))DATA={tienda:{},productos:[]};
    renderStore();renderCategorias();renderBadge();
  }catch(e){console.error(e);toast('No se pudo cargar el catálogo');}
}
function renderStore(){
  var t=DATA.tienda||{},wa=t.whatsapp||'';
  if(wa){
    var link='https://wa.me/'+wa+'?text='+encodeURIComponent('Hola '+(t.nombre||'ZulRi')+' 👋 Vengo de su catálogo web y quiero hacer un pedido.');
    ['h-wa','f-wa'].forEach(function(i){var e=$(i);if(e){e.href=link;e.hidden=false;}});
  }
  var u=$('f-ubic');if(u)u.textContent=t.ubicacion||'';
  var h=$('f-horario');if(h)h.textContent=t.horario||'';
}
function renderCategorias(){
  var c=$('categorias-container');if(!c)return;
  var cats=Array.from(new Set(DATA.productos.map(function(p){return p.categoria;}).filter(Boolean))).sort();
  c.innerHTML=cats.map(function(cat){
    var ps=DATA.productos.filter(function(p){return p.categoria===cat;});
    return '<section class="categoria-section"><div class="categoria-header"><h2 class="categoria-titulo">'+cat+'</h2><p class="categoria-subtitulo">'+ps.length+' producto'+(ps.length!==1?'s':'')+'</p></div><div class="categoria-scroll">'+ps.map(function(p){
      var ph=photosOf(p)[0]||'',a=offOf(p);
      var badge=!p.disponible?'<span class="product-badge agotado">AGOTADO</span>':a>0?'<span class="product-badge offer">−'+a+'%</span>':'';
      return '<article class="product-card '+(p.disponible?'':'agotada')+'" data-id="'+p.id+'"><div class="product-image">'+(ph?'<img src="'+ph+'" alt="'+p.nombre+'" loading="lazy">':'<svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 26h36" stroke="currentColor" stroke-width="2"/></svg>')+badge+'</div><div class="product-info"><div class="product-cat">'+p.categoria+'</div><h3 class="product-name">'+p.nombre+'</h3><p class="product-desc">'+(p.descripcion||'')+'</p><div class="product-price">'+p.precio+' USD'+(a>0?'<span class="antes">'+p.precio_anterior+'</span>':'')+'</div><div class="product-actions"><button class="btn oro" data-add="'+p.id+'" '+(p.disponible?'':'disabled')+'>'+(p.disponible?'Añadir 🛒':'Agotado')+'</button><button class="icon-btn" data-info="'+p.id+'" aria-label="Ver detalle">👁</button></div></div></article>';
    }).join('')+'</div></section>';
  }).join('');
  c.querySelectorAll('[data-add]').forEach(function(b){b.addEventListener('click',function(e){e.stopPropagation();addToCart(b.dataset.add,1,b);});});
  c.querySelectorAll('[data-info]').forEach(function(b){b.addEventListener('click',function(e){e.stopPropagation();openDetail(b.dataset.info);});});
  c.querySelectorAll('.product-card').forEach(function(cd){cd.addEventListener('click',function(){openDetail(cd.dataset.id);});});
}
function saveCart(){try{localStorage.setItem('zulri_cart',JSON.stringify(cart));}catch(e){}}
function addToCart(id,q,src){
  var p=DATA.productos.find(function(x){return x.id===id;});if(!p)return;
  if(!p.disponible)return toast('Ese producto está agotado');
  cart[id]=Math.min(99,(cart[id]||0)+(q||1));saveCart();renderBadge();fly(src);
  toast('Añadido: '+p.nombre,{label:'Ver carrito',fn:openCart});
}
function setQty(id,q){if(q<=0)return removeLine(id);cart[id]=Math.min(99,q);saveCart();renderBadge();renderCart();}
function removeLine(id){
  var p=DATA.productos.find(function(x){return x.id===id;});
  undoCart={items:{}};undoCart.items[id]=cart[id];delete cart[id];saveCart();renderBadge();renderCart();
  toast('Quitado: '+(p?p.nombre:'producto'),{label:'Deshacer',fn:function(){Object.assign(cart,undoCart.items);saveCart();renderBadge();renderCart();}});
}
function clearCart(){
  if(!units())return;undoCart={items:Object.assign({},cart)};cart={};saveCart();renderBadge();renderCart();
  toast('Carrito vaciado',{label:'Deshacer',fn:function(){cart=Object.assign({},undoCart.items);saveCart();renderBadge();renderCart();}});
}
function units(){return Object.keys(cart).reduce(function(a,k){return a+cart[k];},0);}
function total(){return Object.keys(cart).reduce(function(a,id){var p=DATA.productos.find(function(x){return x.id===id;});return a+(p?p.precio*cart[id]:0);},0);}
function renderBadge(){var n=units(),b=$('cart-count');if(b){b.textContent=n;b.hidden=n===0;}}
function fly(src){
  if(!src||!src.animate)return;
  var a=src.getBoundingClientRect(),b=$('cart-btn').getBoundingClientRect();
  var d=document.createElement('i');
  d.style.cssText='position:fixed;z-index:450;width:11px;height:11px;border-radius:50%;background:linear-gradient(140deg,#3aa0ff,#00c2b2);box-shadow:0 0 16px rgba(10,132,255,.9);pointer-events:none;left:'+(a.left+a.width/2)+'px;top:'+(a.top+a.height/2)+'px';
  document.body.appendChild(d);
  d.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+(b.left+b.width/2-a.left-a.width/2)+'px,'+(b.top+b.height/2-a.top-a.height/2)+'px) scale(.4)',opacity:.6}],{duration:550,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish=function(){d.remove();};
}

function openPhotoModal(ph,i){curPhotos=ph;curIdx=i;paintPhoto();$('photo-modal').hidden=false;document.body.classList.add('lock');history.pushState({photo:true},'');fixBack();}
function closePhotoModal(){$('photo-modal').hidden=true;if($('scrim').hidden)document.body.classList.remove('lock');}
function paintPhoto(){
  $('photo-modal-img').src=curPhotos[curIdx];
  $('photo-counter').textContent=(curIdx+1)+' / '+curPhotos.length;
  $('photo-prev').style.visibility=curIdx>0?'visible':'hidden';
  $('photo-next').style.visibility=curIdx<curPhotos.length-1?'visible':'hidden';
}
$('photo-modal-overlay').addEventListener('click',function(){closePhotoModal();if(history.state&&history.state.photo)history.back();});
$('photo-prev').addEventListener('click',function(){if(curIdx>0){curIdx--;paintPhoto();}});
$('photo-next').addEventListener('click',function(){if(curIdx<curPhotos.length-1){curIdx++;paintPhoto();}});

function openDrawer(el){
  lastFocus=document.activeElement;
  $('detail').hidden=true;$('cart').hidden=true;$('scrim').hidden=false;el.hidden=false;
  document.body.classList.add('lock');drawerOpen=true;history.pushState({drawer:true},'');
  fixBack();
}
function closeDrawers(){
  $('detail').hidden=true;$('cart').hidden=true;$('scrim').hidden=true;
  document.body.classList.remove('lock');drawerOpen=false;cartView='list';
  if(lastFocus&&lastFocus.focus)lastFocus.focus();
}
function detailBack(){closeDrawers();if(history.state&&history.state.drawer)history.back();}
function cartBack(){
  if(cartView!=='list'){cartView='list';renderCart();return;}
  closeDrawers();if(history.state&&history.state.drawer)history.back();
}
function openCart(){cartView='list';renderCart();openDrawer($('cart'));}
function openDetail(id){
  var p=DATA.productos.find(function(x){return x.id===id;});if(!p)return;
  dId=id;dQty=1;
  var a=offOf(p),ph=photosOf(p),b=$('d-body'),h='';
  $('d-cat').textContent=p.nombre;
  if(ph.length){
    h+='<div class="detail-carousel" id="detail-carousel">'+ph.map(function(u,i){return '<img src="'+u+'" alt="'+p.nombre+'" data-pi="'+i+'">';}).join('')+'</div>';
    if(ph.length>1)h+='<div class="detail-dots" id="detail-dots">'+ph.map(function(_,i){return '<span class="'+(i===0?'active':'')+'"></span>';}).join('')+'</div>';
  }else{
    h+='<div style="aspect-ratio:16/10;background:var(--inset);border-radius:12px;display:grid;place-items:center;margin-bottom:14px"><svg viewBox="0 0 64 64" style="width:46%;height:46%;opacity:.28"><rect x="8" y="14" width="48" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 26h36" stroke="currentColor" stroke-width="2"/></svg></div>';
  }
  h+='<span class="d-cat">'+(p.categoria||'')+'</span><h3 class="d-name">'+p.nombre+'</h3><p class="d-desc">'+(p.descripcion||'')+'</p><div class="d-price">'+p.precio+' USD'+(a>0?'<span class="antes">'+p.precio_anterior+'</span>':'')+'</div><div><span class="pill '+(p.disponible?'ok':'off')+'"><i></i>'+(p.disponible?'Disponible':'Agotado')+'</span></div><div class="d-acts"><div class="qty"><button class="qty-btn" data-dq="-1">−</button><span class="qty-val" id="d-qty">1</span><button class="qty-btn" data-dq="1">+</button></div><button class="btn oro" id="d-add" '+(p.disponible?'':'disabled')+'>'+(p.disponible?'Añadir al carrito 🛒':'No disponible')+'</button></div>';
  b.innerHTML=h;
  b.querySelectorAll('.detail-carousel img').forEach(function(im){im.addEventListener('click',function(){openPhotoModal(ph,+im.dataset.pi);});});
  b.querySelectorAll('[data-dq]').forEach(function(x){x.addEventListener('click',function(){dQty=Math.min(99,Math.max(1,dQty+ +x.dataset.dq));$('d-qty').textContent=dQty;});});
  var ab=$('d-add');if(ab)ab.addEventListener('click',function(){addToCart(dId,dQty,ab);detailBack();});
  var car=$('detail-carousel'),dots=$('detail-dots');
  if(car&&dots&&ph.length>1)car.addEventListener('scroll',function(){
    var i=Math.round(car.scrollLeft/car.offsetWidth);
    dots.querySelectorAll('span').forEach(function(d,j){d.classList.toggle('active',j===i);});
  });
  openDrawer($('detail'));
}
function renderCart(){
  cartView='list';$('cart-title').textContent='🛒 Tu carrito';
  var b=$('cart-body'),f=$('cart-foot'),ids=Object.keys(cart);
  if(!ids.length){
    b.innerHTML='<div class="cart-empty"><span class="big">🛒</span><p>Tu carrito está vacío.<br>Añade productos del catálogo.</p><button class="btn oro" data-close>Ver productos</button></div>';
    f.innerHTML='';bindClose();fixBack();return;
  }
  b.innerHTML=ids.map(function(id){
    var p=DATA.productos.find(function(x){return x.id===id;});if(!p)return '';
    var q=cart[id],ph=photosOf(p)[0]||'';
    return '<div class="cart-line"><div class="cl-thumb">'+(ph?'<img src="'+ph+'" alt="">':'📷')+'</div><div class="cl-info"><span class="cl-name">'+p.nombre+'</span><span class="cl-price">'+p.precio+' USD c/u</span><div class="qty"><button class="qty-btn" data-cq="-1" data-id="'+id+'">−</button><span class="qty-val">'+q+'</span><button class="qty-btn" data-cq="1" data-id="'+id+'">+</button></div></div><span class="cl-total">'+(p.precio*q)+' USD</span><button class="cl-rm" data-crm="'+id+'" aria-label="Quitar">🗑</button></div>';
  }).join('');
  var t=Number(DATA.tienda.tasa_cup)||0;
  f.innerHTML='<div class="tot-row"><span class="muted">'+units()+' artículo'+(units()===1?'':'s')+'</span><span class="tot">'+total()+' USD</span></div>'+(t>0?'<div class="tot-row"><span class="muted">Aprox. en CUP</span><span class="muted">≈ '+Math.round(total()*t)+' CUP</span></div>':'')+'<button class="btn oro grande" id="go-check">Finalizar pedido →</button><div class="foot-links"><button class="btn ghost" id="clear-cart">Vaciar</button><button class="btn ghost" data-close>Seguir comprando</button></div>';
  b.querySelectorAll('[data-cq]').forEach(function(x){x.addEventListener('click',function(){setQty(x.dataset.id,(cart[x.dataset.id]||0)+ +x.dataset.cq);});});
  b.querySelectorAll('[data-crm]').forEach(function(x){x.addEventListener('click',function(){removeLine(x.dataset.crm);});});
  $('go-check').addEventListener('click',function(){renderCheckout(b,f);});
  $('clear-cart').addEventListener('click',clearCart);
  bindClose();fixBack();
}
function renderCheckout(b,f){
  cartView='checkout';$('cart-title').textContent='Datos del pedido';
  var c={};try{c=JSON.parse(localStorage.getItem('zulri_checkout')||'{}');}catch(e){}
  var opts='<option value="">Selecciona un municipio…</option>'+MUNICIPIOS.map(function(m){return '<option value="'+m+'"'+(c.muni===m?' selected':'')+'>'+m+'</option>';}).join('');
  b.innerHTML='<label class="field">Nombre y apellidos *<input id="ck-nombre" value="'+(c.nombre||'')+'" placeholder="Tu nombre completo" autocomplete="name"></label>'+
    '<label class="field">Número de carnet de identidad *<input id="ck-carnet" value="'+(c.carnet||'')+'" inputmode="numeric" maxlength="11" placeholder="11 dígitos"></label>'+
    '<div class="radios"><label class="radio"><input type="radio" name="ck-entrega" value="domicilio" checked> 🚚 Domicilio</label><label class="radio"><input type="radio" name="ck-entrega" value="recogida"> 🏬 Recogida</label></div>'+
    '<div id="ck-addr"><label class="field">Municipio *<select id="ck-muni">'+opts+'</select></label><label class="field">Dirección / referencia *<input id="ck-dir" value="'+(c.dir||'')+'" placeholder="Calle, número, entre calles, reparto…"></label></div>'+
    '<label class="field">Nota (opcional)<textarea id="ck-nota" rows="2" placeholder="Horario preferido, dudas…"></textarea></label>'+
    '<p class="muted" style="font-size:.78rem">El pago se coordina contigo por WhatsApp.</p>';
  var t=Number(DATA.tienda.tasa_cup)||0;
  f.innerHTML='<div class="tot-row"><span class="muted">Total</span><span class="tot">'+total()+' USD</span></div>'+(t>0?'<div class="tot-row"><span class="muted">Aprox. en CUP</span><span class="muted">≈ '+Math.round(total()*t)+' CUP</span></div>':'')+'<button class="btn oro grande" id="ck-send">💬 Enviar pedido por WhatsApp</button><div class="foot-links"><button class="btn ghost" id="ck-copy">Copiar mensaje</button></div>';
  $('ck-send').addEventListener('click',sendOrder);
  $('ck-copy').addEventListener('click',copyMsg);
  document.querySelectorAll('input[name="ck-entrega"]').forEach(function(r){r.addEventListener('change',function(e){var a=$('ck-addr');if(a)a.style.display=e.target.value==='domicilio'?'':'none';});});
  b.scrollTop=0;fixBack();
}
function buildMsg(){
  var t=DATA.tienda||{};
  var nombre=($('ck-nombre')?$('ck-nombre').value:'').trim(),carnet=($('ck-carnet')?$('ck-carnet').value:'').trim();
  var el=document.querySelector('input[name="ck-entrega"]:checked'),entrega=el?el.value:'domicilio';
  var muni=($('ck-muni')?$('ck-muni').value:'').trim(),dir=($('ck-dir')?$('ck-dir').value:'').trim(),nota=($('ck-nota')?$('ck-nota').value:'').trim();
  var lines=Object.keys(cart).map(function(id,i){var p=DATA.productos.find(function(x){return x.id===id;});var q=cart[id];return (i+1)+') '+p.nombre+' ×'+q+' — '+p.precio+' USD c/u = '+(p.precio*q)+' USD';});
  var tasa=Number(t.tasa_cup)||0;
  var m='🛒 *PEDIDO — '+(t.nombre||'ZulRi')+'*\n━━━━━━━━━━━━\n'+lines.join('\n')+'\n━━━━━━━━━━━━\n*Total: '+total()+' USD*';
  if(tasa>0)m+=' (≈ '+Math.round(total()*tasa)+' CUP)';
  m+='\n\n👤 '+nombre;if(carnet)m+='\n🆔 Carnet: '+carnet;
  m+=entrega==='domicilio'?'\n🚚 Entrega a domicilio: '+muni+', '+dir:'\n🏬 Recogida en tienda';
  if(nota)m+='\n📝 '+nota;
  return {msg:m,nombre:nombre,carnet:carnet,entrega:entrega,muni:muni,dir:dir};
}
function validCk(d){
  if(!d.nombre){toast('Escribe tu nombre y apellidos');var e=$('ck-nombre');if(e)e.focus();return false;}
  if(!d.carnet||d.carnet.length<5){toast('Escribe tu número de carnet');var f=$('ck-carnet');if(f)f.focus();return false;}
  if(d.entrega==='domicilio'&&(!d.muni||!d.dir)){toast('Selecciona municipio y escribe la dirección');return false;}
  return true;
}
function sendOrder(){
  var d=buildMsg();if(!validCk(d))return;
  try{localStorage.setItem('zulri_checkout',JSON.stringify({nombre:d.nombre,carnet:d.carnet,muni:d.muni,dir:d.dir}));}catch(e){}
  var wa=DATA.tienda.whatsapp||'';
  if(wa)window.open('https://wa.me/'+wa+'?text='+encodeURIComponent(d.msg),'_blank','noopener');
  renderDone();
}
async function copyMsg(){
  var d=buildMsg();if(!validCk(d))return;
  try{await navigator.clipboard.writeText(d.msg);toast('Mensaje copiado ✓');}
  catch(e){
    var ta=document.createElement('textarea');ta.value=d.msg;document.body.appendChild(ta);ta.select();
    try{document.execCommand('copy');toast('Mensaje copiado ✓');}catch(x){toast('No se pudo copiar');}
    ta.remove();
  }
}
function renderDone(){
  cartView='done';$('cart-title').textContent='Pedido enviado';
  var b=$('cart-body'),f=$('cart-foot');
  b.innerHTML='<div class="done"><div class="done-ico">✓</div><h3>¡Pedido abierto en WhatsApp!</h3><p class="muted">Envía el mensaje y coordinamos contigo el pago y la entrega.</p></div>';
  f.innerHTML='<button class="btn oro grande" id="ck-copy2">Copiar mensaje del pedido</button><div class="foot-links"><button class="btn ghost" id="done-clear">Vaciar carrito</button><button class="btn ghost" data-close>Seguir comprando</button></div>';
  $('ck-copy2').addEventListener('click',copyMsg);
  $('done-clear').addEventListener('click',function(){clearCart();renderCart();});
  bindClose();fixBack();
}
var tt=null;
function toast(msg,action){
  var t=$('toast'),b=$('toast-act');
  $('toast-msg').textContent=msg;
  if(action){b.textContent=action.label;b.hidden=false;b.onclick=function(){t.hidden=true;action.fn();};}
  else{b.hidden=true;b.onclick=null;}
  t.hidden=false;clearTimeout(tt);tt=setTimeout(function(){t.hidden=true;},4200);
}
$('share-btn').addEventListener('click',function(){
  var d={title:'ZulRi Supermarket',text:'Electrodomésticos en Guanajay, Artemisa. Pide por WhatsApp.',url:location.href};
  if(navigator.share)navigator.share(d).catch(function(){});
  else navigator.clipboard.writeText(location.href).then(function(){toast('🔗 Enlace copiado');}).catch(function(){toast('No se pudo compartir');});
});
$('hard-refresh').addEventListener('click',async function(){
  this.classList.add('spin');toast('Actualizando aplicación…');
  try{
    if(navigator.serviceWorker){var rs=await navigator.serviceWorker.getRegistrations();for(var i=0;i<rs.length;i++){try{await rs[i].unregister();}catch(e){}}}
    if(window.caches){var ks=await caches.keys();await Promise.all(ks.map(function(k){return caches.delete(k);}));}
  }catch(e){}
  var u=new URL(location.href);u.searchParams.set('_r',Date.now());location.replace(u.href);
});
function bindClose(){
  document.querySelectorAll('[data-close]').forEach(function(b){
    b.onclick=function(){detailBack();};
  });
}
$('cart-btn').addEventListener('click',openCart);
$('scrim').addEventListener('click',detailBack);
bindClose();fixBack();
setTimeout(fixBack,300);setTimeout(fixBack,1200);
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  if(!$('photo-modal').hidden){closePhotoModal();if(history.state&&history.state.photo)history.back();return;}
  if(drawerOpen)cartBack();
});
addEventListener('popstate',function(){
  if(!$('photo-modal').hidden){closePhotoModal();return;}
  if(drawerOpen){if(cartView!=='list'){cartView='list';renderCart();return;}closeDrawers();}
});
})();