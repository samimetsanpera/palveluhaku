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
   comment:f.querySelector("textarea").value.slice(0,1000)||null,lang:lang(),device:matchMedia("(max-width:760px)").matches?"mobile":"desktop",ref:ref()}};
  try{const res=await fetch(C.supabaseUrl+"/rest/v1/rpc/submit_feedback",{method:"POST",headers:{"Content-Type":"application/json",apikey:C.supabaseAnonKey,Authorization:"Bearer "+C.supabaseAnonKey},body:JSON.stringify(body)});
   const ok=res.ok&&(await res.json())===true;
   if(ok){f.innerHTML=`<p class="fbthanks" role="status">${esc(T("fbThanks"))}</p>`;box.dataset.sent=c.search_id||"page";}
   else{msg.textContent=T("fbFail");btn.disabled=false;}}
  catch(err){msg.textContent=T("fbFail");btn.disabled=false;}});
 return f;}

function share(box,where){
 const base=location.origin+location.pathname.replace(/[^/]*$/,"");
 const u=k=>base+"?l=jako-"+k;
 const text=T("shareText");
 const links=[
  ["whatsapp","WhatsApp","https://wa.me/?text="+encodeURIComponent(text+" "+u("whatsapp"))],
  ["facebook","Facebook","https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(u("facebook"))],
  ["linkedin","LinkedIn","https://www.linkedin.com/sharing/share-offsite/?url="+encodeURIComponent(u("linkedin"))]];
 box.innerHTML=`<div class="share"><span class="sh-t">${esc(T("shareT"))}</span>
  ${navigator.share?`<button type="button" class="sh-b" data-native>${esc(T("shareNative"))}</button>`:""}
  ${links.map(([k,l,h])=>`<a class="sh-b" href="${esc(h)}" target="_blank" rel="noopener">${esc(l)}</a>`).join("")}
  <button type="button" class="sh-b" data-copy>${esc(T("shareCopy"))}</button><span class="sh-m" role="status" aria-live="polite"></span></div>`;
 const m=box.querySelector(".sh-m");
 const nb=box.querySelector("[data-native]");
 if(nb)nb.addEventListener("click",()=>navigator.share({title:"Parha",text,url:u(where||"jako")}).catch(()=>{}));
 box.querySelector("[data-copy]").addEventListener("click",()=>{const v=u("linkki");
  (navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(()=>{m.textContent=T("shareCopied");setTimeout(()=>m.textContent="",2500);}).catch(()=>{m.textContent=v;});});
}
window.PH_FB={mount,share,T};
})();
