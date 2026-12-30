/* Search, filter and sort. No screen here, so it is tested on its own (tests/lists.test.js) */
(function(root){
const KEY=t=>String(t||'').replace(/\D/g,'').replace(/^(972|0)/,''),low=s=>String(s||'').toLowerCase().replace(/["'׳״]/g,'');
const letter=n=>{const c=(String(n).match(/[\p{L}\d]/u)||['#'])[0].toUpperCase();return /[א-ת]/.test(c)?c:/[A-Z]/.test(c)?'A-Z':'#'};
/* every word must be somewhere in the card; a word of digits is looked for in the phone too, with or without dashes and 972 */
const hit=(x,q)=>{const words=low(q).split(/\s+/).filter(Boolean);if(!words.length)return true;const text=low([x.name,x.role,x.org,x.mail,x.addr,x.city,x.pr.join(' '),x.tel].join(' ')),t=KEY(x.tel),d=/^[\d\s+\-]+$/.test(q)?KEY(q):'';
  return d.length>3&&t.includes(d)||words.every(w=>text.includes(w)||/^[\d+\-]{4,}$/.test(w)&&t.includes(KEY(w)))};
const MISS={tel:x=>!x.tel,mail:x=>!x.mail,addr:x=>!x.addr&&!['emp','ex'].includes(x.kind),pic:x=>!x.pic};
const roles=x=>[...new Set((x.kind==='emp'?[x.org]:x.role.split(',')).map(s=>s.trim()).filter(Boolean))];
const filter=(L,f,live=[])=>L.filter(x=>hit(x,f.q||'')&&(!f.abc||letter(x.name)===f.abc)&&(!f.role||roles(x).includes(f.role))&&(!f.kind||x.kind===f.kind)&&(!f.city||x.city===f.city)&&(!f.miss||MISS[f.miss](x))&&(!f.pr||(f.pr==='live'?x.pr.some(n=>live.includes(n)):f.pr==='yes'?x.pr.length>0:!x.pr.length)));
const heb=s=>/^[^\p{L}\d]*[א-ת]/u.test(s),he=(a,b)=>(heb(b)-heb(a))||String(a).localeCompare(String(b),'he',{numeric:true}),last=(a,b,k)=>(!k(a)-!k(b))||he(k(a),k(b));   // an empty value goes last
const sort=(L,by)=>[...L].sort((a,b)=>(by==='za'?(heb(b.name)-heb(a.name))||he(b.name,a.name):by==='city'?last(a,b,x=>x.city):by==='role'?last(a,b,x=>roles(x)[0]||''):by==='pr'?last(a,b,x=>x.pr.at(-1)||''):0)||he(a.name,b.name));
const E={KEY,letter,hit,filter,sort,roles};if(typeof module!=='undefined')module.exports=E;else root.LS=E;
})(globalThis);
