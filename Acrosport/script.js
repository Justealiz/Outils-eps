/* Acrosport – Validation des pyramides (élève / prof). Données: window.PYRAMIDES. */
(function(){
"use strict";
var PYR = window.PYRAMIDES || [];
var FORMATIONS = ["DUOS","TRIOS","QUATUORS","DYNAMIQUES"];
var PROF_PW = "pikachu";
var VERSION = "2.4";
var CREDIT_HTML = 'Illustrations : « Répertoire de pyramides en Acrosport – niveau intermédiaire », M. Avisse &amp; Y. Tomaszower (<a href="https://eps.ac-creteil.fr/spip.php?article704" target="_blank" rel="noopener">Académie de Créteil</a>), sous licence <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.fr" target="_blank" rel="noopener">CC BY-NC 4.0</a>. Images redimensionnées/optimisées pour un usage hors-ligne. Usage pédagogique non commercial.';

/* index & catégories (ordre du répertoire source) */
var CATS={}, BY_ID={}, IDX={};
PYR.forEach(function(p,i){ BY_ID[p.id]=p; IDX[p.id]=i; if(!CATS[p.formation])CATS[p.formation]=[]; if(CATS[p.formation].indexOf(p.categorie)<0)CATS[p.formation].push(p.categorie); });
function pyrs(f,c){ return PYR.filter(function(p){return p.formation===f&&p.categorie===c;}); }

/* stockage */
var KEY="acro_valid_v2";
var STATE=load();
function load(){
  var s=null; try{ s=JSON.parse(localStorage.getItem(KEY))||JSON.parse(localStorage.getItem("acro_valid_v1")); }catch(e){}
  if(!s||typeof s!=="object") s={};
  s.v=2;
  if(!("role" in s)) s.role=null;
  if(typeof s.classe!=="string") s.classe="";
  if(!Array.isArray(s.groupes)) s.groupes=[];
  s.groupes.forEach(function(g){ g.valides=g.valides||{}; g.refuses=g.refuses||{}; g.referentiel=g.referentiel||[]; g.evaluation=g.evaluation||[]; g.mode=g.mode||"libre"; });
  if(!s.eleve||typeof s.eleve!=="object") s.eleve={};
  var e=s.eleve;
  if(typeof e.nom!=="string") e.nom="";
  if(!Array.isArray(e.membres)||!e.membres.length) e.membres=[{prenom:"",nom:""}];
  if(!Array.isArray(e.sel)) e.sel=[];
  if(!Array.isArray(e.evalSel)) e.evalSel=[];
  if(!e.sid) e.sid="e"+Math.random().toString(36).slice(2,9);
  if(!("verdict" in e)) e.verdict=null;
  return s;
}
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(STATE)); }catch(e){ toast("Sauvegarde impossible (mémoire pleine ?)"); } }
function uid(){ return "g"+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function groupById(id){ return STATE.groupes.filter(function(g){return g.id===id;})[0]; }

/* vue */
var VIEW={screen:"home",gid:null,form:"DUOS",cat:null,compose:false,q:""};

/* utils */
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
function el(h){ var d=document.createElement("div"); d.innerHTML=h.trim(); return d.firstChild; }
var app=document.getElementById("app"), layer=document.getElementById("layer");
function shortCat(c){ return c.replace("Voltigeur à l’","").replace("Voltigeur à la ","").replace("Rotation ","Rot. "); }

var I={
  home:'<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>',
  back:'<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
  gear:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M16.9 16.9l2.1 2.1M19.1 4.9l-2.1 2.1M7 16.9l-2.1 2.1"/></svg>',
  users:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5.2A3.2 3.2 0 0 1 16 11M21 20c0-2.6-1.6-4.8-3.8-5.6"/></svg>',
  user:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
  shield:'<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  check:'<svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6"/></svg>',
  x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/></svg>',
  edit:'<svg viewBox="0 0 24 24"><path d="M4 20h4L18 10l-4-4L4 16v4z"/><path d="M13 7l4 4"/></svg>',
  qr:'<svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="M14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z"/></svg>',
  cam:'<svg viewBox="0 0 24 24"><path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
  send:'<svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-3-6-7-2z"/></svg>',
  down:'<svg viewBox="0 0 24 24"><path d="M12 4v12M7 11l5 5 5-5M4 20h16"/></svg>',
  up:'<svg viewBox="0 0 24 24"><path d="M12 20V8M7 13l5-5 5 5M4 4h16"/></svg>',
  loupe:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/></svg>',
  star:'<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4 1.3 6L12 16.9 6.6 19.3l1.3-6-4.5-4 6-.7z"/></svg>'
};

/* ===== QR : encodage / décodage ===== */
function b64e(s){ return btoa(unescape(encodeURIComponent(s))); }
function b64d(b){ return decodeURIComponent(escape(atob(b))); }
function mkPayload(o){ return "ACRO1:"+b64e(JSON.stringify(o)); }
function parsePayload(s){ s=(s||"").trim(); if(s.indexOf("ACRO1:")!==0) throw new Error("bad"); return JSON.parse(b64d(s.slice(6))); }
function qrSvg(text){ var qr=window.qrcode(0,"M"); qr.addData(text); qr.make(); return qr.createSvgTag({cellSize:6,margin:2,scalable:true}); }
function scanQR(cb){
  var inp=document.createElement("input"); inp.type="file"; inp.accept="image/*"; inp.setAttribute("capture","environment");
  inp.onchange=function(){
    var f=inp.files&&inp.files[0]; if(!f) return;
    var url=URL.createObjectURL(f), img=new Image();
    img.onload=function(){
      var W=img.naturalWidth||img.width, H=img.naturalHeight||img.height, s=Math.min(1,1400/Math.max(W,H));
      var w=Math.max(1,Math.round(W*s)), h=Math.max(1,Math.round(H*s));
      var c=document.createElement("canvas"); c.width=w; c.height=h;
      var ctx=c.getContext("2d"); ctx.drawImage(img,0,0,w,h);
      var d; try{ d=ctx.getImageData(0,0,w,h); }catch(e){ URL.revokeObjectURL(url); toast("Lecture image impossible"); return; }
      URL.revokeObjectURL(url);
      var r=window.jsQR(d.data,w,h,{inversionAttempts:"attemptBoth"});
      if(r&&r.data) cb(r.data); else toast("QR non lisible — reprenez la photo bien à plat et nette");
    };
    img.onerror=function(){ URL.revokeObjectURL(url); toast("Image illisible"); };
    img.src=url;
  };
  inp.click();
}
function shareOrDownload(name,text){
  try{
    var file=new File([text],name,{type:"application/json"});
    if(navigator.canShare&&navigator.canShare({files:[file]})){ navigator.share({files:[file],title:name}).catch(function(){}); return; }
  }catch(e){}
  download(name,text,"application/json");
}

/* layer */
function openLayer(node){ layer.innerHTML=""; layer.appendChild(node); layer.classList.remove("hidden"); }
function closeLayer(){ layer.classList.add("hidden"); layer.innerHTML=""; }
layer.addEventListener("click",function(e){ if(e.target===layer.firstChild) closeLayer(); });
function scrim(inner){ var s=el('<div class="scrim"></div>'); s.appendChild(typeof inner==="string"?el(inner):inner); return s; }

/* saisies intégrées (fiables sur iPad, contrairement à prompt/confirm) */
function promptProf(onOk){
  var sheet=el('<div class="scrim"><div class="sheet"><div class="grab"></div>'+
    '<h3>Mode professeur</h3>'+
    '<div class="field"><label>Mot de passe</label><input id="pw" type="password" autocomplete="off" autocapitalize="off" placeholder="Mot de passe"></div>'+
    '<div class="sheet-actions"><button class="btn btn-accent btn-lg btn-block" data-act="go">Valider</button>'+
    '<button class="btn btn-ghost btn-block" data-act="close">Annuler</button></div></div></div>');
  function submit(){ var i=sheet.querySelector("#pw"); if(((i.value||"").trim().toLowerCase())===PROF_PW){ closeLayer(); onOk(); } else { toast("Mot de passe incorrect"); i.value=""; i.focus(); } }
  sheet.addEventListener("click",function(ev){ var b=ev.target.closest("[data-act]"); if(!b)return; var a=b.getAttribute("data-act"); if(a==="close")closeLayer(); else if(a==="go")submit(); });
  sheet.addEventListener("keydown",function(ev){ if(ev.key==="Enter"){ ev.preventDefault(); submit(); } });
  openLayer(sheet); setTimeout(function(){ var i=sheet.querySelector("#pw"); if(i)i.focus(); },60);
}
function confirmBox(msg,onYes,opts){
  opts=opts||{};
  var sheet=el('<div class="scrim"><div class="sheet"><div class="grab"></div><h3>'+esc(opts.title||"Confirmer")+'</h3>'+
    '<p class="sub" style="margin:2px 0 6px">'+esc(msg)+'</p>'+
    '<div class="sheet-actions"><button class="btn btn-block '+(opts.danger?"btn-ghost danger":"btn-accent")+'" data-act="yes">'+esc(opts.ok||"Confirmer")+'</button>'+
    '<button class="btn btn-ghost btn-block" data-act="close">Annuler</button></div></div></div>');
  sheet.addEventListener("click",function(ev){ var b=ev.target.closest("[data-act]"); if(!b)return; var a=b.getAttribute("data-act"); if(a==="close")closeLayer(); else if(a==="yes"){ closeLayer(); onYes(); } });
  openLayer(sheet);
}
function askText(opts,cb){
  opts=opts||{};
  var input=opts.multiline?'<textarea id="tx" placeholder="'+esc(opts.placeholder||"")+'">'+esc(opts.value||"")+'</textarea>'
    :'<input id="tx" value="'+esc(opts.value||"")+'" placeholder="'+esc(opts.placeholder||"")+'">';
  var sheet=el('<div class="scrim"><div class="sheet"><div class="grab"></div><h3>'+esc(opts.title||"")+'</h3>'+
    '<div class="field"><label>'+esc(opts.label||"")+'</label>'+input+'</div>'+
    '<div class="sheet-actions"><button class="btn btn-accent btn-lg btn-block" data-act="go">'+esc(opts.ok||"Valider")+'</button>'+
    (opts.alt?'<button class="btn btn-ghost btn-block" data-act="alt">'+esc(opts.alt)+'</button>':'')+
    '<button class="btn btn-ghost btn-block" data-act="close">Annuler</button></div></div></div>');
  sheet.addEventListener("click",function(ev){ var b=ev.target.closest("[data-act]"); if(!b)return; var a=b.getAttribute("data-act");
    if(a==="close")closeLayer();
    else if(a==="go"){ var v=sheet.querySelector("#tx").value; closeLayer(); cb(v); }
    else if(a==="alt"){ closeLayer(); cb(opts.altValue!==undefined?opts.altValue:""); }
  });
  openLayer(sheet); setTimeout(function(){ var i=sheet.querySelector("#tx"); if(i)i.focus(); },60);
}

/* toast */
var toastT;
function toast(m){ clearTimeout(toastT); var t=document.getElementById("toast"); if(!t){ t=el('<div id="toast" class="toast"></div>'); document.body.appendChild(t);} t.textContent=m; t.classList.remove("hidden"); toastT=setTimeout(function(){t.classList.add("hidden");},2100); }

/* download */
function download(name,content,type){ var b=new Blob([content],{type:type||"application/octet-stream"}); var u=URL.createObjectURL(b); var a=document.createElement("a"); a.href=u; a.download=name; document.body.appendChild(a); a.click(); setTimeout(function(){URL.revokeObjectURL(u);a.remove();},600); }
function stamp(){ var d=new Date(); return d.getFullYear()+("0"+(d.getMonth()+1)).slice(-2)+("0"+d.getDate()).slice(-2); }

/* ===================== RENDER ROUTER ===================== */
function render(){
  if(!STATE.role) return renderWelcome();
  if(STATE.role==="eleve") return renderStudent();
  if(VIEW.screen==="home") renderTeacherHome(); else renderTeacherGroup();
  try{ window.scrollTo(0,0); }catch(e){}
}

/* ===================== ACCUEIL RÔLE ===================== */
function renderWelcome(){
  app.innerHTML=''+
  '<div class="welcome">'+
    '<div class="wlogo">🤸</div>'+
    '<h1>Acrosport</h1><p>Validation des pyramides</p>'+
    '<button class="rolebtn" data-act="role-eleve"><span class="ric">'+I.user+'</span>'+
      '<span><b>Je suis un élève</b><span>Choisir mes pyramides et les envoyer au prof</span></span></button>'+
    '<button class="rolebtn prof" data-act="role-prof"><span class="ric">'+I.shield+'</span>'+
      '<span><b>Je suis le professeur</b><span>Recevoir les propositions et valider (mot de passe)</span></span></button>'+
    '<div style="text-align:center;color:var(--muted);font-size:.8rem;margin-top:8px">Version '+VERSION+'</div>'+
    '<div class="credit" style="text-align:center;margin-top:10px">'+CREDIT_HTML+'</div>'+
  '</div>';
}

/* ===================== ÉLÈVE ===================== */
function renderStudent(){
  var e=STATE.eleve;
  if(!VIEW.cat||CATS[VIEW.form].indexOf(VIEW.cat)<0) VIEW.cat=CATS[VIEW.form][0];
  var mem=(e.membres||[]).map(function(m){return esc(m.prenom||"")}).filter(Boolean).join(", ");
  var head=''+
  '<div class="topbar"><div class="topbar-row">'+
    '<div class="app-title">Ma proposition<small>'+(e.nom?esc(e.nom):"Groupe")+(mem?" · "+mem:"")+'</small></div>'+
    '<button class="iconbtn" data-act="student-id" aria-label="Nom et membres">'+I.edit+'</button>'+
    '<button class="iconbtn" data-act="settings" aria-label="Réglages">'+I.gear+'</button>'+
  '</div></div>';
  var n=e.sel.length;
  var bar='<div class="selbar"><span class="sb-n">'+n+'</span><span class="sb-l">pyramide'+(n>1?"s":"")+' choisie'+(n>1?"s":"")+' — touchez une carte pour ajouter / retirer</span></div>';
  var actions='<div style="display:grid;gap:9px;margin-top:12px">'+
    '<button class="btn btn-accent btn-lg btn-block" data-act="student-send" '+(n?"":"disabled style=\"opacity:.5\"")+'>'+I.qr+'Envoyer au prof</button>'+
    (e.verdict?'<button class="btn btn-ok btn-block" data-act="student-verdict-view">'+I.check+'Voir mon verdict</button>':'')+
    '<button class="btn btn-ghost btn-block" data-act="student-verdict-scan">'+I.cam+'Recevoir le verdict du prof</button>'+
    '<button class="btn btn-ghost btn-block" data-act="student-eval">'+I.star+'Évaluation finale</button>'+
  '</div>';
  var tabs=repertoireControls();
  var list=filteredList();
  var selset={}; e.sel.forEach(function(id){selset[id]=1;});
  var grid=list.map(function(p){ return studentCard(p,selset); }).join("")||'<div class="empty" style="grid-column:1/-1"><p>Aucune pyramide pour ce filtre.</p></div>';
  app.innerHTML=head+bar+actions+tabs+'<div class="pgrid">'+grid+'</div>';
}
function studentCard(p,selset){
  var on=!!selset[p.id];
  return '<button class="pcard'+(on?" sel-on":"")+'" data-act="student-toggle" data-id="'+p.id+'">'+
    '<div class="ph"><img loading="lazy" src="'+p.img+'" alt="'+esc(p.code)+'"></div>'+
    '<div class="pmeta"><span class="dot d-'+p.difficulte+'">'+p.difficulte+'</span><span class="code">'+esc(p.code)+'</span></div>'+
    (on?'<span class="badge pick">'+I.check+'</span>':'')+
    '<span class="badge loupe" data-act="student-preview" data-id="'+p.id+'">'+I.loupe+'</span>'+
  '</button>';
}
function studentIdForm(){
  var e=STATE.eleve; var membres=e.membres.slice(); if(!membres.length)membres=[{prenom:"",nom:""}];
  function rows(){ return membres.map(function(m,i){ return '<div class="member-row">'+
    '<input placeholder="Prénom" data-mi="'+i+'" data-mf="prenom" value="'+esc(m.prenom||"")+'">'+
    '<input placeholder="Nom" data-mi="'+i+'" data-mf="nom" value="'+esc(m.nom||"")+'">'+
    '<button data-act="delmember" data-mi="'+i+'" aria-label="Retirer">'+I.x+'</button></div>'; }).join(""); }
  var sheet=el('<div class="scrim"><div class="sheet"><div class="grab"></div>'+
    '<h3>Mon groupe</h3>'+
    '<div class="field"><label>Nom du groupe</label><input id="e-nom" value="'+esc(e.nom)+'" placeholder="ex. Les fusées"></div>'+
    '<div class="field"><label>Membres</label><div id="e-members">'+rows()+'</div>'+
    '<button class="addmember" data-act="addmember">'+I.plus+'Ajouter un membre</button></div>'+
    '<div class="sheet-actions"><button class="btn btn-accent btn-lg btn-block" data-act="save">Enregistrer</button>'+
    '<button class="btn btn-ghost btn-block" data-act="close">Fermer</button></div></div></div>');
  function read(){ var q=sheet.querySelectorAll("#e-members input"),tmp={}; membres=[]; q.forEach(function(inp){var i=+inp.getAttribute("data-mi");tmp[i]=tmp[i]||{};tmp[i][inp.getAttribute("data-mf")]=inp.value.trim();}); Object.keys(tmp).sort(function(a,b){return a-b}).forEach(function(k){membres.push(tmp[k]);}); }
  sheet.addEventListener("click",function(ev){ var b=ev.target.closest("[data-act]"); if(!b)return; var a=b.getAttribute("data-act");
    if(a==="close"){closeLayer();}
    else if(a==="addmember"){read();membres.push({prenom:"",nom:""});sheet.querySelector("#e-members").innerHTML=rows();}
    else if(a==="delmember"){read();membres.splice(+b.getAttribute("data-mi"),1);if(!membres.length)membres=[{prenom:"",nom:""}];sheet.querySelector("#e-members").innerHTML=rows();}
    else if(a==="save"){ read(); e.nom=sheet.querySelector("#e-nom").value.trim(); e.membres=membres.filter(function(m){return m.prenom||m.nom;}); if(!e.membres.length)e.membres=[{prenom:"",nom:""}]; save(); closeLayer(); render(); }
  });
  openLayer(sheet);
}
function studentSend(){
  var e=STATE.eleve;
  if(!e.sel.length){ toast("Choisis au moins une pyramide"); return; }
  var payload={t:"p",v:1,sid:e.sid,n:e.nom||"Groupe",m:(e.membres||[]).map(function(m){return (m.prenom||"").trim();}).filter(Boolean),p:e.sel.map(function(id){return IDX[id];}).filter(function(i){return i!=null;})};
  e.sentAt=new Date().toISOString(); save();
  var text=mkPayload(payload);
  var sheet=el('<div class="scrim"><div class="sheet"><div class="grab"></div>'+
    '<h3>Montre ce QR au prof</h3><div class="sub">'+e.sel.length+' pyramide'+(e.sel.length>1?"s":"")+' · '+esc(e.nom||"Groupe")+'</div>'+
    '<div class="qrbox">'+qrSvg(text)+'</div>'+
    '<div class="qrcap">Le professeur le scanne avec son iPad.</div>'+
    '<div class="sheet-actions">'+
    '<button class="btn btn-ghost btn-block" data-act="airdrop">'+I.send+'Envoyer par AirDrop (secours)</button>'+
    '<button class="btn btn-accent btn-block" data-act="close">Terminé</button></div></div></div>');
  sheet.addEventListener("click",function(ev){ var b=ev.target.closest("[data-act]"); if(!b)return; var a=b.getAttribute("data-act");
    if(a==="close")closeLayer(); else if(a==="airdrop") shareOrDownload("proposition-"+(e.nom||"groupe").replace(/\s+/g,"_")+".acajson",text);
  });
  openLayer(sheet);
}
function studentScanVerdict(){
  scanQR(function(data){
    var pl; try{ pl=parsePayload(data);}catch(e){ toast("Ce n'est pas un QR verdict"); return; }
    if(pl.t!=="v"){ toast("Ce QR n'est pas un verdict"); return; }
    var v={}; Object.keys(pl.r||{}).forEach(function(k){ var p=PYR[+k]; if(p) v[p.id]={s:pl.r[k], note:(pl.c&&pl.c[k])||""}; });
    STATE.eleve.verdict=v; STATE.eleve.verdictAt=new Date().toISOString(); save();
    studentVerdictView();
  });
}
function studentVerdictView(){
  var e=STATE.eleve, v=e.verdict||{};
  var ids=e.sel.slice();
  Object.keys(v).forEach(function(id){ if(ids.indexOf(id)<0) ids.push(id); });
  ids.sort(function(a,b){return IDX[a]-IDX[b];});
  var rows=ids.map(function(id){ var p=BY_ID[id]; if(!p)return"";
    var st=v[id]; var tag= !st?'<span class="vtag wait">En attente</span>' : (st.s?'<span class="vtag ok">Validée</span>':'<span class="vtag no">Refusée</span>');
    var note=(st&&st.note)?'<div class="vnote">'+esc(st.note)+'</div>':'';
    return '<div class="vrow"><img src="'+p.img+'" alt=""><div class="vc"><div class="vcode">'+p.formation+' · '+esc(p.code)+'</div>'+note+'</div>'+tag+'</div>';
  }).join("");
  var ok=Object.keys(v).filter(function(k){return v[k].s;}).length;
  var no=Object.keys(v).filter(function(k){return !v[k].s;}).length;
  var sheet=el('<div class="scrim"><div class="sheet"><div class="grab"></div>'+
    '<h3>Notre verdict</h3><div class="sub">'+ok+' validée'+(ok>1?"s":"")+' · '+no+' à revoir</div>'+
    '<div class="vlist" style="margin-top:12px">'+(rows||'<div class="empty"><p>Aucune pyramide.</p></div>')+'</div>'+
    '<div class="sheet-actions"><button class="btn btn-accent btn-block" data-act="close">Fermer</button></div></div></div>');
  openLayer(sheet);
}

/* ÉLÈVE : évaluation finale (parmi les pyramides validées) */
function studentEval(){
  var e=STATE.eleve, v=e.verdict||{};
  var valids=Object.keys(v).filter(function(id){return v[id]&&v[id].s&&BY_ID[id];}).sort(function(a,b){return IDX[a]-IDX[b];});
  if(!valids.length){
    var info=el('<div class="scrim"><div class="sheet"><div class="grab"></div><h3>Évaluation finale</h3>'+
      '<p class="sub" style="margin:2px 0">Tu n\'as pas encore de pyramides validées. Reçois d\'abord ton verdict du prof (bouton « Recevoir le verdict du prof »), puis reviens ici pour choisir celles que tu présenteras à l\'évaluation.</p>'+
      '<div class="sheet-actions"><button class="btn btn-accent btn-block" data-act="close">Compris</button></div></div></div>');
    info.addEventListener("click",function(ev){ if(ev.target.closest('[data-act="close"]'))closeLayer(); });
    openLayer(info); return;
  }
  e.evalSel=(e.evalSel||[]).filter(function(id){return valids.indexOf(id)>=0;}); save();
  var sheet=el('<div class="scrim"><div class="sheet"><div class="grab"></div><h3>Évaluation finale</h3>'+
    '<div class="sub">Choisis parmi tes pyramides validées celles que tu présenteras à l\'évaluation.</div>'+
    '<div id="evlist" class="vlist" style="margin-top:12px"></div>'+
    '<div class="sheet-actions"><button class="btn btn-accent btn-lg btn-block" data-act="evqr">'+I.qr+'Générer le QR d\'évaluation</button>'+
    '<button class="btn btn-ghost btn-block" data-act="close">Fermer</button></div></div></div>');
  function paint(){
    var sel={}; e.evalSel.forEach(function(id){sel[id]=1;});
    sheet.querySelector("#evlist").innerHTML=valids.map(function(id){ var p=BY_ID[id],on=!!sel[id];
      return '<button class="vrow" data-act="evtoggle" data-id="'+id+'" style="border:2px solid '+(on?"var(--accent)":"transparent")+'">'+
        '<img src="'+p.img+'" alt=""><div class="vc"><div class="vcode">'+p.formation+' · '+esc(p.code)+'</div></div>'+
        '<span class="vtag '+(on?"ok":"wait")+'">'+(on?"Choisie":"—")+'</span></button>';
    }).join("");
  }
  paint();
  sheet.addEventListener("click",function(ev){ var b=ev.target.closest("[data-act]"); if(!b)return; var a=b.getAttribute("data-act");
    if(a==="close")closeLayer();
    else if(a==="evtoggle"){ var id=b.getAttribute("data-id"),i=e.evalSel.indexOf(id); if(i>=0)e.evalSel.splice(i,1); else e.evalSel.push(id); save(); paint(); }
    else if(a==="evqr"){ if(!e.evalSel.length){ toast("Choisis au moins une pyramide"); return; } studentEvalSend(); }
  });
  openLayer(sheet);
}
function studentEvalSend(){
  var e=STATE.eleve;
  var payload={t:"e",v:1,sid:e.sid,n:e.nom||"Groupe",m:(e.membres||[]).map(function(m){return (m.prenom||"").trim();}).filter(Boolean),p:e.evalSel.map(function(id){return IDX[id];}).filter(function(i){return i!=null;})};
  e.evalSentAt=new Date().toISOString(); save();
  var text=mkPayload(payload);
  var sheet=el('<div class="scrim"><div class="sheet"><div class="grab"></div><h3>QR d\'évaluation</h3>'+
    '<div class="sub">'+e.evalSel.length+' pyramide'+(e.evalSel.length>1?"s":"")+' · '+esc(e.nom||"Groupe")+'</div>'+
    '<div class="qrbox">'+qrSvg(text)+'</div><div class="qrcap">Le professeur le scanne pour enregistrer ton évaluation.</div>'+
    '<div class="sheet-actions"><button class="btn btn-ghost btn-block" data-act="airdrop">'+I.send+'Envoyer par AirDrop (secours)</button>'+
    '<button class="btn btn-accent btn-block" data-act="close">Terminé</button></div></div></div>');
  sheet.addEventListener("click",function(ev){ var b=ev.target.closest("[data-act]"); if(!b)return; var a=b.getAttribute("data-act"); if(a==="close")closeLayer(); else if(a==="airdrop") shareOrDownload("evaluation-"+(e.nom||"groupe").replace(/\s+/g,"_")+".acajson",text); });
  openLayer(sheet);
}
function repertoireControls(){
  return '<div class="controls"><div class="tabs" role="tablist">'+FORMATIONS.map(function(f){
    return '<button class="tab" role="tab" aria-selected="'+(f===VIEW.form)+'" data-act="form" data-form="'+f+'">'+f+'</button>';}).join("")+'</div>'+
  '<div class="chips">'+CATS[VIEW.form].map(function(c){
    return '<button class="chip" aria-selected="'+(c===VIEW.cat)+'" data-act="cat" data-cat="'+esc(c)+'">'+esc(shortCat(c))+'</button>';}).join("")+'</div>'+
  '<div class="searchwrap">'+I.search+'<input type="search" placeholder="Rechercher un code (A1, B2…)" value="'+esc(VIEW.q)+'" data-act="search"></div></div>';
}
function filteredList(){ var l=pyrs(VIEW.form,VIEW.cat); if(VIEW.q){var q=VIEW.q.toLowerCase(); l=l.filter(function(p){return p.code.toLowerCase().indexOf(q)>=0;});} return l; }

/* ===================== PROF : ACCUEIL ===================== */
function renderTeacherHome(){
  var gs=STATE.groupes;
  var cls=STATE.classe?'<button class="classchip" data-act="classe">'+I.users+esc(STATE.classe)+'</button>':'<button class="classchip" data-act="classe">'+I.users+'Nommer la classe</button>';
  var html=''+
  '<div class="topbar"><div class="topbar-row">'+
    '<div class="app-title">Acrosport<small>Espace professeur</small></div>'+
    '<button class="iconbtn" data-act="settings" aria-label="Réglages">'+I.gear+'</button>'+
  '</div><div style="margin-top:8px;display:flex;gap:8px;align-items:center">'+cls+'</div></div>'+
  '<div style="margin-top:12px"><button class="btn btn-accent btn-lg btn-block" data-act="receive">'+I.cam+'Recevoir un QR élève (proposition / évaluation)</button></div>'+
  '<div class="section-head"><h2>Groupes</h2><span class="count">'+gs.length+' groupe'+(gs.length>1?"s":"")+'</span></div>';
  if(!gs.length){ html+='<div class="empty"><h3>Aucun groupe</h3><p>Scannez le QR d\'un groupe, ou créez-en un à la main.</p></div>'; }
  else{
    html+='<div class="grouplist">'+gs.map(function(g){
      var pr=progress(g), pct=pr.total?Math.round(pr.done/pr.total*100):0;
      var mem=(g.membres||[]).map(function(m){return esc(m.prenom||"")}).filter(Boolean).join(", ")||"—";
      var modeLbl=g.fromEleve?"Proposition":(g.mode==="referentiel"?"Référentiel":"Libre");
      var sub=g.mode==="referentiel"?(pr.done+" / "+pr.total+" validées"):(pr.done+" validée"+(pr.done>1?"s":""));
      var nref=Object.keys(g.refuses||{}).length; if(nref) sub+=" · "+nref+" refusée"+(nref>1?"s":"");
      var nev=(g.evaluation||[]).length; if(nev) sub+=" · ⭐ "+nev+" éval.";
      return '<button class="groupcard" data-act="open" data-id="'+g.id+'"><div class="gc-main">'+
        '<div class="gc-name">'+esc(g.nom)+'</div><div class="gc-sub">'+mem+'</div>'+
        '<span class="gc-mode">'+modeLbl+'</span></div>'+
        '<div class="gc-prog"><div class="ring" style="--p:'+pct+'"><span>'+pct+'%</span></div>'+
        '<div class="gc-progtxt">'+sub+'</div></div></button>';
    }).join("")+'</div>';
  }
  html+='<div style="margin-top:14px"><button class="btn btn-ghost btn-lg btn-block" data-act="newgroup">'+I.plus+'Créer un groupe à la main</button></div>';
  app.innerHTML=html;
}

/* calculs */
function validCount(g){ return Object.keys(g.valides||{}).length; }
function progress(g){ if(g.mode==="referentiel"){ var r=g.referentiel||[],v=g.valides||{}; return {done:r.filter(function(id){return v[id];}).length,total:r.length}; } return {done:validCount(g),total:PYR.length}; }
function breakdown(g){ var v=g.valides||{},o={}; FORMATIONS.forEach(function(f){o[f]=0;}); Object.keys(v).forEach(function(id){var p=BY_ID[id];if(p)o[p.formation]++;}); return o; }

/* ===================== PROF : GROUPE ===================== */
function renderTeacherGroup(){
  var g=groupById(VIEW.gid); if(!g){VIEW.screen="home";return render();}
  if(!VIEW.cat||CATS[VIEW.form].indexOf(VIEW.cat)<0) VIEW.cat=CATS[VIEW.form][0];
  var pr=progress(g),pct=pr.total?Math.round(pr.done/pr.total*100):0,bd=breakdown(g);
  var nref=Object.keys(g.refuses||{}).length;
  var mem=(g.membres||[]).map(function(m){return esc(((m.prenom||"")+" "+(m.nom||"")).trim())}).filter(Boolean).join(" · ")||"Aucun membre";
  var head=''+
  '<div class="topbar"><div class="topbar-row">'+
    '<button class="back" data-act="home">'+I.back+'Groupes</button><div style="flex:1"></div>'+
    '<button class="iconbtn" data-act="editgroup" data-id="'+g.id+'" aria-label="Modifier">'+I.edit+'</button></div></div>'+
  '<div class="ghead"><div class="gh-top"><h2>'+esc(g.nom)+'</h2></div><div class="gh-members">'+mem+'</div>'+
    '<div class="segmented" role="tablist">'+
      '<button role="tab" aria-selected="'+(g.mode!=="referentiel")+'" data-act="mode" data-mode="libre">Validation libre</button>'+
      '<button role="tab" aria-selected="'+(g.mode==="referentiel")+'" data-act="mode" data-mode="referentiel">Référentiel</button></div>'+
    '<div class="progbar"><i style="width:'+pct+'%"></i></div>'+
    '<div class="progline"><span>'+(g.mode==="referentiel"?"Validées du référentiel":"Progression")+'</span><span><b>'+pr.done+'</b> / '+pr.total+(nref?' · <b>'+nref+'</b> refusées':'')+'</span></div>'+
    '<div class="breakdown">'+FORMATIONS.map(function(f){return '<span class="bd">'+f.charAt(0)+f.slice(1).toLowerCase()+' <b>'+bd[f]+'</b></span>';}).join("")+'</div>'+
    (g.mode==="referentiel"?
      '<div class="composebar"><span class="cb-txt">'+(VIEW.compose?"Touchez les pyramides à ajouter / retirer du référentiel.":"Référentiel : "+(g.referentiel||[]).length+" pyramide"+((g.referentiel||[]).length>1?"s":""))+'</span>'+
      '<button class="btn '+(VIEW.compose?"btn-accent":"btn-ghost")+'" data-act="compose">'+(VIEW.compose?"Terminer":"Composer")+'</button></div>'+
      ((g.evaluation&&g.evaluation.length)?'<div class="composebar"><span class="cb-txt">⭐ Évaluation finale : '+g.evaluation.length+' pyramide'+(g.evaluation.length>1?"s":"")+' choisie'+(g.evaluation.length>1?"s":"")+' par le groupe</span></div>':'')+
      '<div style="margin-top:9px"><button class="btn btn-ok btn-block" data-act="send-verdict" data-id="'+g.id+'">'+I.qr+'Envoyer le verdict au groupe</button></div>'
    :"")+
  '</div>';
  var tabs=repertoireControls();
  var list=filteredList();
  var refset={}; (g.referentiel||[]).forEach(function(id){refset[id]=1;});
  var grid=list.map(function(p){return teacherCard(p,g,refset);}).join("")||'<div class="empty" style="grid-column:1/-1"><p>Aucune pyramide pour ce filtre.</p></div>';
  app.innerHTML=head+tabs+'<div class="pgrid">'+grid+'</div>';
}
function teacherCard(p,g,refset){
  var isV=!!(g.valides&&g.valides[p.id]), isR=!!(g.refuses&&g.refuses[p.id]), inRef=!!refset[p.id], refMode=g.mode==="referentiel";
  var isEval=!!(g.evaluation&&g.evaluation.indexOf(p.id)>=0);
  var cls="pcard",badge="";
  if(refMode&&VIEW.compose){ cls+=inRef?" inref":""; badge=inRef?'<span class="badge sel">'+I.check+'</span>':'<span class="badge add">'+I.plus+'</span>'; }
  else{
    if(refMode&&!inRef) cls+=" dim";
    if(isV){cls+=" valid";badge='<span class="badge ok">'+I.check+'</span>';}
    else if(isR){cls+=" refused";badge='<span class="badge no">'+I.x+'</span>';}
    else if(refMode&&inRef) cls+=" inref";
  }
  var evalBadge=(isEval&&!(refMode&&VIEW.compose))?'<span class="badge eval" title="Choisie pour l\'évaluation">'+I.star+'</span>':'';
  return '<button class="'+cls+'" data-act="pyr" data-id="'+p.id+'"><div class="ph"><img loading="lazy" src="'+p.img+'" alt="'+esc(p.code)+'"></div>'+
    '<div class="pmeta"><span class="dot d-'+p.difficulte+'">'+p.difficulte+'</span><span class="code">'+esc(p.code)+'</span></div>'+badge+evalBadge+'</button>';
}

/* détail pyramide (prof) */
function openPyr(id){
  var g=groupById(VIEW.gid),p=BY_ID[id]; if(!g||!p)return;
  if(g.mode==="referentiel"&&VIEW.compose){ toggleRef(g,p); return; }
  var isV=!!(g.valides&&g.valides[p.id]), isR=!!(g.refuses&&g.refuses[p.id]);
  var inRef=(g.referentiel||[]).indexOf(p.id)>=0, refMode=g.mode==="referentiel";
  var isEval=!!(g.evaluation&&g.evaluation.indexOf(p.id)>=0);
  var date=isV?new Date(g.valides[p.id]).toLocaleDateString("fr-FR",{day:"2-digit",month:"long"}):"";
  var acts="";
  if(refMode&&!inRef) acts+='<button class="btn btn-accent btn-lg btn-block" data-act="addref" data-id="'+p.id+'">'+I.plus+'Ajouter au référentiel</button>';
  if(!refMode||inRef){
    if(isV){ acts+='<div class="validnote">'+I.check+'Validée le '+date+'</div>'; acts+='<button class="btn btn-ghost btn-block" data-act="clearstatus" data-id="'+p.id+'">Annuler la validation</button>'; if(refMode) acts+='<button class="btn btn-ghost btn-block danger" data-act="refuse" data-id="'+p.id+'">Refuser plutôt</button>'; }
    else if(isR&&refMode){ var note=g.refuses[p.id].note; acts+='<div class="validnote" style="color:var(--dD)">'+I.x+'Refusée'+(note?' — '+esc(note):'')+'</div>'; acts+='<button class="btn btn-ok btn-lg btn-block" data-act="valid" data-id="'+p.id+'">'+I.check+'Valider finalement</button>'; acts+='<button class="btn btn-ghost btn-block" data-act="clearstatus" data-id="'+p.id+'">Remettre en attente</button>'; }
    else{ acts+='<button class="btn btn-ok btn-lg btn-block" data-act="valid" data-id="'+p.id+'">'+I.check+'Valider</button>'; if(refMode) acts+='<button class="btn btn-ghost btn-lg btn-block danger" data-act="refuse" data-id="'+p.id+'">'+I.x+'Refuser</button>'; }
  }
  if(refMode&&inRef) acts+='<button class="btn btn-ghost btn-block" data-act="toggleeval" data-id="'+p.id+'">'+I.star+(isEval?"Retirer de l\u2019évaluation":"Marquer pour l\u2019évaluation")+'</button>';
  if(refMode&&inRef) acts+='<button class="btn btn-ghost btn-block danger" data-act="rmref" data-id="'+p.id+'">Retirer du référentiel</button>';
  var sheet='<div class="sheet"><div class="grab"></div>'+
    '<div class="detail-meta"><span class="dot d-'+p.difficulte+'" style="width:30px;height:30px;border-radius:9px">'+p.difficulte+'</span><span class="code">'+esc(p.code)+'</span>'+(isEval?' <span class="vtag ok" style="background:#fdeecf;color:#8a5a00">⭐ Évaluation</span>':'')+'</div>'+
    '<div class="sub">'+p.formation+' · '+esc(p.categorie)+'</div>'+
    '<div class="detail-img"><img src="'+p.img+'" alt="'+esc(p.code)+'"></div>'+
    '<div class="sheet-actions">'+acts+'<button class="btn btn-ghost btn-block" data-act="close">Fermer</button></div></div>';
  openLayer(scrim(sheet));
}
function toggleRef(g,p){ g.referentiel=g.referentiel||[]; var i=g.referentiel.indexOf(p.id); if(i>=0)g.referentiel.splice(i,1); else g.referentiel.push(p.id); save(); renderTeacherGroup(); }

/* aperçu simple (élève) */
function previewPyr(id){
  var p=BY_ID[id]; if(!p)return;
  var sheet='<div class="sheet"><div class="grab"></div>'+
    '<div class="detail-meta"><span class="dot d-'+p.difficulte+'" style="width:30px;height:30px;border-radius:9px">'+p.difficulte+'</span><span class="code">'+esc(p.code)+'</span></div>'+
    '<div class="sub">'+p.formation+' · '+esc(p.categorie)+'</div>'+
    '<div class="detail-img"><img src="'+p.img+'" alt="'+esc(p.code)+'"></div>'+
    '<div class="sheet-actions"><button class="btn btn-accent btn-block" data-act="student-toggle" data-id="'+p.id+'">'+(STATE.eleve.sel.indexOf(id)>=0?"Retirer de ma sélection":"Choisir cette pyramide")+'</button>'+
    '<button class="btn btn-ghost btn-block" data-act="close">Fermer</button></div></div>';
  openLayer(scrim(sheet));
}

/* ===================== PROF : recevoir un QR élève ===================== */
function findGroup(pl){
  var g=STATE.groupes.filter(function(x){return x.srcId&&x.srcId===pl.sid;})[0];
  if(g) return g;
  var nm=(pl.n||"").trim().toLowerCase();
  if(nm){ g=STATE.groupes.filter(function(x){return (x.nom||"").trim().toLowerCase()===nm;})[0]; if(g){ if(!g.srcId)g.srcId=pl.sid; return g; } }
  return null;
}
function receiveQR(){
  scanQR(function(data){
    var pl; try{ pl=parsePayload(data);}catch(e){ toast("QR non reconnu"); return; }
    if(pl.t!=="p"&&pl.t!=="e"){ toast("Ce QR n'est pas un QR élève"); return; }
    var ids=(pl.p||[]).map(function(i){return PYR[i]&&PYR[i].id;}).filter(Boolean);
    var g=findGroup(pl);
    if(!g){ g={id:uid(),nom:pl.n||"Groupe",membres:(pl.m||[]).map(function(pn){return{prenom:pn,nom:""};}),mode:"referentiel",valides:{},refuses:{},referentiel:[],evaluation:[],srcId:pl.sid,fromEleve:true}; STATE.groupes.push(g); }
    else { g.nom=pl.n||g.nom; if(pl.m&&pl.m.length)g.membres=pl.m.map(function(pn){return{prenom:pn,nom:""};}); g.evaluation=g.evaluation||[]; g.fromEleve=true; }
    ids.forEach(function(id){ if(g.referentiel.indexOf(id)<0) g.referentiel.push(id); });
    g.mode="referentiel";
    if(pl.t==="e") g.evaluation=ids.slice();
    save();
    VIEW.gid=g.id; VIEW.screen="group"; VIEW.compose=false; VIEW.q=""; VIEW.form="DUOS"; VIEW.cat=null;
    render();
    toast((pl.t==="e"?"Évaluation":"Proposition")+" de « "+(pl.n||"Groupe")+" » — "+ids.length+" pyramide"+(ids.length>1?"s":""));
  });
}
/* PROF : envoyer verdict */
function sendVerdict(id){
  var g=groupById(id); if(!g)return;
  var r={},c={}; (g.referentiel||[]).forEach(function(pid){ var i=IDX[pid]; if(i==null)return;
    if(g.valides&&g.valides[pid]) r[i]=1;
    else if(g.refuses&&g.refuses[pid]){ r[i]=0; if(g.refuses[pid].note) c[i]=g.refuses[pid].note; }
  });
  if(!Object.keys(r).length){ toast("Validez ou refusez au moins une pyramide"); return; }
  var payload={t:"v",v:1,sid:g.srcId||null,n:g.nom,r:r,c:c};
  var text=mkPayload(payload);
  var ok=Object.keys(r).filter(function(k){return r[k];}).length, no=Object.keys(r).length-ok;
  var sheet=el('<div class="scrim"><div class="sheet"><div class="grab"></div>'+
    '<h3>Verdict pour '+esc(g.nom)+'</h3><div class="sub">'+ok+' validée'+(ok>1?"s":"")+' · '+no+' refusée'+(no>1?"s":"")+'</div>'+
    '<div class="qrbox">'+qrSvg(text)+'</div><div class="qrcap">Le groupe le scanne pour voir son verdict.</div>'+
    '<div class="sheet-actions"><button class="btn btn-ghost btn-block" data-act="airdrop">'+I.send+'Envoyer par AirDrop (secours)</button>'+
    '<button class="btn btn-accent btn-block" data-act="close">Terminé</button></div></div></div>');
  sheet.addEventListener("click",function(ev){ var b=ev.target.closest("[data-act]"); if(!b)return; var a=b.getAttribute("data-act"); if(a==="close")closeLayer(); else if(a==="airdrop") shareOrDownload("verdict-"+g.nom.replace(/\s+/g,"_")+".acajson",text); });
  openLayer(sheet);
}

/* ===================== PROF : formulaire groupe ===================== */
function openGroupForm(id){
  var editing=!!id, g=editing?groupById(id):{nom:"Groupe "+(STATE.groupes.length+1),membres:[{prenom:"",nom:""},{prenom:"",nom:""}],mode:"libre"};
  var membres=(g.membres&&g.membres.length)?g.membres.slice():[{prenom:"",nom:""}], mode=g.mode||"libre";
  function rows(){ return membres.map(function(m,i){ return '<div class="member-row"><input placeholder="Prénom" data-mi="'+i+'" data-mf="prenom" value="'+esc(m.prenom||"")+'"><input placeholder="Nom" data-mi="'+i+'" data-mf="nom" value="'+esc(m.nom||"")+'"><button data-act="delmember" data-mi="'+i+'">'+I.x+'</button></div>'; }).join(""); }
  var sheet=el('<div class="scrim"><div class="sheet"><div class="grab"></div><h3>'+(editing?"Modifier le groupe":"Nouveau groupe")+'</h3>'+
    '<div class="field"><label>Nom du groupe</label><input id="f-nom" value="'+esc(g.nom)+'"></div>'+
    '<div class="field"><label>Membres</label><div id="f-members">'+rows()+'</div><button class="addmember" data-act="addmember">'+I.plus+'Ajouter un membre</button></div>'+
    '<div class="field"><label>Mode</label><div class="segmented"><button data-act="fmode" data-mode="libre" aria-selected="'+(mode!=="referentiel")+'">Libre</button><button data-act="fmode" data-mode="referentiel" aria-selected="'+(mode==="referentiel")+'">Référentiel</button></div></div>'+
    '<div class="sheet-actions"><button class="btn btn-accent btn-lg btn-block" data-act="save">'+(editing?"Enregistrer":"Créer")+'</button>'+
    (editing?'<button class="btn btn-ghost btn-block danger" data-act="del" data-id="'+id+'">Supprimer ce groupe</button>':'')+
    '<button class="btn btn-ghost btn-block" data-act="close">Annuler</button></div></div></div>');
  function read(){ var q=sheet.querySelectorAll("#f-members input"),tmp={}; membres=[]; q.forEach(function(inp){var i=+inp.getAttribute("data-mi");tmp[i]=tmp[i]||{};tmp[i][inp.getAttribute("data-mf")]=inp.value.trim();}); Object.keys(tmp).sort(function(a,b){return a-b}).forEach(function(k){membres.push(tmp[k]);}); }
  sheet.addEventListener("click",function(ev){ var b=ev.target.closest("[data-act]"); if(!b)return; var a=b.getAttribute("data-act");
    if(a==="close")closeLayer();
    else if(a==="addmember"){read();membres.push({prenom:"",nom:""});sheet.querySelector("#f-members").innerHTML=rows();}
    else if(a==="delmember"){read();membres.splice(+b.getAttribute("data-mi"),1);if(!membres.length)membres=[{prenom:"",nom:""}];sheet.querySelector("#f-members").innerHTML=rows();}
    else if(a==="fmode"){mode=b.getAttribute("data-mode");sheet.querySelectorAll('[data-act="fmode"]').forEach(function(x){x.setAttribute("aria-selected",x.getAttribute("data-mode")===mode);});}
    else if(a==="del"){ confirmBox("Supprimer le groupe « "+g.nom+" » et ses validations ?",function(){ STATE.groupes=STATE.groupes.filter(function(x){return x.id!==id;}); save(); VIEW.screen="home"; render(); toast("Groupe supprimé"); },{title:"Supprimer",ok:"Supprimer",danger:true}); }
    else if(a==="save"){ read(); var nom=sheet.querySelector("#f-nom").value.trim()||"Groupe "+(STATE.groupes.length+1); var clean=membres.filter(function(m){return m.prenom||m.nom;});
      if(editing){ g.nom=nom; g.membres=clean; g.mode=mode; } else { STATE.groupes.push({id:uid(),nom:nom,membres:clean,mode:mode,valides:{},refuses:{},referentiel:[]}); }
      save(); closeLayer(); render(); toast(editing?"Groupe enregistré":"Groupe créé"); }
  });
  openLayer(sheet);
  setTimeout(function(){var n=sheet.querySelector("#f-nom");if(n&&!editing){n.focus();n.select();}},60);
}

/* classe & réglages */
function editClasse(){ askText({title:"Classe",label:"Nom de la classe",value:STATE.classe||"",placeholder:"ex. 5eB",ok:"Enregistrer"},function(v){ STATE.classe=v.trim(); save(); render(); }); }
function openSettings(){
  var isProf=STATE.role==="prof";
  var body= isProf ?
    '<div class="settings-item"><div class="field" style="margin:0"><label>Nom de la classe</label><input id="s-classe" value="'+esc(STATE.classe||"")+'" placeholder="ex. 5eB"></div></div>'+
    '<div class="settings-item"><button class="btn btn-ghost btn-block" data-act="export">'+I.down+'Exporter une sauvegarde (.json)</button><p>Copie complète des groupes et validations.</p></div>'+
    '<div class="settings-item"><button class="btn btn-ghost btn-block" data-act="import">'+I.up+'Importer une sauvegarde (.json)</button></div>'+
    '<div class="settings-item"><button class="btn btn-ghost btn-block" data-act="csv">'+I.down+'Exporter les résultats (.csv)</button></div>'
    :
    '<div class="settings-item"><p>Espace élève. Choisis tes pyramides puis montre ton QR au professeur.</p></div>';
  var sheet=el('<div class="scrim"><div class="sheet"><div class="grab"></div><h3>Réglages</h3>'+
    '<div style="margin:2px 0 10px"><span class="rolepill">'+(isProf?"Professeur":"Élève")+'</span> <span class="rolepill">v'+VERSION+'</span></div>'+
    body+
    '<div class="settings-item"><button class="btn btn-ghost btn-block" data-act="switchrole">Changer de rôle</button></div>'+
    (isProf?'<div class="settings-item"><button class="btn btn-ghost btn-block danger" data-act="reset">Tout effacer</button></div>':'')+
    '<div class="credit">'+CREDIT_HTML+'</div>'+
    '<div class="sheet-actions"><button class="btn btn-accent btn-block" data-act="done">Terminé</button></div></div></div>');
  sheet.addEventListener("click",function(ev){ var b=ev.target.closest("[data-act]"); if(!b)return; var a=b.getAttribute("data-act");
    if(a==="done"||a==="close"){ if(isProf){var i=sheet.querySelector("#s-classe"); if(i){STATE.classe=i.value.trim();save();}} closeLayer(); render(); }
    else if(a==="export") doExport();
    else if(a==="import") doImport();
    else if(a==="csv") doCSV();
    else if(a==="switchrole"){ closeLayer(); switchRole(); }
    else if(a==="reset"){ confirmBox("Effacer TOUS les groupes et validations ?",function(){ STATE.groupes=[]; STATE.classe=""; save(); VIEW.screen="home"; render(); toast("Données effacées"); },{title:"Tout effacer",ok:"Tout effacer",danger:true}); }
  });
  openLayer(sheet);
}
function switchRole(){
  if(STATE.role==="prof"){ STATE.role="eleve"; save(); VIEW.screen="home"; render(); toast("Mode élève"); return; }
  promptProf(function(){ STATE.role="prof"; save(); VIEW.screen="home"; render(); });
}

/* export / import / csv */
function doExport(){ download("acrosport-sauvegarde-"+stamp()+".json",JSON.stringify(STATE),"application/json"); toast("Sauvegarde exportée"); }
function doImport(){
  var inp=document.createElement("input"); inp.type="file"; inp.accept=".json,application/json";
  inp.onchange=function(){ var f=inp.files[0]; if(!f)return; var r=new FileReader();
    r.onload=function(){ try{ var s=JSON.parse(r.result); if(!s||!Array.isArray(s.groupes)) throw 0;
      confirmBox("Remplacer les données actuelles ?",function(){ s.role="prof"; localStorage.setItem(KEY,JSON.stringify(s)); STATE=load(); VIEW.screen="home"; render(); toast("Sauvegarde importée"); },{title:"Importer",ok:"Remplacer",danger:true});
    }catch(e){ toast("Fichier invalide"); } };
    r.readAsText(f);
  };
  inp.click();
}
function doCSV(){
  var rows=[["Classe","Groupe","Membres","Formation","Catégorie","Code","Difficulté","Statut","Évaluation","Date"]];
  STATE.groupes.forEach(function(g){
    var mem=(g.membres||[]).map(function(m){return((m.prenom||"")+" "+(m.nom||"")).trim();}).filter(Boolean).join(" / ");
    var ids={}; Object.keys(g.valides||{}).forEach(function(id){ids[id]=1;}); Object.keys(g.refuses||{}).forEach(function(id){ids[id]=1;}); (g.evaluation||[]).forEach(function(id){ids[id]=1;}); if(g.mode==="referentiel")(g.referentiel||[]).forEach(function(id){ids[id]=1;});
    var list=Object.keys(ids).map(function(id){return BY_ID[id];}).filter(Boolean).sort(function(a,b){return IDX[a.id]-IDX[b.id];});
    list.forEach(function(p){ var st=(g.valides&&g.valides[p.id])?"validée":((g.refuses&&g.refuses[p.id])?"refusée":"en attente"); var dt=(g.valides&&g.valides[p.id])?new Date(g.valides[p.id]).toLocaleDateString("fr-FR"):""; var ev=(g.evaluation&&g.evaluation.indexOf(p.id)>=0)?"oui":""; rows.push([STATE.classe||"",g.nom,mem,p.formation,p.categorie,p.code,p.difficulte,st,ev,dt]); });
  });
  if(rows.length===1){ toast("Rien à exporter"); return; }
  var csv=rows.map(function(r){return r.map(function(c){var s=String(c==null?"":c);return /[";\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}).join(";");}).join("\r\n");
  download("acrosport-resultats-"+stamp()+".csv","\ufeff"+csv,"text/csv;charset=utf-8"); toast("Résultats exportés");
}

/* ===================== ÉVÉNEMENTS ===================== */
app.addEventListener("input",function(e){ var b=e.target.closest("[data-act]"); if(b&&b.getAttribute("data-act")==="search"){ VIEW.q=b.value; regridOnly(); } });
function regridOnly(){
  var list=filteredList(), grid;
  if(STATE.role==="eleve"){ var selset={}; STATE.eleve.sel.forEach(function(id){selset[id]=1;}); grid=list.map(function(p){return studentCard(p,selset);}).join(""); }
  else { var g=groupById(VIEW.gid); if(!g)return; var refset={}; (g.referentiel||[]).forEach(function(id){refset[id]=1;}); grid=list.map(function(p){return teacherCard(p,g,refset);}).join(""); }
  var gel=app.querySelector(".pgrid"); if(gel) gel.innerHTML=grid||'<div class="empty" style="grid-column:1/-1"><p>Aucune pyramide pour ce filtre.</p></div>';
}

app.addEventListener("click",function(e){
  var b=e.target.closest("[data-act]"); if(!b)return;
  var a=b.getAttribute("data-act"), id=b.getAttribute("data-id");
  switch(a){
    case "role-eleve": STATE.role="eleve"; save(); render(); break;
    case "role-prof": promptProf(function(){ STATE.role="prof"; save(); VIEW.screen="home"; render(); }); break;
    case "settings": openSettings(); break;
    case "form": VIEW.form=b.getAttribute("data-form"); VIEW.cat=null; if(STATE.role==="eleve")renderStudent(); else renderTeacherGroup(); break;
    case "cat": VIEW.cat=b.getAttribute("data-cat"); if(STATE.role==="eleve")renderStudent(); else renderTeacherGroup(); break;
    case "student-id": studentIdForm(); break;
    case "student-toggle": { var s=STATE.eleve.sel, i=s.indexOf(id); if(i>=0)s.splice(i,1); else s.push(id); save(); if(!layer.classList.contains("hidden"))closeLayer(); renderStudent(); break; }
    case "student-preview": e.stopPropagation(); previewPyr(id); break;
    case "student-send": studentSend(); break;
    case "student-verdict-scan": studentScanVerdict(); break;
    case "student-verdict-view": studentVerdictView(); break;
    case "student-eval": studentEval(); break;
    case "classe": editClasse(); break;
    case "receive": receiveQR(); break;
    case "newgroup": openGroupForm(null); break;
    case "open": VIEW.gid=id; VIEW.screen="group"; VIEW.compose=false; VIEW.q=""; VIEW.form="DUOS"; VIEW.cat=null; render(); break;
    case "home": VIEW.screen="home"; render(); break;
    case "editgroup": openGroupForm(id); break;
    case "mode": { var g=groupById(VIEW.gid); g.mode=b.getAttribute("data-mode"); if(g.mode!=="referentiel")VIEW.compose=false; save(); renderTeacherGroup(); break; }
    case "compose": VIEW.compose=!VIEW.compose; renderTeacherGroup(); break;
    case "pyr": openPyr(id); break;
    case "send-verdict": sendVerdict(id); break;
  }
});

layer.addEventListener("click",function(e){
  var b=e.target.closest("[data-act]"); if(!b)return;
  var a=b.getAttribute("data-act"), id=b.getAttribute("data-id");
  if(a==="close"){ closeLayer(); return; }
  if(a==="student-toggle"){ var s=STATE.eleve.sel,i=s.indexOf(id); if(i>=0)s.splice(i,1); else s.push(id); save(); closeLayer(); renderStudent(); return; }
  var g=groupById(VIEW.gid); if(!g)return;
  if(a==="valid"){ g.valides=g.valides||{}; g.valides[id]=new Date().toISOString(); if(g.refuses)delete g.refuses[id]; save(); closeLayer(); renderTeacherGroup(); toast("Validée"); }
  else if(a==="refuse"){ askText({title:"Refuser la pyramide",label:"Motif (facultatif)",multiline:true,placeholder:"ex. alignement à revoir",ok:"Refuser",alt:"Refuser sans motif",altValue:""},function(note){ g.refuses=g.refuses||{}; g.refuses[id]={date:new Date().toISOString(),note:(note||"").trim()}; if(g.valides)delete g.valides[id]; save(); renderTeacherGroup(); toast("Refusée"); }); }
  else if(a==="clearstatus"){ if(g.valides)delete g.valides[id]; if(g.refuses)delete g.refuses[id]; save(); closeLayer(); renderTeacherGroup(); toast("Remise en attente"); }
  else if(a==="addref"){ g.referentiel=g.referentiel||[]; if(g.referentiel.indexOf(id)<0)g.referentiel.push(id); save(); closeLayer(); renderTeacherGroup(); toast("Ajoutée au référentiel"); }
  else if(a==="rmref"){ g.referentiel=(g.referentiel||[]).filter(function(x){return x!==id;}); g.evaluation=(g.evaluation||[]).filter(function(x){return x!==id;}); save(); closeLayer(); renderTeacherGroup(); toast("Retirée du référentiel"); }
  else if(a==="toggleeval"){ g.evaluation=g.evaluation||[]; var ei=g.evaluation.indexOf(id); if(ei>=0)g.evaluation.splice(ei,1); else g.evaluation.push(id); save(); closeLayer(); renderTeacherGroup(); toast(ei>=0?"Retirée de l'évaluation":"Ajoutée à l'évaluation"); }
});

render();
})();
