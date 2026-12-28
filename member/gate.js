import{need}from'/member/member.js';
if(await need('가입하면 무료로 쓸 수 있습니다'))document.getElementById('mb-hide').remove();else location.href='/tools/';
