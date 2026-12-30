/* The page. Odoo's contacts are only shown. What the team adds is kept in a file of its own (added.js). */
const $=i=>document.getElementById(i),app=$('app');let D=null,tab='home',f={},n=60,open=false,load=null,store=null,me='',odoo=[],busy=false,boss=false;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),cnt=x=>x.toLocaleString('he-IL');
const KIND={cust:['לקוחות','לקוח/ה'],emp:['עובדים','עובד/ת'],contr:['קבלנים','קבלן'],pro:['יועצים','יועץ/ת'],supp:['ספקים','ספק'],rest:['אחרים','']},REST={lead:'מתעניין/ת',other:'לא סווג'};
const SAY={cust:'עם מספר הפרויקט',emp:'טלפון ומייל של העבודה',contr:'קבלני משנה ובעלי מקצוע',pro:'אדריכלים, מעצבים, מהנדסים ויועצים',supp:'חומרים, משרד ורכב',rest:'מתעניינים ומי שעוד לא סווג באודו'};
const grp=x=>KIND[x.kind]?x.kind:'rest',label=x=>KIND[x.kind]?.[1]||REST[x.kind],of=k=>k==='home'?D.people:D.people.filter(x=>grp(x)===k);
const HOUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7M6 10v10h12V10"/></svg>',ic=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const cp=(t,w)=>`<button type="button" class="cpy" data-cp="${esc(t)}" title="העתקת ה${w}" aria-label="העתקת ה${w}: ${esc(t)}">${ic('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"/>')}</button>`;
const wa=t=>{const k=LS.KEY(t);return /^5\d{8}$/.test(k)?`<a class="cpy" href="https://wa.me/972${k}" target="_blank" rel="noopener" title="פתיחת שיחה בוואטסאפ" aria-label="פתיחת שיחה בוואטסאפ">${ic('<path d="M4 20l1.4-4A8 8 0 1 1 8.500 19z"/>')}</a>`:''};
const okPic=s=>typeof s==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s),ini=s=>s.split(/\s+/).map(w=>(w.match(/[\p{L}\d]/u)||[''])[0]).filter(Boolean).slice(0,2).join('');
const face=x=>x.pic?`<img class="av" src="${x.pic}" alt="" width="56" height="56">`:`<span class="av" aria-hidden="true">${esc(ini(x.name))}</span>`;
/* the number opens the project in "פרויקטים בביצוע" when it is there; an older project shows only its number */
const proj=x=>x.pr.map(k=>D.live.includes(k)?`<a class="no" href="https://roshenroz.github.io/projects-dashboard/#p/${k}" title="פתיחת הפרויקט"><bdi>${k}</bdi></a>`:`<bdi class="no">${k}</bdi>`).join('');
const line=(v,miss)=>v?`<div class="cl">${v}</div>`:`<div class="cl mis">${miss}</div>`;
/* deleting: a manager deletes, anyone else asks (D-008) */
const ask=x=>{const i=esc(x.id),b=(k,t)=>`<button class="lnk" data-${k}="${i}">${t}</button>`;return !x.ask?boss?b('del','מחיקה'):b('ask','בקשת מחיקה'):`<b class="wait">${boss?'בקשה למחיקה'+(x.ask.by?' מאת '+esc(x.ask.by):''):'ממתין לאישור מחיקה'}</b>${boss?b('del','אישור מחיקה')+b('keep','להשאיר'):''}`};
const card=x=>{const place=[x.addr,x.city].filter(Boolean).join(', '),r=[x.role,x.org].filter(Boolean).join(' · ');return `<article class="cd"><div class="top">${face(x)}<div><h2>${esc(x.name)}</h2><span class="tag ${x.kind==='emp'?'emp':''}">${label(x)}</span>${r?`<div class="r">${esc(r)}</div>`:''}</div></div>
  ${line(x.tel&&`<a href="tel:${esc(x.tel.replace(/[^\d+*]/g,''))}"><bdi dir="ltr">${esc(x.tel)}</bdi></a>${cp(x.tel,'טלפון')}${wa(x.tel)}`,'אין טלפון')}${line(x.mail&&`<a href="mailto:${esc(x.mail)}"><bdi dir="ltr">${esc(x.mail)}</bdi></a>${cp(x.mail,'מייל')}`,'אין מייל')}
  ${x.kind==='emp'?'':line(place&&`<span>${esc(place)}</span>${cp(place,'כתובת')}`,'אין כתובת')}${x.pr.length?`<div class="cl"><span class="r">פרויקט:&nbsp;</span><span class="nos">${proj(x)}</span></div>`:''}<div class="mine">${x.added?`<span>נוסף כאן ב-<bdi dir="ltr">${new Date(x.at).toLocaleDateString('en-GB')}</bdi>${x.by?', '+esc(x.by):''}</span><button class="lnk" data-ed="${esc(x.id)}">תיקון</button>`:''}${ask(x)}</div></article>`};
const opts=(L,v)=>L.map(([i,t])=>`<option value="${esc(i)}"${i===(v||'')?' selected':''}>${esc(t)}</option>`).join(''),sel=(k,l,L)=>`<label class="x">${l}<select data-f="${k}">${opts(L,f[k])}</select></label>`;
const uniq=L=>[...new Set(L.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'he')).map(v=>[v,v]);
const list=()=>LS.sort(LS.filter(of(tab),f,D.live),f.sort);
/* who was deleted, newest first, and a way back. Managers only */
function trash(){const L=[...(D.doc.hidden||[]),...(D.doc.gone||[])].sort((a,b)=>String(b.delAt).localeCompare(a.delAt));return L.length?`<details class="tr"><summary>נמחקו: ${cnt(L.length)}</summary><ul>${L.map(x=>`<li><b>${esc(x.name)}</b><span>${label(x)||''}, נמחק ב-<bdi dir="ltr">${new Date(x.delAt).toLocaleDateString('en-GB')}</bdi>${x.delBy?', '+esc(x.delBy):''}</span><button class="lnk" data-back="${esc(x.id)}">החזרה</button></li>`).join('')}</ul></details>`:''}
function results(){const L=list(),R=$('res'),W=D.people.filter(x=>x.ask);if(tab==='home'&&!(f.q||'').trim()){R.innerHTML=`<ul class="all">${Object.entries(KIND).map(([k,v])=>`<li><button data-go="${k}"><span>${v[0]}</span><small>${SAY[k]}</small><b>${cnt(of(k).length)}</b></button></li>`).join('')}</ul>`+(boss&&W.length?`<section class="wt"><h2>מחכים לאישור מחיקה: ${W.length}</h2><div class="cds">${W.map(card).join('')}</div></section>`:'')+(boss?trash():'');return}
  const on=Object.entries(f).some(([k,v])=>v&&k!=='sort');
  R.innerHTML=`<p class="sub" role="status">${L.length===1?'איש קשר אחד':cnt(L.length)+' אנשי קשר'}${on?' · <button class="lnk" data-clear>ניקוי הסינון</button>':''}</p>`+(L.length?`<div class="cds">${L.slice(0,n).map(card).join('')}</div>${L.length>n?`<p class="next"><button class="btn" data-next>הצגת עוד</button></p>`:''}`:'<p>לא נמצא איש קשר שמתאים לחיפוש.</p>');
  const A=$('abc');if(A){const have=new Set(LS.filter(of(tab),{...f,abc:''},D.live).map(x=>LS.letter(x.name)));A.innerHTML=[['','הכול'],...[...'אבגדהוזחטיכלמנסעפצקרשת','A-Z','#'].map(c=>[c,c])].map(([c,t])=>`<button data-abc="${c}" aria-pressed="${(f.abc||'')===c}"${c&&!have.has(c)?' disabled':''}>${t}</button>`).join('')}}
function draw(){const at=new Date(D.at);$('asof').textContent=`נכון ל-${at.toLocaleDateString('en-GB')} ${at.toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'})}`;
  $('tabs').innerHTML=[['home','בית'],...Object.entries(KIND).map(([k,v])=>[k,v[0]])].map(([k,t])=>`<button data-go="${k}"${k===tab?' aria-current="page"':''}>${k==='home'?HOUSE:''}${t}</button>`).join('');
  $('sub').hidden=false;$('back').hidden=tab==='home';$('add').hidden=tab==='emp';$('export').hidden=false;const P=of(tab),note=window.DEMO?'<div class="note"><b>טיוטה.</b> הנתונים אמיתיים. אנשי קשר שמוסיפים כאן נשמרים רק בדפדפן הזה. מוצג כמו ש'+(boss?'מנהל רואה':'עובד רואה')+'. <button class="lnk" data-role>'+(boss?'להציג כמו עובד':'להציג כמו מנהל')+'</button></div>':'';
  app.innerHTML=note+(tab==='home'?`<input class="big" type="search" id="q" value="${esc(f.q||'')}" placeholder="חיפוש לפי שם, טלפון, מייל, יישוב או מספר פרויקט" aria-label="חיפוש איש קשר">`:
  `<div class="flt${open?'':' shut'}"><label class="s">חיפוש<input type="search" id="q" value="${esc(f.q||'')}" placeholder="שם, טלפון, מייל, יישוב${tab==='cust'?', מספר פרויקט':''}"></label>${sel('sort','מיון',[['','לפי א-ב'],['za','מהסוף להתחלה'],['role',tab==='emp'?'לפי מחלקה':'לפי תחום'],...(tab==='emp'?[]:[['city','לפי יישוב']]),...(tab==='cust'?[['pr','לפי מספר פרויקט']]:[])])}
   ${tab==='cust'?sel('pr','פרויקט',[['','הכול'],['live','בביצוע עכשיו'],['yes','יש מספר פרויקט'],['no','בלי מספר פרויקט']]):''}${sel('role',tab==='emp'?'מחלקה':'תחום',[['','הכול'],...uniq(P.flatMap(LS.roles))])}${tab==='emp'?'':sel('city','יישוב',[['','הכול'],...uniq(P.map(x=>x.city))])}
   ${sel('miss','מה חסר',[['','הכול'],['tel','אין טלפון'],['mail','אין מייל'],...(tab==='emp'?[]:[['addr','אין כתובת']]),['pic','אין תמונה']])}<button class="lnk" id="more">${open?'פחות':'סינון ומיון'}</button></div><div class="abc" id="abc" role="group" aria-label="לפי אות ראשונה"></div>`)+'<div id="res"></div>';results()}
let pend=null;const go=()=>{const k=decodeURIComponent(location.hash.slice(1))||'home';tab=KIND[k]?k:'home';f=pend||{};pend=null;n=60;open=false;if(D){draw();scrollTo(0,0)}};
addEventListener('hashchange',go);$('back').onclick=()=>{location.hash='home'};
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.go){if(d.go===tab){f={};n=60;draw()}else location.hash=d.go;return}
  if('abc' in d){f.abc=d.abc;n=60;return results()}if('next' in d){n+=60;return results()}if('clear' in d){f={sort:f.sort};n=60;return draw()}
  if(b.id==='more'){open=!open;b.closest('.flt').classList.toggle('shut',!open);b.textContent=open?'פחות':'סינון ומיון';return}
  if(d.ed)return edit(D.people.find(x=>x.id===d.ed));if(d.del){const x=D.people.find(x=>x.id===d.del);if(x&&confirm(x.added?`למחוק את ${x.name}?`:`למחוק את ${x.name} מהדשבורד? באודו לא ישתנה כלום.`))change(x.added?{id:x.id,del:true}:{hide:x.id,name:x.name,kind:x.kind},'איש הקשר נמחק').catch(e=>say(e.message,1));return}
  if(d.ask||d.keep){const x=D.people.find(x=>x.id===(d.ask||d.keep));if(x&&(d.keep||confirm(`לבקש ממנהל למחוק את ${x.name}?`)))change(x.added?{id:x.id,ask:!!d.ask}:d.ask?{askHide:x.id}:{keepOdoo:x.id},d.ask?'הבקשה נשמרה ומחכה לאישור מנהל':'איש הקשר נשאר').catch(e=>say(e.message,1));return}
  if(d.back)return change({back:d.back},'איש הקשר חזר').catch(e=>say(e.message,1));
  if('role' in d){boss=!boss;return draw()}
  if(d.cp)try{await navigator.clipboard.writeText(d.cp);b.classList.add('ok');setTimeout(()=>b.classList.remove('ok'),1500)}catch{b.title='ההעתקה לא הצליחה. אפשר לסמן את הטקסט ולהעתיק'}});
app.addEventListener('input',e=>{if(e.target.id!=='q')return;f.q=e.target.value;n=60;results()});
app.addEventListener('change',e=>{const k=e.target.dataset.f;if(k){f[k]=e.target.value;n=60;results()}});
const say=(m,bad)=>{const e=$('msg');e.textContent=m;e.className=bad?'bad':'';e.hidden=!m;clearTimeout(say.t);say.t=setTimeout(()=>{e.hidden=true},bad?6000:2500)};
const take=doc=>{D.doc=doc;D.mine=doc.people};
const join=()=>{const P=D.pics||{};D.people=AD.merge(odoo,D.mine,D.doc.hidden,D.doc.asks).map(x=>{const s=P[LS.KEY(x.tel)];return {...x,pic:okPic(s)?s:''}})};
/* the shared file first, and only then the screen */
async function change(op,done){if(busy)return;busy=true;try{take(await AD.save(store,op,me,boss));say(done)}catch(e){try{take((await store.read()).doc)}catch{}throw e}finally{busy=false;join();const y=scrollY;draw();scrollTo(0,y)}}
/* a new contact, or a correction of one that was added here */
function edit(x){const d=$('ed'),v=k=>esc(k==='pr'?(x?.pr||[]).join(', '):x?.[k]||''),kind=x?.kind||(KIND[tab]&&tab!=='rest'?tab:tab==='rest'?'lead':''),inp=(k,l,a='',w='')=>`<label class="${w}">${l}<input name="${k}" value="${v(k)}" maxlength="150" autocomplete="off" ${a}></label>`;let warned='';
  d.innerHTML=`<h2 id="edh">${x?'תיקון פרטים':'איש קשר חדש'}</h2><form novalidate><div class="frm">${inp('name','שם')}<label>סוג<select name="kind">${opts([['','בחירה'],['cust','לקוח/ה'],['contr','קבלן'],['pro','יועץ/ת'],['supp','ספק'],['lead','מתעניין/ת']],kind)}</select></label>${inp('tel','טלפון','type="tel" dir="ltr"')}${inp('mail','מייל','type="email" dir="ltr"')}${inp('role','תחום או תפקיד','list="rl"')}${inp('org','חברה')}${inp('addr','כתובת')}${inp('city','יישוב','list="ct"')}${inp('pr','מספר פרויקט, אם יש','inputmode="numeric"','w')}</div>
  <datalist id="rl">${uniq(D.people.filter(p=>p.kind!=='emp').flatMap(LS.roles)).map(([r])=>`<option value="${esc(r)}">`).join('')}</datalist><datalist id="ct">${uniq(D.people.map(p=>p.city)).map(([r])=>`<option value="${esc(r)}">`).join('')}</datalist><p id="edm" role="alert"></p><div class="act"><button class="btn">שמירה</button><button type="button" class="lnk" id="edx">ביטול</button></div></form>`;
  $('edx').onclick=()=>d.close();d.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=d.querySelector('.btn');let c;try{c=AD.clean(Object.fromEntries(new FormData(e.target)))}catch(q){$('edm').textContent=q.message;return}
    const s=AD.same(D.people,c,x?.id),k=JSON.stringify(c);if(s&&warned!==k){warned=k;$('edm').textContent=`כבר יש איש קשר דומה: ${[s.name,label(s),s.tel].filter(Boolean).join(', ')}. לשמור בכל זאת? לחיצה נוספת על שמירה.`;return}
    b.disabled=true;try{await change(x?{id:x.id,set:c,was:x.upAt||''}:{add:{id:'n'+(crypto.randomUUID?.()||Date.now()+Math.random().toString(36).slice(2)),...c}},x?'התיקון נשמר':'איש הקשר נוסף');d.close();const g=grp(c);if(!x){if(tab===g){f={q:c.name};draw()}else{pend={q:c.name};location.hash=g}}}catch(q){$('edm').textContent=q.message}b.disabled=false};
  d.showModal();d.querySelector('[name=name]').focus()}
$('add').onclick=()=>edit();
/* what is on the screen now, or a whole group */
function doExport(){const set=(name,L)=>({name,cols:[['שם','t'],['סוג','t'],['תחום או תפקיד','t'],['חברה או מחלקה','t'],['טלפון','t'],['מייל','t'],['כתובת','t'],['יישוב','t'],['פרויקט','t']],when:null,dims:[1,2,7],sum:[],rows:LS.sort(L,'').map(x=>[x.name,label(x),x.role,x.org,x.tel,x.mail,x.addr,x.city,x.pr.join(', ')])});
  const sets={now:set(tab==='home'?'כל אנשי הקשר':KIND[tab][0]+', מה שמוצג עכשיו',list())};for(const k in KIND)sets[k]=set(KIND[k][0],of(k));XP.open({title:'אנשי קשר',first:'now',asof:$('asof').textContent,sets,notes:()=>[]})}
$('export').onclick=$('export2').onclick=doExport;$('refresh').onclick=()=>load&&run();
function gate(text,label,fn){app.innerHTML=`<div class="gate"><p>${esc(text)}</p>${label?`<button class="btn">${label}</button>`:''}</div>`;if(label)app.querySelector('button').onclick=fn}
async function run(){try{const [d,s]=await Promise.all([load(),store.read()]),again=!!D;odoo=d.people;D={...d};take(s.doc);if(!window.DEMO)boss=(d.managers||[]).includes(mail);join();if(again){const y=scrollY;draw();scrollTo(0,y)}else go()}catch(e){D?say(e.message,1):gate(e.message,'לנסות שוב',run)}}
const C=window.CFG||{};let mail='';
async function start(){
  if(window.DEMO){load=async()=>window.DEMO;store=AD.local('contacts-dashboard-draft');me='טיוטה';boss=true;$('who').textContent='טיוטה';return run()}
  const m=new msal.PublicClientApplication({auth:{clientId:C.clientId,authority:'https://login.microsoftonline.com/'+C.tenantId,redirectUri:C.redirectUri},cache:{cacheLocation:'localStorage'}}),login=()=>m.loginRedirect({scopes:C.scopes});
  try{await m.initialize();const r=await m.handleRedirectPromise();if(r?.account)m.setActiveAccount(r.account)}catch(e){return gate('הכניסה לא הצליחה: '+e.message,'כניסה עם Microsoft',login)}
  const a=m.getActiveAccount()||m.getAllAccounts()[0];if(!a)return gate('נכנסים עם חשבון ה-Microsoft של החברה.','כניסה עם Microsoft',login);m.setActiveAccount(a);me=a.name||a.username;mail=String(a.username||'').toLowerCase();$('who').innerHTML=`${esc(me)} · <button id="out">יציאה</button>`;$('out').onclick=()=>m.logoutRedirect();
  const token=async()=>{try{return (await m.acquireTokenSilent({scopes:C.scopes,account:a})).accessToken}catch(e){if(e instanceof msal.InteractionRequiredAuthError)await m.acquireTokenRedirect({scopes:C.scopes,account:a});throw e}};store=AD.graph(C,token);
  load=async()=>{const r=await fetch(`https://graph.microsoft.com/v1.0/drives/${C.driveId}/items/${C.itemId}/content`,{headers:{Authorization:'Bearer '+await token()},cache:'no-store'});
    if(!r.ok)throw new Error([403,404].includes(r.status)?'אין לך הרשאה לדשבורד הזה. אפשר לפנות למשרד.':'שגיאה מול Microsoft ('+r.status+')');const d=await r.json();if(d.schema!==1)throw new Error('קובץ הנתונים לא תקין');return d};
  await run()}
start().catch(e=>gate('הדף לא נטען: '+e.message,'לנסות שוב',()=>location.reload()));
