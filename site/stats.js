"use strict";
(() => {
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nf=n=>Number(n||0).toLocaleString("fi-FI");
const pct=(a,b)=>b?Math.round(100*a/b)+" %":"–";
const C=window.PH_CONFIG||{};
if(!C.supabaseUrl||!C.supabaseAnonKey){$("st-meta").textContent="Tilastointia ei ole vielä otettu käyttöön.";return;}
const REGP=(new URLSearchParams(location.search).get("r")=="pir"||(window.PARHA_REGION&&window.PARHA_REGION.id=="pir"))?"pir":"vs";
if(REGP=="pir"){const h=document.querySelector("h1");if(h)h.textContent+=" – Pirkanmaa";}
fetch(C.supabaseUrl+"/rest/v1/rpc/public_stats",{method:"POST",headers:{"Content-Type":"application/json",apikey:C.supabaseAnonKey,Authorization:"Bearer "+C.supabaseAnonKey},body:JSON.stringify({reg:REGP})})
.then(r=>{if(!r.ok)throw new Error(r.status);return r.json();})
.then(s=>{
 const t=s.totals||{};
 $("st-meta").textContent="Päivitetty "+new Date(s.updated).toLocaleString("fi-FI");
 const a=s.actions||{};
 const K=list=>list.map(([b,l])=>`<div class="kpi"><b>${esc(b)}</b><span>${esc(l)}</span></div>`).join("");
 $("kpis").innerHTML=K([
  [nf(t.searches),"hakua tehty"],
  [nf(t.successful),`onnistunutta hakua (${pct(t.successful,t.searches)})`],
  [nf(t.confirmed),`hakua johti yhteydenottoon tai toimintoon (${pct(t.confirmed,t.searches)})`],
  [nf(t.sessions),"käyttökertaa"]
 ]);
 $("acts").innerHTML=K([
  [nf(a.calls),"soittoa"],
  [nf(a.sms),"tekstiviestiä"],
  [nf(a.emails),"sähköpostia"],
  [nf(a.maps),"kartta avattu"],
  [nf(a.saves),"yhteystietoa tallennettu"],
  [nf(a.sources),"lähdesivua avattu"]
 ]);
 fetch(C.supabaseUrl+"/rest/v1/rpc/public_feedback",{method:"POST",headers:{"Content-Type":"application/json",apikey:C.supabaseAnonKey,Authorization:"Bearer "+C.supabaseAnonKey},body:"{}"}).then(r=>r.ok?r.json():null).then(f=>{if(!f)return;
  $("fbk").innerHTML=K([[f.count?String(f.avg).replace(".",",")+" / 5":"–","keskiarvo"],[nf(f.count),"arviota"],...[5,4,3,2,1].map(n=>[nf(f.dist[n]),"★".repeat(n)]),...(f.helpful?[[nf(f.helpful.yes),"👍 löysi etsimänsä"],[nf(f.helpful.no),"👎 ei löytänyt"]]:[])]);}).catch(()=>{});
 const days=s.daily||[];const max=Math.max(1,...days.map(d=>d.searches));
 $("days").innerHTML=days.length?days.map(d=>`<div class="bar-r"><span>${esc(new Date(d.day).toLocaleDateString("fi-FI",{day:"numeric",month:"numeric"}))}</span><span class="bar-t"><i data-w="${100*d.searches/max}"></i><i class="ok" data-w="${100*d.successful/max}"></i></span><span>${nf(d.searches)}</span></div>`).join(""):`<p class="meta">Ei vielä hakuja.</p>`;
 for(const i of $("days").querySelectorAll("i[data-w]"))i.style.width=Math.min(100,+i.dataset.w)+"%";
 const tbl=(rows,ok)=>rows.length?`<tr><th>Haku</th><th>Kertaa</th>${ok?"<th>Onnistui</th>":""}</tr>`+rows.map(r=>`<tr><td>${esc(r.q)}</td><td>${nf(r.n)}</td>${ok?`<td>${Math.round(100*r.ok)} %</td>`:""}</tr>`).join(""):`<tr><td>Ei vielä riittävästi hakuja.</td></tr>`;
 $("top").innerHTML=tbl(s.top||[],true);
 $("un").innerHTML=tbl(s.unanswered||[],false);
})
.catch(()=>{$("st-meta").textContent="Tilastoa ei saatu ladattua. Yritä hetken päästä uudelleen.";});
})();
