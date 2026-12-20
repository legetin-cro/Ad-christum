'use strict';

const $ = selector => document.querySelector(selector);
const root = $('#sadrzaj');
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const KEY = 'ad-christum-v1';
const POSITION = 'ad-christum-position-v2';
document.querySelector('.skip').onclick = e => { e.preventDefault(); root.focus(); root.scrollIntoView(); };
const FONT = 'ad-christum-font';
const titles = ['Upoznaj vjeru','Otvori Bibliju','Živi vjeru'];
const paths = {
  pocetna:'M3 11 12 3l9 8 M5 10v10h5v-6h4v6h5V10',
  kateheze:'M3 4q5-1 9 2 4-3 9-2v15q-5-1-9 2-4-3-9-2z M12 6v15',
  knjiznica:'M3 4h4v16H3z M9 4h4v16H9z M15 5l4-1 3 15-4 1z',
  rad:'M5 3h13a1 1 0 0 1 1 1v17H6a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2z M8 3v18 M11 8h5 M11 12h5'
};
const names = {pocetna:'Početna',kateheze:'Kateheze',knjiznica:'Knjižnica',rad:'Moj rad'};
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const plainKey = k => /^[a-z0-9][a-z0-9_-]{0,39}$/.test(k) && !['constructor','prototype'].includes(k);
const idOK = id => /^(0[1-9]|1[0-6])$/.test(id);
let storageError = false, corrupt = false;
function read(key) {
  try { return localStorage.getItem(key); } catch { storageError = true; return null; }
}
function write(key, value) {
  try { localStorage.setItem(key,value); return true; }
  catch { storageError = true; return false; }
}
function objectAt(key) {
  try {
    const raw = read(key);
    if (!raw) return {};
    const obj = JSON.parse(raw);
    if (!record(obj)) throw Error();
    return obj;
  } catch { if (key === KEY) corrupt = true; return {}; }
}
let state = objectAt(KEY);
let position = objectAt(POSITION);
let catalog = null, pageType = '', reading = null, installing = null, noticeTimer, pendingScroll = false;
const slot = id => record(state[id]) ? state[id] : {};
const count = id => [1,2,3].filter(n => slot(id).done?.[n] === true).length;
function inputsFor(id) {
  if (!record(state[id])) state[id] = {};
  if (!record(state[id].answers)) state[id].answers = {};
  if (!record(state[id].done)) state[id].done = {};
  return state[id];
}
function saveChange(fn) {
  if (!storageError && !corrupt) state = objectAt(KEY);
  fn();
  return !corrupt && write(KEY, JSON.stringify(state));
}
function notice(text) {
  clearTimeout(noticeTimer);
  $('#obavijest').textContent = text;
  noticeTimer = setTimeout(() => { $('#obavijest').textContent=''; }, 5200);
}
function font(large) {
  document.documentElement.classList.toggle('large',large);
  $('#font').setAttribute('aria-pressed',String(large));
  $('#font').setAttribute('aria-label',large ? 'Vrati uobičajenu veličinu slova' : 'Povećaj slova');
}
font(read(FONT) === 'large');
$('#font').onclick = () => {
  const large = !document.documentElement.classList.contains('large');
  font(large); write(FONT,large?'large':'normal');
};
const localDate = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Zagreb',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const available = () => catalog.lekcije.filter(l => catalog.pregled || Number(l.id) <= 3 || l.pocetak <= localDate());
const latest = () => available().filter(l => l.pocetak <= localDate()).at(-1) || available()[0];
const route = (id,unit=1) => '#lekcija/'+id+'/'+unit;
const link = (href,label,cls='secondary') => '<a class="'+cls+'" href="'+esc(href)+'">'+esc(label)+'</a>';
const paragraphs = list => list.map(t=>'<p>'+esc(t)+'</p>').join('');
const searchableTerms = l => l.zapamti.map(line=>{const cut=line.indexOf(' – ');return [line.slice(0,cut),line.slice(cut+3)];});
const heading = (over,title,sub='') => '<div class="pagehead"><div class="eyebrow">'+esc(over)+'</div><h1>'+esc(title)+'</h1>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div>';
function nav(key) {
  $('#nav').innerHTML = Object.entries(names).map(([id,name])=>'<a href="#'+id+'" '+(id===key?'aria-current="page"':'')+'><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[id]+'"/></svg>'+name+'</a>').join('');
}
function revision(){
  return new Intl.DateTimeFormat('hr-HR',{dateStyle:'long',timeZone:'Europe/Zagreb'}).format(new Date(catalog.izdanje));
}
function footer(){
  return '<footer>Lux Animae · Ad Christum<br>Posljednje ažuriranje sadržaja: '+esc(revision())+(catalog.pregled?' · Urednički pregled':'')+'</footer>';
}
function nextUnit(id) { return [1,2,3].find(n => !slot(id).done?.[n]) || 1; }
function resume(l) {
  const same = position.id===l.id && [1,2,3].includes(position.unit);
  return route(l.id,same?position.unit:nextUnit(l.id));
}
function home(){
  const cur=latest(), last=available().find(l=>l.id===position.id), first=available()[0];
  return '<section class="cover"><div class="cover-copy"><div class="eyebrow">Lux Animae</div><h1>Ad Christum</h1><p class="subtitle">Put prema Kristu</p><blockquote>„Dođite i vidjet ćete.” <cite>(Iv 1,39)</cite></blockquote></div><figure class="painting"><img src="assets/emaus.jpg" alt="Krist i dvojica učenika hodaju šumskim putem u Emaus."><figcaption>Robert Zünd · Put u Emaus, 1877.</figcaption></figure></section><p class="motto">Upoznati · Razumjeti · Vjerovati · Živjeti</p><div class="cols"><section class="panel lined"><div class="eyebrow">Aktualna kateheza'+(cur?' · '+cur.id:'')+'</div>'+
  (cur?'<h2>'+esc(cur.naslov)+'</h2><p>'+esc(cur.podnaslov)+'</p><p class="meta">'+esc(cur.datum)+'</p>'+link(resume(cur),'Otvori katehezu','btn'):'<h2>Put prema Kristu</h2><p>Ovdje će se pojaviti prva dostupna kateheza.</p>')+
  '</section><section class="panel"><div class="eyebrow">Moja bilježnica</div><h2>'+(last?'Nastavi čitati':'Moj put')+'</h2>'+
  (last?'<p>'+esc(last.naslov)+'<br><span class="meta">'+position.unit+'. '+esc(titles[position.unit-1])+'</span></p>'+link(resume(last),'Nastavi gdje sam stao'):'<p>Šesnaest tjedana kateheze za odrasle. Svaki je tjedan podijeljen u tri cjeline po 30 minuta.</p>'+link('#kateheze','Pregled kateheza'))+'</section></div>'+
  '<section class="panel welcome"><h2>Kako započeti</h2><p>Pripremi katoličku Bibliju. Kreni od prve kateheze i svaki tjedan odvoji tri termina po 30 minuta, uključujući razgovor s katehetom. Čitaj, potraži biblijske odlomke, odgovori svojim riječima i moli.</p><div class="actions">'+(first?link(resume(first),'Kreni od prve kateheze','btn'):'')+link('#rad','Upute i spremanje rada')+'</div><p class="meta">Na istoj adresi pojavljivat će se nove odobrene kateheze. Radne listove možeš preuzeti, a aplikaciju dodati na početni zaslon mobitela.</p></section>'+
  '<section class="panel lined faith-life"><h2>Vjera se živi u Crkvi</h2><p>Cilj ove priprave jest upoznati Isusa Krista, vjerovati mu i slijediti ga. Sveta misa i sakramenti pripadaju središtu kršćanskoga života. U euharistiji slavimo Kristovu žrtvu i uskrsnuće; sam Krist daruje nam se pod prilikama kruha i vina.</p><p>Pronađi katoličku crkvu i vrijeme nedjeljne mise u mjestu u kojem živiš ili radiš. Dođi na misu, slušaj Božju riječ i upoznaj župnu zajednicu. Katolici sudjeluju na misi nedjeljom i zapovjednim blagdanima, osim kada ih opravdan razlog sprječava ili su oslobođeni obveze. Internetska kateheza i prijenos mise ne zamjenjuju osobno sudjelovanje.</p><p>Ako još nisi kršten, dobrodošao si na misu, ali još ne primaš svetu pričest. Ako si kršten i pripravljaš se za druge sakramente, o pristupanju pričesti i ispovijedi razgovaraj sa svećenikom. On će te uputiti prema tvojoj konkretnoj situaciji.</p><details class="refs"><summary>Zašto je euharistija u središtu?</summary><p>Pročitaj Dj 2,42 i Lk 22,14–20. U idućim katehezama upoznat ćemo svih sedam sakramenata i smisao mise. Redovito sudjelovanje u životu župe počinje već sada.</p><p class="meta">Katekizam Katoličke Crkve 1213, 1322–1327, 1385, 2180–2183.</p></details></section>';
}
function libraryList(){
  const current=latest();
  return heading('Put vjere','Kateheze','7. prosinca 2026. – 28. ožujka 2027.')+
  (available().length?available().map(l=>'<article class="entry"><div><div class="eyebrow">Kateheza '+l.id+(l===available().at(-1)?'<span class="chip">Nova kateheza</span>':'')+'</div><h2>'+esc(l.naslov)+'</h2><p>'+esc(l.podnaslov)+'</p><p class="meta">'+esc(l.datum)+(l===current?' · Aktualna':'')+' · '+count(l.id)+'/3 obrađeno</p></div>'+link(resume(l),'Otvori','btn')+'</article>').join(''):'<p>Još nema dostupnih kateheza.</p>');
}
function collections(tab){
  const prayer=tab!=='pojmovi';
  const tabs='<div class="librarylinks">'+['Molitvenik','Pojmovnik'].map((t,i)=>'<a href="#knjiznica/'+(i?'pojmovi':'molitve')+'" '+((i===0)===prayer?'aria-current="page"':'')+'>'+t+'</a>').join('')+'</div>';
  if(prayer) return heading('Knjižnica','Molitvenik')+tabs+available().map(l=>'<article class="prayercard"><div class="eyebrow">Kateheza '+l.id+'</div><h2>'+esc(l.naslov)+'</h2><p class="prayer">'+esc(l.molitva)+'</p>'+link(route(l.id,3),'Otvori cjelinu')+'</article>').join('');
  const terms=available().flatMap(l=>searchableTerms(l).map(([t,d])=>({l,t,d}))).sort((a,b)=>a.t.localeCompare(b.t,'hr'));
  return heading('Knjižnica','Pojmovnik')+tabs+'<div class="panel">'+terms.map(({l,t,d})=>'<section class="term"><h3>'+esc(t)+'</h3><p class="definition">'+esc(d)+'</p>'+link(route(l.id,1),'Kateheza '+l.id+' · '+l.naslov,'textbtn')+'</section>').join('')+'</div>';
}
function field(l,key,label){
  return '<label class="question">'+esc(label)+'<textarea data-key="'+esc(key)+'" placeholder="Piši svojim riječima…">'+esc(slot(l.id).answers?.[key]||'')+'</textarea><span class="savehint">'+(slot(l.id).answers?.[key]?'Spremljeno na uređaju':'')+'</span></label>';
}
function review(l){
  const terms=searchableTerms(l);
  return '<div class="reviewbox"><h3>Provjeri razumijevanje</h3><p>Odaberi pojam kojem pripada definicija.</p><div id="vjezba"></div></div>';
}
function exercise(l,index){
  const terms=searchableTerms(l), box=$('#vjezba');
  const current=terms[index];
  box.innerHTML='<p class="definition">'+esc(current[1])+'</p>'+
    terms.map(([name],i)=>'<button class="choice" type="button" data-choice="'+i+'">'+esc(name)+'</button>').join('')+
    '<p role="status" id="ishod"></p><button class="secondary" id="sljedeci" hidden>Sljedeći pojam</button>';
  box.querySelectorAll('[data-choice]').forEach(btn=>btn.onclick=()=>{
    const right=Number(btn.dataset.choice)===index;
    $('#ishod').textContent=right?'Točno. '+current.join(' – '):'Pokušaj ponovno. Pojmove možeš usporediti u dijelu „Zapamti”.';
    $('#sljedeci').hidden=!right || terms.length < 2;
  });
  $('#sljedeci').onclick=()=>exercise(l,(index+1)%terms.length);
}
function lessonView(l,n){
  const first='<img class="banner" src="content/media/'+esc(l.slike[0].datoteka)+'" alt="'+esc(l.slike[0].opis)+'">';
  let text='';
  if(n===1) text=first+'<h2>Uvod u temu</h2>'+paragraphs([l.uvod])+'<h2>Upoznaj vjeru</h2>'+paragraphs(l.nauk)+'<h2>Zapamti</h2><ul>'+l.zapamti.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'+l.slike.slice(1).map(img=>'<img class="banner" src="content/media/'+esc(img.datoteka)+'" alt="'+esc(img.opis)+'">').join('');
  if(n===2) text='<h2>Otvori Bibliju</h2><p class="meta">'+l.odlomci.map(esc).join(' · ')+'</p>'+paragraphs([l.biblija])+'<h2>Razumijevanje pročitanoga</h2>'+l.pitanja.slice(0,l.biblijska_pitanja).map((q,i)=>field(l,l.kljucevi[i],q)).join('');
  if(n===3) text='<h2>Ponovi naučeno</h2>'+(l.ponavljanje||[]).map((q,i)=>field(l,'ponovi-'+i,q)).join('')+l.pitanja.slice(l.biblijska_pitanja).map((q,i)=>field(l,l.kljucevi[i+l.biblijska_pitanja],q)).join('')+review(l)+'<h2>Vjera u životu</h2>'+paragraphs([l.zivot])+(l.zivot_odgovor?field(l,'4','Moje razmišljanje (bez osjetljivih osobnih podataka)'):'')+'<h2>Nauči moliti</h2><p class="prayer">'+esc(l.molitva)+'</p><h2>Razgovor s katehetom</h2>'+paragraphs([l.razgovor]);
  const list=l.izvori.map(v=>'<li>'+(v.startsWith('https://')?'<a target="_blank" rel="noopener noreferrer" href="'+esc(v)+'">'+esc(v)+'</a>':esc(v))+'</li>').join('');
  return heading('Kateheza '+l.id+' · '+l.datum,l.naslov,l.podnaslov)+'<div class="unitnav" aria-label="Nastavne cjeline">'+titles.map((t,i)=>'<a href="'+route(l.id,i+1)+'" '+(n===i+1?'aria-current="step"':'')+'>'+String(i+1)+'. '+t+'</a>').join('')+'</div><article class="reader"><div class="eyebrow">Cjelina '+n+' od 3 · 30 minuta</div>'+text+'<div class="footline"><label class="done"><input id="done" type="checkbox" '+(slot(l.id).done?.[n]?'checked':'')+'>Obradio sam ovu cjelinu</label>'+ (n<3?link(route(l.id,n+1),'Sljedeća cjelina','btn'):link('#kateheze','Sve kateheze','btn'))+'</div></article><aside class="panel"><details id="privateNote"><summary>Osobna bilješka</summary>'+field(l,'biljeska','Bilješka samo za mene')+'</details><details class="refs"><summary>Izvori i dodatno čitanje</summary><ul>'+list+'</ul></details><div class="actions"><a class="secondary" download="ad-christum-'+l.id+'.pdf" href="content/media/'+esc(l.pdf)+'">Preuzmi PDF radni list</a><button class="secondary" id="report">Preuzmi odgovore</button></div></aside>';
}
function workbook(){
  return heading('Osobna bilježnica','Moj rad')+'<section class="panel lined"><h2>Sigurnosna kopija</h2><p>Odgovori i osobne bilješke spremaju se u ovom pregledniku. Preuzmi kopiju prije promjene uređaja ili brisanja podataka preglednika.</p><div class="actions"><button class="btn" id="export">Preuzmi kopiju rada</button><button class="secondary" id="importBtn">Uvezi kopiju</button><input id="import" type="file" accept=".json,application/json" hidden></div><p class="meta">Uvoz dodaje nedostajuće odgovore. Tvoj postojeći tekst ima prednost. Kopiju čuvaj privatno.</p><p id="importStatus" role="status"></p></section><section class="panel"><h2>Odgovori za katehetu</h2><p>Odaberi katehezu i preuzmi odgovore kao tekst. Datoteku možeš poslati dogovorenim putem. Osobna bilješka ostaje u tvojoj kopiji.</p>'+available().map(l=>'<button class="textbtn" data-report="'+l.id+'">'+l.id+' · '+esc(l.naslov)+'</button>').join('')+'</section><section class="panel"><h2>Pomoć</h2><details><summary>Kako učiti</summary><p>Pripremi katoličku Bibliju. Svaki tjedan odvoji tri termina po 30 minuta. Posljednja cjelina uključuje razgovor s katehetom.</p></details><details><summary>Dodaj aplikaciju na mobitel</summary><p>U Chromeu za Android otvori izbornik i odaberi „Instaliraj aplikaciju” ili „Dodaj na početni zaslon”. U Safariju na iPhoneu otvori Dijeli, zatim „Dodaj na početni zaslon”.</p><button id="install" class="secondary" hidden>Instaliraj aplikaciju</button></details><details><summary>Izvanmrežni rad i privatnost</summary><p>Otvori aplikaciju na internetu i pričekaj potvrdu da je sadržaj spremljen. Tada su lekcije, slike i PDF-ovi dostupni i bez mreže. Vanjski izvori traže vezu. Privatni način pregledavanja i čišćenje podataka mogu obrisati rad. U odgovore ne upisuj osjetljive osobne podatke.</p><p id="offlineReady" role="status"></p></details><details><summary>O ilustracijama</summary><p>Robert Zünd, Put u Emaus (1877.), Kunstmuseum St. Gallen. Reprodukcija slike u javnoj domeni. Ilustracija puta s križem i znak Lux Animae potječu iz priloženog izdanja Ad Christum.</p><a href="https://www.jesuswalk.com/john/24_way.htm" rel="noreferrer" target="_blank">Izvor reprodukcije</a></details></section>';
}
function download(data,type,name){
  const url=URL.createObjectURL(new Blob([data],{type})), a=document.createElement('a');
  a.href=url; a.download=name; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function report(l){
  const a=slot(l.id).answers||{}, lines=['AD CHRISTUM · '+l.id+' · '+l.naslov];
  function add(text,key){lines.push(text+'\n'+(a[key]||'(bez odgovora)'));}
  l.pitanja.forEach((q,i)=>add(q,l.kljucevi[i]));
  (l.ponavljanje||[]).forEach((q,i)=>add(q,'ponovi-'+i));
  if(l.zivot_odgovor)add('Vjera u životu','4');
  download(lines.join('\n\n'),'text/plain;charset=utf-8','ad-christum-'+l.id+'-odgovori.txt');
}
function validCopy(data){
  if(data?.format!==KEY || !record(data.state)) throw Error();
  for(const [id,s] of Object.entries(data.state)){
    if(!idOK(id)||!record(s)||!record(s.answers)||!record(s.done)) throw Error();
    for(const [k,v] of Object.entries(s.answers)) if(!plainKey(k)||typeof v!=='string') throw Error();
    for(const [k,v] of Object.entries(s.done)) if(!['1','2','3'].includes(k)||typeof v!=='boolean') throw Error();
  }
  return data;
}
function copyButtons(){
  $('#export').onclick=()=>download(JSON.stringify({format:KEY,state,position,font:document.documentElement.classList.contains('large')},null,2),'application/json','ad-christum-moj-rad.json');
  $('#importBtn').onclick=()=>$('#import').click();
  $('#import').onchange=async e=>{
    const f=e.target.files[0]; if(!f)return;
    try{
      const data=validCopy(JSON.parse(await f.text()));
      const ok=saveChange(()=>{for(const [id,s] of Object.entries(data.state)){
        const dest=inputsFor(id);
        for(const [k,v] of Object.entries(s.answers)) if(!dest.answers[k]) dest.answers[k]=v;
        for(const [k,v] of Object.entries(s.done)) if(v) dest.done[k]=true;
      }});
      if(!position.id && idOK(data.position?.id) && [1,2,3].includes(data.position.unit)){
        position={id:data.position.id,unit:data.position.unit,y:Number(data.position.y)||0};write(POSITION,JSON.stringify(position));
      }
      if(read(FONT)===null && typeof data.font==='boolean'){font(data.font);write(FONT,data.font?'large':'normal');}
      $('#importStatus').textContent=ok?'Kopija je učitana. Postojeći odgovori su sačuvani.':'Kopija je otvorena u memoriji. Preuzmi novu kopiju rada.';
    }catch{ $('#importStatus').textContent='Datoteka nije valjana kopija rada Ad Christum.'; }
    e.target.value='';
  };
  document.querySelectorAll('[data-report]').forEach(btn=>btn.onclick=()=>report(available().find(l=>l.id===btn.dataset.report)));
  showInstall(); checkOffline();
}
function lessonButtons(l,n){
  if(n===3)exercise(l,0);
  root.querySelectorAll('textarea').forEach(t=>t.oninput=()=>{
    const ok=saveChange(()=>{inputsFor(l.id).answers[t.dataset.key]=t.value;});
    t.nextElementSibling.textContent=ok?'Spremljeno na uređaju':'Spremanje nije dostupno. Preuzmi kopiju rada.';
  });
  $('#done').onchange=e=>{const ok=saveChange(()=>{inputsFor(l.id).done[n]=e.target.checked;});if(!ok)notice('Preuzmi kopiju rada. Spremanje nije dostupno.');};
  $('#report').onclick=()=>report(l);
}
function storePosition(){
  if(!reading||pendingScroll)return;
  position={...reading,y:Math.round(scrollY),noteOpen:$('#privateNote')?.open===true};write(POSITION,JSON.stringify(position));
}
let scrollTimer;
window.addEventListener('scroll',()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(storePosition,100);},{passive:true});
window.addEventListener('pagehide',storePosition);
document.addEventListener('visibilitychange',()=>{if(document.hidden)storePosition();else refresh();});
if('scrollRestoration' in history)history.scrollRestoration='manual';
function render(){
  if(!catalog)return;
  clearTimeout(scrollTimer);
  const [type='pocetna',id,unit]=location.hash.slice(1).split('/');
  pageType=type||'pocetna'; reading=null;
  let body='',n=Number(unit)||1,l;
  if(pageType==='lekcija'){
    l=available().find(x=>x.id===id);
    if(l&&[1,2,3].includes(n)){body=lessonView(l,n);reading={id,unit:n};}
    else {pageType='kateheze';body=libraryList();}
  }else if(pageType==='kateheze')body=libraryList();
  else if(pageType==='knjiznica')body=collections(id);
  else if(pageType==='rad')body=workbook();
  else {pageType='pocetna';body=home();}
  root.innerHTML=(!navigator.onLine?'<p class="notice">Izvanmrežni rad · spremljeno izdanje</p>':'')+
    (storageError||corrupt?'<p class="notice">Lokalna pohrana nije dostupna za spremanje. Preuzmi kopiju rada prije zatvaranja.</p>':'')+
    body+footer();
  nav(pageType==='lekcija'?'kateheze':pageType);
  document.title=(reading?l.naslov:names[pageType])+' · Ad Christum';
  if(reading)lessonButtons(l,n);
  if(pageType==='rad')copyButtons();
  const y=reading && position.id===id && position.unit===n ? Math.max(0,Number(position.y)||0) : 0;
  pendingScroll=true;
  root.focus({preventScroll:true});
  if(reading){
    const noteOpen=position.id===id && position.unit===n && position.noteOpen===true;
    $('#privateNote').open=noteOpen;
    position={id,unit:n,y,noteOpen};write(POSITION,JSON.stringify(position));
  }
  window.scrollTo(0,y);
  requestAnimationFrame(()=>{window.scrollTo(0,y);pendingScroll=false;});
}
window.addEventListener('hashchange',render);
document.addEventListener('click',e=>{if(e.target.closest('a[href^="#"]'))storePosition();});
window.addEventListener('storage',e=>{if(e.key===KEY){state=objectAt(KEY);if(!root.contains(document.activeElement)||document.activeElement.tagName!=='TEXTAREA')render();}});
function showInstall(){
  const b=$('#install'); if(!b)return;
  b.hidden=!installing;
  b.onclick=async()=>{if(installing){await installing.prompt();await installing.userChoice;installing=null;showInstall();}};
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installing=e;showInstall();});
window.addEventListener('appinstalled',()=>{installing=null;showInstall();notice('Aplikacija je instalirana.');});
async function checkOffline(){
  const el=$('#offlineReady');if(!el)return;
  el.textContent='Priprema izvanmrežnog sadržaja…';
  try{
    if(!('serviceWorker' in navigator))throw Error();
    const reg=await navigator.serviceWorker.ready;
    const channel=new MessageChannel();
    channel.port1.onmessage=e=>{el.textContent=e.data===catalog.izdanje?'Sadržaj i PDF-ovi spremljeni su za izvanmrežni rad.':'Otvori aplikaciju na internetu radi dovršetka preuzimanja.';channel.port1.close();};
    reg.active.postMessage('izdanje',[channel.port2]);
  }catch{el.textContent='Izvanmrežna pohrana nije dostupna.';}
}
let loading=false;
async function refresh(){
  if(loading)return; loading=true;
  try{
    const response=await fetch('content/catalog.json',{cache:'no-store'});
    if(!response.ok)throw Error();
    const data=await response.json();if(!Array.isArray(data.lekcije))throw Error();
    const changed=!catalog || catalog.izdanje!==data.izdanje || catalog.lekcije.length!==data.lekcije.length;
    catalog=data;
    if(changed && !reading)render();
    else if(changed)notice('Dostupan je novi sadržaj u pregledu kateheza.');
  }catch{
    if(!catalog){root.innerHTML='<h1>Otvaranje kateheza</h1><p>Za prvo učitavanje potrebna je internetska veza.</p><button id="retry" class="btn">Pokušaj ponovno</button>';$('#retry').onclick=refresh;}
  }finally{loading=false;}
}
window.addEventListener('online',()=>{notice('Ponovno ste povezani.');refresh();});
window.addEventListener('offline',()=>notice('Izvanmrežni rad · odgovori ostaju na uređaju.'));
window.addEventListener('pageshow',refresh);
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>notice('Izvanmrežni rad nije dostupan u ovom pregledniku.'));
}
refresh();
