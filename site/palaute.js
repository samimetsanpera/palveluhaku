"use strict";
(() => {
const F=window.PH_FB;if(!F)return;
try{const l=localStorage.getItem("ph-lang");if(l&&window.PH_I18N[l])document.documentElement.lang=l;}catch(e){}
for(const el of document.querySelectorAll("[data-i18n]"))el.textContent=F.T(el.dataset.i18n);
F.mount(document.getElementById("fbpage"),()=>({kind:"page",search_id:null,query:null}));
F.share(document.getElementById("share"),"palaute");
})();
