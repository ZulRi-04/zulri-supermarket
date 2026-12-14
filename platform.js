/* ZulRi · Plataforma híbrida iOS / Android / Desktop · instalación asistida + recarga forzada */
(function(){
'use strict';
var UA=navigator.userAgent||'';
var IOS=/iPad|iPhone|iPod/.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var ANDROID=/Android/i.test(UA);
var INAPP=/FBAN|FBAV|Instagram|Line\/|WhatsApp|Twitter|MicroMessenger|Telegram/i.test(UA);
var PLAT=IOS?'ios':(ANDROID?'android':'desktop');
var MODES=['(display-mode: standalone)','(display-mode: fullscreen)','(display-mode: minimal-ui)','(display-mode: window-controls-overlay)'];
function standalone(){return MODES.some(function(q){return matchMedia(q).matches;})||navigator.standalone===true;}
var $=function(i){return document.getElementById(i);};
var bip=null,asked=false,busy=false;

try{if(location.search.indexOf('_r=')>=0){var cu=new URL(location.href);cu.searchParams.delete('_r');history.replaceState({},'',cu.href);}}catch(e){}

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
'.pf-ov{position:fixed;inset:0;z-index:9998;background:radial-gradient(120% 90% at 50% 0%,#0b1224,#060a14 62%,#03060d);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:28px;text-align:center;color:#eaf0ff;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;animation:pffade .3s}'+
'@keyframes pffade{from{opacity:0}}'+
'.pf-ov .amb{position:absolute;inset:-25%;filter:blur(80px);opacity:.8;pointer-events:none}'+
'.pf-ov .amb i{position:absolute;display:block;border-radius:50%;mix-blend-mode:screen;animation:pfdrift 22s ease-in-out infinite}'+
'.pf-ov .amb i:nth-child(1){width:46vmax;height:46vmax;left:-10vmax;top:-8vmax;background:radial-gradient(circle,#0071e3,transparent 68%)}'+
'.pf-ov .amb i:nth-child(2){width:38vmax;height:38vmax;right:-8vmax;top:6vmax;background:radial-gradient(circle,#00e0c6,transparent 68%);animation-delay:-8s}'+
'.pf-ov .amb i:nth-child(3){width:40vmax;height:40vmax;left:18vmax;bottom:-18vmax;background:radial-gradient(circle,#ff2d92,transparent 70%);opacity:.6;animation-delay:-15s}'+
'@keyframes pfdrift{0%,100%{transform:translate3d(0,0,0) scale(1)}33%{transform:translate3d(5vmax,-4vmax,0) scale(1.12)}66%{transform:translate3d(-4vmax,5vmax,0) scale(.94)}}'+
'.pf-ov .in{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:14px;max-width:340px}'+
'.pf-ov .rg{position:relative;width:88px;height:88px;display:grid;place-items:center}'+
'.pf-ov .rg::before{content:"";position:absolute;inset:0;border-radius:50%;border:3px solid rgba(255,255,255,.12);border-top-color:#2997ff;border-right-color:#00c9b7;animation:pfspin .9s linear infinite}'+
'.pf-ov .rg.ok::before{animation:none;border-color:rgba(0,224,138,.5)}'+
'.pf-ov .rg .core{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);color:#2997ff}'+
'.pf-ov .rg.ok .core{background:linear-gradient(140deg,#00e08a,#00c9b7);color:#04120c;border:0;box-shadow:0 0 34px rgba(0,224,138,.5)}'+
'.pf-ov .rg .core svg{width:26px;height:26px}'+
'.pf-ov b{font-size:1.15rem;font-weight:700;letter-spacing:-.01em}'+
'.pf-ov span{font-size:.86rem;color:#a9b6d4;line-height:1.5}'+
'.pf-ov .hint{margin-top:6px;font-size:.76rem;color:#7d8cab}'+
'.pf-badge{display:inline-flex;align-items:center;gap:7px;padding:5px 12px;border-radius:980px;font-size:.72rem;font-weight:650;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.05);color:#9fb4d8;margin-bottom:14px}'+
'.pf-badge i{width:7px;height:7px;border-radius:50%;background:linear-gradient(140deg,#2997ff,#00c9b7);box-shadow:0 0 8px currentColor;font-style:normal}'+
'.pf-note{font-size:.78rem;line-height:1.5;text-align:left;color:#c8d5f0;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.13);border-radius:13px;padding:11px 13px;margin-bottom:14px}'+
'.pf-note b{color:#fff}'+
'.pf-note.warn{color:#ffd7a1;background:rgba(255,159,10,.12);border-color:rgba(255,159,10,.34)}'+
'.pf-diag{margin-top:12px;text-align:left;background:rgba(0,0,0,.32);border:1px solid rgba(255,255,255,.13);border-radius:15px;padding:14px;display:flex;flex-direction:column;gap:8px;animation:pffade .3s}'+
'.pf-diag .r{display:flex;align-items:flex-start;gap:9px;font-size:.79rem;color:#c8d5f0;line-height:1.4}'+
'.pf-diag .r i{flex:0 0 auto;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-size:.64rem;font-style:normal;font-weight:800;margin-top:1px}'+
'.pf-diag .r.y i{background:linear-gradient(140deg,#00e08a,#00c9b7);color:#04120c}'+
'.pf-diag .r.n i{background:linear-gradient(140deg,#ff3b30,#ff2d92);color:#fff}'+
'.pf-diag .r.w i{background:linear-gradient(140deg,#ff9f0a,#ffd166);color:#2b1a00}'+
'.pf-diag .r span{flex:1;min-width:0}'+
'.pf-diag .r em{font-style:normal;display:block;color:#8fa2c4;font-size:.71rem;margin-top:2px}'+
'.pf-diag .verdict{margin-top:4px;padding-top:10px;border-top:1px solid rgba(255,255,255,.12);font-size:.79rem;line-height:1.5;color:#eaf0ff}'+
'.pf-diag .verdict b{color:#00e08a}'+
'.pf-diag .verdict.bad b{color:#ff8a80}';
document.head.appendChild(st);

var SVG_REFRESH='<svg viewBox="0 0 24 24"><path d="M20.5 12a8.5 8.5 0 1 1-2.49-6.01M20.5 3.5v5h-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var SVG_CHECK='<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var SVG_DOWN='<svg viewBox="0 0 24 24"><path d="M12 3v12M7.5 10.5L12 15l4.5-4.5M4 19h16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* ---------- overlay ---------- */
var ov=null;
function showOv(title,sub,ok,hint){
  if(!ov){
    ov=document.createElement('div');ov.className='pf-ov';
    ov.innerHTML='<div class="amb"><i></i><i></i><i></i></div><div class="in"><div class="rg"><div class="core">'+SVG_DOWN+'</div></div><b></b><span></span><div class="hint"></div></div>';
    document.body.appendChild(ov);
  }
  ov.querySelector('b').textContent=title;
  ov.querySelector('span').textContent=sub||'';
  ov.querySelector('.hint').textContent=hint||'';
  var rg=ov.querySelector('.rg');
  if(ok){rg.classList.add('ok');ov.querySelector('.core').innerHTML=SVG_CHECK;}
  else{rg.classList.remove('ok');ov.querySelector('.core').innerHTML=SVG_DOWN;}
  ov.hidden=false;
}
function hideOv(){if(ov)ov.hidden=true;}

/* ---------- recarga forzada ---------- */
async function hardReload(){
  showOv('Actualizando aplicación','Limpiando caché y trayendo la última versión',false,'No cierres esta ventana');
  try{
    if(navigator.serviceWorker){
      var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++){try{await regs[i].unregister();}catch(e){}}
    }
    if(window.caches){var ks=await caches.keys();await Promise.all(ks.map(function(k){return caches.delete(k);}));}
  }catch(e){}
  setTimeout(function(){var u=new URL(location.href);u.searchParams.set('_r',Date.now());location.replace(u.href);},450);
}
window.zulriHardReload=hardReload;

function mkBtn(extra){
  var b=document.createElement('button');
  b.type='button';b.className='pf-refresh'+(extra?' '+extra:'');
  b.title='Actualizar aplicación';b.setAttribute('aria-label','Actualizar aplicación');
  b.innerHTML=SVG_REFRESH;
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

/* ---------- diagnóstico real ---------- */
function row(label,state,detail){
  return '<div class="r '+state+'"><i>'+(state==='y'?'✓':state==='w'?'!':'✕')+'</i><span>'+label+(detail?'<em>'+detail+'</em>':'')+'</span></div>';
}
function imgSize(src){
  return new Promise(function(res){
    var im=new Image();var done=false;
    var t=setTimeout(function(){if(!done){done=true;res(0);}},6000);
    im.onload=function(){if(!done){done=true;clearTimeout(t);res(im.naturalWidth);}};
    im.onerror=function(){if(!done){done=true;clearTimeout(t);res(0);}};
    im.src=src+(src.indexOf('?')>=0?'&':'?')+'t='+Date.now();
  });
}
async function diagnose(panel){
  panel.hidden=false;
  panel.innerHTML='<div class="r"><span>Comprobando requisitos de instalación…</span></div>';
  var h='',fails=0;
  var https=location.protocol==='https:';
  h+=row('Conexión segura HTTPS',https?'y':'n',location.protocol);if(!https)fails++;
  var mf=null;
  try{
    var r=await fetch('manifest.json?t='+Date.now(),{cache:'no-store'});
    if(!r.ok)throw new Error('HTTP '+r.status);
    mf=await r.json();h+=row('Manifest accesible','y');
  }catch(e){h+=row('Manifest accesible','n',String(e.message||e));fails++;}
  if(mf){
    var dsp=/standalone|fullscreen/.test(mf.display||'');
    h+=row('display: standalone',dsp?'y':'n',mf.display||'sin definir');if(!dsp)fails++;
    h+=row('start_url definido',mf.start_url?'y':'n',mf.start_url||'—');if(!mf.start_url)fails++;
    h+=row('Nombre de la app',(mf.name||mf.short_name)?'y':'n',mf.short_name||mf.name||'—');
    var icons=mf.icons||[];
    var i192=null,i512=null;
    icons.forEach(function(i){var s=i.sizes||'';if(s.indexOf('192')>=0&&!i192)i192=i;if(s.indexOf('512')>=0&&!i512)i512=i;});
    if(i192){var s1=await imgSize(i192.src);var ok1=s1>=192;h+=row('Ícono 192 px real',ok1?'y':'n',s1?s1+' px reales':'no carga (404)');if(!ok1)fails++;}
    else{h+=row('Ícono 192 px real','n','falta en el manifest');fails++;}
    if(i512){var s5=await imgSize(i512.src);var ok5=s5>=512;h+=row('Ícono 512 px real',ok5?'y':'n',s5?s5+' px reales':'no carga (404)');if(!ok5)fails++;}
    else{h+=row('Ícono 512 px real','n','falta en el manifest');fails++;}
    h+=row('Ícono maskable',icons.some(function(i){return (i.purpose||'').indexOf('maskable')>=0;})?'y':'w','recomendado para Android');
  }
  var swOk=false,scope='';
  if(navigator.serviceWorker){
    try{var reg=await navigator.serviceWorker.getRegistration();
      if(reg){swOk=!!(reg.active||reg.waiting||reg.installing);scope=reg.scope;}}catch(e){}
  }
  h+=row('Service Worker activo',swOk?'y':'n',scope||'sin registro');if(!swOk)fails++;
  h+=row('Evento de instalación de Chrome',bip?'y':'w',bip?'listo para instalar':'aún no ofrecido');
  h+=row('Ya instalada (modo app)',standalone()?'y':'w',standalone()?'abierta como app':'abierta en navegador');
  h+=row('Plataforma',  'y',PLAT==='ios'?'iPhone / iPad':(PLAT==='android'?'Android':'Escritorio'));
  var verdict;
  if(fails===0)verdict='<div class="verdict"><b>Todo listo.</b> Pulsa Instalar aplicación y confirma con <b>Instalar</b> en el cuadro de Chrome. Si el cuadro dice solo «Añadir», pulsa el botón refrescar de arriba y vuelve a intentar.</div>';
  else verdict='<div class="verdict bad"><b>Faltan '+fails+' requisito(s).</b> Por eso Chrome crea un acceso directo en lugar de instalar. Corrige los renglones rojos y pulsa el botón refrescar.</div>';
  panel.innerHTML=h+verdict;
}

/* ---------- helpers de UI ---------- */
function chip(s,t){var c=$('install-chip');if(c)c.dataset.s=s;var x=$('chip-text');if(x)x.textContent=t;}
function clone(el){if(!el)return null;var c=el.cloneNode(true);el.parentNode.replaceChild(c,el);return c;}

function decorate(){
  var card=document.querySelector('#gate-install .pcard');
  if(!card)return;
  var anchor=$('install-help-btn')||$('install-btn');
  if(!card.querySelector('.pf-badge')){
    var badge=document.createElement('span');badge.className='pf-badge';
    badge.innerHTML='<i></i>'+(PLAT==='ios'?'iPhone / iPad · Safari':(PLAT==='android'?'Android · Chrome':'Escritorio · Chrome / Edge'));
    card.insertBefore(badge,anchor);
  }
  if(INAPP&&!card.querySelector('.pf-note.warn')){
    var w=document.createElement('div');w.className='pf-note warn';
    w.innerHTML='⚠ Estás dentro de otra app. Abre este enlace en <b>'+(IOS?'Safari':'Chrome')+'</b> para poder instalar.';
    card.insertBefore(w,anchor);
  }
  if(PLAT==='android'&&!card.querySelector('.pf-note.and')){
    var n=document.createElement('div');n.className='pf-note and';
    n.innerHTML='Al confirmar, Chrome debe decir <b>Instalar</b>. Si solo dice <b>Añadir</b>, es un acceso directo: pulsa <b>Comprobar instalación</b>.';
    card.insertBefore(n,anchor);
  }
  if(!$('pf-diag-btn')){
    var b=document.createElement('button');b.id='pf-diag-btn';b.type='button';b.className='pbtn ghost';
    b.style.marginTop='10px';b.textContent='🔎 Comprobar instalación';
    var p=document.createElement('div');p.className='pf-diag';p.id='pf-diag';p.hidden=true;
    b.addEventListener('click',function(){if(p.hidden)diagnose(p);else p.hidden=true;});
    card.appendChild(b);card.appendChild(p);
  }
  if(IOS){
    var sub=$('install-sub');if(sub)sub.textContent='En iPhone se instala desde Safari con el botón Compartir.';
    var ib=$('install-btn');if(ib){ib.disabled=false;ib.textContent='📲 Ver pasos para instalar';}
    var d=$('install-done-btn');if(d)d.hidden=false;
    var hb=$('install-help-btn');if(hb)hb.hidden=true;
    chip('ready','Instalación desde Safari');
  }
}

function bindInstall(){
  var raw=$('install-btn');
  if(!raw||raw.dataset.pf==='1')return;
  var b=clone(raw);b.dataset.pf='1';
  b.addEventListener('click',async function(){
    if(IOS){var g=$('ios-guide');if(g)g.hidden=!g.hidden;return;}
    if(busy)return;
    if(!bip){
      var p=$('pf-diag');if(p)diagnose(p);
      chip('wait','Chrome aún no ofrece instalar');
      return;
    }
    busy=true;asked=true;
    b.disabled=true;
    showOv('Confirma la instalación','Toca Instalar en el cuadro que aparece abajo',false,'Estamos preparando tu aplicación');
    try{
      bip.prompt();
      var choice=await bip.userChoice;
      bip=null;
      if(choice&&choice.outcome==='accepted'){
        showOv('Instalando aplicación','Chrome está creando la app en tu teléfono',false,'Puede tardar unos segundos');
        setTimeout(function(){
          if(!standalone()&&$('gate-install')&&!$('gate-install').hidden){
            hideOv();busy=false;b.disabled=false;b.textContent='📲 Instalar aplicación';
            chip('wait','No se completó');
            var p2=$('pf-diag');if(p2)diagnose(p2);
          }
        },20000);
      }else{
        hideOv();busy=false;b.disabled=false;b.textContent='📲 Instalar aplicación';
        chip('ready','Listo para instalar');
      }
    }catch(e){
      hideOv();busy=false;b.disabled=false;
      var p3=$('pf-diag');if(p3)diagnose(p3);
    }
  });
  var help=clone($('install-help-btn'));
  if(help&&help.dataset.pf!=='1'){help.dataset.pf='1';help.addEventListener('click',function(){var d=$('install-help');if(d)d.classList.toggle('open');});}
  var done=clone($('install-done-btn'));
  if(done&&done.dataset.pf!=='1'){done.dataset.pf='1';done.addEventListener('click',function(){
    try{localStorage.setItem(KEY,'1');}catch(e){}
    showOv('Aplicación instalada','Ábrela desde tu pantalla de inicio',true,'Busca el ícono en tu teléfono');
    setTimeout(function(){hideOv();var gi=$('gate-install'),gl=$('gate-locked');if(gi)gi.hidden=true;if(gl)gl.hidden=false;document.body.classList.add('lock');},1400);
  });}
}

var KEY=(location.pathname.indexOf('zulri-admin')>=0?'admin_pwa_installed':location.pathname.indexOf('zulri-dependiente')>=0?'dep_pwa_installed':'client_pwa_installed');

addEventListener('beforeinstallprompt',function(e){
  e.preventDefault();bip=e;
  if(IOS)return;
  var b=$('install-btn');
  if(b){b.disabled=false;b.textContent='📲 Instalar aplicación';}
  chip('ready','Listo para instalar');
});
addEventListener('appinstalled',function(){
  try{localStorage.setItem(KEY,'1');}catch(e){}
  bip=null;busy=false;
  showOv('Aplicación instalada','Ábrela desde tu pantalla de inicio',true,'Busca el ícono en tu teléfono');
  setTimeout(function(){hideOv();},2200);
});

function boot(){
  injectRefresh();decorate();bindInstall();
  if(standalone())hideOv();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
[300,900,1800,3200].forEach(function(t){setTimeout(boot,t);});
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')boot();});
MODES.forEach(function(q){var m=matchMedia(q);if(m.addEventListener)m.addEventListener('change',function(){if(m.matches){hideOv();boot();}});});
setInterval(function(){
  var gi=$('gate-install');
  if(gi&&!gi.hidden){
    var card=gi.querySelector('.pcard');
    if(card&&!card.querySelector('.pf-badge'))boot();
    bindInstall();
  }
},1200);
})();