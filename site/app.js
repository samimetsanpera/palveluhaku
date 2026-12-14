/* Palveluhaku – selainsovellus. Haku tehdään kokonaan selaimessa; palvelimelle
   lähtee vain nimetön tapahtumaloki (log_events), jos se on otettu käyttöön. */
"use strict";
(() => {
const MUNI=["Aura","Kaarina","Kemiönsaari","Koski Tl","Kustavi","Laitila","Lieto","Loimaa","Marttila","Masku","Mynämäki","Naantali","Nousiainen","Oripää","Paimio","Parainen","Pyhäranta","Pöytyä","Raisio","Rusko","Salo","Sauvo","Somero","Taivassalo","Turku","Uusikaupunki","Vehmaa"];
const MSTEM={"Turku":["turku","turun","turus","turkuun","abo"],"Salo":["salo"],"Raisio":["raisio","reso"],"Kaarina":["kaarina","kaarinas","kaarinan"],"Lieto":["lieto","liedo","lietoo","lundo"],"Naantali":["naantal","nadendal"],"Uusikaupunki":["uusikaup","uudenkaup","uudessakaup","uuteenkaup","nystad"],"Loimaa":["loimaa","loimaal"],"Parainen":["parainen","paraisi","paraist","pargas"],"Paimio":["paimio","paimios","pemar"],"Somero":["somero"],"Laitila":["laitila","letala"],"Mynämäki":["mynamaki","mynamaess","mynamaen","virmo"],"Masku":["masku","maskus","maskun","masko"],"Kemiönsaari":["kemionsaar","kimitoon","kimito"],"Koski Tl":["koski","koskel","kosken"],"Kustavi":["kustavi","gustavs"],"Marttila":["marttila"],"Nousiainen":["nousiai","nousiais","nousis"],"Oripää":["oripaa"],"Pyhäranta":["pyharan"],"Pöytyä":["poytya","poytyal","poytis"],"Rusko":["rusko","ruskol","ruskon"],"Sauvo":["sauvo","sagu"],"Taivassalo":["taivassalo","tovsala"],"Vehmaa":["vehmaa","vehmaal","vemo"],"Aura":["aura","auras","auran"]};
const SYN=[
 ["rontgen","rtg","kuvantaminen","radiologia","xray","x-ray","rontgenkuvaus","kuvaus","kuvantamis"],
 ["terveysasema","terveyskeskus","terkkari","laakari","sote-keskus","terveysasemat","halsostation","halsocentral","lakare","resepti","reseptin","recept"],
 ["hammashoitola","hammaslaakari","hammas","hampaat","hammashoito","suunterveydenhuolto","hammaslaakarin","tandlakare","tandvard","tandklinik"],
 ["laboratorio","labra","naytteenotto","verikoe","verikokeet","verikokeeseen","laboratorium","blodprov","provtagning"],
 ["neuvola","aitiysneuvola","lastenneuvola","raskaus","raskaana","vauva","radgivning","modraradgivning","barnradgivning","radgivningen"],
 ["perheneuvola","familjeradgivning","familjeradgivningen"],
 ["potilasasiavastaava","potilasasiamies","sosiaaliasiavastaava","valitus","muistutus","patientombud"],
 ["mielenterveys","masennus","ahdistus","psykiatria","mielenterveyspalvelut","terapia","mentalvard","psykisk"],
 ["paihde","paihteet","alkoholi","huumeet","paihdepalvelut","missbruk"],
 ["kotihoito","kotipalvelu","vanhus","ikaihmiset","ikaantyneet","omaishoito","hemvard"],
 ["sosiaalipaivystys","kriisipaivystyspuhelin","kriisipaivystys","kriisi","socialjour"],
 ["rokotus","rokote","influenssa","korona","rokotukset","vaccination","vaccin"],
 ["fysioterapia","fysio","fysioterapeutti","kuntoutus","fysioterapi"],
 ["ehkaisyneuvola","ehkaisy","ehkaisyneuvonta","perhesuunnittelu","preventivmedel"],
 ["toimeentulotuki","toimeentulo","utkomststod"],
 ["kouluterveydenhoitaja","kouluterveydenhuolto","opiskeluhuolto","koulu","skolhalsovard"]
];
const SVW=/(^|\b)(tandlakare|tandvard|halsostation|halsocentral|lakare|radgivning|blodprov|provtagning|laboratorium|jour|akut|avboka|omboka|avbest|recept|mentalvard|hemvard|vaccination|familjeradgivning|patientombud|socialjour|pargas|abo|nadendal|reso|nystad|kimito|sagu|pemar|lundo|virmo|letala|gustavs|tovsala|vemo|poytis|nousis)\b/;
const STOP=new Set(["ja","tai","on","en","mina","mun","minun","miten","mista","missa","mika","kuka","haluan","pitaa","voi","voin","voiko","kun","the","aika","ajan","aikaa","varaa","varata","varaus","ajanvaraus","numero","puhelin","puhelinnumero","soita","yhteystiedot","kiire","kiireellinen","kiireesti","hata","apua","jag","vill","min","tid","i","pa","och","till","uusiminen","uusia","uusinta","uusi","fornya"]);
const fold=s=>String(s).toLowerCase().replace(/[åä]/g,"a").replace(/ö/g,"o").replace(/[^a-z0-9\- ]/g," ");
const words=s=>fold(s).split(/[\s\-]+/).filter(Boolean).map(w=>w.length>6?w.replace(/(nen|sen)$/,"s"):w);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const SRC="https://www.varha.fi/fi/asiointikanavat/",TYKS="https://www.tyks.fi";
const RTG="https://www.tyks.fi/hoidot-ja-tutkimukset/rontgenin-ajanvaraus";
const PAIV="https://www.tyks.fi/potilaille-ja-laheisille/hoidot-ja-tutkimukset/paivystys";
const LAB="https://www.tyks.fi/potilaille-ja-laheisille/hoidot-ja-tutkimukset/laboratorio-ja-naytteenoton-ajanvaraus";
const LABN="https://www.tyks.fi/hoidot-ja-tutkimukset/laboratorion-ajanvaraus-ja-neuvonta";
const RESEPTI="https://www.varha.fi/fi/palveluhakemisto/reseptipyynnot-ja-reseptin-uusinnat";
const isSms=l=>/tekstiviesti/i.test(l||"");
const href=(n,sms)=>(sms?"sms:":"tel:")+n.replace(/[^\d+]/g,"").replace(/^0/,"+358");
const $=id=>document.getElementById(id);
const MOBILE=matchMedia("(pointer:coarse)").matches;

/* iso numero vastauskorttiin: selite, numero ja Soita-nappi */
const big=(lab,n,unit)=>{const s=isSms(lab);return `<a href="${esc(href(n,s))}" data-ev="${s?"sms_click":"call_click"}" data-unit="${esc(unit||lab)}"><span class="t"><span>${esc(lab)}</span><b>${esc(n)}</b></span><span class="go">${s?"Tekstiviesti":"Soita"}</span></a>`;};

let D=[],GEO={pc:{},pl:{}},VOC=new Map(),BYNAME={},shown=8,LOC=null,WIDE=false;

/* ---------------- aukioloajat ---------------- */
const DAYS={su:0,sunnuntai:0,ma:1,maanantai:1,ti:2,tiistai:2,ke:3,keskiviikko:3,to:4,torstai:4,pe:5,perjantai:5,la:6,lauantai:6};
const DN=["su","ma","ti","ke","to","pe","la"];
const TR=/(\d{1,2})[.:](\d{2})\s*[–-]\s*(\d{1,2})[.:](\d{2})/g;
const ranges=s=>[...String(s).matchAll(TR)].map(x=>[+x[1]*60+ +x[2],+x[3]*60+ +x[4]]);
function parseHours(h){
 const segs=(h||"").split(" | ");const rules=[];let started=false;
 for(let i=0;i<segs.length;i++){
  const s=segs[i].trim(),lo=s.toLowerCase();
  if(/ympäri vuorokauden|24\/7/.test(lo)&&!/lähettee/.test(lo)){rules.push({days:[0,1,2,3,4,5,6],r:[[0,1440]]});started=true;continue;}
  const m=lo.match(/^(maanantai|tiistai|keskiviikko|torstai|perjantai|lauantai|sunnuntai|ma|ti|ke|to|pe|la|su)\b(?:\s*[–-]\s*(maanantai|tiistai|keskiviikko|torstai|perjantai|lauantai|sunnuntai|ma|ti|ke|to|pe|la|su)\b)?\s*(.*)$/);
  if(m){let rest=m[3];if(!/\d/.test(rest)&&segs[i+1]&&/^\d/.test(segs[i+1].trim())){rest=segs[i+1];i++;}
   const tr=ranges(rest);if(!tr.length)continue;
   const a=DAYS[m[1]],b=m[2]!=null?DAYS[m[2]]:a;const ds=[];for(let d=a;;d=(d+1)%7){ds.push(d);if(d==b||ds.length>7)break;}
   rules.push({days:ds,r:tr});started=true;continue;}
  if(started)break;
 }
 return rules;}
const pd=s=>{const m=String(s).match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);return m?new Date(+m[3],+m[2]-1,+m[1]):null;};
const fmtT=m=>`${Math.floor(m/60)}.${String(m%60).padStart(2,"0")}`;
const dayStart=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
function excFor(r,day){for(const x of r.x||[]){const a=pd(x[0]),b=x[1]?pd(x[1]):a;if(a&&b&&day>=a&&day<=b)return x;}return null;}
function status(r){
 const now=new Date(),today=dayStart(now),mins=now.getHours()*60+now.getMinutes();
 const ex=excFor(r,today);
 if(ex&&ex[3]=="C")return {o:false,t:`Suljettu tänään${ex[2]&&ex[2].length<40?" ("+ex[2].toLowerCase()+")":""}`};
 if(!r._rules.length)return null;
 const forDay=(d,dt)=>{const e=excFor(r,dt);if(e&&e[3]=="C")return [];if(e&&/\d/.test(e[3]))return ranges(e[3]);return r._rules.filter(x=>x.days.includes(d)).flatMap(x=>x.r);};
 const dow=now.getDay(),tr=forDay(dow,today);
 for(const [a,b] of tr)if(mins>=a&&mins<b)return {o:true,t:b>=1440?"Auki nyt, ympäri vuorokauden":`Auki nyt, klo ${fmtT(b)} asti`};
 const later=tr.filter(([a])=>a>mins).sort((x,y)=>x[0]-y[0]);
 if(later.length)return {o:false,t:`Suljettu nyt, avautuu tänään klo ${fmtT(later[0][0])}`};
 for(let k=1;k<=7;k++){const d=(dow+k)%7,dt=new Date(today.getTime()+k*864e5);const t=forDay(d,dt).sort((x,y)=>x[0]-y[0]);if(t.length)return {o:false,t:`Suljettu nyt, avautuu ${k==1?"huomenna":DN[d]+" "+dt.getDate()+"."+(dt.getMonth()+1)+"."} klo ${fmtT(t[0][0])}`};}
 return {o:false,t:"Suljettu nyt"};}
function upcoming(r){const today=dayStart(new Date()),lim=new Date(today.getTime()+30*864e5);const out=[];const f=d=>d.getDate()+"."+(d.getMonth()+1)+".";
 for(const x of r.x||[]){const a=pd(x[0]),b=x[1]?pd(x[1]):a;if(!a||!b||b<today||a>lim)continue;out.push(`${f(a)}${b>a?"–"+f(b):""} ${x[3]=="C"?"suljettu":"klo "+x[3]}`);}
 return out;}

/* ---------------- sijainti ---------------- */
function lev(a,b){const d=[];for(let i=0;i<=a.length;i++)d[i]=[i];for(let j=0;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]==b[j-1]?0:1));if(i>1&&j>1&&a[i-1]==b[j-2]&&a[i-2]==b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);}return d[a.length][b.length];}
const PL=k=>({g:GEO.pl[k].slice(0,2),l:GEO.pl[k][2],m:GEO.pl[k][3]});
function place(t){t=fold(t).trim();if(!t)return null;
 if(/^\d{5}$/.test(t))return GEO.pc[t]?{g:GEO.pc[t].slice(0,2),l:GEO.pc[t][2]+" ("+t+")",m:GEO.pc[t][3]}:null;
 if(GEO.pl[t])return PL(t);
 for(const [m,st] of Object.entries(MSTEM))if(st.some(s=>t==s||(t.startsWith(s)&&t.length<=s.length+5))){const k=fold(m).trim();return GEO.pl[k]?{...PL(k),l:m}:{l:m,m};}
 for(const k in GEO.pl){if(k.length>=4&&t.startsWith(k)&&t.length<=k.length+5)return PL(k);}
 if(t.length>=4)for(const k in GEO.pl){if(Math.abs(k.length-t.length)<=1&&lev(t,k)<=1)return PL(k);}
 return null;}
function km(a,b){const R=6371,r=x=>x*Math.PI/180,dl=r(b[0]-a[0]),dn=r(b[1]-a[1]);const h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h));}
const locIn=$("loc");
try{const s=localStorage.getItem("ph-loc");if(s)locIn.value=s;}catch(e){}
function setLoc(){const v=locIn.value.trim();LOC=v?place(v):null;$("where").textContent=v?(LOC?"Lähimmät ensin: "+LOC.l+(LOC.m&&LOC.m!=LOC.l?", "+LOC.m:""):"Sijaintia ”"+v+"” ei tunnistettu. Kokeile postinumeroa, esim. 24100, tai paikkakuntaa."):"";}

/* ---------------- haku ---------------- */
const CHIPS=["Peru tai siirrä aika","Päivystys","Terveysasema","Hammaslääkäri","Laboratorio","Röntgen","Neuvola","Reseptin uusiminen","Mielenterveys","Sosiaalipäivystys"];
$("chips").innerHTML=CHIPS.map(c=>`<button type="button">${esc(c)}</button>`).join("");
const cp=(a,b)=>{let i=0;while(i<a.length&&i<b.length&&a[i]==b[i])i++;return i;};
function wm(q,w){
 if(q==w)return 1;
 const c=cp(q,w),mn=Math.min(q.length,w.length);
 if(mn<=4)return (c==q.length&&q.length>=3&&w.length<=q.length+4)?.85:0;
 if(w.length<q.length){if(c==w.length&&c>=5)return .85;}
 else if(c>=Math.max(4,q.length-1))return .85;
 if(q.length>=6&&w.includes(q))return .6;
 return 0;}
function expand(t){
 const out=new Map([[t,1]]);
 const add=(w,k)=>{if(!out.has(w)||out.get(w)<k)out.set(w,k);};
 const grp=g=>g.forEach((s,i)=>add(s,i==0?.9:.7));
 for(const g of SYN){if(g.some(s=>wm(t,s)>=.85))grp(g);}
 if(!VOC.has(t)&&t.length>=5&&out.size==1){let best=null,bd=t.length>=7?3:2;
  for(const v of VOC.keys()){if(Math.abs(v.length-t.length)>1)continue;const lim=v[0]==t[0]?bd:Math.min(bd,2);const dd=lev(t,v);if(dd<lim&&dd<bd){bd=dd;best=v;if(dd==1&&v[0]==t[0])break;}}
  if(best){add(best,.95);for(const g of SYN)if(g.includes(best))grp(g);}}
 return [...out];}
const rec=n=>BYNAME[n];
function recCard(r){if(!r)return "";const st=status(r);return `<div class="big">${(r.ph||[]).slice(0,2).map(p=>big(p.l||r.n,p.n,r.n)).join("")}</div>${st?`<p><b>${esc(st.t)}</b></p>`:""}`;}
const src=(u,t)=>`<a href="${esc(u)}" data-ev="source_click" data-unit="${esc(t)}">${esc(t)}</a>`;

function intents(qf,here,exp){
 const has=re=>re.test(qf)||exp.some(x=>re.test(x));
 const cards=[];
 const cancel=has(/(^|\b)(peru|peruu|peruut|peruminen|perua|siirr|siirta|muuta|muutta|en paase|sairas|kipea|avbok|omboka|avbest)/);
 const rtg=has(/(^|\b)(rontg|rtg|kuvant|radiolog|xray|x-ray|ad2|tc2|te4|magneet|ultraa|mri)/)||has(/\brontk/);
 const urg=has(/(^|\b)(paivyst|kiire|hata|akuutti|116117|sattui|onnettomuus|yolla|jour|akut)/)&&!has(/sosiaalipaiv|kriisi|hammaslaakaripaiv/);
 const lab=has(/(^|\b)(labra|laborator|naytteenot|verikoe|verikok|blodprov|provtag)/);
 const dent=has(/(^|\b)(hammas|hampa|suun|tand)/);
 const ts=has(/(^|\b)(terveysasem|terveyskesk|terkkari|laakari|halsostation|halsocentral|lakare)/);
 const nv=has(/(^|\b)(neuvola|aitiysneuvola|lastenneuvola|radgivning)/)&&!has(/perheneuvola|ehkaisy|ikaneuvola|familjeradgivning/);
 const res=/(^|\b)(resepti|reseptin|recept)/.test(qf);
 const sos=has(/(^|\b)(sosiaalipaiv|kriisipaiv|kriisi|socialjour)/);
 const mu=here&&here.m?here.m:"";
 const near=here?", lähimmät ensin":"";
 if(urg)cards.push(`<div class="ans red"><h2>Kiireellinen apu</h2><p>Soita ennen kuin lähdet päivystykseen. Hengenvaarassa soita heti 112.</p><div class="big">${big("Hätänumero","112")}${big("Päivystysapu, ympäri vuorokauden","116117")}${big("Alle 16-vuotiaiden päivystysapu, ympäri vuorokauden","02 313 1420")}</div><p>Jos et kuule tai pysty puhumaan, tekstiviestipalvelu 044 796 7537 tai 050 592 4740.</p><small>Lähde: ${src(PAIV,"tyks.fi, Päivystys")}</small></div>`);
 if(sos){const r=rec("Varsinais-Suomen sosiaali- ja kriisipäivystyspuhelin");if(r)cards.push(`<div class="ans red"><h2>Sosiaali- ja kriisipäivystys</h2><p>Apua äkillisissä sosiaalisissa hätätilanteissa ja kriiseissä. Hengenvaarassa soita 112.</p>${recCard(r)}<small>Lähde: ${src(SRC+r.u,"varha.fi, "+r.n)}</small></div>`);}
 if(rtg&&cancel)cards.push(`<div class="ans"><h2>Peru tai siirrä röntgenaika</h2><p>Kirjoita Varha-sovelluksen <b>Radiologia/röntgen</b>-chattiin tai soita Radiologian palvelukeskukseen.</p><div class="big">${big("Radiologian palvelukeskus, röntgenajan peruminen ja siirto","02 313 3633")}</div><p>Chat ja puhelin palvelevat ma–to 8–15 ja pe 8–14. Viestillä (kiireetön viestintä) aikaa ei voi perua.</p><p>Peruuttamatta jätetystä tutkimuksesta peritään 18 vuotta täyttäneeltä 73,70 €.</p><small>Lähde: ${src(RTG,"tyks.fi, Röntgenin ajanvaraus")}</small></div>`);
 else if(rtg)cards.push(`<div class="ans"><h2>Röntgenaika</h2><p>Luuston ja keuhkojen röntgeniin voit varata ajan itse verkossa, kun sinulla on lääkärin lähete. Muihin tutkimuksiin, kuten magneettiin, ultraääneen ja lasten tutkimuksiin, aika varataan chatissa tai puhelimella.</p><div class="big">${big("Röntgenin ajanvaraus, peruminen ja siirto","02 313 3633")}</div><p>Varha-sovelluksen Radiologia/röntgen-chat ja puhelin palvelevat ma–to 8–15 ja pe 8–14. Röntgenpisteet ovat alla.</p><small>Lähde: ${src(RTG,"tyks.fi, Röntgenin ajanvaraus")}</small></div>`);
 const SV=[["Röntgen","peru röntgen"],["Laboratorio","peru laboratorio"],["Hammashoito","peru hammaslääkäri"],["Terveysasema","peru terveysasema"],["Neuvola","peru neuvola"],["Mielenterveys","peru mielenterveys"],["Fysioterapia","peru fysioterapia"]];
 const btns=list=>`<div class="pick">${list.map(([l,q])=>`<button type="button" data-q="${esc(q)}">${esc(l)}</button>`).join("")}</div>`;
 if(cancel&&!rtg&&lab)cards.push(`<div class="ans"><h2>Peru tai siirrä laboratorioaika</h2><p>Verkossa varatun ajan voit perua tai siirtää varausvahvistuksen varausavaimella ja pin-koodilla. Voit myös soittaa laboratorion ajanvaraukseen.</p><div class="big">${big("Tyks Laboratoriot, ajanvaraus ja neuvonta","02 313 6321")}</div><p>Puhelin ja Varha-sovelluksen Tyks Laboratorioiden chat palvelevat arkisin klo 7–15.</p><small>Lähde: ${src(LABN,"tyks.fi, Laboratorion ajanvaraus ja neuvonta")}</small></div>`);
 else if(cancel&&!rtg&&dent)cards.push(`<div class="ans"><h2>Peru tai siirrä hammashoitolan aika</h2><p>Soita suun terveydenhuollon ajanvaraukseen.</p>${recCard(rec("Suun terveydenhuollon ajanvaraus"))}<small>Lähde: ${src(SRC+"suun-terveydenhuollon-ajanvaraus","varha.fi, Suun terveydenhuollon ajanvaraus")}</small></div>`);
 else if(cancel&&!rtg){const rest=qf.replace(/\b(peru\w*|siirr\w*|siirta\w*|muuta\w*|aika|ajan|aikaa|tai|en|paase|sairas|kipea|avbok\w*|omboka|tid|min)\b/g,"").trim();
  cards.push(rest?`<div class="ans"><h2>Peru tai siirrä aika</h2><p>Soita yksikköön, johon aikasi on varattu. Yksiköt numeroineen ovat alla${near}.</p>${here?"":"<small>Lisää sijainti, niin lähimmät näkyvät ensin.</small>"}</div>`
  :`<div class="ans"><h2>Peru tai siirrä aika</h2><p>Mihin palveluun aikasi on varattu?</p>${btns(SV)}<small>Osan ajoista voi perua myös Varha-sovelluksessa.</small></div>`);}
 if(lab&&!cancel)cards.push(`<div class="ans"><h2>Laboratorio ja näytteenotto</h2><p>Varaa aika näytteenottoon verkossa tai soita. Näytteenottopaikat ovat alla${near}.</p><div class="big">${big("Tyks Laboratoriot, ajanvaraus ja neuvonta","02 313 6321")}</div><small>Lähde: ${src(LAB,"tyks.fi, Laboratorio ja näytteenoton ajanvaraus")} · ${src("https://tyks.vihta.com/tykslab/#/home","Varaa aika verkossa")}</small></div>`);
 if(dent&&!cancel)cards.push(`<div class="ans"><h2>Hammashoito</h2><p>Hammashoitolan aika varataan keskitetysti suun terveydenhuollon ajanvarauksesta.</p>${recCard(rec("Suun terveydenhuollon ajanvaraus"))}<small>Lähde: ${src(SRC+"suun-terveydenhuollon-ajanvaraus","varha.fi, Suun terveydenhuollon ajanvaraus")}</small></div>`);
 if(res&&!cancel)cards.push(`<div class="ans"><h2>Reseptin uusiminen</h2><p>Jos uusiminen ei vaadi lääkärin tapaamista, voit pyytää sitä OmaKannassa, Varha-sovelluksessa, apteekissa (apteekki voi periä maksun) tai omalta terveysasemaltasi.</p><p>Käsittely voi kestää 8 päivää. Päivystyksessä reseptejä ei uusita.</p><small>Lähde: ${src(RESEPTI,"varha.fi, Reseptipyynnöt ja reseptin uusinnat")}. Terveysasemat ovat alla.</small></div>`);
 else if(ts&&!cancel&&!urg){const tku=mu=="Turku"?rec("Terveysasemien hoidon tarpeen arviointi ja neuvonta, Turku"):null;
  cards.push(`<div class="ans"><h2>Terveysaseman ajanvaraus</h2><p>Soita oman terveysasemasi numeroon. Terveysasemat ja niiden numerot ovat alla${near}. Kiireellisessä asiassa iltaisin ja viikonloppuisin soita päivystysapuun 116117.</p>${tku?recCard(tku):""}${here?"":"<small>Lisää sijainti, niin oma terveysasemasi löytyy helpommin.</small>"}</div>`);}
 if(nv&&!cancel){const tku=mu=="Turku"?rec("Äitiys- ja lastenneuvolan puhelin- ja digipalvelut, Turku"):null;
  cards.push(`<div class="ans"><h2>Neuvola</h2><p>Ota yhteyttä oman alueesi neuvolaan. Neuvolat ja niiden numerot ovat alla${near}.</p>${tku?recCard(tku):""}</div>`);}
 return cards;}

function search(q){
 const qf=fold(q);
 let here=LOC;
 const keep=[];
 for(const t of words(q)){let hit=null;for(const [m,st] of Object.entries(MSTEM)){if(st.some(s=>t==s||(t.startsWith(s)&&t.length<=s.length+5))){hit=m;break;}}
  if(!hit&&(/^\d{5}$/.test(t)||GEO.pl[t])){const p=place(t);if(p){here=p;continue;}}
  if(hit){const p=place(hit);here=p&&p.g?{g:p.g,l:hit,m:hit}:{l:hit,m:hit};continue;}
  if(STOP.has(t)||t.length<2)continue;
  if(/^(peru|peruu|peruut|perumi|perua|siirr|siirta|muuta|muutta|paase|sairas|kipea|avbok|omboka|avbest)/.test(t))continue;
  keep.push(t);}
 const ex=keep.map(expand);
 let res=[],hidden=0,noneIn="";
 if(ex.length){
  for(const r of D){
   let tot=0,ok=true;
   for(const g of ex){
    let best=0;
    for(const [v,k] of g){
     for(const w of r._nw){const s=wm(v,w)*k*10;if(s>best)best=s;}
     for(const w of r._kw){const s=wm(v,w)*k*5;if(s>best)best=s;}
     if(best<3)for(const w of r._dw){const s=wm(v,w)*k*2;if(s>best)best=s;}
    }
    if(!best){ok=false;break;}
    tot+=best;}
   if(!ok)continue;
   r._d=null;r._out=0;
   if(here){const serves=here.m&&r._ms.includes(here.m);if(here.m&&!WIDE&&r._ms.length&&!serves)r._out=1;if(r.g&&here.g){r._d=km(here.g,r.g);tot-=serves?Math.min(r._d,80)*.03:Math.min(r._d,80)*.12;}else if(!r.g)tot-=2.5;}
   if(r.ph&&r.ph.length)tot+=1;
   r._st=status(r);if(r._st&&!r._st.o)tot-=.6;
   res.push([tot,r]);}
  res.sort((a,b)=>b[0]-a[0]||a[1].n.localeCompare(b[1].n,"fi"));
  if(res.length){const top=res[0][0];res=res.filter(x=>x[0]>=top*.45);}
  const inside=res.filter(x=>!x[1]._out);hidden=res.length-inside.length;if(inside.length)res=inside;else{hidden=0;if(here&&here.m&&res.length)noneIn=here.m;}
 }
 return {res:res.map(x=>x[1]),cards:intents(qf,here,ex.flat().map(x=>x[0])),here,hidden,noneIn};}

function phoneRows(r){
 return (r.ph||[]).map(p=>{const s=isSms(p.l);const h=esc(href(p.n,s));const ev=s?"sms_click":"call_click";
  return `<div class="pr"><div class="lb">${esc(p.l||"Puhelin")}</div><div class="act"><a class="nb" href="${h}" data-ev="${ev}" data-unit="${esc(r.n)}">${esc(p.n)}</a><a class="go${s?" sms":""}" href="${h}" data-ev="${ev}" data-unit="${esc(r.n)}">${s?"Tekstiviesti":"Soita"}</a></div></div>`;}).join("");}
function card(r){
 const st=r._st===undefined?status(r):r._st;
 const hrs=(r.h||"").split(" | ").filter(Boolean);
 const up=upcoming(r);
 const srcUrl=r.s=="t"?TYKS+r.u:SRC+r.u;
 const mapQ=(r.a||"").replace(/,\s*(Sisäänkäynti|\d+\.\s*krs|[A-Z]-osa|C-siipi).*$/i,"");
 return `<article class="c"><h3>${esc(r.n)}${r._d!=null?`<span class="km">${r._d<1?"alle 1 km":(r._d<10?r._d.toFixed(1).replace(".",",")+" km":Math.round(r._d)+" km")}</span>`:""}</h3>`
 +r._ms.map(m=>`<span class="mu">${esc(m)}</span>`).join("")
 +(st?`<div class="st ${st.o?"o":"x"}">${esc(st.t)}</div>`:"")
 +(hrs.length?`<div class="open">${esc(hrs.slice(0,3).join(" · "))}</div>`:"")
 +(up.length?`<div class="exc">Poikkeusajat: ${esc(up.slice(0,3).join("; "))}${up.length>3?" …":""}</div>`:"")
 +((r.ph||[]).length?`<div class="phs">${phoneRows(r)}</div>`:"")
 +(r.a?`<div class="ad">${esc(r.a)}</div>`:"")
 +((hrs.length>3||r.d||r.e||(r.x||[]).length)?`<details><summary>Lisätiedot</summary>${hrs.length>3?`<p>${esc(hrs.join(" · "))}</p>`:""}${(r.x||[]).length?`<p>Poikkeusaukioloajat: ${esc(r.x.map(x=>x[0]+(x[1]?"–"+x[1]:"")+" "+(x[2]?x[2]+" ":"")+(x[3]=="C"?"suljettu":x[3])).join("; "))}</p>`:""}${r.d?`<p>${esc(r.d)}…</p>`:""}${r.e?`<p>${esc(r.e)}</p>`:""}</details>`:"")
 +`<div class="lk"><a href="${esc(srcUrl)}" data-ev="source_click" data-unit="${esc(r.n)}">Avaa ${r.s=="t"?"tyks.fi":"varha.fi"}:ssä</a>${mapQ?`<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQ)}" data-ev="map_click" data-unit="${esc(r.n)}">Näytä kartalla</a>`:""}${(r.ph||[]).length?`<button type="button" class="save" data-save="${esc(r.n)}" data-ev="save_click" data-unit="${esc(r.n)}">Tallenna yhteystiedot</button>`:""}</div></article>`;}

/* vCard-tiedosto puhelimen yhteystietoihin */
function vcard(r){
 const e=s=>String(s||"").replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/([,;])/g,"\\$1");
 const L=["BEGIN:VCARD","VERSION:3.0",`N:;${e(r.n)};;;`,`FN:${e(r.n)}`,`ORG:${e(r.n)}`];
 (r.ph||[]).forEach((p,i)=>{const n=p.n.replace(/[^\d+]/g,"").replace(/^0/,"+358");L.push(`item${i+1}.TEL;TYPE=${isSms(p.l)?"CELL":"WORK,VOICE"}:${n}`);L.push(`item${i+1}.X-ABLabel:${e(p.l||"Puhelin")}`);});
 const m=(r.a||"").match(/^(.*?),\s*(\d{5}),?\s+([^,]+)/);
 if(m)L.push(`ADR;TYPE=WORK:;;${e(m[1])};${e(m[3].trim())};;${m[2]};Suomi`);
 L.push(`URL:${r.s=="t"?TYKS+r.u:SRC+r.u}`);
 const note=[r.h?"Aukioloajat: "+r.h.split(" | ").join(", "):"","Tallennettu Palveluhausta "+new Date().toLocaleDateString("fi-FI")+". Tarkista ajantasaiset tiedot lähdesivulta."].filter(Boolean).join("\n");
 L.push(`NOTE:${e(note)}`,"END:VCARD");
 const blob=new Blob([L.join("\r\n")+"\r\n"],{type:"text/vcard;charset=utf-8"});
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=r.n.replace(/[^\p{L}\p{N} _-]/gu,"").trim().slice(0,60)+".vcf";
 document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);}
document.addEventListener("click",e=>{const b=e.target.closest("button[data-save]");if(!b)return;const r=BYNAME[b.dataset.save];if(r)vcard(r);});

let CUR=null;
function run(keepShown,origin){
 const q=$("q").value.trim();
 if(!keepShown)shown=8;
 if(!D.length)return;
 if(!q){$("ans").innerHTML="";$("res").innerHTML="";$("res2").innerHTML="";$("more").hidden=true;$("wide").hidden=true;$("meta").textContent=`${D.length} toimipistettä ja asiointikanavaa haettavissa.`;CUR=null;return;}
 const t0=performance.now();
 let qq=q,sms="";
 const mm=q.match(/toimipisteess[aä]\s+(.+?)\.(\s|$)/i);
 if(mm){sms=mm[1].trim().slice(0,120);qq=(/peru/i.test(q)?"peru ":"")+sms;}
 const app=/varattu aika varhan palveluihin/i.test(q);
 const R=app?{res:[],cards:[],here:null,hidden:0,noneIn:""}:search(qq);
 const cards=R.cards;
 const sv=SVW.test(fold(q));
 if(sv)cards.unshift(`<div class="note">Sökningen förstår svenska. Uppgifterna visas på finska.</div>`);
 if(R.noneIn)cards.push(`<div class="none">Kunnassa ${esc(R.noneIn)} ei löytynyt tätä palvelua. Alla lähimmät muista kunnista.</div>`);
 if(sms)cards.unshift(`<div class="ans"><h2>Viestin toimipiste: ${esc(sms)}</h2><p>Alla on toimipisteen yhteystiedot. Perumiseen soita yksikön numeroon${/rontg|rtg/i.test(fold(sms))?" tai Radiologian palvelukeskukseen 02 313 3633":""}.</p></div>`);
 if(app)cards.push(`<div class="ans"><h2>Viestissä ei kerrota toimipistettä</h2><p>Tällaisessa viestissä paikka näkyy vain Varha-sovelluksessa. Jos haluat perua ajan, valitse palvelu:</p><div class="pick">${["Terveysasema","Hammashoito","Laboratorio","Röntgen","Neuvola"].map(l=>`<button type="button" data-q="peru ${esc(l.toLowerCase())}">${esc(l)}</button>`).join("")}</div></div>`);
 const ms=Math.max(1,Math.round(performance.now()-t0));
 $("ans").innerHTML=cards.join("");
 const places=R.res.filter(r=>r.a),other=R.res.filter(r=>!r.a);
 const both=places.length&&other.length;
 $("res").innerHTML=(both?`<div class="grp">Toimipisteet (${places.length})</div>`:"")+((both?places:R.res).slice(0,shown).map(card).join("")||(cards.length?"":`<div class="none">Ei osumia haulle ”${esc(q)}”. Kokeile palvelun nimeä, esimerkiksi ”terveysasema”, tai valitse aihe yläpuolelta.</div>`));
 $("more").hidden=(both?places.length:R.res.length)<=shown;
 $("res2").innerHTML=both?`<div class="grp">Puhelin- ja verkkopalvelut (${other.length})</div><div class="res">${other.slice(0,5).map(card).join("")}</div>`:"";
 const mname=R.here&&R.here.m;
 $("wide").hidden=!(R.hidden>0||WIDE)||!mname;$("wide").textContent=WIDE?`Näytä vain ${mname}`:`Näytä myös lähikunnat (${R.hidden})`;
 const lbl=R.here?(R.here.m&&R.here.m!=R.here.l?R.here.l+", "+R.here.m:R.here.l):"";
 $("meta").textContent=(R.res.length?`${R.res.length} tulosta`:(cards.length?"Vastaus":"0 tulosta"))+(lbl?" · "+lbl:"");
 if(!keepShown){
  const answers=[...$("ans").querySelectorAll("h2")].map(h=>h.textContent).slice(0,5);
  CUR={search_id:uuid(),q:sms?"[tekstiviesti] "+sms:(app?"[tekstiviesti ilman toimipistettä]":q),sms:!!(sms||app),loc:lbl,n:R.res.length,answers,ms,lang:sv?"sv":"fi",origin};
  queueSearch();
 }
}

/* ---------------- tapahtumaloki (audit trail) ---------------- */
const CFG=window.PH_CONFIG||{};
const LOG_ON=!!(CFG.supabaseUrl&&CFG.supabaseAnonKey&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(CFG.supabaseUrl));
function uuid(){return crypto.randomUUID?crypto.randomUUID():"10000000-1000-4000-8000-100000000000".replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));}
let SESSION;try{SESSION=sessionStorage.getItem("ph-s")||uuid();sessionStorage.setItem("ph-s",SESSION);}catch(e){SESSION=uuid();}
const DEVICE=MOBILE?"mobile":"desktop";
let QUEUE=[],lastLogged="",sT,fT;
function clean(q){return String(q).replace(/\d{6}[-+A-Ya-y]\d{3}[0-9A-Ya-y]/g,"[hetu]").replace(/[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi,"[email]").replace(/\d{6,}/g,"#").replace(/\s+/g," ").trim().slice(0,100);}
function push(ev){if(!LOG_ON)return;QUEUE.push({session_id:SESSION,device:DEVICE,...ev});clearTimeout(fT);fT=setTimeout(flush,QUEUE.length>=10?0:4000);}
function queueSearch(){clearTimeout(sT);const C=CUR;if(!C)return;
 sT=setTimeout(()=>{const key=C.q+"|"+C.loc;if(key==lastLogged||C.q.length<2)return;lastLogged=key;C.logged=true;
  push({event:"search",search_id:C.search_id,query:clean(C.q),location:C.loc,result_count:C.n,answers:C.answers,latency_ms:C.ms,lang:C.lang,sms:C.sms});
 },C.origin?0:1800);}
function flush(useBeacon){if(!LOG_ON||!QUEUE.length)return;const batch=QUEUE.splice(0,25);
 const url=CFG.supabaseUrl+"/rest/v1/rpc/log_events",body=JSON.stringify({events:batch});
 try{fetch(url,{method:"POST",keepalive:true,headers:{"Content-Type":"application/json",apikey:CFG.supabaseAnonKey,Authorization:"Bearer "+CFG.supabaseAnonKey},body}).catch(()=>{});}catch(e){}
 if(QUEUE.length)setTimeout(flush,500);}
addEventListener("pagehide",()=>{if(CUR&&!CUR.logged){clearTimeout(sT);const C=CUR;C.logged=true;push({event:"search",search_id:C.search_id,query:clean(C.q),location:C.loc,result_count:C.n,answers:C.answers,latency_ms:C.ms,lang:C.lang,sms:C.sms});}flush();});
document.addEventListener("click",e=>{const a=e.target.closest("[data-ev]");if(!a)return;
 if(CUR&&!CUR.logged){clearTimeout(sT);CUR.origin="click";queueSearch();}
 push({event:a.dataset.ev,search_id:CUR?CUR.search_id:null,unit:String(a.dataset.unit||"").slice(0,200)});});

/* ---------------- tapahtumat ---------------- */
let tm,tl;
$("q").addEventListener("input",()=>{WIDE=false;clearTimeout(tm);tm=setTimeout(()=>run(),60);});
$("f").addEventListener("submit",e=>{e.preventDefault();run(false,"submit");});
locIn.addEventListener("input",()=>{clearTimeout(tl);tl=setTimeout(()=>{try{localStorage.setItem("ph-loc",locIn.value.trim());}catch(e){}setLoc();run();},150);});
$("chips").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;$("q").value=b.textContent;push({event:"chip_click",unit:b.textContent});run(false,"chip");});
$("ans").addEventListener("click",e=>{const b=e.target.closest("button[data-q]");if(!b)return;push({event:"answer_click",search_id:CUR&&CUR.search_id,unit:b.dataset.q});$("q").value=b.dataset.q;run(false,"answer");});
$("more").addEventListener("click",()=>{shown+=10;push({event:"more_click",search_id:CUR&&CUR.search_id});run(true);});
$("wide").addEventListener("click",()=>{WIDE=!WIDE;push({event:"nearby_click",search_id:CUR&&CUR.search_id});run();});

/* ---------------- lataus ---------------- */
const SUB={"nauvo":"Parainen","korppoo":"Parainen","houtskari":"Parainen","inio":"Parainen","alastaro":"Loimaa","mellila":"Loimaa","halikko":"Salo","pernio":"Salo","kiikala":"Salo","suomusjarvi":"Salo","sarkisalo":"Salo","kisko":"Salo","kuusjoki":"Salo","muurla":"Salo","kalanti":"Uusikaupunki","pyhamaa":"Uusikaupunki","lokalahti":"Uusikaupunki","askainen":"Masku","lemu":"Masku","merimasku":"Naantali","rymattyla":"Naantali","velkua":"Naantali","piikkio":"Kaarina","littoinen":"Kaarina","tarvasjoki":"Lieto","vahto":"Rusko","mietoinen":"Mynämäki","ylane":"Pöytyä","dragsfjard":"Kemiönsaari","vastanfjard":"Kemiönsaari","kemio":"Kemiönsaari"};
function muniOf(r){const nm=r.n.split(",").pop().trim();for(const m of MUNI)if(nm.startsWith(m.split(" ")[0]))return m;for(const w of words(nm))if(SUB[w])return SUB[w];for(const w of words(r.a||""))if(SUB[w])return SUB[w];return "";}
Promise.all([fetch("data/units.json").then(r=>r.json()),fetch("data/geo.json").then(r=>r.json()),fetch("data/meta.json").then(r=>r.json()).catch(()=>null)]).then(([u,g,meta])=>{
 GEO=g;setLoc();
 D=u.map(r=>{const m=r.m||muniOf(r);r._ms=(r.ms&&r.ms.length)?r.ms:(m?[m]:[]);r._nw=words(r.n);r._kw=words((r.kw||[]).join(" "));r._dw=words(r.d||"");r._rules=parseHours(r.h);BYNAME[r.n]=r;return r;});
 for(const r of D)for(const w of r._nw.concat(r._kw))VOC.set(w,1);
 for(const s of SYN)for(const w of s)VOC.set(w,1);
 if(meta&&meta.updated){const d=new Date(meta.updated);$("upd").textContent=`Tiedot päivitetty ${d.toLocaleString("fi-FI",{day:"numeric",month:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit"})}.`;}
 const p=new URLSearchParams(location.search).get("q");if(p){$("q").value=p.slice(0,200);}
 run();
}).catch(()=>{$("meta").textContent="Palvelutietojen lataus epäonnistui. Lataa sivu uudelleen.";});
})();
