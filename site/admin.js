"use strict";
(() => {
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nf=n=>Number(n||0).toLocaleString("fi-FI");
const dt=s=>s?new Date(s).toLocaleString("fi-FI",{day:"numeric",month:"numeric",hour:"2-digit",minute:"2-digit"}):"";
const C=window.PH_CONFIG||{};
if(!C.supabaseUrl||!C.supabaseAnonKey){$("err").textContent="Supabase-asetukset puuttuvat (config.js).";return;}
const H=t=>({"Content-Type":"application/json",apikey:C.supabaseAnonKey,Authorization:"Bearer "+(t||C.supabaseAnonKey)});

// kirjautumislinkistä palatessa token on osoitteen #-osassa. Istunto säilyy
// tässä selaimessa (localStorage) ja uusitaan refresh-tokenilla, jotta uutta
// sähköpostilinkkiä tarvitaan harvoin (Supabase lähettää vain muutaman viestin tunnissa).
const KEY="ph-admin";
const saveS=o=>{try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}};
const hp=new URLSearchParams(location.hash.slice(1));
if(hp.get("access_token")){saveS({t:hp.get("access_token"),r:hp.get("refresh_token")||"",exp:Date.now()+1000*(+hp.get("expires_in")||3600)});history.replaceState(null,"",location.pathname);}
if(hp.get("error_description"))$("err").textContent=hp.get("error_description");
let S=null;try{S=JSON.parse(localStorage.getItem(KEY)||sessionStorage.getItem(KEY)||"null");}catch(e){}
async function fresh(){
 if(!S)return null;
 if(S.exp-60000>Date.now())return S.t;
 if(!S.r){S=null;localStorage.removeItem(KEY);return null;}
 try{const r=await fetch(C.supabaseUrl+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:H(),body:JSON.stringify({refresh_token:S.r})});
  if(!r.ok)throw 0;const j=await r.json();S={t:j.access_token,r:j.refresh_token,exp:Date.now()+1000*(+j.expires_in||3600)};saveS(S);return S.t;}
 catch(e){S=null;localStorage.removeItem(KEY);return null;}}
fresh().then(t=>{if(!t){$("login").hidden=false;}else{$("dash").hidden=false;load();}});

$("lf").addEventListener("submit",async e=>{e.preventDefault();$("lmsg").textContent="Lähetetään…";
 const redirect=location.origin+location.pathname;
 try{const r=await fetch(C.supabaseUrl+"/auth/v1/otp?redirect_to="+encodeURIComponent(redirect),{method:"POST",headers:H(),body:JSON.stringify({email:$("em").value.trim(),create_user:false})});
  $("lmsg").textContent=r.ok?"Linkki lähetetty. Avaa se tällä samalla laitteella.":r.status==429?"Kirjautumislinkkejä on lähetetty tällä tunnilla jo liikaa (Supabasen ilmaisversiossa 2 viestiä tunnissa). Tarkista, onko aiempi linkki jo sähköpostissasi, tai yritä tunnin päästä.":"Lähetys epäonnistui ("+r.status+"). Yritä hetken päästä uudelleen.";}
 catch(e){$("lmsg").textContent="Lähetys epäonnistui.";}});
$("logout").addEventListener("click",()=>{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY);fetch(C.supabaseUrl+"/auth/v1/logout",{method:"POST",headers:H(S&&S.t)}).catch(()=>{});location.reload();});
$("rf").addEventListener("submit",e=>{e.preventDefault();const v=$("rn").value.trim().toLowerCase().replace(/[^a-z0-9-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40);if(!v)return;$("rn").value=v;$("rl").textContent=location.origin+location.pathname.replace(/admin\.html$/,"")+"?l="+v;$("rc").hidden=false;});
$("rc").addEventListener("click",()=>{navigator.clipboard&&navigator.clipboard.writeText($("rl").textContent).then(()=>{$("rc").textContent="Kopioitu";setTimeout(()=>$("rc").textContent="Kopioi",1500);});});
$("refresh").addEventListener("click",load);$("days").addEventListener("change",load);$("reg").addEventListener("change",load);

const tbl=(id,cols,rows)=>{$(id).innerHTML=rows.length?`<tr>${cols.map(c=>`<th>${esc(c[0])}</th>`).join("")}</tr>`+rows.map(r=>`<tr>${cols.map(c=>`<td>${esc(c[1](r))}</td>`).join("")}</tr>`).join(""):`<tr><td>Ei tietoja tältä ajalta.</td></tr>`;};
async function load(){
 $("err").textContent="";$("gen").textContent="Ladataan…";
 try{const tok=await fresh();if(!tok){$("dash").hidden=true;$("login").hidden=false;$("gen").textContent="";return;}const r=await fetch(C.supabaseUrl+"/rest/v1/rpc/admin_stats",{method:"POST",headers:H(tok),body:JSON.stringify({days:+$("days").value,reg:$("reg").value})});
  if(r.status==401||r.status==403){$("dash").hidden=true;$("login").hidden=false;$("err").textContent="Tällä tunnuksella ei ole oikeutta tilastoon, tai kirjautuminen on vanhentunut.";localStorage.removeItem(KEY);return;}
  if(!r.ok)throw new Error(r.status);
  const s=await r.json(),t=s.totals||{};
  $("gen").textContent="Päivitetty "+dt(s.generated);
  const pct=(a,b)=>b?Math.round(100*a/b)+" %":"–";
  const v=s.visits||{};
  $("kpis").innerHTML=[[nf(v.visits),"käyntiä"],[nf(t.searches),"hakua"],[nf(t.sessions),"käyttökertaa"],[pct(t.searches-t.no_result,t.searches),"hauista tuotti tuloksen"],[nf(t.calls)+" / "+nf(t.sms),"soittoa / tekstiviestiä"],[nf(t.maps),"karttaa avattu"],[nf(t.saves),"yhteystietoa tallennettu"],[nf(t.sms_pasted),"liitettyä tekstiviestiä"],[pct(t.mobile,t.searches),"hauista puhelimella"],[nf(t.swedish),"ruotsinkielistä hakua"],[(t.avg_latency_ms??"–")+" ms","haun keskimääräinen kesto"]]
   .map(([b,l])=>`<div class="kpi"><b>${esc(b)}</b><span>${esc(l)}</span></div>`).join("");
  fetch(C.supabaseUrl+"/rest/v1/rpc/admin_feedback",{method:"POST",headers:H(tok),body:JSON.stringify({days:+$("days").value,reg:$("reg").value})}).then(r=>r.ok?r.json():null).then(f=>{if(!f)return;const m=f.summary||{};
   $("fbsum").textContent=(m.count?`${nf(m.count)} tähtiarviota, keskiarvo ${String(m.avg).replace(".",",")} / 5, kommentteja ${nf(m.with_comment)}. `:"Ei tähtiarvioita tältä ajalta. ")+`Löysitkö etsimäsi: 👍 ${nf(m.helpful_yes||0)} / 👎 ${nf(m.helpful_no||0)}`;
   tbl("fbt",[["Aika",r=>dt(r.created_at)],["Arvio",r=>r.rating?"★".repeat(r.rating)+"☆".repeat(5-r.rating):(r.helpful===true?"👍 löysi":r.helpful===false?"👎 ei löytänyt":"")],["Kommentti",r=>r.comment||""],["Haku",r=>r.query||(r.kind=="page"?"(palautesivu)":"")],["Kieli",r=>r.lang||""],["Laite",r=>r.device||""],["Linkki",r=>r.ref||""]],f.items||[]);}).catch(()=>{});
  fetch(C.supabaseUrl+"/rest/v1/rpc/admin_drafts",{method:"POST",headers:H(tok),body:JSON.stringify({days:+$("days").value,reg:$("reg").value})}).then(r=>r.ok?r.json():null).then(d=>{if(!d)return;
   $("drsum").textContent=`${nf(d.count||0)} kirjoitettua tekstiä, joita ei haettu.`;
   tbl("drtop",[["Teksti",r=>r.q],["Kertaa",r=>nf(r.n)],["Käyttökertoja",r=>nf(r.sessions)],["Tuloksia keskim.",r=>r.avg_results??""],["Viimeksi",r=>dt(r.last)]],d.top||[]);
   tbl("drrec",[["Aika",r=>dt(r.created_at)],["Teksti",r=>r.query||""],["Sijainti",r=>r.location||""],["Tuloksia",r=>r.result_count??""],["Laite",r=>r.device||""]],d.recent||[]);}).catch(()=>{});
  tbl("refs",[["Linkki",r=>r.ref],["Käyntejä",r=>nf(r.sessions)],["Hakuja",r=>nf(r.searches)],["Toimintoja",r=>nf(r.actions)],["Ensimmäinen",r=>dt(r.first)],["Viimeisin",r=>dt(r.last)]],s.refs||[]);
  tbl("referrers",[["Sivusto",r=>r.host],["Käyntejä",r=>nf(r.n)]],s.referrers||[]);
  tbl("funnel",[["Päivä",r=>new Date(r.day).toLocaleDateString("fi-FI")],["Haut",r=>nf(r.searches)],["Onnistuneet",r=>nf(r.successful)],["Soitot",r=>nf(r.calls)],["Muut toiminnot",r=>nf(r.other_actions)],["Käyttökerrat",r=>nf(r.sessions)]],[...(s.funnel||[])].reverse());
  tbl("top",[["Haku",r=>r.q],["Kertaa",r=>nf(r.n)],["Onnistui",r=>r.ok_pct+" %"]],s.top_queries||[]);
  tbl("failed",[["Haku",r=>r.q],["Kertaa",r=>nf(r.n)],["Viimeksi",r=>dt(r.last)]],s.failed_queries||[]);
  tbl("answers",[["Vastauskortti",r=>r.answer],["Näytetty",r=>nf(r.n)]],s.answers||[]);
  tbl("units",[["Toimipiste",r=>r.unit],["Soitot",r=>nf(r.calls)],["Kartta",r=>nf(r.maps)],["Tallennus",r=>nf(r.saves)],["Yhteensä",r=>nf(r.total)]],s.top_units||[]);
  tbl("locs",[["Sijainti",r=>r.location],["Hakuja",r=>nf(r.n)]],s.locations||[]);
  tbl("recent",[["Aika",r=>dt(r.created_at)],["Istunto",r=>r.session],["Tapahtuma",r=>r.event],["Linkki",r=>r.ref||""],["Haku",r=>r.query||""],["Sijainti",r=>r.location||""],["Tuloksia",r=>r.result_count??""],["Vastaus",r=>(r.answers||[]).join(", ")],["Kohde",r=>r.unit||""],["Laite",r=>r.device||""]],s.recent||[]);
  tbl("changes",[["Aika",r=>dt(r.changed_at)],["Toimipiste",r=>r.name],["Muutos",r=>({added:"lisätty",updated:"muuttunut",removed:"poistettu"})[r.change]||r.change],["Mitä muuttui",r=>Object.keys(r.diff||{}).join(", ")]],s.data_changes||[]);
 }catch(e){$("gen").textContent="";$("err").textContent="Tilaston lataus epäonnistui.";}}
})();

// omat testihaut pois tilastosta: ylläpitäjän selain merkitään (sama osoite kuin hakusivu)
(()=>{const c=$("nolog");if(!c)return;
 try{if(localStorage.getItem("parha_nolog")===null&&S)localStorage.setItem("parha_nolog","1");c.checked=localStorage.getItem("parha_nolog")=="1";}catch(e){}
 c.addEventListener("change",()=>{try{localStorage.setItem("parha_nolog",c.checked?"1":"0");}catch(e){}});})();
