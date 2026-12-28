// 웹 장부 3종이 함께 쓰는 화면 도구
import{today}from'./led-core.js';
export const $=(s,p=document)=>p.querySelector(s),$$=(s,p=document)=>[...p.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tt;export function toast(m,bad){const t=$('#toast');t.textContent=m;t.className=bad?'on bad':'on';clearTimeout(tt);tt=setTimeout(()=>t.className='',bad?6000:2800)}
export function store(key,init){const read=()=>{try{const s=localStorage.getItem(key);return s?{...init(),...JSON.parse(s)}:init()}catch(e){return init()}};
  const o={db:read(),save(){try{localStorage.setItem(key,JSON.stringify(o.db));return true}catch(e){toast('저장하지 못했습니다. 브라우저의 저장 공간이나 비공개 창 설정을 확인해 주세요.',1);return false}},reload(){o.db=read()}};
  navigator.storage?.persist?.().catch(()=>{});return o}
export function tabs(show){const go=n=>{$$('[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===n));$$('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==n);show(n)};$$('[data-tab]').forEach(b=>b.onclick=()=>{go(b.dataset.tab);scrollTo(0,0)});return go}
const comma=e=>{const d=e.value.replace(/\D/g,'').slice(0,11);e.value=d?Number(d).toLocaleString('ko-KR'):''};
// fields: [이름,제목,종류,옵션]  종류: text money int rate date select check area
export function form(el,fields,onInput=()=>{}){
  el.innerHTML=fields.map(([k,l,t='text',o={}])=>{const id='f_'+k,w=o.wide||t==='area'?' class="wide"':'';
    if(t==='check')return`<label class="ck wide"><input type="checkbox" id="${id}"><span>${l}</span></label>`;
    const c=t==='select'?`<select id="${id}"></select>`:t==='area'?`<textarea id="${id}" rows="2" maxlength="500" placeholder="${esc(o.ph||'')}"></textarea>`:t==='date'?`<input id="${id}" type="date" max="2099-12-31">`:`<input id="${id}" ${t==='money'||t==='int'?'inputmode="numeric"':t==='rate'?'inputmode="decimal"':''} maxlength="${o.max||80}" autocomplete="off" placeholder="${esc(o.ph||(t==='money'||t==='int'||t==='rate'?'0':''))}">`;
    return`<label${w}><span>${l}${o.must?' <em>필수</em>':''}</span>${c}</label>`}).join('');
  const I=Object.fromEntries(fields.map(f=>[f[0],$('#f_'+f[0],el)]));
  const F={el:I,options(k,L){const v=I[k].value;I[k].innerHTML=L.map(([a,b])=>`<option value="${esc(a)}">${esc(b)}</option>`).join('');if(L.some(x=>x[0]===v))I[k].value=v},
    get(){return Object.fromEntries(fields.map(([k,,t='text'])=>{const e=I[k];return[k,t==='check'?e.checked:t==='money'||t==='int'?+e.value.replace(/\D/g,'')||0:t==='rate'?Math.min(100,Math.max(0,parseFloat(e.value)||0)):e.value.trim()]}))},
    set(o){for(const[k,,t='text']of fields){if(!(k in o))continue;const e=I[k];if(t==='check')e.checked=!!o[k];else if(t==='money'||t==='int')e.value=o[k]?Number(o[k]).toLocaleString('ko-KR'):'';else e.value=o[k]||''}onInput(F.get())}};
  for(const[k,,t,o={}]of fields){if(t==='select'&&o.list)F.options(k,o.list.map(x=>[x,x]));I[k].addEventListener('input',()=>{if(t==='money'||t==='int')comma(I[k]);if(t==='rate')I[k].value=I[k].value.replace(/[^\d.]/g,'');onInput(F.get(),k)})}
  return F}
// 지우기는 두 번 눌러야 한다
export function twice(b,fn,again='한 번 더 누르면 지워집니다'){const old=b.textContent;let t;b.onclick=()=>{if(b.dataset.s){clearTimeout(t);delete b.dataset.s;b.textContent=old;fn();return}b.dataset.s=1;b.textContent=again;t=setTimeout(()=>{delete b.dataset.s;b.textContent=old},4000)}}
export function save(name,parts,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts,{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
export const csvText=R=>'\ufeff'+R.map(r=>r.map(v=>typeof v==='number'?v:'"'+String(v??'').replace(/^([=+\-@\t\r])/,"'$1").replace(/"/g,'""')+'"').join(',')).join('\r\n');
export const csv=(name,R)=>save(name,[csvText(R)],'text/csv;charset=utf-8');
export function month(el,fn){let d=new Date();d.setDate(1);el.innerHTML='<button type="button" aria-label="이전 달">◀</button><b></b><button type="button" aria-label="다음 달">▶</button>';const[a,b]=$$('button',el),p=()=>{$('b',el).textContent=`${d.getFullYear()}년 ${d.getMonth()+1}월`;fn(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`)};a.onclick=()=>{d.setMonth(d.getMonth()-1);p()};b.onclick=()=>{d.setMonth(d.getMonth()+1);p()};return p}
export const cards=L=>L.map(([l,v,c=''])=>`<div class="${c}"><span>${l}</span><b>${v}</b></div>`).join('');
export const chip=(t,m)=>`<i class="chip ${m[t]||''}">${esc(t)}</i>`;
export async function copy(t){try{await navigator.clipboard.writeText(t);toast('복사했습니다. 문자나 카톡에 붙여넣으세요.')}catch(e){prompt('아래 글을 길게 눌러 복사하세요.',t)}}
export function backup(st,app,after){ // 기록만 있는 장부용
  $('#bkSave').onclick=()=>save(`${app}_백업_${today()}.json`,[JSON.stringify({app,date:today(),db:st.db})],'application/json');
  $('#bkLoad').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const j=JSON.parse(await f.text());if(j.app!==app||!j.db)throw 0;const old=st.db;st.db={...old,...j.db};if(st.save()){after();toast('백업을 불러왔습니다.')}else st.db=old}catch(x){toast('이 프로그램의 백업 파일이 아닙니다.',1)}}}
