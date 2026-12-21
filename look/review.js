'use strict';
const el=id=>document.getElementById(id);
const pic=el('picture'), age=['4 недели','5 недель','6 недель','7 недель','8 недель','10 недель','3 месяца','6 месяцев','9 месяцев'];
const spinStage=i=>i===3||i===9;
let stage=3,mode=0,light=0,level=1,frame=0,cut=50,request=0,drag=null,spinTimer;
const cache=new Map();
const file=f=>f?'spin-'+stage+'-'+f:[['solid','amber','clear'][level],'ruby','mist'][light]+'-'+stage;
const src=(kind,f)=>kind+'/'+file(f)+'.jpg';
const canSpin=()=>spinStage(stage)&&level===1&&light===0;
const preload=url=>{
 if(!cache.has(url)){
  const image=new Image();
  const task=new Promise((ok,fail)=>{
   image.onload=()=>ok(image);
   image.onerror=()=>{cache.delete(url);fail(Error(url))};
  });
  image.src=url;
  cache.set(url,task);
  if(cache.size>56)cache.delete(cache.keys().next().value);
 }
 return cache.get(url);
};
age.forEach((v,i)=>{
 const b=document.createElement('button');
 b.textContent=i+1;
 b.setAttribute('aria-label',v);
 if(spinStage(i+1))b.className='mark';
 el('stages').append(b);
});
function group(name,fn){
 const buttons=Array.from(el(name).children);
 buttons.forEach((b,i)=>b.onclick=()=>{fn(i);drag=null;update()});
 return i=>buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
}
const setSource=group('source',i=>{mode=i;cut=50});
const setStage=group('stages',i=>{stage=i+1;frame=0});
const setLights=group('lights',i=>{light=i;if(light)level=1;frame=0});
const setLevel=group('levels',i=>{level=i;if(level!==1)light=0;frame=0});
function setCut(n){
 cut=Math.min(100,Math.max(0,n));
 pic.style.setProperty('--cut',(mode===1?100:cut)+'%');
}
function warm(){
 clearTimeout(spinTimer);
 if(!canSpin()||mode===2)return;
 const kind=mode===0?'ios':'web';
 spinTimer=setTimeout(()=>{
  const batch=n=>preload(src(kind,(frame+n+24)%24)).catch(()=>{});
  [1,-1,2,-2,3,-3].forEach(batch);
 },70);
}
async function update(){
 const ticket=++request;
 if(!canSpin())frame=0;
 setSource(mode);setStage(stage-1);setLights(light);setLevel(level);
 el('stage').textContent='0'+stage+' / 09';
 el('age').textContent=age[stage-1];
 pic.classList.toggle('drag',mode===2||canSpin());
 el('gesture').textContent=mode===2?'Сдвинь границу':frame?'Поворот '+(frame<=12?frame:frame-24)*15+'°':'Поверни пальцем';
 el('hint').hidden=mode!==2&&!canSpin();
 el('reset').hidden=mode===2||!frame;
 const show=mode===2?['web','ios']:[mode===1?'web':'ios'];
 const urls=show.map(k=>src(k,frame));
 const wait=setTimeout(()=>{if(ticket===request){el('loading').hidden=false;el('loading').textContent='Загружаю кадр…'}},350);
 try{
  await Promise.all(urls.map(preload));
  if(ticket!==request)return;
  show.forEach((k,i)=>{if(el(k).getAttribute('src')!==urls[i])el(k).src=urls[i]});
  el('ios').hidden=mode===1;el('web').hidden=mode===0;
  el('left').textContent=mode===0?'iOS · Metal':'Веб';
  el('right').hidden=mode!==2;
  el('divider').hidden=mode!==2;
  setCut(cut);
  el('loading').hidden=true;
  warm();
 }catch(e){
  if(ticket===request){
   el('loading').hidden=false;el('loading').textContent='Кадр не загрузился. Нажми, чтобы повторить.';
   el('ios').hidden=el('web').hidden=true;
  }
 }finally{clearTimeout(wait)}
}
el('loading').onclick=()=>update();
el('reset').onclick=()=>{frame=0;update()};
function move(e){
 if(!drag||e.pointerId!==drag.id)return;
 const box=pic.getBoundingClientRect();
 if(mode===2){setCut((e.clientX-box.left)/box.width*100);return}
 const next=((drag.start-Math.round((e.clientX-drag.x)/box.width*18))%24+24)%24;
 if(next!==frame){frame=next;update()}
}
pic.addEventListener('pointerdown',e=>{
 if(e.target.closest('button,#loading')||!e.isPrimary||(mode!==2&&!canSpin()))return;
 pic.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,start:frame};move(e);
});
pic.addEventListener('pointermove',move);
pic.addEventListener('lostpointercapture',()=>{drag=null});
pic.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
 const inc=e.key==='ArrowRight'?1:-1;
 if(mode===2)setCut(cut+5*inc);
 else if(canSpin()){frame=(frame+inc+24)%24;update()}
});
update();

