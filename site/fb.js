/* Parha: palaute (1–5 tähteä ja kommentti) ja jakolinkit. Käytetään etusivulla ja palaute.html:ssä. */
"use strict";
(() => {
const C=window.PH_CONFIG||{}, I=window.PH_I18N||{};
const ON=!!(C.supabaseUrl&&C.supabaseAnonKey);
const lang=()=>{try{const l=localStorage.getItem("ph-lang");if(I[l])return l;}catch(e){}return document.documentElement.lang&&I[document.documentElement.lang]?document.documentElement.lang:"fi";};
const T=(k,...a)=>{const d=I[lang()]||I.fi||{},v=d[k]??(I.fi||{})[k];return typeof v=="function"?v(...a):(v??k);};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sess=()=>{try{let s=sessionStorage.getItem("ph-s");if(!s){s=crypto.randomUUID();sessionStorage.setItem("ph-s",s);}return s;}catch(e){return crypto.randomUUID();}};
const ref=()=>{try{return sessionStorage.getItem("ph-ref")||null;}catch(e){return null;}};
let uid=0;

function mount(box,ctx){
 // ctx(): {kind:"search"|"page", search_id, query}
 const id="fb"+(++uid);
 box.innerHTML=`<form class="fb" novalidate>
  <fieldset><legend>${esc(T(ctx().kind=="page"?"fbPageQ":"fbQ"))}</legend>
   <div class="stars">${[1,2,3,4,5].map(n=>`<input type="radio" name="${id}" id="${id}-${n}" value="${n}"><label for="${id}-${n}" title="${esc(T("fbStar"+n))}"><span aria-hidden="true">★</span><span class="sr">${n} – ${esc(T("fbStar"+n))}</span></label>`).join("")}</div>
  </fieldset>
  <label class="fbl" for="${id}-c">${esc(T("fbComment"))}</label>
  <textarea id="${id}-c" maxlength="1000" rows="3" placeholder="${esc(T("fbPh"))}"></textarea>
  <p class="fbn">${esc(T("fbNote"))}</p>
  <button type="submit" class="more">${esc(T("fbSend"))}</button>
  <p class="fbm" role="status" aria-live="polite"></p>
 </form>`;
 const f=box.querySelector("form"),msg=f.querySelector(".fbm");
 // tähdet täyttyvät valittuun asti (järjestys vasemmalta oikealle)
 const paint=()=>{const v=+(f.querySelector("input:checked")||{}).value||0;f.querySelectorAll(".stars label").forEach((l,i)=>l.classList.toggle("on",i<v));};
 f.addEventListener("change",paint);
 f.addEventListener("submit",async e=>{e.preventDefault();
  const r=f.querySelector("input:checked");
  if(!r){msg.textContent=T("fbPick");return;}
  if(!ON){msg.textContent=T("fbOff");return;}
  const c=ctx(),btn=f.querySelector("button");btn.disabled=true;msg.textContent=T("fbSending");
  const body={f:{session_id:sess(),search_id:c.search_id||null,kind:c.kind,rating:+r.value,query:c.query||null,
   comment:f.querySelector("textarea").value.slice(0,1000)||null,lang:lang(),device:matchMedia("(max-width:760px)").matches?"mobile":"desktop",ref:ref(),region:REGID()}};
  try{const res=await fetch(C.supabaseUrl+"/rest/v1/rpc/submit_feedback",{method:"POST",headers:{"Content-Type":"application/json",apikey:C.supabaseAnonKey,Authorization:"Bearer "+C.supabaseAnonKey},body:JSON.stringify(body)});
   const ok=res.ok&&(await res.json())===true;
   if(ok){f.innerHTML=`<p class="fbthanks" role="status">${esc(T("fbThanks"))}</p>`;box.dataset.sent=c.search_id||"page";}
   else{msg.textContent=T("fbFail");btn.disabled=false;}}
  catch(err){msg.textContent=T("fbFail");btn.disabled=false;}});
 return f;}

// pikapalaute: "Löysitkö etsimäsi? 👍 Kyllä / 👎 En" -> kiitos + linkki tähtiin
function quick(box,ctx,more){
 box.innerHTML=`<div class="qf"><span class="qfq">${esc(T("qfQ"))}</span><button type="button" data-h="1"><span aria-hidden="true">👍</span> ${esc(T("qfYes"))}</button><button type="button" data-h="0"><span aria-hidden="true">👎</span> ${esc(T("qfNo"))}</button><span class="fbm" role="status" aria-live="polite"></span></div>`;
 box.querySelectorAll("button[data-h]").forEach(b=>b.addEventListener("click",async()=>{
  const c=ctx(),msg=box.querySelector(".fbm");
  box.querySelectorAll("button[data-h]").forEach(x=>x.disabled=true);
  if(!ON){msg.textContent=T("fbOff");return;}
  const body={f:{session_id:sess(),search_id:c.search_id||null,kind:c.kind,helpful:b.dataset.h=="1",query:c.query||null,
   lang:lang(),device:matchMedia("(max-width:760px)").matches?"mobile":"desktop",ref:ref(),region:REGID()}};
  try{const res=await fetch(C.supabaseUrl+"/rest/v1/rpc/submit_feedback",{method:"POST",headers:{"Content-Type":"application/json",apikey:C.supabaseAnonKey,Authorization:"Bearer "+C.supabaseAnonKey},body:JSON.stringify(body)});
   if(res.ok&&(await res.json())===true){box.innerHTML=`<div class="qf"><span class="qfq" role="status">${esc(T("qfThanks"))}</span><button type="button" class="qfmore">${esc(T("qfMore"))}</button></div>`;
    box.querySelector(".qfmore").addEventListener("click",()=>more&&more());}
   else{msg.textContent=T("qfFail");box.querySelectorAll("button[data-h]").forEach(x=>x.disabled=false);}}
  catch(e){msg.textContent=T("qfFail");box.querySelectorAll("button[data-h]").forEach(x=>x.disabled=false);}
 }));}

const REGID=()=>(window.PARHA_REGION&&window.PARHA_REGION.id)||(new URLSearchParams(location.search).get("r")=="pir"?"pir":"vs");
function share(box,where){
 const base=location.origin+location.pathname.replace(/[^/]*$/,"");
 const u=k=>base+"?l=jako-"+k;
 const text=T("shareText");
 const links=[
  ["whatsapp","WhatsApp","https://wa.me/?text="+encodeURIComponent(text+" "+u("whatsapp"))],
  ["facebook","Facebook","https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(u("facebook"))],
  ["linkedin","LinkedIn","https://www.linkedin.com/sharing/share-offsite/?url="+encodeURIComponent(u("linkedin"))]];
 const I={
  native:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  whatsapp:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.4 3.9c1.6.7 2.3.8 3.1.6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .1-1.2c0-.1-.2-.2-.5-.3z"/></svg>',
  facebook:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1a23 23 0 0 0-2.5-.1c-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.2h2.8V22z"/></svg>',
  linkedin:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4V21H3zM9.5 9.75h3.8v1.6h.1a4.2 4.2 0 0 1 3.8-2c4 0 4.8 2.6 4.8 6.1V21h-4v-5c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z"/></svg>',
  copy:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13.5a4.5 4.5 0 0 0 6.4.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2M14 10.5a4.5 4.5 0 0 0-6.4-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'};
 box.innerHTML=`<div class="share"><span class="sh-t">${esc(T("shareT"))}</span>
  ${navigator.share?`<button type="button" class="sh-i sh-native" data-native aria-label="${esc(T("shareNative"))}" title="${esc(T("shareNative"))}">${I.native}</button>`:""}
  ${links.map(([k,l,h])=>`<a class="sh-i sh-${k}" href="${esc(h)}" target="_blank" rel="noopener" aria-label="${esc(T("shareOn",l))}" title="${esc(l)}">${I[k]}</a>`).join("")}
  <button type="button" class="sh-i sh-copy" data-copy aria-label="${esc(T("shareCopy"))}" title="${esc(T("shareCopy"))}">${I.copy}</button><span class="sh-m" role="status" aria-live="polite"></span></div>`;
 const m=box.querySelector(".sh-m");
 const nb=box.querySelector("[data-native]");
 if(nb)nb.addEventListener("click",()=>navigator.share({title:"Parha",text,url:u(where||"jako")}).catch(()=>{}));
 box.querySelector("[data-copy]").addEventListener("click",()=>{const v=u("linkki");
  (navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(()=>{m.textContent=T("shareCopied");setTimeout(()=>m.textContent="",2500);}).catch(()=>{m.textContent=v;});});
}
window.PH_FB={mount,quick,share,T};
})();
