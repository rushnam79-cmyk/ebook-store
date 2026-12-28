// 웹 장부 3종의 계산 (원본 윈도우 프로그램 core.py 와 같은 기준). test_led.mjs 로 확인한다.
const n0=v=>Math.max(0,Math.trunc(Number(v)||0)),r0=v=>Math.max(0,Number(v)||0),rnd=x=>Math.round(Number(x.toFixed(6)));
export const ymd=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const today=(add=0)=>{const d=new Date();d.setDate(d.getDate()+add);return ymd(d)};
export const won=v=>new Intl.NumberFormat('ko-KR').format(Math.round(v||0))+'원';
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!isNaN(Date.parse(s));

export function settle(j){const s=n0(j.supply),vat=j.vat?rnd(s*.1):0,total=s+vat,hold=rnd(s*r0(j.hold)/100),fee=rnd(total*r0(j.fee)/100),due=Math.max(0,total-hold-fee),cost=n0(j.cost);
  return{supply:s,vat,total,hold,fee,due,cost,profit:due-cost,left:Math.max(0,due-n0(j.paid))}}
export function recvStatus(due,paid,date,now=today()){due=n0(due);paid=n0(paid);if(due===0||paid>=due)return'입금 완료';if(paid>0)return'일부 입금';if(isDate(date)&&date<now)return'기한 초과';return'입금 대기'}
export function phone(v){const d=String(v||'').replace(/\D/g,'');return d.length===11?`${d.slice(0,3)}-${d.slice(3,7)}-${d.slice(7)}`:d.length===10?(d.startsWith('02')?`02-${d.slice(2,6)}-${d.slice(6)}`:`${d.slice(0,3)}-${d.slice(3,6)}-${d.slice(6)}`):String(v||'').trim()}
export const remind=(name,title,left,date,acct)=>`안녕하세요, ${name||'고객'}님.\n‘${title}’ 작업 대금 중 미입금액 ${won(left)}이 확인되어 안내드립니다.${date?` 입금 예정일은 ${date}입니다.`:''}${acct?`\n입금 계좌: ${acct}`:''}\n확인 후 입금 부탁드립니다. 이미 입금하셨다면 이 메시지는 무시해 주세요. 감사합니다.`;

export function sale(s){const q=n0(s.qty),gross=n0(s.price)*q,goods=n0(s.unit)*q,fee=rnd(gross*r0(s.fee)/100),ship=n0(s.ship),ret=n0(s.ret),cost=goods+fee+n0(s.ad)+ship+n0(s.pack)+ret+n0(s.etc),pay=Math.max(0,gross-fee-ship-ret),profit=gross-cost;
  return{gross,goods,fee,cost,pay,profit,margin:gross?profit/gross*100:0,left:Math.max(0,pay-n0(s.paid))}}
export function payStatus(pay,paid,date,now=today()){if(n0(paid)>=n0(pay))return'정산 완료';if(n0(paid)>0)return'일부 정산';if(isDate(date)&&date<now)return'정산 지연';return'정산 예정'}
// 재고: 실제로 뺀 수(taken)를 기록해 두고, 고치거나 지울 때 그만큼만 되돌린다
export function putSale(db,rec,id){const back=o=>{const p=o&&db.products.find(p=>p.id===o.product);if(p)p.stock+=o.taken||0},old=id&&db.sales.find(s=>s.id===id);back(old);const p=db.products.find(p=>p.id===rec.product),taken=p?Math.min(p.stock,n0(rec.qty)):0;if(p)p.stock-=taken;
  if(old)Object.assign(old,rec,{taken});else db.sales.unshift({...rec,id:newId(),taken});return p&&taken<n0(rec.qty)?n0(rec.qty)-taken:0}
export function dropSale(db,id){const o=db.sales.find(s=>s.id===id),p=o&&db.products.find(p=>p.id===o.product);if(p)p.stock+=o.taken||0;db.sales=db.sales.filter(s=>s.id!==id)}
export const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

export const CATS=['영수증','세금계산서','계약서','보증서','보험','고지서','증명서','기타'];
export function infer(file,now=today()){const stem=file.replace(/\.[^.]+$/,'').normalize('NFC'),low=stem.toLowerCase(),K={영수증:['영수증','receipt','결제'],세금계산서:['세금계산서','invoice'],계약서:['계약','contract'],보증서:['보증','warranty'],보험:['보험','insurance'],고지서:['고지','납부','bill'],증명서:['증명','certificate']};
  const cat=Object.keys(K).find(k=>K[k].some(w=>low.includes(w)))||'기타',d=stem.match(/(?<!\d)(20\d{2})[-_. ]?(0[1-9]|1[0-2])[-_. ]?([0-2]\d|3[01])(?!\d)/),a=stem.match(/(?<!\d)(\d{1,3}(?:,\d{3})+|\d{4,})\s*원/);
  return{title:stem.replace(/[_-]+/g,' ').trim()||'문서',cat,date:d?`${d[1]}-${d[2]}-${d[3]}`:now,amount:a?+a[1].replace(/,/g,''):0}}
export function expiry(date,now=today()){if(!date)return['만료일 없음',null];if(!isDate(date))return['날짜 오류',null];const n=Math.round((Date.parse(date)-Date.parse(now))/864e5);return[n<0?'만료됨':n<=30?'곧 만료':'유효',n]}
export const safeName=v=>(String(v||'').trim().replace(/[\\/:*?"<>|\x00-\x1f]+/g,'_').replace(/\s+/g,' ').replace(/^[ .]+|[ .]+$/g,'').slice(0,80))||'문서';
export function placeOf(d,used){const y=isDate(d.date)?d.date.slice(0,4):'날짜미상',ext=(d.file.match(/\.[^.]+$/)||[''])[0].toLowerCase(),base=`${safeName(d.cat)}/${y}/${d.date?d.date+'_':''}${safeName(d.title)}`;let p=base+ext,i=2;while(used.has(p))p=`${base}_${i++}${ext}`;used.add(p);return p}

// 압축하지 않는 ZIP 만들기·읽기 (백업용)
const T=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?3988292384^c>>>1:c>>>1;t[i]=c>>>0}return t})();
export const crc=a=>{let c=~0;for(let i=0;i<a.length;i++)c=T[(c^a[i])&255]^c>>>8;return~c>>>0};
export function zip(files){const E=new TextEncoder,out=[],cen=[];let off=0;for(const f of files){const n=E.encode(f.name),c=crc(f.data),h=new DataView(new ArrayBuffer(30)),d=new DataView(new ArrayBuffer(46)),L=f.data.length;
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,2048,true);h.setUint16(12,33,true);h.setUint32(14,c,true);h.setUint32(18,L,true);h.setUint32(22,L,true);h.setUint16(26,n.length,true);
  d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,2048,true);d.setUint16(14,33,true);d.setUint32(16,c,true);d.setUint32(20,L,true);d.setUint32(24,L,true);d.setUint16(28,n.length,true);d.setUint32(42,off,true);
  out.push(new Uint8Array(h.buffer),n,f.data);cen.push(new Uint8Array(d.buffer),n);off+=30+n.length+L}
  const cs=cen.reduce((s,x)=>s+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);return[...out,...cen,new Uint8Array(e.buffer)]}
export function unzip(a){const v=new DataView(a.buffer,a.byteOffset,a.length),D=new TextDecoder;let i=a.length-22;while(i>=0&&v.getUint32(i,true)!==0x06054b50)i--;if(i<0)throw Error('백업 파일이 아닙니다');let n=v.getUint16(i+10,true),p=v.getUint32(i+16,true);const r={};
  while(n--){if(v.getUint16(p+10,true)!==0)throw Error('다른 프로그램으로 다시 압축한 파일은 읽을 수 없습니다');const L=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),o=v.getUint32(p+42,true),s=o+30+v.getUint16(o+26,true)+v.getUint16(o+28,true),d=a.subarray(s,s+L);if(crc(d)!==v.getUint32(p+16,true))throw Error('백업 파일이 손상되었습니다');r[D.decode(a.subarray(p+46,p+46+nl))]=d;p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true)}return r}
