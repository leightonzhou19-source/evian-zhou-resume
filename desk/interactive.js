const board=document.querySelector('.pegboard');
const tools=document.createElement('div');
tools.id='tools';
tools.innerHTML='<button id="reset"></button><button id="camera" aria-pressed="false"></button><span id="hint" role="status"></span>';
document.body.append(tools);
const [reset,camera,hint]=tools.children;
const dot=document.createElement('div');
dot.id='pointer';
dot.hidden=true;
document.body.append(dot);
const grain=document.createElement('canvas');
grain.width=grain.height=160;
const c=grain.getContext('2d');
for(let i=0;i<14700;i++){
  c.fillStyle=i%2?'#45261107':'#ffffff09';
  c.fillRect(Math.random()*160,Math.random()*160,1,1);
}
board.style.setProperty('--grain','url('+grain.toDataURL()+')');
const items=[...board.querySelectorAll('.object')];
const [file,about,skills,works,mail]=items;
const nameplate=document.createElement('span');
nameplate.className='nameplate';
nameplate.textContent='EVIAN ZHOU';
about.querySelector('.tag-small').before(nameplate);
file.querySelectorAll('.project-line b').forEach((el,i)=>el.textContent='0'+(i+1));
const en=()=>document.documentElement.lang==='en';
function language(){
  reset.textContent=en()?'↺ Reset':'↺ 复位';
  camera.textContent=camera.ariaPressed==='true'?(en()?'Stop camera':'关闭手势'):(en()?'Hand control':'手势模式');
  for(const [sel,text] of [['.file-inner em','EXPERIENCE'],['.tag-body em','ABOUT ME'],['.black-tag em','SKILLS'],['.mail-top em','CONTACT'],['.id-top small','PERSONAL WORKS']]){
    board.querySelector(sel).textContent=text;
  }
}
language();
new MutationObserver(language).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
const rest=[0,-3,1,0,1];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
let drag,hover,skipClick=false;
function position(){
  const w=board.clientWidth,h=board.clientHeight;
  const pitch=Math.min(w/23,h/17);
  board.style.setProperty('--pitch',pitch+'px');
  board.style.setProperty('--row',pitch+'px');
  board.style.backgroundPosition='center';
  const layout=[
    [.225,.138,.341,.762],[.525,.091,.177,.365],[.531,.548,.181,.361],[.818,.165,.209,.327],[.818,.595,.262,.295]
  ];
  items.forEach((item,i)=>{
    const [x,y,width,height]=layout[i];
    const center=w/2+Math.round((x-.5)*w/pitch)*pitch;
    let offset=[-.034,.095,.081,-.028,-.046][i];
    const anchorY=(y+offset*height)*h;
    const top=y*h;
    const clip=i===0||i===3||i===4;
    const ideal=clip?top-height*h*(i===0?.075:.11):anchorY-pitch*.91;
    const peg=h/2+Math.min(Math.round((ideal-h/2)/pitch),Math.floor((top-h/2-pitch*.22)/pitch))*pitch;
    const wire=clip?(top-peg+height*h*(i===0?.027:.05))*.49:anchorY-peg;
    if(clip)offset=(peg+wire-top)/(height*h);
    Object.assign(item.style,{left:center-width*w/2+'px',top:y*h+'px',width:w*width+'px',height:h*height+'px',transformOrigin:'50% '+offset*100+'%'});
    item.style.setProperty('--eye',offset*100+'%');
    item.style.setProperty('--wire',wire/.43+'px');
    item.style.setProperty('--fitting',Math.min(w*width*[.38,.68,.62,.255,.25][i],height*h*.49,wire*[3.2,2.6,2.6,2,2.8][i])+'px');
    item.dataset.rest=rest[i];
    settle(item,0);
  });
}
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function settle(item,angle){
  item.getAnimations().forEach(a=>a.cancel());
  const base=Number(item.dataset.rest);
  const from=item.style.transform;
  item.style.transform='rotateZ('+base+'deg)';
  item.style.removeProperty('--shade');
  item.style.zIndex='';
  if(reduce()||!angle)return;
  const frames=[{transform:from}];
  for(const factor of [-.4,.18,-.065,.02,0]){
    frames.push({transform:'rotateZ('+(base+angle*factor)+'deg)'});
  }
  frames.forEach(f=>f.easing='ease-in-out');
  item.animate(frames,{duration:1150,easing:'linear',composite:'replace'}); 
}
// The homepage has one 1200 x 844 artboard. Dialogs use viewport coordinates.
let boardScale=1;
function fitBoard(){
  boardScale=Math.min(innerWidth/1200,innerHeight/844);
  document.documentElement.style.setProperty('--board-scale',boardScale);
}
fitBoard();
window.addEventListener('resize',fitBoard);
new ResizeObserver(position).observe(board);
function resetWall(){
  dock();clearBoardAim();stack=16;
  drag=null;
  items.forEach((item,i)=>settle(item,i%2?9:-7));
}
reset.onclick=resetWall;
let handTarget=null, boardAim=null, closingAt=null, lastAimRatio=1;
const aimReady=.68;
const boardPinch=.38;
const boardRelease=.47;
const aimLockMs=520;

function showHandTarget(item){
  if(handTarget===item)return;
  handTarget?.classList.remove('hand-target');
  handTarget=item;
  handTarget?.classList.add('hand-target');
  dot.classList.toggle('targeted',!!item);
}
function clearBoardAim(){
  boardAim=null;
  closingAt=null;
  lastAimRatio=1;
  showHandTarget(null);
}
function nearbyCard(x,y,hit){
  const direct=hit?.closest('.pegboard .object');
  if(direct)return direct;
  if(!board.contains(hit)||hit.closest('button,a'))return null;
  const padding=clamp(19*boardScale,10,24);
  let best=null,closest=Infinity;
  for(const item of items){
    const box=item.getBoundingClientRect();
    const distance=Math.hypot(x-clamp(x,box.left,box.right),y-clamp(y,box.top,box.bottom));
    const score=distance-(item===handTarget?4:0);
    if(distance<=padding&&score<closest){
      best=item;
      closest=score;
    }
  }
  return best;
}
function aimAtCard(px,py,hit,ratio,now){
  if(!layer.hidden||document.body.classList.contains('inspecting')){
    clearBoardAim();
    return;
  }
  if(pinched||drag)return;
  if(ratio>=aimReady)closingAt=null;
  else if(closingAt===null||lastAimRatio-ratio>.06)closingAt=now;
  lastAimRatio=ratio;
  const locking=closingAt!==null&&now-closingAt<=aimLockMs;
  if(locking&&boardAim&&Math.hypot(px-boardAim.x,py-boardAim.y)<92)return;
  const item=nearbyCard(px,py,hit);
  boardAim=item?{item,x:px,y:py}:null;
  showHandTarget(item);
}
function start(x,y,item,hand){
 releasePalm();burst?.remove();
  if(!item||!layer.hidden||document.body.classList.contains('inspecting'))return;
  item.getAnimations().forEach(a=>a.cancel());
  drag={x,y,item,hand,baseX:states.get(item)?.x||0,baseY:states.get(item)?.y||0,angle:0,moved:false};
  item.style.zIndex=++stack;
}
function move(x,y){
  if(!drag)return;
  const {item}=drag;
  const dx=(x-drag.x)/boardScale,dy=(y-drag.y)/boardScale;
  if(Math.hypot(dx,dy)*boardScale<(drag.hand?clamp(32*boardScale,21,34):6)&&!drag.moved)return;
  drag.moved=true;
  if(trial||active){
    Object.assign(drag,{dx,dy,angle:clamp(-dx*.08,-12,12)});
    const [a,b]=bounds(item,drag.baseX+dx,drag.baseY+dy);
    pose(item,{x:a,y:b,z:42,a:drag.angle});
    if(item===file||item===mail){
      item.classList.toggle('pulling',dy< -18);
      item.style.setProperty('--pull',Math.max(-65,dy*.55)+'px');
    }
    return;
  }
  drag.angle=clamp(-dx*.1,-15,15);
  const lift=clamp(Math.hypot(dx,dy)*.7,8,96);
  item.style.transform='translate3d('+dx+'px,'+dy+'px,'+lift+'px) rotateZ('+drag.angle+'deg) rotateX('+clamp(-dy*.09,-14,14)+'deg) rotateY('+clamp(dx*.05,-12,12)+'deg)';
  item.style.setProperty('--shade','12px '+(lift*.32+6)+'px '+(lift*.42+7)+'px #3018034a');
}
function end(cancel=false){
  if(!drag)return;
  if(trial||active){const d=drag;drag=null;finishPlay(d,cancel);return}
  const {item,moved,hand,angle}=drag;
  drag=null;
  settle(item,moved?angle||5:0);
  if(hand&&!moved&&!cancel)item.click();
  if(!hand&&moved)skipClick=true;
}
board.addEventListener('pointerdown',e=>{
  skipClick=false;
  const item=e.target.closest('.object');
  if(!item||e.button!==0||!e.isPrimary)return;
  start(e.clientX,e.clientY,item,false);
  if(drag)item.setPointerCapture(e.pointerId);
});
board.addEventListener('pointermove',e=>{
  if(drag&&!drag.hand)move(e.clientX,e.clientY);
  else if(!drag&&e.pointerType==='mouse'&&!reduce()){
    const item=e.target.closest('.object');
    if(item!==hover){hover=item;if(item&&!states.has(item))settle(item,item===skills?14:4)}
  }
});
board.onpointerup=()=>end();
board.onpointercancel=()=>end(true);
board.addEventListener('click',e=>{
  if(skipClick&&e.detail){e.stopPropagation();skipClick=false}
},true);

const video=document.createElement('video');
video.muted=true;
video.playsInline=true;
let stream,detector,active=false,generation=0,pinched=false,point,lastSeen=0,lastFrame=0;
let startupTimer, startupDeadline;
function stop(){
  endMotionPreview();
  clearInterval(startupTimer);
  clearTimeout(startupDeadline);

  if(modalGrip)modalGrip.deck.style.translate='';
  swipeTrail.length=0;backUntil=0;trial=false;previous=[];hands.forEach(h=>h.hide());modalGrip=null;pinched=false;
  generation++;
  active=false;resetWall();drift.hidden=true;
  stream?.getTracks().forEach(track=>track.stop());
  stream=null;
  video.srcObject=null;
  detector?.close();
  detector=null;
  if(drag?.hand)end(true);
  pinched=false;
  point=null;
  dot.hidden=true;
  hint.textContent='';
  camera.ariaPressed='false';
  language();
}
let peaceAt=0,peaceHeld=false;
let previous=[],poseTime=0,modalGrip=null;
// Camera coordinates are mirrored: increasing x moves toward screen left.
let swipeTrail=[],backUntil=0;
function swipeBack(frames,gestures,now){
 const exit=document.querySelector('.debug-strip button');
 const target=exit||(!layer.hidden&&(layer.querySelector('[data-experience-back]')||layer.querySelector('.close-modal')));
 if(!target||frames.length!==1||!gestures[0].open||drag||pinched||modalGrip||now<backUntil){
  swipeTrail.length=0;return false;
 }
 const palm=[0,5,9,13,17].map(i=>frames[0][i]);
 const x=palm.reduce((n,p)=>n+p.x,0)/5,y=palm.reduce((n,p)=>n+p.y,0)/5;
 const prev=swipeTrail.at(-1);
 if(prev&&(prev.target!==target||now-prev.now>300||Math.abs(x-prev.x)>.29||x<prev.x-.035))swipeTrail.length=0;
 swipeTrail.push({x,y,now,target});
 while(now-swipeTrail[0].now>600)swipeTrail.shift();
 const first=swipeTrail[0],dx=x-first.x;
 if(swipeTrail.length<2||now-first.now<90||dx<.165||Math.abs(y-first.y)>.55*dx)return false;
 swipeTrail.length=0;backUntil=now+800;
 dot.hidden=true;clearBoardAim();peaceHeld=false;peaceAt=0;
 target.click();tip();
 return true;
}

// Palm size is a proxy for forward motion. Keep lateral swipes independent.
let samples=[],magnet=null,restUntil=0,burst=null,trialTimer;
const canPlay=()=>layer.hidden&&!drag&&!document.body.classList.contains('inspecting');
function releasePalm(){
 clearTimeout(trialTimer);
 samples.length=0;
 if(!magnet)return;
 magnet=null;
 items.forEach(item=>item.style.removeProperty('rotate'));
}
function attract(x,y){
 if(!canPlay()||reduce())return;
 magnet={x,y};
 if(floating)return;
 const r=board.getBoundingClientRect();
 items.forEach(item=>{
  const dx=(x-r.left)/boardScale-item.offsetLeft-item.offsetWidth/2-(states.get(item)?.x||0);
  const dy=(y-r.top)/boardScale-item.offsetTop-item.offsetHeight/2-(states.get(item)?.y||0);
  const strength=Math.max(0,1-Math.hypot(dx,dy)/520);
  item.style.rotate=(-clamp(dx/155,-1,1)*strength*(item===file?6:16))+'deg';
 });
}
function highFive(x,y,now){
 if(!canPlay()||now<restUntil)return;
 releasePalm();restUntil=now+1400;
 burst?.remove();
 const mark=burst=document.createElement('div');
 mark.className='high-five';
 mark.textContent='High five!';
 mark.style.left=clamp(x,85,innerWidth-85)+'px';
 mark.style.top=clamp(y,58,innerHeight-58)+'px';
 document.body.append(mark);
 if(!reduce()){
  for(let i=0;i<12;i++){
   const ray=document.createElement('i');
   mark.append(ray);
   const angle='rotate('+(i*30+8)+'deg) ';
   ray.animate([44,94,121].map((d,k)=>({transform:angle+'translateY('+d+'px) scaleY('+[.2,1,.2][k]+')',opacity:k===2?0:1})),{duration:490,easing:'ease-out',fill:'forwards'});
  }
  items.forEach((item,i)=>{
   const r=item.getBoundingClientRect(),dx=r.left+r.width/2-x,dy=r.top+r.height/2-y;
   const a=(dx<0?-1:1)*(i===0?3:9);
   item.animate([0,a,-a*.4,a*.14,0].map(v=>({rotate:v+'deg',easing:'ease-in-out'})),{duration:680,delay:Math.hypot(dx,dy)*.16});
  });
 }
 setTimeout(()=>mark.remove(),980);
}
function sensePalm(gestures,now){
 const g=gestures[0];
 if(!canPlay()||gestures.length!==1||!g.open||now<restUntil){releasePalm();return}
 const {x,y,size}=g;
 if(samples.length&&now-samples.at(-1).now>250)releasePalm();
 samples.push({x,y,size,now});
 while(now-samples[0].now>560)samples.shift();
 if(samples.some(p=>now-p.now>=100&&now-p.now<=430&&size>p.size*1.25&&Math.hypot((x-p.x)/innerWidth,(y-p.y)/innerHeight)<.18)){
  highFive(x,y,now);return;
 }
 if(magnet||now-samples[0].now>=350)attract(x,y);
}
board.addEventListener('dblclick',e=>{
 if(trial&&!e.target.closest('.object'))highFive(e.clientX,e.clientY,performance.now());
});
board.addEventListener('pointerleave',()=>{if(trial)releasePalm()});

function readHands(raw,now){
 const distance=(a,b)=>Math.hypot((a.x-b.x)*video.videoWidth,(a.y-b.y)*video.videoHeight);
 if(raw.length===2&&previous.length&&distance(raw[1][0],previous[0][0])<distance(raw[0][0],previous[0][0]))raw.reverse();
 const frames=raw.map((hand,k)=>hand.map((p,j)=>{
  const q=previous[k]?.[j];return q&&distance(q,p)<110?{x:q.x*.38+p.x*.62,y:q.y*.38+p.y*.62}:p;
 }));
 previous=frames;
 const gestures=frames.map((hand,i)=>{
  const d=(a,b)=>distance(hand[a],hand[b]);
  const width=Math.max(10,d(5,17),d(0,9)*.78);
  const extended=[8,12,16,20].map(j=>d(j,0)>d(j-2,0)*1.16);
  const fist=[8,12,16,20].every(j=>d(j,0)<d(j-2,0)*1.02);
  const ratio=d(4,8)/width;
  const pts=hand.map(p=>[(.86-p.x)/.72*innerWidth,(p.y-.12)/.76*innerHeight]);
  const [px,py]=pts[8];
  paint(i,pts,ratio<.36&&!fist);
  const x=(pts[9][0]+pts[0][0])/2,y=(pts[9][1]+pts[0][1])/2;
  return {x,y,size:d(0,9)+d(5,17),px:clamp(px,1,innerWidth-1),py:clamp(py,1,innerHeight-1),ratio,fist,open:extended.every(Boolean)&&ratio>.65,
   peace:extended[0]&&extended[1]&&!extended[2]&&!extended[3]&&d(8,12)>.42*width};
 });
 hands.slice(raw.length).forEach(h=>h.hide());
 sensePalm(gestures,now);
 if(floating&&canPlay()&&!magnet&&now>=restUntil)gestures.forEach((g,i)=>push(g.x,g.y,i,now));
 if(swipeBack(frames,gestures,now))return;
 if(!raw.length){
  if(modalGrip){modalGrip.deck.style.translate='';modalGrip=null}
  if(now-lastSeen>260){if(drag?.hand)end(true);modalGrip=null;pinched=false;dot.hidden=true;clearBoardAim();peaceHeld=false;peaceAt=0;fistLock=false;openSince=fistSince=0;tip()}
  return;
 }
 lastSeen=now;
 const {px,py,x,y,ratio,fist,peace}=gestures[0];
 const both=gestures.length===2&&gestures.every(g=>g.open)&&layer.hidden;
 if(!both)openSince=0;
 else if(!floating){
  if(!openSince)openSince=now;
  if(now-openSince>500)floatAll();
 }
 if(!fist){fistSince=0;fistLock=false}
 if(fist&&layer.hidden){
  if(!fistSince)fistSince=now;
  if(now-fistSince>330&&!fistLock){fistLock=true;resetWall()}
 }
 if(fist||both){
  if(drag?.hand)end(true);
  dot.hidden=true;clearBoardAim();modalGrip=null;pinched=false;return;
 }
 dot.hidden=false;dot.style.left=px+'px';dot.style.top=py+'px';
 const deck=layer.hidden?null:layer.querySelector('.deck');
 if(!deck||!peace){peaceAt=0;peaceHeld=false}
 else if(!peaceAt)peaceAt=now;
 else if(!peaceHeld&&now-peaceAt>350){deck.click();peaceHeld=true}
 const hit=document.elementFromPoint(px,py);
 aimAtCard(px,py,hit,ratio,now);
 if(boardAim&&closingAt!==null&&!drag?.moved){
   dot.style.left=boardAim.x+'px';
   dot.style.top=boardAim.y+'px';
 }
 if(!pinched&&ratio<(boardAim?boardPinch:.32)&&!(deck&&peace)){
  pinched=true;
  if(!drag&&boardAim){
   // Finger position selects the card. Palm movement controls the drag.
   start(x,y,boardAim.item,true);
  }else if(hit===camera){stop();return}
  else if(!layer.hidden){
   if(deck?.contains(hit))modalGrip={deck,x:px,y:py};
   else hit?.closest('button')?.click();
  }else if(hit===reset||hit===drift||hit?.id==='bgm-toggle')hit.click();
 }else if(pinched&&ratio>(drag?.hand?boardRelease:.56)){
  pinched=false;
  clearBoardAim();
  if(drag?.hand)end();
  if(modalGrip&&deck===modalGrip.deck){
   deck.style.translate='';
   if(Math.abs(py-modalGrip.y)>52)layer.querySelector('.turn-print')?.click();
   else deck.click();
  }
  modalGrip=null;
 }else if(drag?.hand)move(x,y);
 else if(modalGrip&&deck)deck.style.translate=clamp(px-modalGrip.x,-70,70)+'px '+clamp(py-modalGrip.y,-65,65)+'px';
 dot.classList.toggle('grip',pinched);
 let message='';
 if(deck)message=text('← 单掌左挥返回 · 比耶换照片 · 上提看背面','Swipe left to go back · V to browse · Lift to flip');
 else if(drag?.moved&&drag.item===about)message=text('横拉翻面 · 松手放下','Pull sideways to turn');
 else if(drag?.moved&&(drag.item===file||drag.item===mail))message=text('向上抽出查看','Pull up to open');
 else if(handTarget)message=text('捏合后松开，打开高亮卡片','Pinch and release to open the highlighted card');
 if(message)hint.textContent=message;else if(!poseTime||now-poseTime>450){tip();poseTime=now}
}
function track(now){
 if(!active)return;
 if(now-lastFrame>48&&video.readyState>=2){
  lastFrame=now;
  try{readHands(detector.detectForVideo(video,now).landmarks,now)}
  catch(err){stop();hint.textContent=text('识别中断，请重试','Tracking stopped');console.warn(err);return}
 }
 if(active)requestAnimationFrame(track);
}

// Prepare only the files here. Camera access always starts with the Allow button.
// A completed part survives a stalled connection and a page reload.
let preparedHands, downloadedBytes=0, expectedBytes=0;
// Retain validated pieces across retries, even when the HTTP cache is disabled.
const completedParts=new Map();
async function downloadHands(priority){
  downloadedBytes=0;
  expectedBytes=0;
  const base=new URL('./desk/hands/', document.baseURI);
  const controller=new AbortController();
  const bytes=new Map();
  async function fetchBytes(url,digest){
    for(let attempt=0;attempt<3;attempt++){
      const request=new AbortController();
      const cancel=()=>request.abort();
      controller.signal.addEventListener('abort',cancel,{once:true});
      let timeout;
      function watch(){
        clearTimeout(timeout);
        timeout=setTimeout(cancel,35000);
      }
      try{
        watch();
        const result=await fetch(url,{priority,signal:request.signal,cache:attempt?'reload':'force-cache'});
        if(!result.ok)throw new Error('Gesture download HTTP '+result.status);
        const reader=result.body.getReader();
        const chunks=[];
        let received=0;
        while(true){
          const {done,value}=await reader.read();
          if(done)break;
          watch();
          chunks.push(value);
          received+=value.length;
          bytes.set(url.href,received);
          downloadedBytes=[...bytes.values()].reduce((a,b)=>a+b,0);
        }
        const buffer=await new Blob(chunks).arrayBuffer();
        if(digest){
          const hash=await crypto.subtle.digest('SHA-256',buffer);
          const hex=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
          if(hex!==digest)throw new Error('Gesture data check failed');
        }
        return buffer;
      }catch(error){
        if(controller.signal.aborted||attempt===2)throw error;
      }finally{
        clearTimeout(timeout);
        controller.signal.removeEventListener('abort',cancel);
      }
    }
  }
  try{
    const bundle=import('./vision_bundle.mjs');
    const useParts=typeof DecompressionStream==='function'&&!!globalThis.crypto?.subtle;
    const manifest=useParts?fetchBytes(new URL('manifest.json',base)).then(data=>JSON.parse(new TextDecoder().decode(data))):null;
    const [{FilesetResolver,HandLandmarker},parts]=await Promise.all([bundle,manifest]);
    const wasm=await FilesetResolver.forVisionTasks(new URL('./wasm',import.meta.url).href);
    const loader=fetchBytes(new URL(wasm.wasmLoaderPath));
    const model=new URL('./hand.task',import.meta.url);
    const engine=new URL(wasm.wasmBinaryPath);
    if(!parts){
      expectedBytes=17597200;
      const [weights,binary,script]=await Promise.all([fetchBytes(model),fetchBytes(engine),loader]);
      return {weights,binary,loader:script,HandLandmarker};
    }
    const groups=[parts['hand.task'],parts[engine.pathname.split('/').pop()]];
    const queue=groups.flat();
    expectedBytes=downloadedBytes+204284+queue.reduce((n,part)=>n+part[1],0);
    const data=completedParts;
    async function worker(){
      while(queue.length&&!controller.signal.aborted){
        const [digest]=queue.shift();
        const url=new URL(digest.slice(0,16)+'.bin',base);
        if(data.has(digest)){
          bytes.set(url.href,data.get(digest).byteLength);
          downloadedBytes=[...bytes.values()].reduce((a,b)=>a+b,0);
        }else{
          data.set(digest,await fetchBytes(url,digest));
        }
      }
    }
    const [script]=await Promise.all([loader,...Array.from({length:4},worker)]);
    async function unpack(group){
      const compressed=new Blob(group.map(([digest])=>data.get(digest)));
      return new Response(compressed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    }
    const [weights,binary]=await Promise.all(groups.map(unpack));
    completedParts.clear();
    return {weights,binary,loader:script,HandLandmarker};
  }finally{
    controller.abort();
  }
}
function prepareHands(priority='low'){
  if(!preparedHands){
    preparedHands=downloadHands(priority);
    preparedHands.catch(()=>{preparedHands=null});
  }
  return preparedHands;
}
async function createDetector({weights,binary,loader,HandLandmarker}){
  const wasmBinaryPath=URL.createObjectURL(new Blob([binary],{type:'application/wasm'}));
  const wasmLoaderPath=URL.createObjectURL(new Blob([loader],{type:'text/javascript'}));
  try{
    return await HandLandmarker.createFromOptions({wasmBinaryPath,wasmLoaderPath},{
      baseOptions:{modelAssetBuffer:new Uint8Array(weights.slice(0))},runningMode:'VIDEO',numHands:2
    });
  }finally{
    URL.revokeObjectURL(wasmBinaryPath);
    URL.revokeObjectURL(wasmLoaderPath);
  }
}
const connection=navigator.connection;
if(!connection?.saveData&&!['slow-2g','2g'].includes(connection?.effectiveType)){
  window.addEventListener('load',()=>setTimeout(()=>{
    if(!document.hidden)prepareHands();
  },1200),{once:true});
}
camera.addEventListener('pointerenter',()=>prepareHands('auto'),{once:true});
camera.addEventListener('focus',()=>prepareHands('auto'),{once:true});

// While the landmark model downloads, use coarse motion only for the magnet.
// No video frames leave this function, and motion cannot trigger a click.
let motionFrame=0;
function endMotionPreview(){
  cancelAnimationFrame(motionFrame);
  motionFrame=0;
  dot.hidden=true;
  releasePalm();
}
function previewMotion(id){
  if(reduce())return;
  const surface=document.createElement('canvas');
  const width=surface.width=64, height=surface.height=48;
  const context=surface.getContext('2d',{willReadFrequently:true});
  if(!context)return;
  let previousFrame, lastSample=0, lastMotion=0, cursor;
  function sample(now){
    if(id!==generation||active)return;
    motionFrame=requestAnimationFrame(sample);
    if(now-lastSample<66)return;
    lastSample=now;
    if(!canPlay()||video.readyState<2){
      dot.hidden=true;
      releasePalm();
      previousFrame=cursor=null;
      return;
    }
    context.drawImage(video,0,0,width,height);
    const pixels=context.getImageData(0,0,width,height).data;
    const prior=previousFrame;
    previousFrame=pixels;
    if(!prior)return;
    let count=0,sumX=0,sumY=0;
    for(let y=1;y<height-1;y++){
      for(let x=1;x<width-1;x++){
        const i=(y*width+x)*4;
        const delta=Math.abs(pixels[i]-prior[i])+Math.abs(pixels[i+1]-prior[i+1])+Math.abs(pixels[i+2]-prior[i+2]);
        if(delta<90)continue;
        count++;
        sumX+=x;
        sumY+=y;
      }
    }
    // Ignore sensor noise and whole-frame lighting changes.
    if(count<12||count>width*height*.32){
      if(now-lastMotion>380){
        cursor=null;
        dot.hidden=true;
        releasePalm();
      }
      return;
    }
    lastMotion=now;
    const x=clamp((.86-sumX/count/width)/.72,0,1)*innerWidth;
    const y=clamp((sumY/count/height-.12)/.76,0,1)*innerHeight;
    cursor=cursor?{x:cursor.x*.45+x*.55,y:cursor.y*.45+y*.55}:{x,y};
    dot.hidden=false;
    dot.style.left=cursor.x+'px';
    dot.style.top=cursor.y+'px';
    attract(cursor.x,cursor.y);
  }
  motionFrame=requestAnimationFrame(sample);
}

const enableCamera=async()=>{
  if(camera.ariaPressed==='true'){stop();return}
  const id=++generation;
  camera.ariaPressed='true';
  language();
  hint.textContent=text('等待摄像头授权…','Waiting for camera permission…');
  let stage='camera';
  try{
    const input=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480},audio:false});
    if(id!==generation){input.getTracks().forEach(t=>t.stop());return}
    stream=input;input.getVideoTracks()[0].onended=()=>{if(stream===input)stop()};
    video.srcObject=input;
    const ready=prepareHands('auto');
    await video.play();
    if(id!==generation)return;
    stage='model';
    previewMotion(id);
    function showProgress(){
      if(id!==generation||active)return;
      const percent=expectedBytes?Math.min(99,Math.floor(100*downloadedBytes/expectedBytes)):0;
      const label=motionFrame&&layer.hidden
        ?text('挥手吸引挂件 · 完整手势 ','Wave to attract · Full tracking ')
        :text('手势准备中 ','Preparing gestures ');
      hint.textContent=label+percent+'%';
    }
    showProgress();
    startupTimer=setInterval(showProgress,350);
    const files=await ready;
    if(id!==generation)return;
    startupDeadline=setTimeout(()=>{
      if(id!==generation||active)return;
      stop();
      hint.textContent=text('手势初始化超时，请重试','Tracking timed out. Try again.');
    },15000);
    const model=await createDetector(files);
    if(id!==generation){model.close();return}
    clearInterval(startupTimer);
    clearTimeout(startupDeadline);

    endMotionPreview();
    detector=model;
    active=true;
    tip();
    requestAnimationFrame(track);
  }catch(err){
    if(id!==generation)return;
    stop();
    hint.textContent=stage==='camera'
      ?text('摄像头暂不可用，可点击或拖动','Camera unavailable. Use touch or mouse.')
      :text('手势模型加载失败，请重试','Hand tracking model failed to load. Try again.');
    console.warn(err);
  }
};
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&layer.hidden&&camera.ariaPressed==='true')stop()},true);


import {makeHand,pointerPose} from './glass.js?v=opal1';
const text=(cn,english)=>en()?english:cn;
let trial=false,floating=false,loop=0,lastTick=0,openSince=0,fistSince=0,fistLock=false;
const hands=[],states=new Map(),palmHistory=[];
const guide=document.createElement('dialog');
guide.id='gesture-guide';document.body.append(guide);
const drift=document.createElement('button');drift.hidden=true;tools.insertBefore(drift,hint);
function tip(){
 drift.hidden=!(active||trial);
 drift.textContent=floating?text('归位','Dock'):text('失重','Float');
 if(trial)camera.textContent=text('退出试玩','Exit trial');
 if(active&&(!layer.hidden||document.body.classList.contains('inspecting'))){
  hint.textContent=text('← 单掌左挥返回','← Swipe left to go back');return;
 }
 if(active||trial)hint.textContent=floating?text('挥动推开挂件 · 握拳归位','Sweep to push · fist to dock'):trial?text('悬停吸引 · 双击空白处击掌','Hover to attract · double-click empty space to high five'):text('对准卡片 · 捏合后松开打开','Point at a card · pinch and release to open');
}
function showGuide(){
 prepareHands('auto');
 guide.innerHTML='<button class="dismiss" aria-label="'+text('关闭','Close')+'">×</button><small>EVIAN ZHOU　 /　 HANDS ON</small><h2>'+text('把手伸进洞洞板','Reach into the board')+'</h2><div class="moves"></div><div class="choices"><button class="allow">'+text('开启摄像头','Enable camera')+'</button><button class="try">'+text('鼠标 / 触控试玩','Try mouse or touch')+'</button></div><p>'+text('只在本机识别手势，不录制、不上传。','On-device tracking. No recording or uploads.')+'</p>';
 const rows=en()?[['Pinch','Point at a card, then pinch and release to open it. Move your hand while pinched to drag.'],['Swipe left','Open one hand and swipe left to go back'],['Open both hands','Hold for half a second, then sweep to push'],['Make a fist','Return everything to the board']]:[['捏合','指向卡片，高亮后捏合再松开即可打开。捏住并移动手掌可拖动。'],['单掌左挥','张开一只手向左挥，返回上一页'],['双掌张开','停半秒进入失重，挥手推动挂件'],['握拳','让所有挂件回到原位']];
 rows.push(...(en()?[["High five","Open one palm and push toward the camera"],["Magnet","Hold one palm still, then move slowly to attract objects"]]:[["隔空击掌","单掌张开，快速向镜头推一下"],["手掌磁场","单掌停半秒，慢移吸引挂件，失重时更明显"]]));
 rows.forEach(([name,desc],i)=>{
  const line=document.createElement('div');
  line.innerHTML='<b>0'+(i+1)+'</b><strong>'+name+'</strong><span>'+desc+'</span>';guide.querySelector('.moves').append(line);
 });
 guide.querySelector('.dismiss').onclick=()=>guide.close();
 guide.querySelector('.allow').onclick=()=>{guide.close();enableCamera()};
 guide.querySelector('.try').onclick=()=>{
  guide.close();trial=true;camera.ariaPressed='true';tip();
  demo(innerWidth*.52,innerHeight*.36,false);
 };
 guide.showModal();
}
camera.onclick=()=>{if(trial||camera.ariaPressed==='true')stop();else showGuide()};
function paint(i,pts,grip){
 if(!hands[i])hands[i]=makeHand();
 hands[i].draw(pts,grip);
}
function demo(x,y,grip){
 if(!trial)return;
 if(!layer.hidden){hands[0]?.hide();return}
 paint(0,pointerPose(x,y,grip,Math.min(.82,boardScale*.92)),grip);
 if(grip||!canPlay()||performance.now()<restUntil){releasePalm();return}
 if(magnet)attract(x,y);
 else{
  clearTimeout(trialTimer);
  trialTimer=setTimeout(()=>attract(x,y),350);
  if(floating)push(x,y,0,performance.now());
 }
}
document.addEventListener('pointermove',e=>demo(e.clientX,e.clientY,!!e.buttons));
document.addEventListener('pointerdown',e=>demo(e.clientX,e.clientY,true));
document.addEventListener('pointerup',e=>demo(e.clientX,e.clientY,false));
const bounds=(item,x,y)=>[clamp(x,-item.offsetLeft+8,board.clientWidth-item.offsetWidth-item.offsetLeft-8),clamp(y,-item.offsetTop+12,board.clientHeight-item.offsetHeight-item.offsetTop-18)];
function pose(item,s){
 item.style.transform='translate3d('+s.x+'px,'+s.y+'px,'+s.z+'px) rotateZ('+s.a+'deg)';
 item.style.setProperty('--shade','6px 12px 18px #34241146, 9px 20px 25px #45230f32');
 item.classList.add('lifted');
}
function state(item){
 if(!states.has(item))states.set(item,{x:0,y:0,z:0,a:+item.dataset.rest,vx:0,vy:0});
 return states.get(item);
}
function push(x,y,id,now){
 const old=palmHistory[id];palmHistory[id]={x,y,now};
 if(!old||now-old.now>220)return;
 const dx=(x-old.x)/boardScale,dy=(y-old.y)/boardScale;
 for(const [item,s] of states){
  if(item===drag?.item)continue;
  const box=item.getBoundingClientRect();
  const d=Math.hypot(x-clamp(x,box.left,box.right),y-clamp(y,box.top,box.bottom))/boardScale;
  const f=Math.max(0,1-d/175)*2.2;
  s.vx=clamp(s.vx+dx*f,-310,310);s.vy=clamp(s.vy+dy*f,-310,310);
 }
}
function tick(t){
 if(!floating)return;
 const dt=Math.min(.04,(t-lastTick)/1000);lastTick=t;
 if(layer.hidden)items.forEach((item,i)=>{
  if(drag?.item===item)return;
  const s=state(item),phase=t*.001+i*2.4;
  s.vx=(s.vx+Math.cos(phase)*dt*34)*Math.exp(-dt*.63);
  s.vy=(s.vy+Math.sin(phase*1.13)*dt*45)*Math.exp(-dt*.63);
  if(magnet){
   const r=board.getBoundingClientRect();
   const dx=(magnet.x-r.left)/boardScale-item.offsetLeft-item.offsetWidth/2-s.x;
   const dy=(magnet.y-r.top)/boardScale-item.offsetTop-item.offsetHeight/2-s.y;
   const d=Math.hypot(dx,dy)||1;
   const radius=Math.min(item.offsetHeight,item.offsetWidth)*.45+65;
   const force=clamp((d-radius)*12,-1300,1700)*Math.max(0,1-d/650);
   s.vx=(s.vx+dx/d*force*dt)*Math.exp(-dt*4);
   s.vy=(s.vy+dy/d*force*dt)*Math.exp(-dt*4);
  }
  const x=s.x+s.vx*dt,y=s.y+s.vy*dt,[bx,by]=bounds(item,x,y);
  if(x!==bx)s.vx*=-.83;
  if(y!==by)s.vy*=-.83;
  Object.assign(s,{x:bx,y:by,z:44+24*Math.sin(phase),a:Math.sin(phase*.7)*6+s.vx*.019});
  pose(item,s);
 });
 loop=requestAnimationFrame(tick);
}
function floatAll(){
 if(floating||!layer.hidden||drag)return;
 releasePalm();burst?.remove();
 floating=true;board.classList.add('weightless');palmHistory.length=0;
 items.forEach((item,i)=>{
  item.getAnimations().forEach(a=>a.cancel());
  const s=state(item);s.vx=[44,-55,68,-80,-49][i];s.vy=[-41,56,-68,48,-58][i];
  if(reduce()){s.x+=s.vx*.36;s.y+=s.vy*.36;s.z=20;pose(item,s)}
 });
 lastTick=performance.now();if(!reduce())loop=requestAnimationFrame(tick);tip();
}
function dock(){
 releasePalm();burst?.remove();
 cancelAnimationFrame(loop);floating=false;board.classList.remove('weightless');states.clear();
 items.forEach(item=>{item.classList.remove('lifted','flipped','pulling');item.style.removeProperty('--pull')});
 openSince=0;tip();
}
drift.onclick=()=>floating?resetWall():floatAll();
const back=document.createElement('span');
back.className='tag-back';back.setAttribute('aria-hidden','true');
back.innerHTML='<img alt="" decoding="async"><i>Evian Zhou</i>';about.append(back);
const backPhoto=back.querySelector('img');
function finishPlay(d,cancel){
 const {item,dx=0,dy=0,moved}=d;
 item.classList.remove('pulling');item.style.removeProperty('--pull');
 if(!moved||cancel){
  if(states.has(item))pose(item,state(item));else{item.classList.remove('lifted');settle(item,0)}
  if(!cancel&&d.hand&&!moved)item.click();
  return;
 }
 if(!d.hand)skipClick=true;
 const flip=item===about&&Math.abs(dx)>85&&Math.abs(dx)>Math.abs(dy)*1.25;
 const extract=(item===file||item===mail)&&dy< -65&&Math.abs(dy)>Math.abs(dx);
 const s=state(item);
 if(flip){
  const flipped=about.classList.toggle('flipped');
  if(flipped&&!backPhoto.hasAttribute('src')){
    previewPhoto(backPhoto,'evian-photo-web.jpg');
    sharpenPhoto(backPhoto);
  }
  if(!reduce())about.animate([{transform:item.style.transform},{transform:'translate('+s.x+'px,'+s.y+'px) rotateY(90deg)'},{transform:'translate('+s.x+'px,'+s.y+'px) rotateY(0deg)'}],{duration:390,easing:'ease-out'});
 }else if(extract){
  states.delete(item);item.classList.remove('lifted');settle(item,5);item.click();return;
 }else{
  [s.x,s.y]=bounds(item,d.baseX+dx,d.baseY+dy);
  s.a=d.angle*.32;s.z=4;s.vx=dx*.4;s.vy=dy*.4;
 }
 pose(item,s);item.style.zIndex=String(++stack);
}
let stack=16;
new MutationObserver(()=>{
 releasePalm();burst?.remove();
 clearBoardAim();swipeTrail.length=0;if(active)tip();
 if(!layer.hidden){
  if(trial)hands.forEach(h=>h.hide());
  const deck=layer.querySelector('.deck');
  if(deck){
   const notes=en()?['Per aspera ad astra.','One more round?','Leave a little room for improvisation.','My favorite songs sound better live.','Waiting for a bite.','A quiet moment by the water.']:['Per aspera ad astra.','再来一局金铲铲？','喜欢 Jazz，尤其是即兴的部分。','喜欢的歌，还是要去现场听。','今天的耐心，交给湖里的鱼。','在水边坐一会儿，慢慢充电。'];
   const btn=document.createElement('button');btn.className='turn-print';
   const note=document.createElement('span');note.className='print-note';note.hidden=true;
   const turn=on=>{
    note.textContent=notes[parseInt(layer.querySelector('.deck-nav small').textContent,10)-1];
    note.hidden=!on;btn.textContent=on?text('看正面','Photo'):text('翻到背面','Turn over');
    if(!reduce())deck.animate([{transform:'rotateY(72deg)'},{transform:'rotateY(0)'}],{duration:260,easing:'ease-out'});
   };
   btn.onclick=()=>turn(note.hidden);deck.append(note);turn(false);deck.parentNode.append(btn);
   deck.parentNode.addEventListener('click',e=>{if(e.target!==btn&&!note.hidden)turn(false)},true);
   new MutationObserver(()=>{if(!note.hidden)turn(false)}).observe(layer.querySelector('.deck-nav small'),{childList:true});
  }
 }
}).observe(layer,{attributes:true,attributeFilter:['hidden']});

