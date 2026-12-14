/* ZulRi Supermarket · catálogo, carrito, pedido, menú lateral y WhatsApp */
(function(){
'use strict';
var $=function(i){return document.getElementById(i);};
var UA=navigator.userAgent||'';
var IS_IOS=/iPad|iPhone|iPod/.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var IS_ANDROID=/Android/i.test(UA);
var USE_INTENT=IS_ANDROID&&!IS_IOS&&/Chrome\/\d/.test(UA);
var HORARIO='Abierto toda la semana · 9:00 am a 6:00 pm';
var MUNICIPIOS=['Artemisa','Alquízar','Bauta','Caimito','Candelaria','Guanajay','Güira de Melena','Mariel','San Antonio de los Baños','San Cristóbal','Bahía Honda'];
var DATA=null,cart={},started=false;
try{cart=JSON.parse(localStorage.getItem('zulri_cart')||'{}');}catch(e){cart={};}
var dQty=1,dId=null,lastFocus=null,undoCart=null,curPhotos=[],curIdx=0;
var cartView='list',drawerOpen=false,menuOpen=false,popGuard=0,afterPop=null;
var WA_NUM='',WA_HELLO='';

var FLOAT_STYLE='position:absolute;top:10px;left:10px;z-index:30;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;min-width:40px;min-height:40px;padding:0;margin:0;border-radius:50%;border:1px solid rgba(255,255,255,.45);background:linear-gradient(140deg,#3aa0ff,#00c2b2);color:#fff;box-shadow:0 8px 20px rgba(10,132,255,.45);cursor:pointer;opacity:1;visibility:visible;overflow:visible';
var PHOTO_STYLE='position:absolute;top:-14px;left:-14px;z-index:14;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;min-width:40px;min-height:40px;padding:0;margin:0;border-radius:50%;border:1px solid rgba(255,255,255,.34);background:rgba(255,255,255,.16);color:#fff;box-shadow:0 6px 18px rgba(0,0,0,.4);cursor:pointer;opacity:1;visibility:visible;overflow:visible';
var BACK_SVG='<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" style="display:block;width:19px;height:19px;min-width:19px"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var PH_SVG='<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="14" width="48" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 26h36" stroke="currentColor" stroke-width="2"/></svg>';

function goBack(){popGuard++;try{history.back();}catch(e){popGuard--;}}
function goBackThen(fn){afterPop=fn;popGuard++;try{history.back();}catch(e){popGuard--;afterPop=null;if(fn)fn();}}
function pushView(v){try{history.pushState({drawer:true,view:v},'');}catch(e){}}

/* ---------- WhatsApp ---------- */
function waLink(num,text){return 'https://wa.me/'+num+'?text='+encodeURIComponent(text||'');}
function waIntent(num,text){
  var fallback=encodeURIComponent(waLink(num,text));
  return 'intent://send?phone='+encodeURIComponent(num)+'&text='+encodeURIComponent(text||'')+
    '#Intent;scheme=whatsapp;action=android.intent.action.VIEW;S.browser_fallback_url='+fallback+';end';
}
function openWhatsApp(num,text){
  if(!num){toast('La tienda no tiene WhatsApp configurado');return;}
  if(USE_INTENT){
    toast('Elige con cuál WhatsApp enviar');
    try{location.href=waIntent(num,text);}catch(e){window.open(waLink(num,text),'_blank','noopener');}
    return;
  }
  window.open(waLink(num,text),'_blank','noopener');
}
function bindWa(el,num,text){
  if(!el)return;
  el.href=waLink(num,text);el.hidden=false;
  el.onclick=function(ev){if(!USE_INTENT)return;if(ev){ev.preventDefault();ev.stopPropagation();}openWhatsApp(num,text);};
}

/* ---------- horario ---------- */
function isOpenNow(){var d=new Date(),h=d.getHours()+d.getMinutes()/60;return h>=9&&h<18;}
function paintHours(){
  var open=isOpenNow(),dot=$('open-dot'),lab=$('open-label'),sub=$('open-sub');
  if(dot)dot.className='sm-dot '+(open?'on':'off');
  if(lab)lab.textContent=open?'Abierto ahora':'Cerrado ahora';
  if(sub)sub.textContent=open?'Cerramos a las 6:00 pm':'Abrimos a las 9:00 am';
}

/* ---------- menú lateral ---------- */
function openMenu(){
  if(menuOpen)return;
  menuOpen=true;
  $('menu-scrim').hidden=false;$('side-menu').hidden=false;
  $('menu-btn').setAttribute('aria-expanded','true');
  document.body.classList.add('lock');
  paintHours();
  try{history.pushState({menu:true},'');}catch(e){}
  var c=$('menu-close');if(c)setTimeout(function(){try{c.focus();}catch(e){}},60);
}
function closeMenuSilent(){
  if(!menuOpen)return;
  menuOpen=false;
  $('menu-scrim').hidden=true;$('side-menu').hidden=true;
  $('menu-btn').setAttribute('aria-expanded','false');
  if(!drawerOpen)document.body.classList.remove('lock');
  var b=$('menu-btn');if(b)try{b.focus();}catch(e){}
}
function closeMenu(){
  if(!menuOpen)return;
  var has=history.state&&history.state.menu;
  closeMenuSilent();
  if(has)goBack();
}
function menuToCart(){
  var has=history.state&&history.state.menu;
  closeMenuSilent();
  if(has)goBackThen(openCart);else openCart();
}
$('menu-btn').addEventListener('click',function(){if(menuOpen)closeMenu();else openMenu();});
$('menu-close').addEventListener('click',closeMenu);
$('menu-scrim').addEventListener('click',closeMenu);
$('menu-cart').addEventListener('click',menuToCart);

/* ---------- botones de atrás ---------- */
function mountFloat(drawerId,btnId,handler){
  var d=$(drawerId);if(!d)return;
  var b=$(btnId);
  if(!b){b=document.createElement('button');b.id=btnId;}
  if(b.parentNode!==d)d.insertBefore(b,d.firstChild);
  b.type='button';b.className='drawer-back';
  b.setAttribute('aria-label','Volver');
  b.setAttribute('style',FLOAT_STYLE);
  b.innerHTML=BACK_SVG;
  b.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation();}handler();};
}
function fixBack(){
  mountFloat('detail','detail-back',detailBack);
  mountFloat('cart','cart-back',cartBack);
  var pm=$('photo-modal-close');
  if(pm){
    pm.type='button';pm.className='backbtn on-dark photo-modal-close';
    pm.setAttribute('aria-label','Cerrar foto');
    pm.setAttribute('style',PHOTO_STYLE);
    pm.innerHTML=BACK_SVG;
    pm.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation();}closePhotoByButton();};
  }
  ['detail','cart'].forEach(function(id){
    var d=$(id);if(!d)return;
    d.style.zIndex='820';d.style.overflow='visible';
    var h=d.querySelector('.drawer-head');
    if(h){h.style.display='flex';h.style.alignItems='center';h.style.paddingLeft='62px';h.style.minHeight='60px';h.style.overflow='visible';}
  });
  var sc=$('scrim');if(sc)sc.style.zIndex='800';
  var pmw=$('photo-modal');if(pmw)pmw.style.zIndex='900';
  var hd=document.querySelector('.site-head');if(hd)hd.style.zIndex='40';
  var ms=$('menu-scrim');if(ms)ms.style.zIndex='840';
  var sm=$('side-menu');if(sm)sm.style.zIndex='860';
  var ts=$('toast');if(ts)ts.style.zIndex='950';
}
window.zulriFixBack=fixBack;

/* ---------- tema ---------- */
function setDark(d){
  document.documentElement.classList.toggle('dark',d);
  try{localStorage.setItem('zulri_dark_mode',d?'true':'false');}catch(e){}
  var t=$('dark-toggle');if(t)t.checked=d;
  var s=$('dark-state');if(s)s.textContent=d?'Activado':'Desactivado';
  try{dispatchEvent(new Event('zulri:theme'));}catch(e){}
}
setDark(localStorage.getItem('zulri_dark_mode')==='true');
$('dark-toggle').addEventListener('change',function(){setDark(this.checked);toast(this.checked?'Modo oscuro activado':'Modo oscuro desactivado');});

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
  var t=DATA.tienda||{};
  WA_NUM=String(t.whatsapp||'').replace(/[^\d]/g,'');
  WA_HELLO='Hola '+(t.nombre||'ZulRi')+' 👋 Vengo de su catálogo web y quiero hacer un pedido.';
  if(WA_NUM){bindWa($('h-wa'),WA_NUM,WA_HELLO);bindWa($('f-wa'),WA_NUM,WA_HELLO);}
  var u=$('f-ubic');if(u)u.textContent=t.ubicacion||'Guanajay, Artemisa · Domicilio y recogida';
  var h=$('f-horario');if(h)h.textContent=HORARIO;
  paintHours();
}
function renderCategorias(){
  var c=$('categorias-container');if(!c)return;
  var cats=Array.from(new Set(DATA.productos.map(function(p){return p.categoria;}).filter(Boolean))).sort();
  c.innerHTML=cats.map(function(cat){
    var ps=DATA.productos.filter(function(p){return p.categoria===cat;});
    return '<section class="categoria-section"><div class="categoria-header"><h2 class="categoria-titulo">'+cat+'</h2><p class="categoria-subtitulo">'+ps.length+' producto'+(ps.length!==1?'s':'')+'</p></div><div class="categoria-scroll">'+ps.map(function(p){
      var ph=photosOf(p)[0]||'',a=offOf(p);
      var badge=!p.disponible?'<span class="product-badge agotado">AGOTADO</span>':a>0?'<span class="product-badge offer">−'+a+'%</span>':'';
      return '<article class="product-card '+(p.disponible?'':'agotada')+'" data-id="'+p.id+'"><div class="product-image">'+(ph?'<img src="'+ph+'" alt="'+p.nombre+'" loading="lazy">':PH_SVG)+badge+'</div><div class="product-info"><div class="product-cat">'+p.categoria+'</div><h3 class="product-name">'+p.nombre+'</h3><p class="product-desc">'+(p.descripcion||'')+'</p><div class="product-price">'+p.precio+' USD'+(a>0?'<span class="antes">'+p.precio_anterior+'</span>':'')+'</div><div class="product-actions"><button class="btn oro" data-add="'+p.id+'" '+(p.disponible?'':'disabled')+'>'+(p.disponible?'Añadir 🛒':'Agotado')+'</button><button class="icon-btn" data-info="'+p.id+'" aria-label="Ver detalle">👁</button></div></div></article>';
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
function renderBadge(){
  var n=units();
  var a=$('cart-count');if(a){a.textContent=n;a.hidden=n===0;}
  var b=$('menu-cart-count');if(b){b.textContent=n;b.hidden=n===0;}
}
function fly(src){
  if(!src||!src.animate)return;
  var a=src.getBoundingClientRect(),b=$('cart-btn').getBoundingClientRect();
  var d=document.createElement('i');
  d.style.cssText='position:fixed;z-index:1200;width:11px;height:11px;border-radius:50%;background:linear-gradient(140deg,#3aa0ff,#00c2b2);box-shadow:0 0 16px rgba(10,132,255,.9);pointer-events:none;left:'+(a.left+a.width/2)+'px;top:'+(a.top+a.height/2)+'px';
  document.body.appendChild(d);
  d.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+(b.left+b.width/2-a.left-a.width/2)+'px,'+(b.top+b.height/2-a.top-a.height/2)+'px) scale(.4)',opacity:.6}],{duration:550,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish=function(){d.remove();};
}

function openPhotoModal(ph,i){curPhotos=ph;curIdx=i;paintPhoto();$('photo-modal').hidden=false;document.body.classList.add('lock');try{history.pushState({photo:true},'');}catch(e){}fixBack();}
function closePhotoModal(){$('photo-modal').hidden=true;if($('scrim').hidden&&!menuOpen)document.body.classList.remove('lock');}
function closePhotoByButton(){closePhotoModal();if(history.state&&history.state.photo)goBack();}
function paintPhoto(){
  $('photo-modal-img').src=curPhotos[curIdx];
  $('photo-counter').textContent=(curIdx+1)+' / '+curPhotos.length;
  $('photo-prev').style.visibility=curIdx>0?'visible':'hidden';
  $('photo-next').style.visibility=curIdx<curPhotos.length-1?'visible':'hidden';
}
$('photo-modal-overlay').addEventListener('click',closePhotoByButton);
$('photo-prev').addEventListener('click',function(){if(curIdx>0){curIdx--;paintPhoto();}});
$('photo-next').addEventListener('click',function(){if(curIdx<curPhotos.length-1){curIdx++;paintPhoto();}});

function openDrawer(el){
  lastFocus=document.activeElement;
  $('detail').hidden=true;$('cart').hidden=true;$('scrim').hidden=false;el.hidden=false;
  document.body.classList.add('lock');drawerOpen=true;
  try{history.pushState({drawer:true,view:'root'},'');}catch(e){}
  fixBack();
}
function closeDrawers(){
  $('detail').hidden=true;$('cart').hidden=true;$('scrim').hidden=true;
  document.body.classList.remove('lock');drawerOpen=false;cartView='list';
  if(lastFocus&&lastFocus.focus)lastFocus.focus();
}
function detailBack(){
  if(!$('photo-modal').hidden){closePhotoByButton();return;}
  closeDrawers();
  if(history.state&&history.state.drawer)goBack();
}
function finishOrder(fromPop){
  cart={};undoCart=null;saveCart();renderBadge();
  closeDrawers();
  if(!fromPop&&history.state&&history.state.drawer)goBack();
  try{window.scrollTo({top:0,behavior:'smooth'});}catch(e){window.scrollTo(0,0);}
  toast('Pedido enviado · carrito vaciado');
}
function cartBack(){
  if(!$('photo-modal').hidden){closePhotoByButton();return;}
  if(cartView==='done'){finishOrder(false);return;}
  if(cartView==='checkout'){cartView='list';renderCart();if(history.state&&history.state.view==='checkout')goBack();return;}
  closeDrawers();
  if(history.state&&history.state.drawer)goBack();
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
  }else{h+='<div class="detail-ph">'+PH_SVG+'</div>';}
  h+='<span class="d-cat">'+(p.categoria||'')+'</span><h3 class="d-name">'+p.nombre+'</h3><p class="d-desc">'+(p.descripcion||'')+'</p><div class="d-price">'+p.precio+' USD'+(a>0?'<span class="antes">'+p.precio_anterior+'</span>':'')+'</div><div><span class="pill '+(p.disponible?'ok':'off')+'"><i></i>'+(p.disponible?'Disponible':'Agotado')+'</span></div><div class="d-acts"><div class="qty"><button class="qty-btn" data-dq="-1">−</button><span class="qty-val" id="d-qty">1</span><button class="qty-btn" data-dq="1">+</button></div><button class="btn oro" id="d-add" '+(p.disponible?'':'disabled')+'>'+(p.disponible?'Añadir al carrito 🛒':'No disponible')+'</button></div>';
  b.innerHTML=h;
  b.querySelectorAll('.detail-carousel img').forEach(function(im){im.addEventListener('click',function(){openPhotoModal(ph,+im.dataset.pi);});});
  b.querySelectorAll('[data-dq]').forEach(function(x){x.addEventListener('click',function(){dQty=Math.min(99,Math.max(1,dQty+ +x.dataset.dq));$('d-qty').textContent=dQty;});});
  var ab=$('d-add');if(ab)ab.addEventListener('click',function(){addToCart(dId,dQty,ab);detailBack();});
  var car=$('detail-carousel'),dots=$('detail-dots');
  if(car&&dots&&ph.length>1)car.addEventListener('scroll',function(){
    var i=Math.round(car.scrollLeft/car.clientWidth);
    dots.querySelectorAll('span').forEach(function(d,j){d.classList.toggle('active',j===i);});
  });
  b.scrollTop=0;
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
    '<p class="muted" style="font-size:.78rem">El pago se coordina contigo por WhatsApp. '+HORARIO+'.</p>';
  var t=Number(DATA.tienda.tasa_cup)||0;
  f.innerHTML='<div class="tot-row"><span class="muted">Total</span><span class="tot">'+total()+' USD</span></div>'+(t>0?'<div class="tot-row"><span class="muted">Aprox. en CUP</span><span class="muted">≈ '+Math.round(total()*t)+' CUP</span></div>':'')+'<button class="btn oro grande" id="ck-send">💬 Enviar pedido por WhatsApp</button>';
  $('ck-send').addEventListener('click',sendOrder);
  document.querySelectorAll('input[name="ck-entrega"]').forEach(function(r){r.addEventListener('change',function(e){var a=$('ck-addr');if(a)a.style.display=e.target.value==='domicilio'?'':'none';});});
  b.scrollTop=0;pushView('checkout');fixBack();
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
  openWhatsApp(WA_NUM||String((DATA.tienda||{}).whatsapp||'').replace(/[^\d]/g,''),d.msg);
  renderDone();
}
function renderDone(){
  cartView='done';$('cart-title').textContent='Pedido enviado';
  var b=$('cart-body'),f=$('cart-foot');
  b.innerHTML='<div class="done"><div class="done-ico">✓</div><h3>¡Pedido abierto en WhatsApp!</h3><p class="muted">Envía el mensaje en WhatsApp y coordinamos contigo el pago y la entrega.<br><br>Al volver a la tienda tu carrito se vacía solo.</p></div>';
  f.innerHTML='<button class="btn oro grande" id="done-continue">Seguir comprando</button>';
  $('done-continue').addEventListener('click',function(){finishOrder(false);});
  pushView('done');fixBack();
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
  var d={title:'ZulRi Supermarket',text:'Electrodomésticos en Guanajay, Artemisa. Abierto toda la semana de 9:00 am a 6:00 pm.',url:location.href};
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
function bindClose(){document.querySelectorAll('[data-close]').forEach(function(b){b.onclick=function(){detailBack();};});}
$('cart-btn').addEventListener('click',openCart);
$('scrim').addEventListener('click',function(){if(cartView==='done')finishOrder(false);else detailBack();});
bindClose();fixBack();paintHours();
setTimeout(fixBack,300);setTimeout(fixBack,1200);
setInterval(paintHours,30000);
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  if(!$('photo-modal').hidden){closePhotoByButton();return;}
  if(menuOpen){closeMenu();return;}
  if(drawerOpen)cartBack();
});
addEventListener('popstate',function(){
  if(popGuard>0){popGuard--;var f=afterPop;afterPop=null;if(f)f();return;}
  if(!$('photo-modal').hidden){closePhotoModal();return;}
  if(menuOpen){closeMenuSilent();return;}
  if(drawerOpen){
    if(cartView==='done'){finishOrder(true);return;}
    if(cartView==='checkout'){cartView='list';renderCart();return;}
    closeDrawers();
  }
});
})();