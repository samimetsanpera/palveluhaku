/* Palveluhaku – selainsovellus. Haku tehdään kokonaan selaimessa; palvelimelle
   lähtee vain nimetön tapahtumaloki (log_events), jos se on otettu käyttöön. */
"use strict";
(() => {
const I18N=window.PH_I18N;
const REG=window.PARHA_REGION||{id:"vs"},VS=REG.id=="vs",RI=REG.i18n||{};
const LANGS=Object.keys(I18N).filter(k=>!REG.langs||REG.langs.includes(k));
let LANG=(()=>{try{const s=localStorage.getItem("ph-lang");if(I18N[s]&&LANGS.includes(s))return s;}catch(e){}const b=(navigator.language||"").slice(0,2);return b=="sv"&&LANGS.includes("sv")?"sv":"fi";})();
const T=(k,...a)=>{const v=(RI[LANG]||{})[k]??I18N[LANG][k]??I18N.fi[k];return typeof v=="function"?v(...a):v;};
let MUNI=["Aura","Kaarina","Kemiönsaari","Koski Tl","Kustavi","Laitila","Lieto","Loimaa","Marttila","Masku","Mynämäki","Naantali","Nousiainen","Oripää","Paimio","Parainen","Pyhäranta","Pöytyä","Raisio","Rusko","Salo","Sauvo","Somero","Taivassalo","Turku","Uusikaupunki","Vehmaa"];
let MSTEM={"Turku":["turku","turun","turus","turkuun","abo"],"Salo":["salo"],"Raisio":["raisio","reso"],"Kaarina":["kaarina","kaarinas","kaarinan"],"Lieto":["lieto","liedo","lietoo","lundo"],"Naantali":["naantal","nadendal"],"Uusikaupunki":["uusikaup","uudenkaup","uudessakaup","uuteenkaup","nystad"],"Loimaa":["loimaa","loimaal"],"Parainen":["parainen","paraisi","paraist","pargas"],"Paimio":["paimio","paimios","pemar"],"Somero":["somero"],"Laitila":["laitila","letala"],"Mynämäki":["mynamaki","mynamaess","mynamaen","virmo"],"Masku":["masku","maskus","maskun","masko"],"Kemiönsaari":["kemionsaar","kimitoon","kimito"],"Koski Tl":["koski","koskel","kosken"],"Kustavi":["kustavi","gustavs"],"Marttila":["marttila"],"Nousiainen":["nousiai","nousiais","nousis"],"Oripää":["oripaa"],"Pyhäranta":["pyharan"],"Pöytyä":["poytya","poytyal","poytis"],"Rusko":["rusko","ruskol","ruskon"],"Sauvo":["sauvo","sagu"],"Taivassalo":["taivassalo","tovsala"],"Vehmaa":["vehmaa","vehmaal","vemo"],"Aura":["aura","auras","auran"]};
if(!VS){MUNI=REG.muni||[];MSTEM=REG.mstem||{};}
const SYN=[["paloasema","palokunta","pelastusasema","pelastuslaitos","brandstation","fire"],
 ["rontgen","rtg","kuvantaminen","radiologia","xray","x-ray","rontgenkuvaus","kuvaus","kuvantamis"],
 ["terveysasema","terveyskeskus","terkkari","laakari","sote-keskus","terveysasemat","halsostation","halsocentral","lakare","resepti","reseptin","recept","doctor","gp","prescription"],
 ["hammashoitola","hammaslaakari","hammas","hampaat","hammashoito","suunterveydenhuolto","hammaslaakarin","tandlakare","tandvard","tandklinik","dentist","dental","teeth","paikkaus","paikka","hampaanpaikka","paikka irronnut","hampaanpaikkaus","reika","reikia","karies","hammassarky","hammaskipu","juurihoito","hammaskivi","viisaudenhammas","hammasproteesi","hammastarkastus","suuhygienisti","oikomishoito","hammasrauta","hampaanpoisto","plombi","fyllning","filling","toothache"],
 ["laboratorio","labra","naytteenotto","verikoe","verikokeet","verikokeeseen","laboratorium","blodprov","provtagning","laboratory","lab","blood"],
 ["neuvola","aitiysneuvola","lastenneuvola","raskaus","raskaana","vauva","radgivning","modraradgivning","barnradgivning","radgivningen","maternity","prenatal"],
 ["perheneuvola","familjeradgivning","familjeradgivningen"],
 ["parisuhde","parisuhdeneuvonta","parisuhdeterapia","pariterapia","parisuhdeongelma","parisuhdeongelmat"],
 ["potilasasiavastaava","potilasasiamies","sosiaaliasiavastaava","valitus","muistutus","patientombud"],
 ["mielenterveys","masennus","ahdistus","psykiatria","psykiatri","psykka","mielenterveyspalvelut","terapia","mentalvard","psykisk","mental","depression","anxiety"],
 ["seksitauti","seksitaudit","sukupuolitauti","sukupuolitaudit","klamydia","tippuri","kuppa","kondylooma","sti","std","konssjukdom"],
 ["paihde","paihteet","alkoholi","huumeet","paihdepalvelut","missbruk","viina","viinaa","juominen","humala"],
 ["kotihoito","kotipalvelu","vanhus","ikaihmiset","ikaantyneet","omaishoito","hemvard"],
 ["paivystys","ensiapu","ensiapuun","ensiavun","ensiapua"],
 ["sosiaalipaivystys","kriisipaivystyspuhelin","kriisipaivystys","kriisi","socialjour","crisis"],
 ["rokotus","rokote","influenssa","korona","rokotukset","influenssarokotus","koronarokotus","rokotuksen","vaccination","vaccin"],
 ["fysioterapia","fysio","fysioterapeutti","kuntoutus","fysioterapi","physiotherapy","physio"],
 ["ehkaisyneuvola","ehkaisy","ehkaisyneuvonta","perhesuunnittelu","preventivmedel","kierukka","kierukan","ehkaisykapseli","ehkaisypilleri","jalkiehkaisy"],
 ["toimeentulotuki","toimeentulo","utkomststod"],
 ["kouluterveydenhoitaja","kouluterveydenhuolto","opiskeluhuolto","koulu","skolhalsovard"],
 ["lastensuojelu","barnskydd","lastensuojeluilmoitus"],
 ["puheterapia","puheterapeutti","talterapi"],
 ["toimintaterapia","toimintaterapeutti"],
 ["apuvaline","apuvalineet","apuvalinepalvelut","rollaattori","pyoratuoli","hjalpmedel"],
 ["diabetes","diabeteshoitaja","sokeritauti"],
 ["muisti","muistihoitaja","muistisairaus","muistipoliklinikka","dementia"],
 ["ravitsemusterapia","ravitsemusterapeutti","ravitsemus"],
 ["vammaispalvelut","vammaispalvelu","vammainen","handikappservice"],
 ["synnytys","synnyttaminen","synnytysosasto","naistenklinikka","forlossning"],
 ["jalkaterapia","jalkaterapeutti","jalkahoito"],
 ["hoitotarvikkeet","hoitotarvikejakelu","vardtillbehor"],
 ["sosiaalityo","sosiaalityontekija","sosiaalihuolto","aikuissosiaalityo","socialarbete"],
 ["kuljetuspalvelu","kuljetuspalvelut","taksi","fardtjanst"],
 ["adhd","neuropsykiatria","neuropsykiatrinen","neuropsykiatri","neuropsyk"],
 ["neurologia","neurologian","neurologi","neurologinen","neuropoli","neurology"],
 ["nefrologia","nefrologi","nefro","munuainen","munuais","munuaistauti","munuaistaudit","dialyysi","njure"],
 ["korvataudit","knk","korvalaakari","korvanenakurkku","korva-nena-kurkku","korvatautien","kurkkutaudit"],
 ["psykologi","psykologin","psykolog"]
];
const SVW=/(^|\b)(tandlakare|tandvard|halsostation|halsocentral|lakare|radgivning|blodprov|provtagning|laboratorium|jour|akut|avboka|omboka|avbest|recept|mentalvard|hemvard|vaccination|familjeradgivning|patientombud|socialjour|pargas|abo|nadendal|reso|nystad|kimito|sagu|pemar|lundo|virmo|letala|gustavs|tovsala|vemo|poytis|nousis)\b/;
const STOP=new Set(["poisto","laitto","asennus","asentaminen","mihin","minne","mihinka","kenelle","kehen","keneen","mita","ottaa","otan","otetaan","yhteytta","yhteys","jos","minulla","mulla","mulle","minulle","soitan","soittaa","saan","saisin","loydan","loytyy","pitaisi","pitais","pitas","tarvitsen","tarvitsee","tarvii","onko","olla","ole","ei","se","sita","siihen","tama","nyt","kanssa","varten","joka","jossa","kuinka","osaa","auttaa","asia","asiassa","asiasta","ongelma","vaivaa","vaivaan","joku","jotain","ja","tai","on","en","mina","mun","minun","miten","mista","missa","mika","kuka","haluan","pitaa","voi","voin","voiko","kun","the","aika","ajan","aikaa","varaa","varata","varaus","ajanvaraus","numero","puhelin","puhelinnumero","soita","yhteystiedot","kiire","kiireellinen","kiireesti","hata","apua","jag","vill","min","tid","i","pa","och","till","a","an","the","to","my","want","for","appointment","need","centre","center","renew","uusiminen","uusia","uusinta","uusi","fornya"]);
const fold=s=>String(s).toLowerCase().replace(/[åä]/g,"a").replace(/ö/g,"o").replace(/[^a-z0-9\- ]/g," ");
const words=s=>fold(s).split(/[\s\-]+/).filter(Boolean).map(w=>w.length>6?w.replace(/(nen|sen)$/,"s"):w);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const SRC="https://www.varha.fi/fi/asiointikanavat/",TYKS="https://www.tyks.fi";
const RTG="https://www.tyks.fi/hoidot-ja-tutkimukset/rontgenin-ajanvaraus";
const PAIV="https://www.tyks.fi/hoidot-ja-tutkimukset/aikuisten-paivystys";
const LAB="https://www.tyks.fi/potilaille-ja-laheisille/hoidot-ja-tutkimukset/laboratorio-ja-naytteenoton-ajanvaraus";
const LABN="https://www.tyks.fi/hoidot-ja-tutkimukset/laboratorion-ajanvaraus-ja-neuvonta";
const RESEPTI="https://www.varha.fi/fi/palveluhakemisto/reseptipyynnot-ja-reseptin-uusinnat";
const isSms=l=>/tekstiviesti/i.test(l||"");
const href=(n,sms)=>(sms?"sms:":"tel:")+n.replace(/[^\d+]/g,"").replace(/^0/,"+358");
const $=id=>document.getElementById(id);
const MOBILE=matchMedia("(pointer:coarse)").matches;

/* iso numero vastauskorttiin: selite, numero ja Soita-nappi */
const big=(lab,n,unit)=>{const s=isSms(lab);return `<a href="${esc(href(n,s))}" data-ev="${s?"sms_click":"call_click"}" data-unit="${esc(unit||lab)}"><span class="t"><span>${esc(lab)}</span><b>${esc(n)}</b></span><span class="go">${s?T("sms"):T("call")}</span></a>`;};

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
 if(ex&&ex[3]=="C")return {o:false,t:T("closedToday",ex[2]&&ex[2].length<40&&LANG=="fi"?ex[2].toLowerCase():"")};
 if(!r._rules.length)return null;
 const forDay=(d,dt)=>{const e=excFor(r,dt);if(e&&e[3]=="C")return [];if(e&&/\d/.test(e[3]))return ranges(e[3]);return r._rules.filter(x=>x.days.includes(d)).flatMap(x=>x.r);};
 const dow=now.getDay(),tr=forDay(dow,today);
 for(const [a,b] of tr)if(mins>=a&&mins<b)return {o:true,t:b>=1440?T("open24"):T("openNow",fmtT(b))};
 const later=tr.filter(([a])=>a>mins).sort((x,y)=>x[0]-y[0]);
 if(later.length)return {o:false,t:T("opensToday",fmtT(later[0][0]))};
 for(let k=1;k<=7;k++){const d=(dow+k)%7,dt=new Date(today.getTime()+k*864e5);const t=forDay(d,dt).sort((x,y)=>x[0]-y[0]);if(t.length)return {o:false,t:k==1?T("opensTomorrow",fmtT(t[0][0])):T("opensDay",T("days")[d]+" "+dt.getDate()+"."+(dt.getMonth()+1)+".",fmtT(t[0][0]))};}
 return {o:false,t:T("closedNow")};}
function upcoming(r){const today=dayStart(new Date()),lim=new Date(today.getTime()+45*864e5);const out=[];const f=d=>d.getDate()+"."+(d.getMonth()+1)+".";
 for(const x of r.x||[]){const a=pd(x[0]),b=x[1]?pd(x[1]):a;if(!a||!b||b<today||a>lim)continue;
  const lab=LANG=="fi"&&x[2]&&x[2].length<=40?" "+x[2]:"";
  out.push({a,t:`${f(a)}${b>a?"–"+f(b):""}${lab}: ${x[3]=="C"?T("closedW"):x[3]}`});}
 return out.sort((p,q)=>p.a-q.a).map(o=>o.t);}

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
let GPSLOC=null;
function nearestPc(lat,lon){let best=null,bd=1e9;for(const [pc,v] of Object.entries(GEO.pc)){const d=km([lat,lon],v);if(d<bd){bd=d;best=pc;}}return bd<60?best:null;}
$("gps").addEventListener("click",()=>{const b=$("gps");
 if(!navigator.geolocation){$("where").textContent=T("gpsNo");return;}
 b.setAttribute("aria-busy","true");$("where").textContent=T("gpsWait");
 navigator.geolocation.getCurrentPosition(p=>{b.removeAttribute("aria-busy");
  const lat=p.coords.latitude,lon=p.coords.longitude,pc=GEO&&nearestPc(lat,lon);
  if(!pc){$("where").textContent=T("gpsFar");return;}
  locIn.value=pc;try{localStorage.setItem("ph-loc",pc);}catch(e){}
  GPSLOC={pc,g:[lat,lon]};setLoc();push({event:"nearby_click",unit:"gps"});run();
 },err=>{b.removeAttribute("aria-busy");$("where").textContent=err.code==1?T("gpsDenied"):T("gpsFail");},{enableHighAccuracy:false,timeout:10000,maximumAge:300000});});
function setLoc(){const v=locIn.value.trim();LOC=v?place(v):null;if(LOC&&GPSLOC&&v==GPSLOC.pc){LOC={...LOC,g:GPSLOC.g,l:T("gpsHere")+" · "+LOC.l};}$("where").textContent=v?(LOC?T("nearFirst",LOC.l+(LOC.m&&LOC.m!=LOC.l?", "+LOC.m:"")):T("locUnknown",v)):"";}

/* ---------------- haku ---------------- */
function renderChips(){$("chips").innerHTML=T("chips").map(([l,q])=>`<button type="button" data-chip="${esc(q)}">${esc(l)}</button>`).join("");}
renderChips();
const cp=(a,b)=>{let i=0;while(i<a.length&&i<b.length&&a[i]==b[i])i++;return i;};
function wm(q,w){
 if(q==w)return 1;
 if(q.length<=6&&q.startsWith("korva")&&w.startsWith("korvau"))return 0;
 const c=cp(q,w),mn=Math.min(q.length,w.length);
 if(mn<=4)return (c==q.length&&q.length>=3&&w.length<=q.length+4)?.85:0;
 if(w.length<q.length){if(c==w.length&&c>=5&&w.length>=q.length-4)return .85;}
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
function recCard(r){if(!r)return "";const st=status(r);const up=upcoming(r);return `<div class="big">${(r.ph||[]).slice(0,2).map(p=>big(pLabel(r,p)||uName(r),p.n,r.n)).join("")}</div>${st?`<p><b>${esc(st.t)}</b></p>`:""}${up.length?`<div class="exc" role="note"><b>${T("exc")}</b><ul>${up.slice(0,5).map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:""}`;}
const bk=(u,t)=>`<a class="bk" href="${esc(u)}" target="_blank" rel="noopener" data-ev="source_click" data-unit="${esc(t)}">${esc(t)} ↗</a>`;
const VIHTA="https://tyks.vihta.com/tykslab/#/home",DENTEM="https://www.varha.fi/fi/palveluhakemisto/suun-terveydenhuollon-paivystys-kiirehoito-virka-aikana";
const URGU=[["Turku","Päivystys Turku, Tyks T-sairaala"],["Salo","Salon päivystys, Tyks Salon sairaala"],["Loimaa","Loimaan päivystys, Tyks Loimaan sairaala"],["Uusikaupunki","Uudenkaupungin päivystys, Tyks Vakka-Suomen sairaala"]];
function urgNow(){const o=URGU.map(([m,n])=>{const r=BYNAME[n],st=r&&status(r);return st&&st.o?`${esc(m)} (${esc(st.t.replace(/^[^,]*,\s*/,""))})`:null;}).filter(Boolean);return o.length?`<p><b>${T("nowOpen")}</b> ${o.join(" · ")}</p>`:"";}
function dentEm(){return `<div class="em"><p><b>${T("dentEmT")}</b> ${T("dentEmH")}</p><div class="big">${big(T("dentEmL"),"02 313 1564")}</div></div>`;}
function dentBox(){const r=rec("Suun terveydenhuollon ajanvaraus"),st=r&&status(r),closed=st&&!st.o;return closed?dentEm()+recCard(r):recCard(r)+dentEm();}
const src=(u,t)=>`<a href="${esc(u)}" data-ev="source_click" data-unit="${esc(t)}">${esc(t)}</a>`;

const SYMPTOM=/(^|\b)(borrelioo|borreli|punkki|puutiai|perapukam|hemorroid|sydan|sydam|rytmihair|tykytt|tykytys|huimau|verenpain|kuume|ysk|flunss|nuha|kurkkukip|korvakip|korvatuleh|vatsatau|ripul|oksen|virtsatie|pissav|selkakip|paansar|ihottum|haava|nyrjah|murtum|allergi|oire|sairastu|kipea|feber|hosta|forkyl|ont i|fever|cough|symptom)/;
const SEVERE=/(^|\b)(rintakip|hengenahdist|hengitysvaike|tajuton|tajunn|halvaus|aivoinfarkt|sydankohtau|verenvuot|myrkyty|itsetuho|brostsmart|andnod|chest pain|unconscious)/;
function intents(qf,here,exp){
 if(!VS)return intentsRegion(qf,here,exp);
 const has=re=>re.test(qf)||exp.some(x=>re.test(x));
 const cards=[];
 const cancel=has(/(^|\b)(peru|peruu|peruut|peruminen|perua|siirr|siirta|muuta|muutta|en paase|sairas|kipea|avbok|omboka|avbest|cancel|reschedul|change)/);
 const rtg=has(/(^|\b)(rontg|rtg|kuvant|radiolog|xray|x-ray|ad2|tc2|te4|magneet|ultraa|mri)/)||has(/\brontk/);
 const urg=has(/(^|\b)(paivyst|ensiapu|ensiavu|tapaturm|forsta hjalp|first aid|kiire|hata|akuutti|116117|sattui|onnettomuus|yolla|jour|akut|emergency|urgent)/)&&!has(/sosiaalipaiv|kriisi|hammaslaakaripaiv|socialjour/);
 const lab=has(/(^|\b)(labra|laborator|naytteenot|verikoe|verikok|blodprov|provtag|lab|blood)/);
 const dent=has(/(^|\b)(hammas|hampa|suun|tand|dentist|dental)/);
 const ts=has(/(^|\b)(terveysasem|terveyskesk|terkkari|laakari|halsostation|halsocentral|lakare|doctor)/);
 const nv=has(/(^|\b)(neuvola|aitiysneuvola|lastenneuvola|radgivning|maternity)/)&&!has(/perheneuvola|ehkaisy|ikaneuvola|familjeradgivning/);
 const res=/(^|\b)(resepti|reseptin|recept|prescription)/.test(qf);
 const sos=has(/(^|\b)(sosiaalipaiv|kriisipaiv|kriisi|socialjour|crisis)/);
 const mu=here&&here.m?here.m:"";
 const near=here?T("nearSuffix"):"";
 const S=(u,t)=>`<small>${T("source")}: ${src(u,t)}</small>`;
 if(urg)cards.push(`<div class="ans red"><h2>${T("urgT")}</h2><p>${T("urgP")}</p><div class="big">${big(T("l112"),"112")}${big(T("l116"),"116117")}${big(T("l16"),"02 313 1420")}</div>${urgNow()}<p>${T("urgWhere")}</p><p>${T("urgSms")}</p>${S(PAIV,"tyks.fi, Aikuisten päivystys")}</div>`);
 const sym=has(SYMPTOM)&&!/poliklinik|(^|\b)poli\b/.test(qf),sev=has(SEVERE);
 if(sym||sev)cards.push(`<div class="ans${sev?" red":""}"><h2>${T(sev?"sevT":"symT")}</h2><p>${T(sev?"sevP":"symP")}</p><div class="big">${sev?big(T("l112"),"112"):""}${big(T("l116"),"116117")}</div><small>${src("https://www.omaolo.fi",T("symOmaolo"))}</small></div>`);
 const pol=has(/(^|\b)(poliisi|polis|police)/);
 if(has(/(^|\b)(palokun|pelastus|tulipalo|paloasema|palotarkast|brandkar|raddning|fire)/)&&!has(/(^|\b)(sosiaali|kriisi)/))cards.push(`<div class="ans"><h2>${T("resqT")}</h2><p>${T("resqP")}</p><div class="big">${big(T("l112"),"112")}</div><small>${src("https://www.varha.fi/fi/palvelut/pelastuspalvelut",T("resqL1"))} · ${src("https://www.varha.fi/fi/palvelut/pelastuspalvelut/varsinais-suomen-pelastuslaitoksen-yhteystiedot",T("resqL2"))}</small></div>`);
 if(pol)cards.push(`<div class="ans"><h2>${T("polT")}</h2><p>${T("polP")}</p><div class="big">${big(T("l112"),"112")}</div><small>${src("https://poliisi.fi","poliisi.fi")}</small></div>`);
 const mh=has(/(^|\b)(mielenterv|masennu|masentu|ahdistu|paniikki|psyki|paihde|paihtei|alkoholi|viina|huume|riippuvuu|uupumu|burnout|psykisk|missbruk|depression|anxiety|mental)/)&&!has(/(^|\b)(lasten|nuorten|koulu|opiskelu|perheneuvol)/);
 if(mh&&!cancel)cards.push(`<div class="ans"><h2>${T("mhT")}</h2><p>${T("mhP")}</p><div class="big">${big(T("mhL"),"02 313 4242")}</div><p>${T("mhH")}</p><p>${T("mhCrisis")}</p><small>${T("mhSrc")}</small></div>`);
 if(sos){const r=rec("Varsinais-Suomen sosiaali- ja kriisipäivystyspuhelin");if(r)cards.push(`<div class="ans red"><h2>${T("sosT")}</h2><p>${T("sosP")}</p>${recCard(r)}${S(SRC+r.u,"varha.fi, "+r.n)}</div>`);}
 if(rtg&&cancel)cards.push(`<div class="ans"><h2>${T("rtgCT")}</h2><p>${T("rtgCP")}</p><div class="big">${big(T("rtgCL"),"02 313 3633")}</div><p>${T("rtgCH")}</p><p>${T("rtgFee")}</p>${S(RTG,"tyks.fi, Röntgenin ajanvaraus")}</div>`);
 else if(rtg)cards.push(`<div class="ans"><h2>${T("rtgT")}</h2><p>${T("rtgP")}</p><div class="big">${big(T("rtgL"),"02 313 3633")}</div><p>${T("rtgH")}</p>${S(RTG,"tyks.fi, Röntgenin ajanvaraus")}</div>`);
 const btns=list=>`<div class="pick">${list.map(([l,q])=>`<button type="button" data-q="${esc(q)}">${esc(l)}</button>`).join("")}</div>`;
 if(cancel&&!rtg&&lab)cards.push(`<div class="ans"><h2>${T("labCT")}</h2><p>${T("labCP")}</p><div class="big">${big(T("labL"),"02 313 6321")}</div><p>${bk(VIHTA,T("labOnline"))}</p><p>${T("labCH")}</p>${S(LABN,"tyks.fi, Laboratorion ajanvaraus ja neuvonta")}</div>`);
 else if(cancel&&!rtg&&dent)cards.push(`<div class="ans"><h2>${T("dentCT")}</h2><p>${T("dentCP")}</p>${recCard(rec("Suun terveydenhuollon ajanvaraus"))}${S(SRC+"suun-terveydenhuollon-ajanvaraus","varha.fi, Suun terveydenhuollon ajanvaraus")}</div>`);
 else if(cancel&&!rtg){const rest=qf.replace(/\b(peru\w*|siirr\w*|siirta\w*|muuta\w*|aika|ajan|aikaa|tai|en|paase|sairas|kipea|avbok\w*|omboka|tid|min|cancel\w*|reschedul\w*|change|an|my|appointment)\b/g,"").trim();
  cards.push(rest?`<div class="ans"><h2>${T("canT")}</h2><p>${T("canP",near)}</p>${here?"":`<small>${T("addLoc")}</small>`}</div>`
  :(()=>{const dr=rec("Suun terveydenhuollon ajanvaraus"),dn=dr&&dr.ph&&dr.ph[0];const lb=k=>(T("svc").find(x=>x[1]==k)||[k])[0];
   return `<div class="ans"><h2>${T("canT")}</h2><p><b>${T("canQuick")}</b></p><div class="big">${dn?big(lb("peru hammaslääkäri"),dn.n,dr.n):""}${big(lb("peru laboratorio"),"02 313 6321")}${big(lb("peru röntgen"),"02 313 3633")}</div>${here?"":`<p>${T("canTs")}</p>`}<p>${T("canOther")}</p>${btns(T("svc").filter(x=>!/röntgen|laboratorio|hammas/.test(x[1])))}<small>${T("canApp")}</small></div>`;})());}
 if(lab&&!cancel)cards.push(`<div class="ans"><h2>${T("labT")}</h2><p>${T("labP",near)}</p><div class="big">${big(T("labL"),"02 313 6321")}</div><p>${bk(VIHTA,T("labOnline"))}</p><small>${T("source")}: ${src(LAB,"tyks.fi, Laboratorio ja näytteenoton ajanvaraus")}</small></div>`);
 if(dent&&!cancel)cards.push(`<div class="ans"><h2>${T("dentT")}</h2><p>${T("dentP")}</p>${dentBox()}<small>${T("source")}: ${src(SRC+"suun-terveydenhuollon-ajanvaraus","varha.fi, Suun terveydenhuollon ajanvaraus")} · ${src(DENTEM,"varha.fi, Suun terveydenhuollon päivystys")}</small></div>`);
 if(res&&!cancel)cards.push(`<div class="ans"><h2>${T("resT")}</h2><p>${T("resP")}</p><p>${T("resP2")}</p><small>${T("source")}: ${src(RESEPTI,"varha.fi, Reseptipyynnöt ja reseptin uusinnat")}. ${T("resBelow")}</small></div>`);
 else if(ts&&!cancel&&!urg){const tku=mu=="Turku"?rec("Terveysasemien hoidon tarpeen arviointi ja neuvonta, Turku"):null;
  cards.push(`<div class="ans"><h2>${T("tsT")}</h2><p>${T("tsP",near)}</p>${tku?recCard(tku):""}${here?"":`<small>${T("tsLoc")}</small>`}</div>`);}
 if(nv&&!cancel){const tku=mu=="Turku"?rec("Äitiys- ja lastenneuvolan puhelin- ja digipalvelut, Turku"):null;
  cards.push(`<div class="ans"><h2>${T("nvT")}</h2><p>${T("nvP",near)}</p>${tku?recCard(tku):""}</div>`);}
 return cards;}

/* muut alueet: vastauskortit alueen asetuksista (site/<alue>/region.js) */
function intentsRegion(qf,here,exp){
 const has=re=>re.test(qf)||exp.some(x=>re.test(x));
 const cards=[];const near=here?T("nearSuffix"):"";const mu=here&&here.m?here.m:"";
 const S=()=>`<small>${T("source")}: ${src(REG.src[0],REG.src[1])}</small>`;
 const unit=n=>n&&rec(n);
 const cancel=has(/(^|\b)(peru|peruu|peruut|peruminen|perua|siirr|siirta|muuta|muutta|en paase|avbok|omboka|cancel|reschedul|change)/);
 const rtg=has(/(^|\b)(rontg|rtg|kuvant|radiolog|xray|x-ray|magneet|ultraa|mri)/);
 const urg=has(/(^|\b)(paivyst|ensiapu|ensiavu|tapaturm|forsta hjalp|first aid|kiire|hata|akuutti|116117|acuta|sattui|onnettomuus|yolla|emergency|urgent)/)&&!has(/sosiaalipaiv|kriisi|hammaslaakaripaiv|hammaspaiv/);
 const lab=has(/(^|\b)(labra|laborator|naytteenot|verikoe|verikok|fimlab|lab|blood)/);
 const dent=has(/(^|\b)(hammas|hampa|suun|dentist|dental)/);
 const ts=has(/(^|\b)(terveysasem|terveyskesk|terkkari|laakari|sote-asem|soteasem|doctor)/);
 const nv=has(/(^|\b)(neuvola|aitiysneuvola|lastenneuvola|maternity)/)&&!has(/perheneuvola|ehkaisy/);
 const res=/(^|\b)(resepti|reseptin|prescription)/.test(qf);
 const sos=has(/(^|\b)(sosiaalipaiv|kriisipaiv|kriisi|crisis)/);
 const mh=has(/(^|\b)(mielenterv|masennu|masentu|ahdistu|paniikki|psyki|paihde|paihtei|alkoholi|viina|huume|riippuvuu|mental|depression|anxiety)/);
 if(urg)cards.push(`<div class="ans red"><h2>${T("urgT")}</h2><p>${T("urgP")}</p><div class="big">${REG.urg.phones.map(([l,n])=>big(T(l),n)).join("")}</div><p>${T("urgWhere")}</p>${S()}</div>`);
 const sym=has(SYMPTOM)&&!/poliklinik|(^|\b)poli\b/.test(qf),sev=has(SEVERE);
 if(sym||sev)cards.push(`<div class="ans${sev?" red":""}"><h2>${T(sev?"sevT":"symT")}</h2><p>${T(sev?"sevP":"symP")}</p><div class="big">${sev?big(T("l112"),"112"):""}${big(T("l116"),"116117")}</div><small>${src("https://www.omaolo.fi",T("symOmaolo"))}</small></div>`);
 if(has(/(^|\b)(palokun|pelastus|tulipalo|paloasema|palotarkast|fire)/)&&!has(/(^|\b)(sosiaali|kriisi)/))cards.push(`<div class="ans"><h2>${T("resqT")}</h2><p>${T("resqP")}</p><div class="big">${big(T("l112"),"112")}</div>${S()}</div>`);
 if(has(/(^|\b)(poliisi|polis|police)/))cards.push(`<div class="ans"><h2>${T("polT")}</h2><p>${T("polP")}</p><div class="big">${big(T("l112"),"112")}</div><small>${src("https://poliisi.fi","poliisi.fi")}</small></div>`);
 const so=unit(REG.sos);
 if(sos&&so)cards.push(`<div class="ans red"><h2>${T("sosT")}</h2><p>${T("sosP")}</p>${recCard(so)}${S()}</div>`);
 else if(mh&&!cancel)cards.push(`<div class="ans"><h2>${T("mhT")}</h2><p>${T("mhP")}</p>${so?recCard(so):""}${S()}</div>`);
 const labCard=()=>`<div class="big">${big(T("labL"),REG.lab.phone,"Fimlab")}</div><small>${T("source")}: ${src(REG.lab.url,REG.lab.label)}</small>`;
 const dentUnit=mu?D.find(r=>REG.dentRe.test(r.n)&&!/kuulovamm|puhevamm/i.test(r.n)&&r.ph&&r.ph.length&&r._ms.includes(mu)):null;
 const dentCard=()=>dentUnit?recCard(dentUnit):`<p><small>${T("dentLoc")}</small></p>`;
 const ru=unit(REG.rtg);
 if(cancel){
  if(lab)cards.push(`<div class="ans"><h2>${T("labCT")}</h2><p>${T("labCP")}</p>${labCard()}</div>`);
  else if(dent)cards.push(`<div class="ans"><h2>${T("dentT")}</h2><p>${T("dentP")}</p>${dentCard()}${S()}</div>`);
  else if(rtg&&ru)cards.push(`<div class="ans"><h2>${T("rtgT")}</h2><p>${T("rtgP")}</p>${recCard(ru)}${S()}</div>`);
  else{const rest=qf.replace(/\b(peru\w*|siirr\w*|siirta\w*|muuta\w*|aika|ajan|aikaa|tai|en|paase|cancel\w*|reschedul\w*|change|an|my|appointment)\b/g,"").trim();
   const btns=list=>`<div class="pick">${list.map(([l,q])=>`<button type="button" data-q="${esc(q)}">${esc(l)}</button>`).join("")}</div>`;
   const dn=dentUnit&&dentUnit.ph&&dentUnit.ph[0];
   cards.push(rest?`<div class="ans"><h2>${T("canT")}</h2><p>${T("canP",near)}</p><div class="big">${big(T("advL"),REG.advice)}</div>${here?"":`<small>${T("addLoc")}</small>`}</div>`
   :`<div class="ans"><h2>${T("canT")}</h2><p><b>${T("canQuick")}</b></p><div class="big">${dn?big(T("dentT")+", "+mu,dn.n,dentUnit.n):""}${big(T("labL"),REG.lab.phone,"Fimlab")}${ru&&ru.ph&&ru.ph[0]?big(T("rtgT"),ru.ph[0].n,ru.n):""}${big(T("advL"),REG.advice)}</div>${dn?"":`<p>${T("dentLoc")}</p>`}<p>${T("canOther")}</p>${btns(T("svc").filter(x=>!/röntgen|laboratorio/.test(x[1])))}<p><small>${T("canApp")}</small></p></div>`);}
 }else{
  if(lab)cards.push(`<div class="ans"><h2>${T("labT")}</h2><p>${T("labP",near)}</p>${labCard()}</div>`);
  if(dent)cards.push(`<div class="ans"><h2>${T("dentT")}</h2><p>${T("dentP")}</p>${dentCard()}${S()}</div>`);
  if(rtg&&ru)cards.push(`<div class="ans"><h2>${T("rtgT")}</h2><p>${T("rtgP")}</p>${recCard(ru)}${S()}</div>`);
  if(res)cards.push(`<div class="ans"><h2>${T("resT")}</h2><p>${T("resP")}</p></div>`);
  else if(ts&&!urg)cards.push(`<div class="ans"><h2>${T("tsT")}</h2><p>${T("tsP",near)}</p>${here?"":`<small>${T("tsLoc")}</small>`}</div>`);
  if(nv)cards.push(`<div class="ans"><h2>${T("nvT")}</h2><p>${T("nvP",near)}</p></div>`);
 }
 return cards;}

function search(q){
 const qf=fold(q);
 let here=LOC;
 const keep=[];
 for(const t of words(q)){let hit=null;for(const [m,st] of Object.entries(MSTEM)){if(st.some(s=>t==s||(t.startsWith(s)&&t.length<=s.length+5))){hit=m;break;}}
  if(!hit&&(/^\d{5}$/.test(t)||GEO.pl[t])){const p=place(t);if(p){here=p;continue;}}
  if(hit){const p=place(hit);here=p&&p.g?{g:p.g,l:hit,m:hit}:{l:hit,m:hit};continue;}
  if(STOP.has(t)||t.length<2)continue;
  if(/^(peru|peruu|peruut|perumi|perua|siirr|siirta|muuta|muutta|paase|sairas|kipea|avbok|omboka|avbest|cancel|reschedul|change)/.test(t))continue;
  keep.push(t);}
 let ex=keep.map(expand);
 if(ex.length>1&&!SYMPTOM.test(qf)&&!SEVERE.test(qf)){const hits=g=>D.some(r=>g.some(([v])=>r._nw.some(w=>wm(v,w))||r._sw.some(w=>LANG=="sv"?wm(v,w):v==w)||r._kw.some(w=>wm(v,w))||r._dw.some(w=>wm(v,w))));
  const ok=ex.filter(hits);if(ok.length&&ok.length<ex.length)ex=ok;}
 let res=[],hidden=0,noneIn="";
 if(ex.length){
  for(const r of D){
   let tot=0,ok=true;
   for(const g of ex){
    let best=0;
    for(const [v,k] of g){
     for(const w of r._nw){const s=wm(v,w)*k*10;if(s>best)best=s;}
     for(const w of r._sw){const s=(LANG=="sv"?wm(v,w):(v==w?1:0))*k*10;if(s>best)best=s;}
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
  {const seen=new Set();res=res.filter(x=>{const r=x[1]||x.r||x;const k=(r.n||"")+"|"+((r.ph&&r.ph[0]&&r.ph[0].n)||r.a||"");if(seen.has(k))return false;seen.add(k);return true;});}
  const inside=res.filter(x=>!x[1]._out);hidden=res.length-inside.length;if(inside.length)res=inside;else{hidden=0;if(here&&here.m&&res.length)noneIn=here.m;}
 }
 return {res:res.map(x=>x[1]),cards:intents(qf,here,ex.flat().map(x=>x[0])),here,hidden,noneIn};}

function phoneRows(r){
 return (r.ph||[]).map(p=>{const s=isSms(p.l);const h=esc(href(p.n,s));const ev=s?"sms_click":"call_click";
  return `<div class="pr"><div class="lb">${esc(pLabel(r,p)||T("phone"))}</div><div class="act"><a class="nb" href="${h}" data-ev="${ev}" data-unit="${esc(r.n)}">${esc(p.n)}</a><a class="go${s?" sms":""}" href="${h}" data-ev="${ev}" data-unit="${esc(r.n)}">${s?T("sms"):T("call")}</a></div></div>`;}).join("");}
const SV=r=>LANG=="sv"&&r.sv?r.sv:null;
const uName=r=>(SV(r)&&SV(r).n)||r.n;
const uDesc=r=>(SV(r)&&SV(r).d)||r.d;
const pLabel=(r,p)=>(SV(r)&&SV(r).pl&&SV(r).pl[p.n])||p.l;
const DAYW={sv:{maanantai:"måndag",tiistai:"tisdag",keskiviikko:"onsdag",torstai:"torsdag",perjantai:"fredag",lauantai:"lördag",sunnuntai:"söndag",ma:"må",ti:"ti",ke:"on",to:"to",pe:"fr",la:"lö",su:"sö",klo:"kl.",arkisin:"vardagar",suljettu:"stängt",ympäri:"dygnet",vuorokauden:"runt"},
 en:{maanantai:"Monday",tiistai:"Tuesday",keskiviikko:"Wednesday",torstai:"Thursday",perjantai:"Friday",lauantai:"Saturday",sunnuntai:"Sunday",ma:"Mon",ti:"Tue",ke:"Wed",to:"Thu",pe:"Fri",la:"Sat",su:"Sun",klo:"at",arkisin:"weekdays",suljettu:"closed",ympäri:"around the",vuorokauden:"clock"}};
function trHours(t){const m=DAYW[LANG];if(!m)return t;return t.replace(/[A-Za-zÄÖäö]+/g,w=>{const k=w.toLowerCase(),v=m[k];if(!v)return w;return w[0]===w[0].toUpperCase()?v[0].toUpperCase()+v.slice(1):v;});}
function unitUrl(r){if(/^https:\/\//.test(r.u))return r.u;if(/^ptv:/.test(r.u))return "";return r.s=="v"?SRC+r.u:TYKS+r.u;}
function card(r){
 const st=r._st===undefined?status(r):r._st;
 const hrs=(r.h||"").split(" | ").filter(Boolean).map(trHours);
 const up=upcoming(r);
 const srcUrl=unitUrl(r);
 const mapQ=(r.a||"").replace(/,\s*(Sisäänkäynti|\d+\.\s*krs|[A-Z]-osa|C-siipi).*$/i,"");
 return `<article class="c"${SV(r)&&SV(r).n?' lang="sv"':""}><h3>${esc(uName(r))}${r._d!=null?`<span class="km">${r._d<1?T("km1"):(r._d<10?r._d.toFixed(1).replace(".",",")+" km":Math.round(r._d)+" km")}</span>`:""}</h3>`
 +r._ms.map(m=>`<span class="mu">${esc(m)}</span>`).join("")
 +(st?`<div class="st ${st.o?"o":"x"}">${esc(st.t)}</div>`:"")
 +(hrs.length?`<div class="open">${esc(hrs.slice(0,3).join(" · "))}</div>`:"")
 +(up.length?`<div class="exc" role="note"><b>${T("exc")}</b><ul>${up.slice(0,5).map(x=>`<li>${esc(x)}</li>`).join("")}</ul>${up.length>5?`<span>${T("excMore",up.length-5)}</span>`:""}</div>`:"")
 +((r.ph||[]).length?`<div class="phs">${phoneRows(r)}</div>`:"")
 +(r.a?`<div class="ad">${esc(r.a)}</div>`:"")
 +((hrs.length>3||uDesc(r)||r.e||(r.x||[]).length)?`<details><summary>${T("details")}</summary>${hrs.length>3?`<p>${esc(hrs.join(" · "))}</p>`:""}${(r.x||[]).length?`<p>${T("excAll")}: ${esc(r.x.map(x=>x[0]+(x[1]?"–"+x[1]:"")+" "+(x[2]?x[2]+" ":"")+(x[3]=="C"?T("closedW"):x[3])).join("; "))}</p>`:""}${uDesc(r)?`<p>${esc(uDesc(r))}…</p>`:""}${r.e?`<p><a href="mailto:${esc(r.e)}" data-ev="email_click" data-unit="${esc(r.n)}">${esc(r.e)}</a></p>`:""}</details>`:"")
 +`<div class="lk">${srcUrl?`<a href="${esc(srcUrl)}" data-ev="source_click" data-unit="${esc(r.n)}">${T("open",(()=>{try{return new URL(srcUrl).hostname.replace(/^www\./,"")}catch(e){return "lähde"}})())}</a>`:""}${mapQ?`<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQ)}" data-ev="map_click" data-unit="${esc(r.n)}">${T("map")}</a>`:""}${(r.ph||[]).length?`<button type="button" class="save" data-save="${esc(r.n)}" data-ev="save_click" data-unit="${esc(r.n)}">${T("save")}</button>`:""}</div></article>`;}

/* vCard-tiedosto puhelimen yhteystietoihin */
function vcard(r){
 const e=s=>String(s||"").replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/([,;])/g,"\\$1");
 const L=["BEGIN:VCARD","VERSION:3.0",`N:;${e(r.n)};;;`,`FN:${e(r.n)}`,`ORG:${e(r.n)}`];
 (r.ph||[]).forEach((p,i)=>{const n=p.n.replace(/[^\d+]/g,"").replace(/^0/,"+358");L.push(`item${i+1}.TEL;TYPE=${isSms(p.l)?"CELL":"WORK,VOICE"}:${n}`);L.push(`item${i+1}.X-ABLabel:${e(p.l||"Puhelin")}`);});
 const m=(r.a||"").match(/^(.*?),\s*(\d{5}),?\s+([^,]+)/);
 if(m)L.push(`ADR;TYPE=WORK:;;${e(m[1])};${e(m[3].trim())};;${m[2]};Suomi`);
 if(unitUrl(r))L.push(`URL:${unitUrl(r)}`);
 const note=[r.h?"Aukioloajat: "+r.h.split(" | ").join(", "):"","Tallennettu Palveluhausta "+new Date().toLocaleDateString("fi-FI")+". Tarkista ajantasaiset tiedot lähdesivulta."].filter(Boolean).join("\n");
 L.push(`NOTE:${e(note)}`,"END:VCARD");
 const blob=new Blob([L.join("\r\n")+"\r\n"],{type:"text/vcard;charset=utf-8"});
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=r.n.replace(/[^\p{L}\p{N} _-]/gu,"").trim().slice(0,60)+".vcf";
 document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);}
document.addEventListener("click",e=>{const b=e.target.closest("button[data-save]");if(!b)return;const r=BYNAME[b.dataset.save];if(r)vcard(r);});

let CUR=null;
const BAD=/^(paska|vittu|perkele|saatana|helvetti|kusi|kyrpa|perse|huora|fuck|shit)/;
function run(keepShown,origin){
 const q=$("q").value.trim();
 if(!keepShown)shown=8;
 if(!D.length)return;
 if(!q){if($("fbbox"))$("fbbox").hidden=true;$("ans").innerHTML="";$("res").innerHTML="";$("res2").innerHTML="";$("more").hidden=true;$("wide").hidden=true;$("meta").textContent=T("count",D.length);CUR=null;hideQf();return;}
 const t0=performance.now();
 // pelkkä postinumero tai paikkakunta hakukentässä -> siirretään sijainniksi
 if(!keepShown&&(/^\d{5}$/.test(q)||(GEO&&GEO.pl&&GEO.pl[fold(q)]))&&place(q)){
  clearTimeout(tm);clearTimeout(tl);locIn.value=q;try{localStorage.setItem("ph-loc",q);}catch(e){}setLoc();$("q").value="";
  const L=LOC.l+(LOC.m&&LOC.m!=LOC.l?", "+LOC.m:"");
  $("ans").innerHTML=`<div class="ans"><h2>${esc(T("locSetT",L))}</h2><p>${T("locSetP")}</p><div class="pick">${T("chips").map(([l,v])=>`<button type="button" data-q="${esc(v)}">${esc(l)}</button>`).join("")}</div></div>`;
  $("res").innerHTML="";$("res2").innerHTML="";$("more").hidden=true;$("wide").hidden=true;$("meta").textContent=T("answer")+" · "+L;
  CUR={search_id:uuid(),q,sms:false,loc:L,n:0,answers:["Sijainti"],ms:Math.round(performance.now()-t0),lang:LANG,origin};queueSearch();hideQf();return;}
 if(q.length<3&&!/^\d+$/.test(q)){$("ans").innerHTML=`<div class="note">${T("tooShort")}</div>`;$("res").innerHTML="";$("res2").innerHTML="";$("more").hidden=true;$("wide").hidden=true;$("meta").textContent="";CUR=null;hideQf();return;}
 if(words(q).length&&words(q).every(w=>BAD.test(w))){$("ans").innerHTML="";$("res").innerHTML=`<div class="none">${esc(T("noresults",q))}</div>`;$("res2").innerHTML="";$("more").hidden=true;$("wide").hidden=true;$("meta").textContent=T("zero");CUR=null;hideQf();return;}
 let qq=q,sms="";
 const mm=VS&&q.match(/toimipisteess[aä]\s+(.+?)\.(\s|$)/i);
 if(mm){sms=mm[1].trim().slice(0,120);qq=(/peru/i.test(q)?"peru ":"")+sms;}
 const app=VS&&/varattu aika varhan palveluihin/i.test(q);
 let R=app?{res:[],cards:[],here:null,hidden:0,noneIn:""}:search(qq);
 if(!app&&SYMPTOM.test(fold(qq))&&!R.res.length){const R2=search("terveysasema "+qq.split(/\s+/).filter(w=>!SYMPTOM.test(fold(w))).join(" "));R={...R2,cards:R.cards};}
 if(!app&&/(^|\b)(resepti|reseptin|recept|prescription)/.test(fold(qq))){const R2=search("terveysasema "+qq.replace(/\S*(resepti|recept|prescription)\S*|uusi\S*|fornya|renew\S*/gi," "));R={...R2,cards:R.cards};}
 const cards=R.cards;
 const SPEC=/(adhd|neuropsyk|kirurg|poliklinik|(^|\b)poli\b|neuropoli|erikoislaak|ortoped|kardiolog|neurolog|nefro|munuai|dialyy|(^|\b)knk\b|korvataut|korva nena|kurkkutaut|urolog|gynekolog|onkolog|endokrin|gastro|keuhkotaut|reumatolog|ihotau|silmataut|lahete|specialist|surgeon)/;
 if((!R.res.length&&!cards.length||/(^|\b)(adhd|neuropsyk)/.test(fold(qq))||!R.res.slice(0,3).some(r=>/poliklinik/i.test(r.n)))&&SPEC.test(fold(qq)))cards.push(`<div class="ans"><h2>${T("spT")}</h2><p>${T("spP")}</p>${!VS&&REG.advice?`<div class="big">${big(T("advL"),REG.advice)}</div>`:""}${VS?`<div class="big">${big(T("spVaihde"),"02 313 0000")}</div>`:""}<small>${VS?src("https://www.tyks.fi","tyks.fi"):src(REG.src[0],REG.src[1])}</small></div>`);
 const sv=SVW.test(fold(q));
 if(LANG!="fi"&&(R.res.length||cards.length))cards.unshift(`<div class="note">${T("dataNote")}</div>`);
 if(R.noneIn)cards.push(`<div class="none">${esc(T("noneIn",R.noneIn))}</div>`);
 if(sms)cards.unshift(`<div class="ans"><h2>${esc(T("smsT",sms))}</h2><p>${T("smsP",/rontg|rtg/i.test(fold(sms)))}</p></div>`);
 if(app)cards.push(`<div class="ans"><h2>${T("appT")}</h2><p>${T("appP")}</p><div class="pick">${T("appSvc").map(([l,q])=>`<button type="button" data-q="${esc(q)}">${esc(l)}</button>`).join("")}</div></div>`);
 const ms=Math.max(1,Math.round(performance.now()-t0));
 if(R.res.length>20&&!LOC&&!sms&&!app)cards.push(`<div class="locask" role="group" aria-label="${esc(T("laT"))}"><b>${T("laT")}</b><button type="button" data-la="gps">📍 ${T("laGps")}</button><button type="button" data-la="pc">${T("laPc")}</button></div>`);
 $("ans").innerHTML=cards.join("");
 const places=R.res.filter(r=>r.a),other=R.res.filter(r=>!r.a);
 const both=places.length&&other.length;
 $("res").innerHTML=(both?`<div class="grp">${T("grpPlaces",places.length)}</div>`:"")+((both?places:R.res).slice(0,shown).map(card).join("")||(cards.length?"":`<div class="none">${esc(T("noresults",q))}</div>`));
 $("more").hidden=(both?places.length:R.res.length)<=shown;
 $("res2").innerHTML=both?`<div class="grp">${T("grpPhone",other.length)}</div><div class="res">${other.slice(0,5).map(card).join("")}</div>`:"";
 const mname=R.here&&R.here.m;
 $("wide").hidden=!(R.hidden>0||WIDE)||!mname;$("wide").textContent=WIDE?T("only",mname):T("nearby",R.hidden);$("more").textContent=T("more");
 const lbl=R.here?(R.here.m&&R.here.m!=R.here.l?R.here.l+", "+R.here.m:R.here.l):"";
 $("meta").textContent=(R.res.length?T("results",R.res.length):(cards.length?T("answer"):T("zero")))+(lbl?" · "+lbl:"");
 if(origin=="chip"||origin=="answer"){if(innerWidth<760)$("meta").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});}
 if(!keepShown){
  const answers=[...$("ans").querySelectorAll("h2")].map(h=>h.textContent).slice(0,5);
  CUR={search_id:uuid(),q:sms?"[tekstiviesti] "+sms:(app?"[tekstiviesti ilman toimipistettä]":q),sms:!!(sms||app),loc:lbl,n:R.res.length,answers,ms,lang:LANG!="fi"?LANG:(sv?"sv":"fi"),origin};
  queueSearch();
  showFb();renderQf();
 }
}
// pikapalaute 👍/👎 heti vastauskorttien alla; tähdet ja kommentti sivun alaosassa
let QFS=null;
function hideQf(){const b=$("qfb");if(b){b.hidden=true;b.innerHTML="";}QFS=null;}
function renderQf(){const box=$("qfb");if(!box||!window.PH_FB||!CUR)return;
 if(!CUR.n&&!(CUR.answers&&CUR.answers.length)){hideQf();return;}
 if(QFS===CUR.search_id)return;QFS=CUR.search_id;box.hidden=false;
 PH_FB.quick(box,()=>({kind:"search",search_id:CUR&&CUR.search_id,query:CUR?clean(CUR.q):null}),()=>{const fb=$("fbbox");FBOPEN=CUR&&CUR.search_id;if(fb){fb.hidden=false;fb.scrollIntoView({block:"center"});const r=fb.querySelector("input[type=radio]");if(r)r.focus();}});}
// palaute hakutulosten alla: lomake pysyy, kun käyttäjä kirjoittaa siihen
let FBQ=null,FBOPEN=null;
function showFb(){const box=$("fbbox");if(!box||!window.PH_FB)return;
 if(box.contains(document.activeElement))return;
 const q=CUR&&CUR.q;if(!q){box.hidden=true;return;}
 box.hidden=FBOPEN!==CUR.search_id;
 if(FBQ!==null&&box.querySelector("form")&&!box.dataset.sent)return;
 FBQ=CUR.search_id;delete box.dataset.sent;
 PH_FB.mount(box,()=>({kind:"search",search_id:CUR&&CUR.search_id,query:CUR?clean(CUR.q):null}));}

/* ---------------- tapahtumaloki (audit trail) ---------------- */
const CFG=window.PH_CONFIG||{};
const NOLOG=(()=>{try{return localStorage.getItem("parha_nolog")=="1";}catch(e){return false;}})();
const DB_ON=!!(CFG.supabaseUrl&&CFG.supabaseAnonKey&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(CFG.supabaseUrl));
const LOG_ON=!NOLOG&&!!(CFG.supabaseUrl&&CFG.supabaseAnonKey&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(CFG.supabaseUrl));
function uuid(){return crypto.randomUUID?crypto.randomUUID():"10000000-1000-4000-8000-100000000000".replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));}
let SESSION;try{SESSION=sessionStorage.getItem("ph-s")||uuid();sessionStorage.setItem("ph-s",SESSION);}catch(e){SESSION=uuid();}
const DEVICE=MOBILE?"mobile":"desktop";
let QUEUE=[],lastLogged="",sT,fT;
function clean(q){return String(q).replace(/\d{6}[-+A-Ya-y]\d{3}[0-9A-Ya-y]/g,"[hetu]").replace(/[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi,"[email]").replace(/\d{6,}/g,"#").replace(/\s+/g," ").trim().slice(0,100);}
let REF=null;try{const u=new URL(location.href),l=(u.searchParams.get("l")||"").toLowerCase();if(/^[a-z0-9-]{1,40}$/.test(l)){REF=l;sessionStorage.setItem("ph-ref",l);u.searchParams.delete("l");history.replaceState(null,"",u.pathname+u.search+u.hash);}else REF=sessionStorage.getItem("ph-ref");}catch(e){}
function push(ev){if(!LOG_ON)return;QUEUE.push({session_id:SESSION,device:DEVICE,region:REG.id,...(REF?{ref:REF}:{}),...ev});clearTimeout(fT);fT=setTimeout(flush,QUEUE.length>=10?0:4000);}
try{if(LOG_ON&&!sessionStorage.getItem("ph-v")){sessionStorage.setItem("ph-v","1");let rh=null;try{const r=document.referrer&&new URL(document.referrer);if(r&&r.host!==location.host)rh=r.hostname.toLowerCase().slice(0,100);}catch(e){}push({event:"visit",referrer_host:rh,lang:LANG});}}catch(e){}
// Haku kirjataan, kun käyttäjä "käynnistää" sen: Enter, aihenappi, vastauskortin nappi,
// klikkaus tuloksiin tai 4 s tauko kirjoittamisessa. Muu kirjoitettu teksti kirjataan
// luonnoksena (draft) vasta, kun käyttäjä vaihtaa toiseen hakuun tai poistuu sivulta.
// Saman kirjoituksen välivaiheita (ham, hamm, hammas…) ei kirjata.
let DRAFT=null,lastQ="";
// sama kirjoitus, jos toinen jatkaa toista tai alku on pääosin sama (kirjoitusvirheen korjaus keskeltä: "syämess" → "sydämess")
const rel=(a,b)=>{a=fold(a);b=fold(b);if(a.startsWith(b)||b.startsWith(a))return true;let i=0;while(i<a.length&&i<b.length&&a[i]==b[i])i++;return i>=4&&i>=.6*Math.min(a.length,b.length);};
function logSearch(C){if(!C||C.logged)return;C.logged=true;clearTimeout(sT);
 if(DRAFT&&DRAFT!==C&&!DRAFT.logged&&!rel(DRAFT.q,C.q))logDraft();
 if(DRAFT&&rel(DRAFT.q,C.q))DRAFT=null;
 const key=C.q+"|"+C.loc;if(key==lastLogged||C.q.length<3)return;lastLogged=key;lastQ=C.q;
 push({event:"search",search_id:C.search_id,query:clean(C.q),location:C.loc,result_count:C.n,answers:C.answers,latency_ms:C.ms,lang:C.lang,sms:C.sms});}
function logDraft(){const d=DRAFT;DRAFT=null;
 if(!d||d.logged||d.sms||d.q.length<3||(lastQ&&rel(lastQ,d.q)))return;d.logged=true;
 push({event:"draft",search_id:d.search_id,query:clean(d.q),location:d.loc,result_count:d.n,lang:d.lang});}
function queueSearch(){clearTimeout(sT);const C=CUR;if(!C)return;
 if(C.origin){logSearch(C);return;}
 if(DRAFT&&!DRAFT.logged&&!rel(DRAFT.q,C.q))logDraft();
 if(!(DRAFT&&!DRAFT.logged&&fold(DRAFT.q).length>fold(C.q).length&&rel(DRAFT.q,C.q)))DRAFT=C;
 sT=setTimeout(()=>logSearch(C),4000);}
function flush(useBeacon){if(!LOG_ON||!QUEUE.length)return;const batch=QUEUE.splice(0,25);
 const url=CFG.supabaseUrl+"/rest/v1/rpc/log_events",body=JSON.stringify({events:batch});
 try{fetch(url,{method:"POST",keepalive:true,headers:{"Content-Type":"application/json",apikey:CFG.supabaseAnonKey,Authorization:"Bearer "+CFG.supabaseAnonKey},body}).catch(()=>{});}catch(e){}
 if(QUEUE.length)setTimeout(flush,500);}
addEventListener("pagehide",()=>{clearTimeout(sT);logDraft();flush();});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState=="hidden"){clearTimeout(sT);if(CUR&&!CUR.logged&&DRAFT!==CUR&&!(DRAFT&&rel(DRAFT.q,CUR.q)))DRAFT=CUR;logDraft();flush();}});
document.addEventListener("click",e=>{const a=e.target.closest("[data-ev]");if(!a)return;
 if(CUR&&!CUR.logged){CUR.origin="click";logSearch(CUR);}
 push({event:a.dataset.ev,search_id:CUR?CUR.search_id:null,unit:String(a.dataset.unit||"").slice(0,200)});});

/* ---------------- tapahtumat ---------------- */
let tm,tl;
$("q").addEventListener("input",()=>{WIDE=false;clearTimeout(tm);tm=setTimeout(()=>run(),60);});
function submitSearch(){clearTimeout(tl);try{localStorage.setItem("ph-loc",locIn.value.trim());}catch(e){}setLoc();run(false,"submit");if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();if(innerWidth<760&&$("q").value.trim())setTimeout(()=>$("meta").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"}),60);}
$("f").addEventListener("submit",e=>{e.preventDefault();submitSearch();});
for(const el of [$("q"),locIn])el.addEventListener("keydown",e=>{if(e.key=="Enter"&&!e.isComposing){e.preventDefault();submitSearch();}});
locIn.addEventListener("input",()=>{clearTimeout(tl);tl=setTimeout(()=>{try{localStorage.setItem("ph-loc",locIn.value.trim());}catch(e){}setLoc();run();},150);});
$("chips").addEventListener("click",e=>{const b=e.target.closest("button[data-chip]");if(!b)return;$("q").value=b.dataset.chip;push({event:"chip_click",unit:b.dataset.chip});run(false,"chip");});
$("ans").addEventListener("click",e=>{const la=e.target.closest("button[data-la]");
 if(la){push({event:"locask_click",search_id:CUR&&CUR.search_id,unit:la.dataset.la});if(la.dataset.la=="gps")$("gps").click();else{locIn.focus();locIn.scrollIntoView({block:"center"});}return;}
 const b=e.target.closest("button[data-q]");if(!b)return;if(CUR&&!CUR.logged){CUR.origin="click";logSearch(CUR);}push({event:"answer_click",search_id:CUR&&CUR.search_id,unit:b.dataset.q});$("q").value=b.dataset.q;run(false,"answer");});
$("more").addEventListener("click",()=>{shown+=10;push({event:"more_click",search_id:CUR&&CUR.search_id});run(true);});
$("wide").addEventListener("click",()=>{WIDE=!WIDE;push({event:"nearby_click",search_id:CUR&&CUR.search_id});run();});

/* ---------------- kieli ---------------- */
let UPD=null;
function applyLang(){
 document.documentElement.lang=LANG;
 for(const el of document.querySelectorAll("[data-i18n]"))el.textContent=T(el.dataset.i18n);
 $("q").placeholder=T("qph");$("q").setAttribute("aria-label",T("qlabel"));
 locIn.placeholder=T("locph");$("gps").setAttribute("aria-label",T("gpsBtn"));$("gps").title=T("gpsBtn");locIn.setAttribute("aria-label",T("loclabel"));
 if(UPD)$("upd").textContent=T("updated",UPD.toLocaleString(LANG=="sv"?"sv-FI":LANG=="en"?"en-GB":"fi-FI",{day:"numeric",month:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit"}));
 for(const b of document.querySelectorAll("#langs button"))b.setAttribute("aria-pressed",String(b.dataset.lang==LANG));
 renderChips();setLoc();if(window.PH_FB){PH_FB.share($("share"),"sivu");if($("fbbox")&&!$("fbbox").hidden&&!$("fbbox").dataset.sent){FBQ=null;showFb();}}
}
$("langs").innerHTML=LANGS.map(k=>`<button type="button" data-lang="${k}" lang="${k}" title="${esc(I18N[k]._name)}">${esc(I18N[k]._short)}</button>`).join("");
$("langs").addEventListener("click",e=>{const b=e.target.closest("button[data-lang]");if(!b)return;LANG=b.dataset.lang;try{localStorage.setItem("ph-lang",LANG);}catch(err){}applyLang();if(D.length)run(true);});
applyLang();

/* ---------------- lataus ---------------- */
const SUB=!VS?(REG.sub||{}):{"nauvo":"Parainen","korppoo":"Parainen","houtskari":"Parainen","inio":"Parainen","alastaro":"Loimaa","mellila":"Loimaa","halikko":"Salo","pernio":"Salo","kiikala":"Salo","suomusjarvi":"Salo","sarkisalo":"Salo","kisko":"Salo","kuusjoki":"Salo","muurla":"Salo","kalanti":"Uusikaupunki","pyhamaa":"Uusikaupunki","lokalahti":"Uusikaupunki","askainen":"Masku","lemu":"Masku","merimasku":"Naantali","rymattyla":"Naantali","velkua":"Naantali","piikkio":"Kaarina","littoinen":"Kaarina","tarvasjoki":"Lieto","vahto":"Rusko","mietoinen":"Mynämäki","ylane":"Pöytyä","dragsfjard":"Kemiönsaari","vastanfjard":"Kemiönsaari","kemio":"Kemiönsaari"};
function muniOf(r){const nm=r.n.split(",").pop().trim();for(const m of MUNI)if(nm.startsWith(m.split(" ")[0]))return m;for(const w of words(nm))if(SUB[w])return SUB[w];for(const w of words(r.a||""))if(SUB[w])return SUB[w];return "";}
const fromDb=()=>DB_ON&&VS?fetch(CFG.supabaseUrl.replace(/\/$/,"")+"/rest/v1/rpc/units_export",{method:"POST",headers:{"Content-Type":"application/json",apikey:CFG.supabaseAnonKey,Authorization:"Bearer "+CFG.supabaseAnonKey},body:"{}"}).then(r=>r.ok?r.json():Promise.reject()).then(j=>{if(!j.units||j.units.length<500)throw 0;DBUPD=j.updated;return j.units;}):Promise.reject();
let DBUPD=null;
Promise.all([fromDb().catch(()=>fetch("data/units.json").then(r=>r.json())),fetch("data/geo.json").then(r=>r.json()),fetch("data/meta.json").then(r=>r.json()).catch(()=>null)]).then(([u,g,meta])=>{
 GEO=g;setLoc();
 D=u.map(r=>{const m=r.m||muniOf(r);r._ms=(r.ms&&r.ms.length)?r.ms:(m?[m]:[]);r._nw=words(r.n);r._sw=r.sv&&r.sv.n?words(r.sv.n).filter(w=>!r._nw.includes(w)):[];r._kw=words((r.kw||[]).join(" "));r._dw=words(r.d||"").filter(w=>!STOP.has(w));r._rules=parseHours(r.h);BYNAME[r.n]=r;return r;});
 for(const r of D)for(const w of r._nw.concat(r._kw,LANG=="sv"?r._sw:[]))VOC.set(w,1);
 for(const s of SYN)for(const w of s)VOC.set(w,1);
 const up=DBUPD||(meta&&meta.updated);if(up)UPD=new Date(up);
 applyLang();
 const p=new URLSearchParams(location.search).get("q");if(p){$("q").value=p.slice(0,200);}
 run();
}).catch(()=>{$("meta").textContent=T("loadfail");});
})();
