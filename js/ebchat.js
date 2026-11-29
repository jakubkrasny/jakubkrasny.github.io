/* Everbot chat – animace rekonstrukce aplikace. Klidný režim / bez JS = statický konečný stav. */
(function(){
  'use strict';
  var root=document.documentElement;
  var calm=function(){return root.classList.contains('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches};
  var SCRIPTS={
    hero:[
      {p:null,m:'claude',n:'Claude 5.5 Sonnet',a:null},
      {p:'Tady jsou moje poznámky z dnešní porady. Udělej z nich stručný zápis a seznam úkolů: kdo co a do kdy.',m:'openai',n:'GPT-6.2 Sol',
       a:'<p><strong>Zápis z porady</strong></p><ul><li>Jarní kampaň připraví marketing a spustí se začátkem sezóny.</li><li>Texty na webu je potřeba sjednotit s novým katalogem.</li><li>Dodavatel potvrdí termín příští dodávky do konce týdne.</li></ul><p><strong>Úkoly</strong></p><ul><li><strong>Marketing:</strong> návrh kampaně, do středy</li><li><strong>Obchod:</strong> upravit texty nabídek, do pátku</li><li><strong>Sklad:</strong> ověřit termín u dodavatele, do konce týdne</li></ul>'},
      {p:'Napiš krátký příspěvek na sociální sítě o tom, že jsme spustili nový e-shop. Věcně, lidsky, bez přehánění.',m:'gemini',n:'Gemini 3.1 Pro',
       a:'<p><strong>Příspěvek na sítě</strong></p><p>Spustili jsme nový e-shop. Objednávka je teď přehlednější a jednodušší i na mobilu.</p><ul><li>nový katalog s filtry</li><li>platba kartou i převodem</li><li>sledování zásilky v účtu</li></ul><p>Budeme rádi za vaši zpětnou vazbu.</p>'},
      {p:'Přepiš tenhle text, ať zní lidsky a bez korporátních frází: „Dovolujeme si Vás informovat, že Vaše objednávka byla předána k expedici.“',m:'grok',n:'Grok 4.3',
       a:'<p><strong>Lidštěji</strong></p><p>Dobrý den, vaše objednávka je na cestě. Jakmile bude u dopravce, pošleme vám sledovací číslo.</p><p><strong>Kratší varianta</strong></p><p>Vaše objednávka už je zabalená a míří k vám. Sledovací číslo pošleme, jakmile ho budeme mít.</p>'}
    ],
    show:[
      {p:null,m:'claude',n:'Claude 5.5 Sonnet',a:null,picker:'Gemini 3.1 Pro'},
      {p:'Napiš popis produktu do e-shopu: ručně vyrobený keramický hrnek. Tři věty, hřejivý tón, bez klišé.',m:'openai',n:'GPT-6.2 Sol',picker:'Claude 5.5 Sonnet',
       a:'<p><strong>Ručně vyrobený keramický hrnek</strong></p><p>Každý hrnek vzniká na hrnčířském kruhu, a tak není dvakrát stejný. Sedne vám do dlaně a udrží teplo čaje nebo kávy déle, než čekáte. Je to malý rituál, který si zasloužíte každé ráno.</p>'}
    ]
  };
  function wrapWords(md){
    var walker=document.createTreeWalker(md,NodeFilter.SHOW_TEXT,null),nodes=[],n;
    while((n=walker.nextNode()))if(n.nodeValue.trim())nodes.push(n);
    nodes.forEach(function(t){
      var parts=t.nodeValue.split(/(\s+)/),f=document.createDocumentFragment();
      parts.forEach(function(s){if(!s)return;if(/^\s+$/.test(s)){f.appendChild(document.createTextNode(s))}else{var sp=document.createElement('span');sp.className='w';sp.textContent=s;f.appendChild(sp)}});
      t.parentNode.replaceChild(f,t)});
    return [].slice.call(md.querySelectorAll('.w'));
  }
  function App(el){
    var q=function(s){return el.querySelector(s)};
    var kind=el.getAttribute('data-eba'),thread=q('.eba-thread'),typed=q('.eba-typed'),userP=q('.eba-user p'),md=q('.eba-md'),
        pillT=q('.eba-pill span'),pillM=q('.eba-pill use'),send=q('.eba-send'),mp=q('.eba-mp'),mpT=q('.eba-mp-t'),mpIc=q('.eba-mp-ic'),
        cursor=q('.eba-cursor'),rows=[].slice.call(el.querySelectorAll('.eba-pk-r'));
    var scripts=SCRIPTS[kind]||SCRIPTS.hero;
    scripts.forEach(function(s){if(!s.p)s.p=userP.textContent;if(!s.a)s.a=md.innerHTML});
    var mpOrig=mpIc.innerHTML;
    // Posun vlákna: transform na .eba-col (kompozitor, bez překreslování a bez čtení scrollTop v každém snímku).
    var col=q('.eba-col'),scrollT=0;
    function maxScroll(){return col?Math.max(0,col.offsetHeight-thread.clientHeight):0}
    function setScroll(y,instant){
      if(!col)return;y=Math.max(0,Math.round(y));
      if(y===scrollT&&!instant)return;scrollT=y;
      if(instant){col.style.transition='none';col.style.transform=y?'translate3d(0,'+(-y)+'px,0)':'';col.offsetWidth;col.style.transition=''}
      else col.style.transform='translate3d(0,'+(-y)+'px,0)';
    }
    // Když zadání i odpověď vejdou do okna, držet vlákno nahoře.
    // Jinak posunout tak, aby byl vidět konec odpovědi.
    function revealConversation(instant){
      if(!col){setScroll(0,instant);return}
      var th=thread.clientHeight,ch=col.offsetHeight;
      if(ch<=th+8){setScroll(0,instant);return}
      var user=q('.eba-user'),act=q('.eba-act')||q('.eba-md')||col;
      var top=user?Math.max(0,user.offsetTop-8):0;
      var bottom=act.offsetTop+act.offsetHeight+12;
      if(bottom-top<=th){setScroll(top,instant);return}
      setScroll(Math.min(bottom-th,ch-th),instant);
    }
    function settle(instant){revealConversation(instant);if(!instant)setTimeout(revealConversation,220)}
    if(calm()){settle(true);setTimeout(function(){settle(true)},120);addEventListener('load',function(){settle(true)});return}
    // hodiny, které běží jen když je okno vidět
    var clock=0,last=0,visible=false,waiters=[],raf=0,gen=0;
    function tick(t){if(!last)last=t;var dt=Math.min(800,t-last);last=t;clock+=dt;
      for(var i=waiters.length-1;i>=0;i--)if(clock>=waiters[i].at){var w=waiters.splice(i,1)[0];w.fn()}
      raf=visible?requestAnimationFrame(tick):0}
    // Časová osa podle termínů (ne „od teď“): když se snímek zpozdí, písmena / slova doženou plán
    // ve stejném snímku místo zpomalení. Větší výpadek (>250 ms) se nedohání, aby nic neskočilo.
    var due=0;
    function wait(ms){var g=gen;if(clock-due>250)due=clock;due+=ms;var at=due;
      if(clock>=at)return Promise.resolve();
      return new Promise(function(res,rej){waiters.push({at:at,fn:function(){g===gen?res():rej('x')}})})}
    function start(){if(!raf){last=0;raf=requestAnimationFrame(tick)}}
    new IntersectionObserver(function(es){visible=es[0].isIntersecting&&!document.hidden;if(visible)start()},{rootMargin:'80px'}).observe(el);
    document.addEventListener('visibilitychange',function(){visible=!document.hidden&&visible;if(!document.hidden){var r=el.getBoundingClientRect();visible=r.bottom>0&&r.top<innerHeight;if(visible)start()}});
    function cls(c,on){el.classList.toggle(c,on)}
    // Pozice slov se při odkrývání nemění (mění se jen opacity) – změřit jednou, pak už nečíst layout.
    var wb=null,wTh=0,wMax=0;
    function measureWords(words){var cr=col.getBoundingClientRect();wTh=thread.clientHeight;wMax=maxScroll();wb=words.map(function(w){return w.getBoundingClientRect().bottom-cr.top})}
    function follow(i){if(!wb)return;var y=wb[i]+28-wTh;if(y>scrollT)setScroll(Math.min(wMax,y))}
    function moveCursor(target,dx,dy){var er=el.getBoundingClientRect(),r=target.getBoundingClientRect();
      cursor.style.transform='translate('+(r.left-er.left+(dx||r.width*.5))+'px,'+(r.top-er.top+(dy||r.height*.55))+'px)'}
    function setModel(use,name){pillM.setAttribute('href','#em-'+use);pillT.textContent=name}
    function reset(){
      ['st-sent','st-ans','st-done','is-think','is-picker','has-text','is-typing','is-fade'].forEach(function(c){cls(c,false)});
      cls('st-empty',true);typed.textContent='';setScroll(0,true);wb=null;
      mpT.textContent='Auto-model';mpIc.innerHTML=mpOrig;
      rows.forEach(function(r,i){r.classList.toggle('on',i===0)});
      if(cursor)cursor.style.opacity=0;
    }
    el.classList.add('is-anim');
    var idx=0;
    async function run(){
      var s=scripts[idx%scripts.length];idx++;
      due=clock;reset();userP.textContent=s.p;md.innerHTML=s.a;var words=wrapWords(md);setModel(s.m,s.n);
      await wait(kind==='hero'?900:1200);
      cls('is-typing',true);
      var tn=document.createTextNode('');typed.textContent='';typed.appendChild(tn);
      for(var c=0;c<s.p.length;c++){tn.appendData(s.p[c]);if(c===0)cls('has-text',true);await wait(s.p[c]===' '?38:22+Math.random()*30)}
      await wait(450);cls('is-typing',false);
      send.classList.add('is-press');await wait(160);send.classList.remove('is-press');
      typed.textContent='';cls('has-text',false);cls('st-empty',false);cls('st-sent',true);
      await wait(550);cls('st-ans',true);cls('is-think',true);
      await wait(1100);cls('is-think',false);
      if(col)measureWords(words);
      for(var i=0;i<words.length;i++){var w=words[i];w.classList.add('on');var li=w.closest('li');if(li&&!li.classList.contains('on'))li.classList.add('on');
        follow(i);await wait(32+Math.random()*44+(/[.:,]$/.test(w.textContent)?90:0))}
      await wait(250);cls('st-done',true);settle();
      if(s.picker&&rows.length){
        await wait(1500);
        cursor.style.transition='none';moveCursor(q('.eba-act'),40,-10);cursor.offsetWidth;cursor.style.transition='';cursor.style.opacity=1;
        await wait(60);moveCursor(mp);await wait(950);mp.classList.add('is-press');await wait(180);mp.classList.remove('is-press');
        cls('is-picker',true);await wait(900);
        var target=rows.filter(function(r){return r.getAttribute('data-m')===s.picker})[0]||rows[2];
        var tour=rows.slice(1,Math.max(2,rows.indexOf(target)));
        for(var h=0;h<tour.length;h++){moveCursor(tour[h],60);tour[h].classList.add('is-hover');await wait(650);tour[h].classList.remove('is-hover')}
        moveCursor(target,60);await wait(800);rows.forEach(function(r){r.classList.toggle('on',r===target)});await wait(1400);
        cls('is-picker',false);mpT.textContent=s.picker;mpIc.innerHTML='<svg class="mi"><use href="#em-'+(target.getAttribute('data-ic')||'openai')+'"/></svg>';
        moveCursor(mp);await wait(1100);cursor.style.opacity=0;await wait(1600);
      }else{await wait(3600)}
      cls('is-fade',true);await wait(600);
      run().catch(function(){});
    }
    run().catch(function(){});
  }
  function init(){[].forEach.call(document.querySelectorAll('[data-eba]'),App)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
