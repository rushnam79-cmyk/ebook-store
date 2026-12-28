// 펀라이프 회원 기능 (이메일 가입 + 구글 간편 가입). 아래 설정값은 공개되어도 되는 값이며, 실제 보호는 firestore.rules 가 한다.
const V='https://www.gstatic.com/firebasejs/10.14.1/';
const CFG={apiKey:'AIzaSyAR_ZZWcaDCqFN2GYJlxNjw3z5BE2zde2c',authDomain:'funlifebooks.firebaseapp.com',projectId:'funlifebooks',appId:'1:724618775258:web:7d01e989b467a3f4f7b3e3'};
let A,F,auth,db,user=null,member=null,readyR;const ready=new Promise(r=>readyR=r);
const $=(s,p=document)=>p.querySelector(s),el=h=>{const d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild};
const ua=navigator.userAgent,inapp=/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Threads|Barcelona|DaumApps|; wv\)/i.test(ua);
const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const css=`.mb-back{position:fixed;inset:0;z-index:9999;background:rgba(11,17,40,.72);display:flex;align-items:center;justify-content:center;padding:16px}
.mb-box{background:#fff;color:#0B1128;border-radius:20px;max-width:420px;width:100%;max-height:92vh;overflow:auto;padding:28px 24px;font-family:Pretendard,'Malgun Gothic',sans-serif;word-break:keep-all;text-align:left}
.mb-box h2{font-size:23px;font-weight:900;line-height:1.35;margin:0 0 8px;letter-spacing:-.5px;color:#0B1128;border:0;padding:0}.mb-box p{font-size:16px;line-height:1.6;margin:0 0 14px;color:#3D4660}
.mb-box button{font:inherit;cursor:pointer;width:100%;min-height:54px;border-radius:14px;border:0;font-size:18px;font-weight:800;margin-top:8px}
.mb-go{background:#2347F5;color:#fff;display:flex;align-items:center;justify-content:center;gap:10px}.mb-go:disabled{background:#B7BED2;cursor:default}
.mb-x{background:#EEF1F7;color:#0B1128}.mb-box label{display:flex;gap:10px;align-items:flex-start;font-size:16px;line-height:1.5;padding:10px 0;color:#0B1128;font-weight:600;margin:0}
.mb-box input[type=checkbox]{width:22px;height:22px;flex:none;margin:1px 0 0;accent-color:#2347F5}.mb-box a{color:#1F46D8;text-decoration:underline}
.mb-err{color:#C0260F!important;font-weight:700}.mb-mini{font-size:14px!important;color:#5A6480!important;margin:12px 0 0!important}.mb-box button.mb-del{background:none;color:#5A6480;font-size:15px;min-height:40px;text-decoration:underline}
.mb-box label.mb-f{display:block;padding:6px 0;font-size:15px;font-weight:700}.mb-f input{display:block;width:100%;box-sizing:border-box;font:inherit;font-size:17px;font-weight:500;min-height:50px;padding:0 14px;margin-top:5px;border:1.5px solid #B7BED2;border-radius:12px;background:#fff;color:#0B1128}.mb-f input:focus{outline:3px solid #BFD0FF;border-color:#2347F5}
.mb-box label.mb-s{padding:2px 0 6px;font-size:15px;font-weight:500}.mb-or{text-align:center;color:#5A6480;font-size:14px;margin:16px 0 4px}.mb-box button.mb-t{display:inline;width:auto;min-height:44px;margin:0;padding:0 8px;background:none;color:#1F46D8;font-size:16px;text-decoration:underline}.mb-box .mb-g{font-size:16px;min-height:50px}
.mb-chip{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:15px;font-weight:800;cursor:pointer;background:#0B1128;color:#fff;border:0;border-radius:99px;padding:10px 16px;min-height:42px;white-space:nowrap}
.mb-lock{background:#0B1128;color:#fff;border-radius:18px;padding:28px 22px;margin:18px 0;text-align:center;word-break:keep-all}.mb-lock b{display:block;font-size:21px;line-height:1.4}.mb-lock p{color:#C9D0E4;margin:8px 0 16px;font-size:16px}
.mb-lock button{font:inherit;font-size:18px;font-weight:900;background:#C6F24E;color:#0B1128;border:0;border-radius:14px;min-height:54px;padding:0 26px;cursor:pointer}`;
document.head.append(Object.assign(document.createElement('style'),{textContent:css}));

let box;const close=()=>{box&&box.remove();box=null};
function show(h){close();box=el(`<div class="mb-back" role="dialog" aria-modal="true"><div class="mb-box">${h}</div></div>`);document.body.append(box);const f=$('input,button',box);f&&f.focus({preventScroll:true});return box}
const err=m=>{const p=$('.mb-err',box||document);if(p)p.textContent=m};

const boot=(async()=>{
  [A,F]=await Promise.all([import(V+'firebase-auth.js'),import(V+'firebase-firestore-lite.js')]);
  const app=(await import(V+'firebase-app.js')).initializeApp(CFG);auth=A.getAuth(app);auth.languageCode='ko';db=F.getFirestore(app);
  A.onAuthStateChanged(auth,async u=>{if(busy)return;user=u;member=null;if(isOwner())try{localStorage.setItem('fl_novisit','1')}catch(e){}if(u){try{await load()}catch(e){console.warn(e.code)}}paint();readyR()});
})().catch(e=>{console.warn(e);readyR()});

// 회원가입·로그인 → 원래 하려던 일
let busy=false;const OWNER='rushnam79@gmail.com';
const isOwner=()=>!!user&&user.email===OWNER&&user.emailVerified;
const CHECKS=`<label><input type="checkbox" id="mb1"><span>[필수] <a href="/terms.html" target="_blank">이용약관</a>과 <a href="/privacy.html#member" target="_blank">개인정보 수집·이용</a>에 동의합니다</span></label>
<label><input type="checkbox" id="mb2"><span>[필수] 만 14세 이상입니다</span></label>
<label><input type="checkbox" id="mb3"><span>[선택] 새 무료 자료와 강의 소식을 이메일로 받겠습니다</span></label>`;
const MSG={'auth/email-already-in-use':'이미 가입된 이메일입니다. 아래 [로그인]을 눌러 주세요.','auth/invalid-email':'이메일 주소를 다시 확인해 주세요.','auth/weak-password':'비밀번호를 더 길게 적어 주세요.','auth/invalid-credential':'이메일이나 비밀번호가 맞지 않습니다.','auth/wrong-password':'이메일이나 비밀번호가 맞지 않습니다.','auth/user-not-found':'이메일이나 비밀번호가 맞지 않습니다.','auth/too-many-requests':'여러 번 틀려 잠시 막혔습니다. 조금 뒤 다시 해 주세요.','auth/network-request-failed':'인터넷 연결을 확인해 주세요.','auth/popup-closed-by-user':'창이 닫혔습니다. 다시 눌러 주세요.','auth/cancelled-popup-request':'창이 닫혔습니다. 다시 눌러 주세요.','auth/popup-blocked':'팝업이 막혔습니다. 팝업을 허용하고 다시 눌러 주세요.'};
const say=e=>MSG[e.code]||'처리하지 못했습니다. 잠시 뒤 다시 해 주세요. ('+(e.code||e.message)+')';
async function save(name,marketing){const m={name:name.trim().slice(0,40),email:user.email,terms:true,age14:true,marketing,verified:user.emailVerified};
  await user.getIdToken(true);await F.setDoc(F.doc(db,'members',user.uid),{...m,createdAt:F.serverTimestamp()});member=m;window.flv&&flv('sign_up')}
async function load(){const d=await F.getDoc(F.doc(db,'members',user.uid));member=d.exists()?d.data():null;
  if(member&&!member.verified&&user.emailVerified){try{await user.getIdToken(true);await F.updateDoc(F.doc(db,'members',user.uid),{verified:true});member.verified=true}catch(e){}}}

export async function need(why){
  await ready;if(user&&member)return true;
  return new Promise(res=>{
    const cancel=()=>{busy=false;close();res(false)},done=()=>{busy=false;close();paint();res(true)};
    if(!auth){show('<h2>회원 기능을 불러오지 못했습니다</h2><p>인터넷 연결을 확인하고 새로고침해 주세요.</p><button class="mb-x" id="mbno">닫기</button>');$('#mbno').onclick=cancel;return}
    const google=()=>`<div class="mb-or">또는</div><button type="button" class="mb-x mb-g" id="mbg">구글로 간편 가입·로그인</button>`;
    const bindG=()=>{const b=$('#mbg');b.onclick=async()=>{if(inapp)return openOut();b.disabled=true;busy=true;err('');try{user=(await A.signInWithPopup(auth,new A.GoogleAuthProvider())).user;await load();member?done():agree()}catch(e){busy=false;b.disabled=false;err(say(e))}}};
    const openOut=()=>{const k=/KAKAOTALK/i.test(ua);
      show(`<h2>다른 브라우저에서 열어 주세요</h2><p>지금 보시는 앱 안에서는 구글로 가입할 수 없습니다. 이메일로 가입하시거나, 크롬·사파리·삼성 인터넷에서 열어 주세요.</p><button class="mb-go" id="mbem">이메일로 가입하기</button><button class="mb-x" id="mbk">${k?'다른 브라우저로 열기':'주소 복사하기'}</button><p class="mb-err"></p>`);
      $('#mbem').onclick=join;$('#mbk').onclick=async()=>{if(k){location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(location.href);return}try{await navigator.clipboard.writeText(location.href);$('#mbk').textContent='복사했습니다. 브라우저에 붙여넣어 주세요'}catch(e){err('주소: '+location.href)}}};
    const agree=()=>{
      show(`<h2>펀라이프 회원가입</h2><p>${esc(user.email)}</p><form><label class="mb-f">이름<input id="mbn" autocomplete="name" maxlength="40" required value="${esc(user.displayName)}"></label>${CHECKS}<p class="mb-err"></p><button class="mb-go">가입하기</button><button type="button" class="mb-x" id="mbno">취소</button></form>`);
      $('form',box).onsubmit=async e=>{e.preventDefault();if(!$('#mbn').value.trim())return err('이름을 적어 주세요.');if(!$('#mb1').checked||!$('#mb2').checked)return err('필수 항목 두 가지에 체크해 주세요.');const g=$('.mb-go',box);g.disabled=true;try{await save($('#mbn').value,$('#mb3').checked);done()}catch(x){g.disabled=false;err(say(x))}};
      $('#mbno').onclick=async()=>{try{await A.deleteUser(user)}catch(e){await A.signOut(auth)}cancel()}};
    const join=()=>{
      show(`<h2>펀라이프 회원가입</h2><p>${esc(why&&why!==LOGIN?why:'가입하면 무료 자료와 프로그램을 쓸 수 있습니다')}</p><form novalidate>
      <label class="mb-f">이름<input id="mbn" autocomplete="name" maxlength="40"></label><label class="mb-f">이메일<input id="mbe" type="email" inputmode="email" autocomplete="email" autocapitalize="off" placeholder="예: name@naver.com"></label>
      <label class="mb-f">비밀번호 (8자 이상)<input id="mbp" type="password" autocomplete="new-password"></label><label class="mb-s"><input type="checkbox" id="mbs"><span>비밀번호 보기</span></label>${CHECKS}
      <p class="mb-err" role="alert"></p><button class="mb-go">가입하기</button></form>${google()}<p class="mb-mini">이미 회원이신가요? <button type="button" class="mb-t" id="mbl">로그인</button></p><button type="button" class="mb-del" id="mbno">닫기</button>`);
      $('#mbs').onchange=e=>$('#mbp').type=e.target.checked?'text':'password';$('#mbl').onclick=login;$('#mbno').onclick=cancel;bindG();
      $('form',box).onsubmit=async e=>{e.preventDefault();const n=$('#mbn').value.trim(),m=$('#mbe').value.trim(),p=$('#mbp').value;
        if(!n)return err('이름을 적어 주세요.');if(!/^\S+@\S+\.\S+$/.test(m))return err('이메일 주소를 다시 확인해 주세요.');if(p.length<8)return err('비밀번호는 8자 이상으로 적어 주세요.');if(!$('#mb1').checked||!$('#mb2').checked)return err('필수 항목 두 가지에 체크해 주세요.');
        const g=$('.mb-go',box);g.disabled=true;g.textContent='가입하는 중…';busy=true;const mk=$('#mb3').checked;
        try{user=(await A.createUserWithEmailAndPassword(auth,m,p)).user;try{await save(n,mk)}catch(x){try{await A.deleteUser(user)}catch(y){}user=null;throw x}
          A.sendEmailVerification(user).catch(()=>{});paint();show(`<h2>가입이 끝났습니다</h2><p>${esc(n)}님, 환영합니다. 지금 바로 쓰실 수 있습니다.</p><p>${esc(m)}로 확인 메일을 보냈습니다. 메일 속 주소를 한 번 눌러 주시면 비밀번호를 잊었을 때 다시 찾을 수 있습니다. 안 보이면 스팸함도 확인해 주세요.</p><button class="mb-go" id="mbok">계속하기</button>`);$('#mbok').onclick=done}
        catch(x){busy=false;g.disabled=false;g.textContent='가입하기';err(say(x))}}};
    const login=()=>{
      show(`<h2>펀라이프 로그인</h2><form novalidate><label class="mb-f">이메일<input id="mbe" type="email" inputmode="email" autocomplete="username" autocapitalize="off"></label><label class="mb-f">비밀번호<input id="mbp" type="password" autocomplete="current-password"></label>
      <p class="mb-err" role="alert"></p><button class="mb-go">로그인</button></form><button type="button" class="mb-del" id="mbr">비밀번호를 잊었어요</button>${google()}<p class="mb-mini">처음이신가요? <button type="button" class="mb-t" id="mbj">회원가입</button></p><button type="button" class="mb-del" id="mbno">닫기</button>`);
      $('#mbj').onclick=join;$('#mbno').onclick=cancel;bindG();
      $('#mbr').onclick=async()=>{const m=$('#mbe').value.trim();if(!/^\S+@\S+\.\S+$/.test(m))return err('위 칸에 가입한 이메일을 먼저 적고 다시 눌러 주세요.');try{await A.sendPasswordResetEmail(auth,m);err('가입된 이메일이면 비밀번호를 새로 정하는 메일이 갑니다. 스팸함도 확인해 주세요.')}catch(e){err(say(e))}};
      $('form',box).onsubmit=async e=>{e.preventDefault();const g=$('.mb-go',box);g.disabled=true;busy=true;try{user=(await A.signInWithEmailAndPassword(auth,$('#mbe').value.trim(),$('#mbp').value)).user;await load();member?done():agree()}catch(x){busy=false;g.disabled=false;err(say(x))}}};
    if(user)return agree();
    why===LOGIN?login():join();
  });
}
const LOGIN='login';

function account(){
  show(`<h2>${esc(member.name)}님</h2><p>${esc(user.email)}</p>${isOwner()?'<p><a href="/member/admin.html"><b>회원 명단 보기</b></a> (관리자)</p>':''}<label><input type="checkbox" id="mbm" ${member.marketing?'checked':''}><span>새 무료 자료와 강의 소식을 이메일로 받기</span></label><p class="mb-err" role="alert"></p>
  <button class="mb-go" id="mbno">닫기</button><button class="mb-x" id="mbout">로그아웃</button><button class="mb-del" id="mbdel">회원 탈퇴</button>`);
  $('#mbno').onclick=close;$('#mbout').onclick=async()=>{await A.signOut(auth);close()};
  $('#mbm').onchange=async e=>{const v=e.target.checked;try{await F.updateDoc(F.doc(db,'members',user.uid),{marketing:v});member.marketing=v;err(v?'소식을 받습니다.':'소식을 받지 않습니다.')}catch(x){e.target.checked=!v;err('바꾸지 못했습니다.')}};
  $('#mbdel').onclick=async()=>{const b=$('#mbdel');if(b.dataset.s!=='1'){b.dataset.s='1';b.textContent='한 번 더 누르면 탈퇴되고 회원 정보가 지워집니다';return}
    try{if(Date.now()-Date.parse(user.metadata.lastSignInTime)>24e4){if(user.providerData.some(p=>p.providerId==='google.com'))await A.reauthenticateWithPopup(user,new A.GoogleAuthProvider());else return err('안전을 위해 로그아웃한 뒤 다시 로그인하고 탈퇴를 눌러 주세요.')}
      await F.deleteDoc(F.doc(db,'members',user.uid));await A.deleteUser(user);close()}catch(e){err('탈퇴하지 못했습니다. ('+e.code+')')}};
}

async function download(a){
  if(!await need('가입하면 자료를 모두 무료로 받을 수 있습니다'))return;const old=a.textContent;a.textContent='받는 중…';
  try{const id=a.dataset.file,d=await F.getDoc(F.doc(db,'files',id));if(!d.exists())throw{code:'파일 준비 중'};const n=d.data().parts,ps=await Promise.all(Array.from({length:n},(_,i)=>F.getDoc(F.doc(db,'files',id,'parts',String(i)))));
    const u=URL.createObjectURL(new Blob(ps.map(p=>p.data().b.toUint8Array()),{type:'application/pdf'})),x=Object.assign(document.createElement('a'),{href:u,download:a.dataset.name||id+'.pdf'});document.body.append(x);x.click();x.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);a.textContent='✓ 받았습니다';window.flv&&flv('pdf_download',{pdf_id:id});setTimeout(()=>a.textContent=old,4000)}
  catch(e){a.textContent=old;show(`<h2>자료를 받지 못했습니다</h2><p>잠시 뒤 다시 눌러 주세요. (${esc(e.code||e.message)})</p><button class="mb-x" id="mbno">닫기</button>`);$('#mbno').onclick=close}
}

function paint(){
  const ok=!!(user&&member);
  document.querySelectorAll('.mb-chip').forEach(c=>c.textContent=ok?'내 계정':'로그인');
  document.querySelectorAll('[data-member-only]').forEach(s=>{s.hidden=!ok});document.querySelectorAll('.mb-lock').forEach(s=>{s.hidden=ok});
}
document.querySelectorAll('[data-member-chip]').forEach(s=>{const c=el('<button type="button" class="mb-chip">로그인</button>');c.onclick=async()=>{await ready;user&&member?account():need(LOGIN)};s.append(c)});
document.querySelectorAll('[data-file]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();download(a)}));
document.querySelectorAll('[data-member-only]').forEach(s=>{const l=el(`<div class="mb-lock"><b>회원이면 무료로 바로 쓸 수 있습니다</b><p>이름과 이메일만으로 가입합니다.</p><button type="button">가입하고 무료로 쓰기</button></div>`);$('button',l).onclick=()=>need('가입하면 무료로 쓸 수 있습니다');s.before(l)});
document.querySelectorAll('[data-member-link]').forEach(a=>a.addEventListener('click',async e=>{if(user&&member)return;e.preventDefault();if(await need('가입하면 무료로 쓸 수 있습니다'))location.href=a.href}));
paint();
export const _t={get db(){return db},get F(){return F},get user(){return user},get member(){return member},ready,isOwner};
