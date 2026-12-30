/* Contacts that the team adds here: one shared JSON file, apart from Odoo's. A save = read the newest file, change one contact in it, write only if the file is
   still that version, otherwise read again (as the tasks of projects-dashboard). In the draft: this browser only. Tested in tests/added.test.js */
(function(root){
const FIELDS=['kind','name','role','org','tel','mail','addr','city','pr'],KINDS=['cust','contr','pro','supp','lead'];   // no employees: they come from Odoo only (D-003)
const K=t=>String(t||'').replace(/\D/g,'').replace(/^(972|0)/,''),nm=s=>String(s||'').toLowerCase().replace(/[^\p{L}\d]/gu,'');
const phone=t=>{const k=K(t);return /^[57]\d{8}$/.test(k)?`0${k.slice(0,2)}-${k.slice(2)}`:/^[23489]\d{7}$/.test(k)?`0${k[0]}-${k.slice(1)}`:String(t||'').trim()};
/* the form -> a contact, or an error that says what to fix */
function clean(o){const x={};for(const f of FIELDS)x[f]=String(o[f]||'').replace(/\s+/g,' ').trim().slice(0,150);
  if(!x.name)throw new Error('חסר שם');if(!KINDS.includes(x.kind))throw new Error('צריך לבחור סוג');if(!x.tel&&!x.mail)throw new Error('צריך טלפון או מייל');
  if(x.tel&&!/^\*?\d{4,15}$/.test(x.tel.replace(/[\s\-+()]/g,'')))throw new Error('מספר הטלפון לא תקין');if(x.mail&&!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(x.mail))throw new Error('כתובת המייל לא תקינה');
  const p=x.pr.split(/[\s,]+/).filter(Boolean);if(p.some(n=>!/^[1-9]\d{4}$/.test(n)))throw new Error('מספר פרויקט הוא 5 ספרות');return {...x,tel:phone(x.tel),mail:x.mail.toLowerCase(),pr:p}}
/* who is already in the book with this phone, mail or name */
const same=(L,x,id)=>L.find(y=>y.id!==id&&(x.tel&&K(y.tel)===K(x.tel)||x.mail&&y.mail===x.mail||nm(y.name)===nm(x.name)));
/* when someone puts the contact in Odoo too, Odoo's card is the one that stays */
const merge=(all,mine,hidden=[],asks={})=>{const off=new Set(hidden.map(h=>h.id)),odoo=all.filter(x=>!off.has(x.id)).map(x=>asks[x.id]?{...x,ask:asks[x.id]}:x);const h=new Set(odoo.map(x=>nm(x.name)+'|'+K(x.tel)));return [...odoo,...mine.filter(x=>!h.has(nm(x.name)+'|'+K(x.tel))).map(x=>({...x,added:true}))]};
/* Odoo's contacts are not touched: a deleted one is only written in `hidden`, and a request to delete one in `asks`. op: {hide, name, kind} | {askHide} | {keepOdoo} | {back}: an id each */
const NO='רק מנהלים יכולים למחוק איש קשר';
function odooOp(doc,op,who,at,boss){const asks={...(doc.asks||{})},hidden=doc.hidden||[];
  if(op.askHide){if(!asks[op.askHide])asks[op.askHide]={by:who,at};return {...doc,asks}}
  if(!boss)throw new Error(NO);
  if(op.keepOdoo){delete asks[op.keepOdoo];return {...doc,asks}}
  if(op.hide){delete asks[op.hide];return {...doc,asks,hidden:hidden.some(h=>h.id===op.hide)?hidden:[...hidden,{id:op.hide,name:op.name,kind:op.kind,delBy:who,delAt:at}]}}
  if(hidden.some(h=>h.id===op.back))return {...doc,hidden:hidden.filter(h=>h.id!==op.back)};
  const g=(doc.gone||[]).find(p=>p.id===op.back);if(!g)return doc;const {delBy,delAt,ask,...p}=g;return {...doc,people:[...doc.people,p],gone:doc.gone.filter(x=>x!==g)}}
/* op: {add} | {id, set, was} | {id, ask:true} asks a manager to delete | {id, ask:false} the manager keeps it | {id, del:true} a manager only */
function apply(doc,op,who,at,boss){if(op.del&&!boss)throw new Error(NO);doc=structuredClone(doc);if(op.hide||op.askHide||op.keepOdoo||op.back)return odooOp(doc,op,who,at,boss);
  if(op.add){if(!doc.people.some(p=>p.id===op.add.id))doc.people.push({...op.add,by:who,at});return doc}
  const i=doc.people.findIndex(p=>p.id===op.id);if(i<0){if(op.del)return doc;throw new Error('איש הקשר הזה כבר נמחק')}
  if(op.del){doc.gone=[...(doc.gone||[]),{...doc.people[i],delBy:who,delAt:at}].slice(-200);doc.people.splice(i,1);return doc}
  if('ask' in op){const {ask,...p}=doc.people[i];if(op.ask)doc.people[i]={...p,ask:ask||{by:who,at}};else{if(!boss)throw new Error('רק מנהלים יכולים לדחות בקשת מחיקה');doc.people[i]=p}return doc}
  if((doc.people[i].upAt||'')!==(op.was||''))throw new Error('מישהו אחר תיקן את הכרטיס הזה בינתיים. הכרטיס עודכן, אפשר לפתוח אותו שוב');
  doc.people[i]={...doc.people[i],...op.set,upBy:who,upAt:at};return doc}
async function save(store,op,who,boss,wait=n=>new Promise(r=>setTimeout(r,150+Math.random()*350*n))){
  for(let i=1;i<6;i++){const {doc,tag}=await store.read(),next=apply(doc,op,who,new Date().toISOString(),boss);if(await store.write(next,tag))return next;await wait(i)}
  throw new Error('הקובץ עסוק כרגע. לא נשמר, אפשר לנסות שוב בעוד רגע')}
function local(key){let m=null;return {async read(){try{m=JSON.parse(localStorage.getItem(key))||m}catch{}return {doc:m&&Array.isArray(m.people)?m:{schema:1,people:[]},tag:1}},async write(d){m=d;try{localStorage.setItem(key,JSON.stringify(d))}catch{}return true}}}
const check=d=>{if(d?.schema!==1||!Array.isArray(d.people))throw new Error('קובץ אנשי הקשר החדשים לא תקין');return d};
function graph(C,token){const url=`https://graph.microsoft.com/v1.0/drives/${C.driveId}/items/${C.addedId}`;
  const call=async(u,o={})=>{const r=await fetch(u,{...o,cache:'no-store',headers:{Authorization:'Bearer '+await token(),...o.headers}});if(!r.ok&&![409,412,423].includes(r.status))throw new Error([403,404].includes(r.status)?'אין לך הרשאה לאנשי הקשר החדשים. אפשר לפנות למשרד.':'שגיאה מול Microsoft ('+r.status+')');return r};
  return {async read(){const tag=(await (await call(url+'?$select=eTag')).json()).eTag;return {doc:check(await (await call(url+'/content')).json()),tag}},
    async write(d,tag){return (await call(url+'/content',{method:'PUT',headers:{'If-Match':tag,'Content-Type':'application/json'},body:JSON.stringify(d,null,1)})).ok}}}
const E={clean,graph,same,merge,apply,save,local,phone};if(typeof module!=='undefined')module.exports=E;else root.AD=E;
})(globalThis);
