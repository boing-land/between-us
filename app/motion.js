const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
async function animate(node,frames,options){
 if(reduced())return;
 const a=node.animate(frames,options);
 try{await a.finished;}catch{}finally{a.cancel();}
}
const base=i=>`translate3d(${(i-11)*.4}px,${(i-11)*-1.15}px,0) rotateZ(${(i-11)*.12}deg)`;
export function makeDeck(container){
 container.replaceChildren();
 return Array.from({length:12},(_,i)=>{
  const card=document.createElement('div');card.className='deck-card';
  const text=document.createElement('span');text.append('between',document.createElement('br'));
  const italic=document.createElement('em');italic.textContent='us';text.append(italic);card.append(text);
  card.style.zIndex=String(i);card.style.transform=base(i);container.append(card);return card;
 });
}
export async function shuffleDeck(cards){
 await Promise.all(cards.map((card,i)=>{
  const packet=Math.floor(i/3),lag=(i%3)*.006;
  const vertical=y=>`translate3d(${(i-11)*.4}px,${(i-11)*-1.15+y}px,0) rotateZ(${(i-11)*.12}deg)`;
  const frames=[{offset:0,transform:base(i)}];
  for(let stroke=0;stroke<5;stroke++){
   const lift=[-52,28,-20,42][(packet+stroke)%4];
   frames.push({offset:.065+stroke*.17+lag,transform:vertical(lift),easing:'cubic-bezier(.3,0,.65,1)'},{offset:.145+stroke*.17+lag,transform:vertical(-lift*.12),easing:'cubic-bezier(.2,.7,.35,1)'});
  }
  frames.push({offset:.94,transform:base(i)},{offset:1,transform:base(i)});
  return animate(card,frames,{duration:1500,easing:'linear'});
 }));
}
// Draw: the top card lifts off the pile, turns over and dissolves while the pile sinks away.
// Returns a function that puts the deck back to rest once the caller has hidden it.
export async function drawFromDeck(cards){
 if(reduced())return()=>{};
 const top=cards.length-1;
 const running=cards.map((card,i)=>{
  const rest=base(i);
  const frames=i===top?[
   {offset:0,transform:'perspective(900px) translate3d(0,0,0) rotateY(0deg) scale(1)',opacity:1,easing:'cubic-bezier(.4,0,.2,1)'},
   {offset:.4,transform:'perspective(900px) translate3d(0,-48px,0) rotateY(0deg) scale(1.07)',opacity:1,easing:'cubic-bezier(.5,0,.3,1)'},
   {offset:.8,transform:'perspective(900px) translate3d(0,-62px,0) rotateY(62deg) scale(1.2)',opacity:.85,easing:'linear'},
   {offset:1,transform:'perspective(900px) translate3d(0,-66px,0) rotateY(88deg) scale(1.26)',opacity:0}
  ]:[
   {offset:0,transform:rest,opacity:1},
   {offset:.28,transform:rest,opacity:1,easing:'cubic-bezier(.4,0,.6,1)'},
   {offset:1,transform:`translate3d(0,20px,0) ${rest} scale(.96)`,opacity:0}
  ];
  return card.animate(frames,{duration:740,fill:'forwards'});
 });
 await Promise.all(running.map(a=>a.finished.catch(()=>{})));
 return()=>running.forEach(a=>a.cancel());
}
// Cover: the name card lifts, turns over and dissolves before setup appears.
export async function liftCover(card,hint){
 if(reduced())return;
 const fade=hint?.animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'});
 const turn=card.animate([
  {offset:0,transform:'perspective(900px) translate3d(0,0,0) rotateY(0deg) scale(1)',opacity:1,easing:'cubic-bezier(.4,0,.2,1)'},
  {offset:.4,transform:'perspective(900px) translate3d(0,-30px,0) rotateY(0deg) scale(1.04)',opacity:1,easing:'cubic-bezier(.5,0,.3,1)'},
  {offset:.8,transform:'perspective(900px) translate3d(0,-40px,0) rotateY(62deg) scale(1.12)',opacity:.85,easing:'linear'},
  {offset:1,transform:'perspective(900px) translate3d(0,-44px,0) rotateY(88deg) scale(1.16)',opacity:0}
 ],{duration:640,fill:'forwards'});
 try{await turn.finished;}catch{}
 fade?.cancel();
}
export function setQuestion(node,text){
 node.replaceChildren();
 return text.split(' ').map((word,i)=>{
  if(i)node.append(' ');
  const span=document.createElement('span');span.className='word';span.textContent=word;node.append(span);return span;
 });
}
export function revealQuestion(words){
 return Promise.all(words.map((word,i)=>animate(word,[
  {opacity:0,filter:'blur(4px)',transform:'translateY(3px)'},
  {opacity:1,filter:'blur(0)',transform:'translateY(0)'}
 ],{duration:500,delay:i*1400/Math.max(1,words.length-1),fill:'both',easing:'cubic-bezier(.2,.65,.3,1)'})));
}
