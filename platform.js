/* ZulRi · Plataforma híbrida (iOS / Android / Desktop) + recarga forzada */
(function(){
'use strict';
var UA=navigator.userAgent||'';
var IOS=/iPad|iPhone|iPod/.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var ANDROID=/Android/i.test(UA);
var INAPP=/FBAN|FBAV|Instagram|Line\/|WhatsApp|Twitter|MicroMessenger/i.test(UA);
var PLAT=IOS?'ios':(ANDROID?'android':'desktop');
var MODES=['(display-mode: standalone)','(display-mode: fullscreen)','(display-mode: minimal-ui)','(display-mode: window-controls-overlay)'];
function standalone(){return MODES.some(function(q){return matchMedia(q).matches;})||navigator.standalone===true;}
var $=function(i){return document.getElementById(i);};

/* limpiar cache-buster de la URL */
try{if(location.search.indexOf('_r=')>=0){var cu=new URL(location.href);cu.searchParams.delete('_r');history.replaceState({},'',cu.href);}}catch(e){}

/* ===== estilos propios ===== */
var st=document.createElement('style');
st.textContent=
'.pf-refresh{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--surface-2,rgba(255,255,255,.06));border:1px solid var(--line-2,rgba(255,255,255,.2));color:var(--blue2,#2997ff);cursor:pointer;flex-shrink:0;transition:all .22s;padding:0}'+
'.pf-refresh:hover{border-color:#2997ff;box-shadow:0 0 0 4px rgba(41,151,255,.14)}'+
'.pf-refresh:active{transform:scale(.94)}'+
'.pf-refresh svg{width:16px;height:16px}'+
'.pf-refresh.spin svg{animation:pfspin .8s linear infinite}'+
'@keyframes pfspin{to{transform:rotate(-360deg)}}'+
'.pf-corner{position:absolute;top:12px;right:12px;z-index:9;width:32px;height:32px;background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.24);color:#cfe0ff;backdrop-filter:blur(10px)}'+
'.pf-corner:hover{background:rgba(41,151,255,.3);border-color:#2997ff;color:#fff}'+
'.pf-ov{position:fixed;inset:0;z-index:9999;background:radial-gradient(120% 90% at 50% 0%,#0b1224,#060a14 62%,#03060d);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;color:#eaf0ff;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;animation:pffade .25s}'+
'@keyframes pffade{from{opacity:0}}'+
'.pf-ov .rg{position:relative;width:74px;height:74px;display:grid;place-items:center}'+
'.pf-ov .rg::before{content:"";position:absolute;inset:0;border-radius:50%;border:3px solid rgba(255,255,255,.14);border-top-color:#2997ff;border-right-color:#00c9b7;animation:pfspin .9s linear infinite}'+
'.pf-ov .rg svg{width:28px;height:28px;color:#2997ff}'+
'.pf-ov b{font-size:1rem;font-weight:650}'+
'.pf-ov span{font-size:.82rem;color:#a9b6d4}'+
'.pf-note{font-size:.78rem;line-height:1.5;text-align:left;color:#c8d5f0;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.13);border-radius:13px;padding:11px 13px;margin-bottom:14px}'+
'.pf-note b{color:#fff}'+
'.pf-diag{margin-top:12px;text-align:left;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.13);border-radius:15px;padding:14px;display:flex;flex-direction:column;gap:7px}'+
'.pf-diag .r{display:flex;align-items:center;gap:9px;font-size:.8rem;color:#c8d5f0}'+
'.pf-diag .r i{flex:0 0 auto;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-size:.66rem;font-style:normal;font-weight:700}'+
'.pf-diag .r.y i{background:linear-gradient(140deg,#00e08a,#00c9b7);color:#04120c}'+
'.pf-diag .r.n i{background:linear-gradient(140deg,#ff3b30,#ff2d92);color:#fff}'+
'.pf-diag .r span{flex:1;min-width:0}'+
'.pf-diag .r em{font-style:normal;color:#8fa2c4;font-size:.72rem}'+
'.pf-badge{display:inline-flex;align-items:center;gap:7px;padding:5px 12px;border-radius:980px;font-size:.72rem;font-weight:650;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.05);color:#9fb4d8;margin-bottom:14px}';
document.head.appendChild(st);

var SVG='<svg viewBox="0 0 24 24"><path d="M20.5 12a8.5 8.5 0 1 1-2.49-6.01M20.5 3.5v5h-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* ===== recarga forzada (equivale a Ctrl+Shift+R) ===== */
function overlay(){
  var o=document.createElement('div');o.className='pf-ov';
  o.innerHTML='<div class="rg">'+SVG+'</div><b>Actualizando aplicación…</b><span>Limpiando caché y trayendo la última versión</span>';
  document.body.appendChild(o);
}
async function hardReload(){
  overlay();
  try{
    if(navigator.serviceWorker){
      var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++){try{await regs[i].unregister();}catch(e){}}
    }
    if(window.caches){
      var ks=await caches.keys();
      await Promise.all(ks.map(function(k){return caches.delete(k);}));
    }
  }catch(e){}
  setTimeout(function(){
    var u=new URL(location.href);
    u.searchParams.set('_r',Date.now());
    location.replace(u.href);
  },420);
}
window.zulriHardReload=hardReload;

function mkBtn(extra){
  var b=document.createElement('button');
  b.type='button';
  b.className='pf-refresh'+(extra?' '+extra:'');
  b.title='Actualizar aplicación';
  b.setAttribute('aria-label','Actualizar aplicación');
  b.innerHTML=SVG;
  b.addEventListener('click',function(){b.classList.add('spin');hardReload();});
  return b;
}
function injectRefresh(){
  var host=document.querySelector('.head-tools')||document.querySelector('.head-actions');
  if(host&&!host.querySelector('.pf-refresh'))host.insertBefore(mkBtn(),host.firstChild);
  document.querySelectorAll('.pcard,.box').forEach(function(c){
    if(c.querySelector('.pf-corner'))return;
    if(getComputedStyle(c).position==='static')c.style.position='relative';
    c.appendChild(mkBtn('pf-corner'));
  });
}

/* ===== diagnóstico de instalación ===== */
function row(label,ok,detail){
  return '<div class="r '+(ok?'y':'n')+'"><i>'+(ok?'✓':'✕')+'</i><span>'+label+(detail?' <em>· '+detail+'</em>':'')+'</span></div>';
}
function imgSize(src){
  return new Promise(function(res){
    var im=new Image();
    im.onload=function(){res(im.naturalWidth);};
    im.onerror=function(){res(0);};
    im.src=src+(src.indexOf('?')>=0?'&':'?')+'t='+Date.now();
  });
}
async function diagnose(panel){
  panel.innerHTML='<div class="r"><span>Comprobando…</span></div>';
  var h='';
  h+=row('Conexión segura HTTPS',location.protocol==='https:');
  var mf=null;
  try{
    var r=await fetch('manifest.json?t='+Date.now(),{cache:'no-store'});
    mf=await r.json();
    h+=row('Manifest accesible',true);
  }catch(e){h+=row('Manifest accesible',false,'no se pudo leer');}
  if(mf){
    h+=row('display standalone',/standalone|fullscreen|minimal-ui/.test(mf.display||''),mf.display||'—');
    h+=row('start_url definido',!!mf.start_url,mf.start_url||'—');
    var icons=mf.icons||[];
    var i192=icons.filter(function(i){return (i.sizes||'').indexOf('192')>=0;})[0];
    var i512=icons.filter(function(i){return (i.sizes||'').indexOf('512')>=0;})[0];
    if(i192){var s1=await imgSize(i192.src);h+=row('Ícono 192 px real',s1>=192,s1?s1+' px':'no carga');}
    else h+=row('Ícono 192 px real',false,'falta en el manifest');
    if(i512){var s5=await imgSize(i512.src);h+=row('Ícono 512 px real',s5>=512,s5?s5+' px':'no carga');}
    else h+=row('Ícono 512 px real',false,'falta en el manifest');
    h+=row('Ícono maskable',icons.some(function(i){return (i.purpose||'').indexOf('maskable')>=0;}));
  }
  var swOk=false,swScope='';
  if(navigator.serviceWorker){
    try{var reg=await navigator.serviceWorker.getRegistration();
      if(reg){swOk=!!(reg.active||reg.waiting||reg.installing);swScope=reg.scope;}}catch(e){}
  }
  h+=row('Service Worker activo',swOk,swScope?'scope ok':'sin registro');
  h+=row('Ya instalada (modo app)',standalone());
  h+=row('Plataforma detectada',true,PLAT==='ios'?'iPhone / iPad':(PLAT==='android'?'Android':'Escritorio'));
  panel.innerHTML=h;
}

/* ===== capa híbrida sobre la pantalla de instalación ===== */
function hybrid(){
  var card=document.querySelector('#gate-install .pcard');
  if(!card)return;
  var anchor=$('install-help-btn')||$('install-btn');

  if(!card.querySelector('.pf-badge')){
    var badge=document.createElement('span');
    badge.className='pf-badge';
    badge.textContent=PLAT==='ios'?' Detectado: iPhone / iPad · Safari':(PLAT==='android'?' Detectado: Android · Chrome':' Detectado: Escritorio');
    card.insertBefore(badge,anchor);
  }

  if(PLAT==='android'&&!card.querySelector('.pf-note')){
    var n=document.createElement('div');
    n.className='pf-note';
    n.innerHTML='En Android debe aparecer <b>Instalar aplicación</b>. Si el menú solo dice <b>Añadir a pantalla de inicio</b>, Chrome está creando un acceso directo: pulsa <b>Comprobar instalación</b> para ver qué falta.';
    card.insertBefore(n,anchor);
  }
  if(INAPP&&!card.querySelector('.pf-note.inapp')){
    var w=document.createElement('div');
    w.className='pf-note inapp';
    w.innerHTML='⚠ Abre este enlace en <b>'+(IOS?'Safari':'Chrome')+'</b>. Dentro de WhatsApp o Instagram no se puede instalar.';
    card.insertBefore(w,anchor);
  }

  if(!$('pf-diag-btn')){
    var b=document.createElement('button');
    b.id='pf-diag-btn';b.type='button';b.className='pbtn ghost';
    b.style.marginTop='10px';
    b.textContent='🔎 Comprobar instalación';
    var panel=document.createElement('div');
    panel.className='pf-diag';panel.id='pf-diag';panel.hidden=true;
    b.addEventListener('click',function(){
      if(panel.hidden){panel.hidden=false;diagnose(panel);}
      else{panel.hidden=true;}
    });
    card.appendChild(b);card.appendChild(panel);
  }

  if(IOS){
    var ib=$('install-btn');
    if(ib){ib.disabled=false;ib.textContent='📲 Ver pasos para instalar';}
    var sub=$('install-sub');
    if(sub)sub.textContent='En iPhone se instala desde Safari con el botón Compartir.';
    var done=$('install-done-btn');if(done)done.hidden=false;
    var help=$('install-help-btn');if(help)help.hidden=true;
  }
}

/* respaldo: si Chrome ofrece instalar, habilitar el botón */
addEventListener('beforeinstallprompt',function(){
  if(IOS)return;
  var b=$('install-btn');
  if(b){b.disabled=false;b.textContent='📲 Instalar aplicación';}
  var c=$('install-chip');if(c)c.dataset.s='ready';
  var t=$('chip-text');if(t)t.textContent='Listo para instalar';
});

function boot(){injectRefresh();hybrid();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
else boot();
setTimeout(boot,600);
setTimeout(boot,1800);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')boot();});
})();