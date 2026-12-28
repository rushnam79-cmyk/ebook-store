// 펀라이프 방문 집계 (Google 애널리틱스 4). 이름·이메일·입력 내용은 보내지 않는다.
(function(){
  var ID='G-TN37YSWPEC',K='fl_novisit',off=false;try{off=localStorage.getItem(K)==='1'}catch(e){}
  window.flv=function(){};
  document.querySelectorAll('[data-visit-off]').forEach(function(b){
    var t=function(){b.textContent=off?'방문 집계 다시 켜기':'이 브라우저에서 방문 집계 끄기';var m=document.querySelector('[data-visit-msg]');if(m)m.textContent=off?'꺼져 있습니다. 이 브라우저의 방문은 세지 않습니다.':'켜져 있습니다.'};t();
    b.onclick=function(){off=!off;try{localStorage.setItem(K,off?'1':'0')}catch(e){}window['ga-disable-'+ID]=off;t()}});
  if(off||navigator.webdriver||location.hostname!=='funlifebooks.com'||location.pathname.indexOf('/member/')===0)return;
  window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){dataLayer.push(arguments)};
  gtag('consent','default',{analytics_storage:'denied',region:['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH']});
  gtag('js',new Date());gtag('config',ID,{allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:31536000});
  window.flv=function(n,p){gtag('event',n,p||{})};
  var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+ID;document.head.appendChild(s);
})();
