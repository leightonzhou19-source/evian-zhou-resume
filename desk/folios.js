const root=document.querySelector('#modalContent');
const zh=()=>document.documentElement.lang!=='en';
const label=(cn,en)=>zh()?cn:en;
const grain=document.querySelector('.pegboard').style.getPropertyValue('--grain');
root.style.setProperty('--paper-grain',grain);
const titles={
 'about-modal':['01','ABOUT ME','个人简介'], 'experience-modal':['02','EXPERIENCE','成长履历'],
 'experience-detail':['02','EXPERIENCE','成长履历'],'builder-modal':['02','AI BUILDER','创作实践'],
 'works-modal':['03','SELECTED WORKS','个人作品'],'skills-modal':['04','SKILLS','技能标签'],
 'contact-modal':['05','AIR MAIL','联系方式']
};
function decorate(){
 const page=root.firstElementChild;
 if(!page)return;
 const find=s=>page.querySelector(s);
 const [number,en,cn]=titles[page.classList[0]]||[];
 if(!number)return;
 const bar=find('.modal-head');
 bar.innerHTML='<span>'+number+'　 /　 '+en+'</span><span>EVIAN ZHOU</span>';

 const title=find('h2');
 title?.removeAttribute('style');
 if(page.matches('.about-modal')){
  find('.about-intro').append(find('.experience-list'));
  find('.experience-list p').remove();
  page.querySelectorAll('.experience-item').forEach((item,i)=>{
   const unit=document.createElement('small');
   unit.textContent=label('年',i?' yr':' yrs');
   item.querySelector('strong').append(unit);
   item.querySelector('span').textContent=i?label('AI 修图 B 轮初创公司 · 创意运营','Creative operations at a Series B AI photo startup'):label('本地生活头部大厂 · 增长策略与 GTM','Growth & GTM at leading local services platforms');
  });
  find('.modal-copy').textContent=label('喜欢打金铲铲，爱听日音和 Jazz。空下来的时候，去大自然里充个电。','I play Golden Spatula, listen to Japanese music and jazz, and recharge outdoors.');
  title.innerHTML=zh()?'周艺芸<span class="english-name">Evian Zhou</span>':'Evian Zhou<span class="english-name">周艺芸</span>';
  find('.snapshots').insertAdjacentHTML('beforeend','<span class="album-note">'+label('点击或滑动翻照片','Tap or swipe to browse')+'</span>');
 }
 if(page.matches('.experience-modal')){
  title.textContent=label(cn,'Experience');
  page.querySelectorAll('.experience-entry').forEach((entry,i)=>{
   entry.querySelector('.experience-no').textContent='0'+(i+1);
   const swatch=document.querySelectorAll('.works-file .thumbnail')[i].cloneNode();
   swatch.setAttribute('aria-hidden','true');entry.prepend(swatch);
   if(!entry.querySelector('strong')){
    const role=document.createElement('strong');role.textContent=label('个人创作','Independent work');entry.append(role);
   }
  });
 }
 if(page.matches('.experience-detail')){
  const index=find('.experience-detail-intro>span');
  index.textContent=index.textContent.replace(/^0(\d)/,(_,i)=>'0'+(+i+1));
 }
 if(page.matches('.works-modal')){
  title.textContent=label(cn,'Selected works');
  const art=find('.rednote-art'),link=find('.rednote-work-link');
  const gallery=document.createElement('section');gallery.className='gallery';
  const apartment=find('#apartment-preview');
  const apartmentImage=apartment.querySelector('img');
  gallery.append(art,apartment);page.append(gallery);
  const cdTab=document.createElement('button');
  cdTab.type='button';cdTab.className='work-slab cd-tab';
  const name=label('CD播放器','CD Player');
  cdTab.innerHTML='<span class="slab-title">'+name+'</span>';
  find('.work-stack').append(cdTab);
  const cd=document.createElement('div');cd.className='work-video-player cd-player';
  const clip=document.createElement('video');
  clip.controls=true;clip.playsInline=true;clip.preload='none';
  clip.setAttribute('aria-label',name);clip.src='./assets/cd-player.mp4';
  cd.append(clip);gallery.append(cd);
  const tabs=page.querySelectorAll('button.work-slab');
  function select(i){
   tabs.forEach((t,j)=>t.setAttribute('aria-pressed',String(i===j)));
   art.hidden=i!==0;apartment.hidden=i!==1;cd.hidden=i!==2;link.hidden=i!==0;
   if(i===1&&!apartmentImage.hasAttribute('src')) apartmentImage.src='./assets/apartment-4a-preview.jpg';
   if(i!==2)clip.pause();
   else clip.play().catch(()=>{clip.preload='metadata'});
  }
  tabs.forEach((t,i)=>t.addEventListener('click',()=>select(i)));
  select(0);
 }
 if(page.matches('.skills-modal')){
  title.textContent=label('技能彩蛋','Skills');
  const icons=['codex','sql','japanese','flova','jianying','zero-to-one'];
  const cards=page.querySelectorAll('.skill-card');
  cards.forEach((card,i)=>{
   const oval=card.firstElementChild;
   oval.style.setProperty('--symbol','url("../assets/skill-'+icons[i]+'.svg")');
   oval.querySelector('span').textContent=label(['Codex','SQL','日语 N2','Flova','剪映','从 0 到 1'][i],['Codex','SQL','Japanese N2','Flova','CapCut','0 to 1'][i]);
  });
  cards[1].click();
 }
 if(page.matches('.contact-modal')){
  title.textContent=label('保持联系','Let’s talk');
  const stamp=document.createElement('div');
  stamp.className='postage';stamp.setAttribute('aria-hidden','true');
  stamp.innerHTML='<div class="stamp-land"><b>EV</b><i>26</i></div><div class="postmark">EVIAN<br>✳<br>ZHOU</div>';
  page.append(stamp);
  const id=find('.contact-lines div span:last-child');
  const copy=document.createElement('button');copy.textContent=id.textContent;
  copy.title=label('复制微信号','Copy WeChat ID');
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(id.textContent);copy.textContent=label('已复制','Copied');setTimeout(()=>copy.textContent=id.textContent,1600)}
   catch{const range=document.createRange();range.selectNodeContents(copy);const s=getSelection();s.removeAllRanges();s.addRange(range)}
  };id.replaceWith(copy);
 }
 root.scrollTop=0;
}
new MutationObserver(decorate).observe(root,{childList:true});

