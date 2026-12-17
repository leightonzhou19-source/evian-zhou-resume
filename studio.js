const studio = (() => {
  const t = (zh, english) => document.documentElement.lang === 'en' ? english : zh;
  let elapsed = 0, since = document.hidden ? null : performance.now();
  document.addEventListener('visibilitychange', () => {
    const now = performance.now();
    if (since !== null) elapsed += now - since;
    since = document.hidden ? null : now;
  });
  const seconds = () => Math.floor((elapsed + (since === null ? 0 : performance.now()-since))/1000);

  function album(img) {
    const photos = [
      ['evian-photo-web.jpg','KING GNU现场 音乐是生活的解药','KING GNU live · Music is the antidote to life'],
      ['life-arena.jpg','金铲铲，再来一局！','One more round!'],
      ['life-jazz.jpg','日本JazzFes 有菅野洋子！','Japan Jazz Fes · Yoko Kanno was there!'],
      ['life-live.jpg','日音还是要听现场','Japanese music, live'],
      ['life-fishing.jpg','天回暖打算继续路亚','Back to lure fishing when it warms up'],
      ['life-autumn.jpg','去大自然里充个电','Recharging outdoors']
    ];
    const holder = document.createElement('div');
    holder.className='snapshots';
    img.replaceWith(holder);
    holder.innerHTML='<button class="deck"></button><div class="deck-nav"><button>←</button><small aria-live="polite"></small><button>→</button></div>';
    const [deck,prev,next]=holder.querySelectorAll('button');
    const count=holder.querySelector('small');
    const prints=photos.map(([src],i)=>{
      const print=document.createElement('span');
      print.className='snapshot';
      const photo=i ? new Image() : img;
      photo.className='';
      photo.draggable=false;
      previewPhoto(photo,src);
      print.append(photo,document.createElement('span'));
      deck.append(print);
      return print;
    });
    let index=0,drag=null,busy=false,skip=false;
    function render(){
      photos.forEach(([,zh,english],i)=>{
        const depth=(i-index+photos.length)%photos.length;
        const p=prints[i];
        if(depth===0) sharpenPhoto(p.firstChild);
        p.style.setProperty('--depth',depth);
        p.style.setProperty('--tilt',[-2,5,-7,3,-4,1][depth]+'deg');
        p.setAttribute('aria-hidden',String(depth!==0));
        p.firstChild.alt=p.lastChild.textContent=t(zh,english);
      });
      count.textContent='0'+(index+1)+' / 06';
      prev.ariaLabel=t('上一张','Previous photo');
      next.ariaLabel=t('下一张','Next photo');
      deck.ariaLabel=prints[index].firstChild.alt+' · '+t('点击或滑动换照片','Tap or swipe to browse');
    }
    async function move(dir){
      if(busy)return;
      busy=true;
      const p=prints[index];
      const start=getComputedStyle(p).transform;
      p.style.removeProperty('transform');
      if(!reducedMotion.matches){
        const end=dir?'translateX('+(-dir*85)+'%) rotate('+(-dir*13)+'deg)':'rotate(-2deg)';
        await p.animate([{transform:start},{transform:end,opacity:dir?0:1}],{duration:dir?225:160,easing:'ease-out'}).finished;
      }
      if(dir){
        index=(index+dir+prints.length)%prints.length;
        render();
        if(!reducedMotion.matches) prints[index].animate([{transform:'rotate('+(dir===1?5:1)+'deg) scale(.96)'},{transform:'rotate(-2deg)'}],{duration:280,easing:'ease-out'});
      }
      busy=false;
    }
    deck.onpointerdown=e=>{
      if(busy || !e.isPrimary || e.button!==0)return;
      skip=false;
      deck.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX};
    };
    deck.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x;
      if(Math.abs(dx)>5)skip=true;
      if(skip) prints[index].style.transform='translateX('+dx+'px) rotate('+(dx*.075-2)+'deg)';
    };
    deck.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x;
      drag=null;
      if(skip)move(Math.abs(dx)>26?-Math.sign(dx):0);
    };
    deck.onpointercancel=()=>{drag=null;move(0)};
    deck.onclick=e=>{if(!skip||!e.detail)move(1)};
    next.onclick=()=>move(1);
    prev.onclick=()=>move(-1);
    holder.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
    };
    render();
    return render;
  }

  let refreshInspector;
  function inspect(trigger){
    const board=document.querySelector('.pegboard');
    const objects=[...board.querySelectorAll('.object')];
    const bar=document.createElement('div');
    bar.className='debug-strip';
    bar.innerHTML='<strong>DESIGNED BY EVIAN ZHOU<br>BUILT WITH CODEX</strong><code></code><button></button>';
    const exit=bar.querySelector('button');
    const code=bar.querySelector('code');
    const stop=new AbortController();
    const options={signal:stop.signal};
    let current=objects[0];
    layer.hidden=true;
    document.body.style.overflow='';
    document.body.classList.add('inspecting');
    document.body.append(bar);
    const labels=objects.map(obj=>{
      const label=document.createElement('span');
      label.className='measurement';
      label.setAttribute('aria-hidden','true');
      obj.append(label);
      obj.addEventListener('pointerenter',()=>select(obj),options);
      obj.addEventListener('focus',()=>select(obj),options);
      return label;
    });
    function select(obj){
      current=obj;
      objects.forEach(node=>node.classList.toggle('targeted',node===obj));
      const css=getComputedStyle(obj);
      code.textContent='.'+obj.classList[1]+' { width: '+css.width+'; height: '+css.height+'; transform-origin: '+css.transformOrigin+'; }';
    }
    function update(){
      exit.textContent=t('退出视角 ×','Exit view ×');
      objects.forEach((obj,i)=>{
        const [x,y]=getComputedStyle(obj).transformOrigin.split(' ');
        obj.style.setProperty('--px',x);
        obj.style.setProperty('--py',y);
        labels[i].textContent=obj.offsetWidth+' × '+obj.offsetHeight;
      });
      select(current);
    }
    function finish(){
      stop.abort();
      observer.disconnect();
      refreshInspector=null;
      objects.forEach((obj,i)=>{
        labels[i].remove();
        obj.classList.remove('targeted');
        obj.style.removeProperty('--px');
        obj.style.removeProperty('--py');
      });
      bar.remove();
      document.body.classList.remove('inspecting');
      layer.hidden=false;
      document.body.style.overflow='hidden';
      trigger.focus();
    }
    exit.onclick=finish;
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.stopImmediatePropagation();finish()}
    },{capture:true,signal:stop.signal});
    document.addEventListener('click',e=>{
      const button=e.target.closest('button');
      if(!button||bar.contains(button)||button.hasAttribute('data-language'))return;
      e.preventDefault();e.stopImmediatePropagation();
      const obj=objects.find(o=>o.dataset.open===button.dataset.open);
      if(obj)select(obj);
    },{capture:true,signal:stop.signal});
    const observer=new ResizeObserver(update);
    objects.forEach(obj=>observer.observe(obj));
    refreshInspector=update;
    update();
    exit.focus();
  }

  function skills(root){
    const cards=[...root.querySelectorAll('.skill-card')].map((card,i)=>{
      const b=document.createElement('button');
      b.className='skill-card';
      b.append(...card.childNodes);
      card.replaceWith(b);
      b.onclick=()=>{selected=i;render();panel.scrollIntoView({block:'nearest'})};
      return b;
    });
    const panel=root.querySelector('.placeholder-note');
    panel.className='skill-result';
    panel.removeAttribute('style');
    panel.setAttribute('aria-live','polite');
    let selected=-1,done=false;
    function render(){
      cards.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
      clearInterval(clock);
      panel.replaceChildren();
      if(selected<0){panel.textContent=t('左右滑动，点一枚标签拆开彩蛋。','Swipe and pick a tag to open it.');return}
      const add=(tag,text,action)=>{
        const node=document.createElement(tag);
        node.textContent=text;
        if(action)node.onclick=action;
        panel.append(node);
        return node;
      };
      add('small','0'+(selected+1)+' / '+cards[selected].innerText.replaceAll('\n',' '));
      if(selected===0){
        add('span',t('这个网站由我和 Codex 一起完成。','I built this site with Codex.'));
        add('button',t('进入开发者视角 ↗','Inspect the board ↗'),e=>inspect(e.currentTarget));
      } else if(selected===1){
        add('code','SELECT SUM(visible_seconds) AS time_together\nFROM this_visit;');
        const run=add('button',t('执行查询 →','Run query →'),()=>{
          run.remove();
          const timer=add('span','');
          timer.className='duration';
          timer.setAttribute('aria-live','off');
          function tick(){
            const n=seconds();
            timer.textContent=t('你已经关注我 '+n+' 秒啦！','You’ve spent '+n+' seconds here with me!');
          }
          tick();
          add('span',t('谢谢你愿意花时间认识我 :)','Thanks for stopping by :)'));
          clock=setInterval(tick,1000);
        });
      } else if(selected===2){
        add('span','はじめまして、Evianです。\nこのサイトであなたにお会いできて、とてもうれしいです。').lang='ja';
        const reveal=add('button',t('看翻译','Translate'),()=>reveal.replaceWith(t('初次见面，我是 Evian。很高兴在这个网站与你相见。','Nice to meet you, I’m Evian. I’m glad we met here on this site.')));

      } else if(selected===3){
        let shot=0;
        const change=add('button','',()=>{shot=1-shot;show()});
        function show(){change.innerHTML='<img src="./assets/aigc-drama-0'+(shot?'2.png':'1.jpg')+'" alt="AIGC">0'+(shot+1)+' / 02　'+t('切换漫剧 ↗','Switch stories ↗')}
        show();
      } else if(selected===4){
        add('span',t('进击的新海诚｜盘点铃芽之旅的中韩首映礼监督都经历了什么','Makoto Shinkai at the Suzume premieres in China and South Korea'));
        const watch=add('a',t('在哔哩哔哩观看 ↗','Watch on Bilibili ↗'));
        watch.href='https://www.bilibili.com/video/BV1ro4y1q7NA/';
        watch.target='_blank';
        watch.rel='noopener noreferrer';
      } else {
        const idea=add('button','',()=>{
          done=!done;
          paint();
          if(!reducedMotion.matches) idea.firstChild.animate([
            {opacity:0,transform:'translateY(12px) scale(.85)'},
            {opacity:1,transform:'none'}
          ],{duration:480,easing:'cubic-bezier(.2,.85,.2,1)'});
        });
        idea.className='idea';
        function paint(){
          idea.innerHTML='<b>'+Number(done)+'</b><span>'+(done?t('有了。','Here it is.'):t('只要往前迈出去','Just take the first step.'))+'</span>';
        }
        paint();
      }
    }
    return render;
  }
  let update,clock;
  function mount(which){
    clearInterval(clock);
    update=null;
    if(which==='about') update=album(content.querySelector('.about-photo'));
    if(which==='skills'){
      update=skills(content.querySelector('.skills-modal'));
      update();
    }
  }
  new MutationObserver(()=>{
    if(refreshInspector)refreshInspector();
    else if(!layer.hidden)update?.();
  }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  return {mount};
})();
