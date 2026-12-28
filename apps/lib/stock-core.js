// 주식 공부 프로그램 계산. 원본 윈도우판 scoring.py·paper.py 와 같은 기준에서 총점과 순위를 뺐다. 시험: test_stock.mjs
// 회사: {c:종목코드,n:이름,m:시장,p:종가,s:상장주식수,f:[[연도,매출,영업이익,순이익,자산,부채,자본],…],h:[주간 종가…]}
const div=(a,b)=>a==null||b==null||b===0?null:a/b;
export const cagr=(a,b,y)=>a>0&&b>0&&y>0?Math.pow(b/a,1/y)-1:null;
export function metrics(x){const f=x.f||[],l=f.at(-1),m={roe:null,opm:null,rev:null,ni:null,debt:null,per:null,pbr:null,pos:null};
  if(l){const[,sale,op,ni,,debt,eq]=l,e=eq>0?eq:null;m.roe=div(ni,e);m.opm=sale>0?div(op,sale):null;m.debt=div(debt,e);const a=f[0];if(f.length>=3){m.rev=cagr(a[1],sale,l[0]-a[0]);m.ni=cagr(a[3],ni,l[0]-a[0])}
    const cap=x.p*x.s;if(cap>0){if(ni>0)m.per=cap/ni;if(e)m.pbr=cap/e}}
  const h=(x.h||[]).filter(v=>v>0);if(h.length>=20){const lo=Math.min(...h),hi=Math.max(...h);m.pos=hi>lo?(x.p-lo)/(hi-lo):null}return m}
// 비교한 회사들 가운데 위치 0~100 (같은 값은 가운데로)
export function rank(v,L,high){if(v==null)return null;const A=L.filter(z=>z!=null);if(A.length<3)return null;const lo=A.filter(z=>z<v).length,eq=A.filter(z=>z===v).length,p=(lo+eq/2)/A.length*100;return Math.round(high?p:100-p)}
export const CATS=[['profit','돈을 버는 힘',[['roe',1],['opm',1]]],['growth','커지는 속도',[['rev',1],['ni',1]]],['safe','빚 부담',[['debt',0]]],['price','이익에 견준 주가',[['per',0],['pbr',0]]]];
export function place(all){const M=all.map(metrics),col=k=>M.map(m=>m[k]),C=Object.fromEntries(['roe','opm','rev','ni','debt','per','pbr'].map(k=>[k,col(k)]));
  return all.map((x,i)=>{const o={m:M[i]};for(const[k,,L]of CATS){const v=L.map(([a,h])=>rank(M[i][a],C[a],h)).filter(z=>z!=null);o[k]=v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):null}if(o.m.per==null)o.price=null;return o})}
export const word=v=>v==null?'계산 안 됨':v>=80?'높은 편':v>=60?'조금 높음':v>=40?'가운데':v>=20?'조금 낮음':'낮은 편';
export const wordOf=(k,v)=>v==null?'계산 안 됨':k==='safe'?(v>=60?'적은 편':v>=40?'가운데':'많은 편'):k==='price'?(v>=60?'낮은 편':v>=40?'가운데':'높은 편'):word(v);
// 모의투자: 실제 주문 없음. 비용은 가정(수수료 0.015%, 팔 때 세금 0.20%)
export const FEE={buy:.00015,sell:.00015+.002};
export function account(P,price){let cash=P.start;const H={};for(const t of P.trades){const g=t.q*t.p;if(t.side==='buy'){cash-=g+t.fee;const h=H[t.c]??={c:t.c,n:t.n,q:0,cost:0};h.q+=t.q;h.cost+=g+t.fee}else{cash+=g-t.fee;const h=H[t.c];h.cost-=h.cost/h.q*t.q;h.q-=t.q}}
  const L=Object.values(H).filter(h=>h.q>0).map(h=>{const now=price(h.c)??h.cost/h.q,v=h.q*now;return{...h,now,known:price(h.c)!=null,value:v,avg:h.cost/h.q,pnl:v-h.cost,rate:(v-h.cost)/h.cost}}).sort((a,b)=>b.value-a.value),inv=L.reduce((s,h)=>s+h.value,0);return{cash,list:L,invested:inv,total:cash+inv,rate:(cash+inv)/P.start-1}}
export function trade(P,x,side,q,date){q=Math.trunc(q);if(!(q>0))throw Error('몇 주인지 적어 주세요.');const a=account(P,()=>null),g=q*x.p,fee=Math.round(+(g*FEE[side]).toFixed(6));if(side==='buy'&&g+fee>a.cash)throw Error('남은 가상 돈이 모자랍니다.');if(side==='sell'&&(a.list.find(h=>h.c===x.c)?.q||0)<q)throw Error('가진 주식보다 많이 팔 수 없습니다.');P.trades.push({c:x.c,n:x.n,side,q,p:x.p,fee,date})}
export const big=n=>{if(n==null)return'-';const s=n<0?'-':'',a=Math.abs(n);return a>=1e12?s+(a/1e12).toLocaleString('ko-KR',{maximumFractionDigits:a>=1e13?0:1})+'조':a>=1e8?s+Math.round(a/1e8).toLocaleString('ko-KR')+'억':s+Math.round(a/1e4).toLocaleString('ko-KR')+'만'};
