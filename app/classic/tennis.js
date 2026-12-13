// Tennis, the game of 1972, stood upright for a phone. You are at the bottom, the other player at the top.
// Both ends of the court are open. The ball bounces off the two side walls. Whoever misses the ball gives the other a point. First to 11.
// The sizes come from the original machine: the court is 160 units wide, a paddle 10 by 3, the ball 3 by 3.
// the maker then asked for the paddle 15% wider, so it is 11.5 by 3.
// The first half of this file is plain arithmetic and touches no screen. The second half draws the court and moves the paddle.
//
// On two phones each phone draws the court from its own side and is the judge of its own side: it alone says whether its paddle
// met the ball. What it decides travels to the other phone as one small event with a running number. While the ball flies away,
// this phone only shows it. When it reaches the far paddle, the picture waits for the other phone's word: back it comes, or a point.

export const W=160,WALL=2,PW=11.5,PH=3,BALL=3,EDGE=15,TARGET=11;
// How long the ball takes from one paddle to the other at the start of a rally, in seconds, for ball speed 1, 2, 3 and 4.
export const CROSSING=[2.6,2,1.5,1.1];
// As on the original machine, the ball gets faster after the 4th hit of a rally and again after the 12th.
export const quicker=hits=>hits>=12?1.5:hits>=4?1.25:1;
// The paddle is eight strips. The strip the ball meets sets the angle: straight back from the middle, steeper toward the ends.
const STRIPS=[-3,-2,-1,0,0,1,2,3],SLANT=.85/3;
export const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
const LEFT=WALL,RIGHT=W-WALL-BALL,PAD_LEFT=WALL,PAD_RIGHT=W-WALL-PW;
// The two lines where the ball meets a paddle: the far one at the top, mine at the bottom. y is the top edge of the ball.
export const farLine=()=>EDGE,myLine=L=>L-EDGE-BALL;
export const baseSpeed=(speed,L)=>(myLine(L)-farLine())/CROSSING[clamp(Math.round(speed)||1,1,4)-1];
export const strip=(ballX,padX)=>clamp(Math.floor((ballX+BALL/2-(padX+PW/2)+(PW+BALL)/2)/(PW+BALL)*8),0,7);
export const meets=(ballX,padX)=>ballX+BALL>padX&&ballX<padX+PW;
// Moves the ball for t seconds, bouncing off the side walls.
export function fly(ball,t){
 ball.x+=ball.vx*t;ball.y+=ball.vy*t;
 for(let i=0;i<16&&(ball.x<LEFT||ball.x>RIGHT);i++){
  if(ball.x<LEFT){ball.x=2*LEFT-ball.x;ball.vx=Math.abs(ball.vx);}
  else{ball.x=2*RIGHT-ball.x;ball.vx=-Math.abs(ball.vx);}
 }
 return ball;
}
// Where the ball will be, from side to side, when it reaches a line.
export function arrival(ball,line){
 if(!ball.vy)return ball.x;
 const t=(line-ball.y)/ball.vy;
 return t<=0?ball.x:fly({...ball},t).x;
}
// The ball leaves a paddle: speed from the number of hits, angle from the strip it met. toward: 1 down the court, -1 up.
export function struck(ball,padX,hits,base,toward,L){
 return {x:ball.x,y:toward<0?myLine(L):farLine(),vx:STRIPS[strip(ball.x,padX)]*SLANT*base,vy:toward*base*quicker(hits)};
}
// A serve starts on the middle line, somewhere across it, at a slant. chance: a function giving numbers from 0 to 1.
export function served(toward,base,L,chance=Math.random){
 const slant=[-2,-1,1,2][Math.floor(chance()*4)%4];
 return {x:LEFT+(.2+.6*chance())*(RIGHT-LEFT),y:(L-BALL)/2,vx:slant*SLANT*base,vy:toward*base};
}
// The same court seen from the other end: what is left for one player is right for the other.
export const turnBall=(b,L)=>({x:W-BALL-b.x,y:L-BALL-b.y,vx:-b.vx,vy:-b.vy});
export const turnPad=x=>W-PW-x;
// Which of two events counts. A higher number wins. Two with the same number are two "Play again" taps at the same moment: the first phone's stands.
export const newer=(event,seen,ownAtSeen,side)=>event.k>seen||(event.k===seen&&ownAtSeen&&side===1);

// ---- The court on the screen ----
export const DIGITS=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
const GREY='#6e6e6e',WHITE='#fff',PAUSE=1000,FIRST_PAUSE=1500,HURRY=.06,LISTEN=180;
const finite=n=>typeof n==='number'&&Number.isFinite(n);

export function tennisCourt({canvas,slider,over,result,again,code,send,toast,covered}){
 const ctx=canvas.getContext('2d'),knob=slider.querySelector('.ball-knob'),track=slider.querySelector('.ball-track');
 // me: 0 on the phone that started, 1 on the phone that joined. scores are kept by phone, [0] and [1].
 // phase: idle (no game), pause (before a serve), fly, wait (the ball is at the far paddle and the other phone has not spoken yet),
 // out (the ball is leaving the court after a miss), over.
 const S={mode:null,speed:1,L:0,own:0,me:0,names:['Player 1','Player 2'],g:0,live:false,
  scores:[0,0],pad:(PAD_LEFT+PAD_RIGHT)/2,far:(PAD_LEFT+PAD_RIGHT)/2,farAim:(PAD_LEFT+PAD_RIGHT)/2,
  ball:null,phase:'idle',to:'far',hits:0,timer:0,loser:null,rest:0,
  // Two phones: the number of the latest event, the latest event this phone made, and events waiting for the picture to catch up.
  k:0,out:null,pending:null,after:null,stretch:1,lag:.25,lagUsed:.25,waitAt:0,nagged:false,
  // The computer: where it means to be, and how far off it is this time.
  aim:null,wake:0,skill:.4};
 let raf=0,last=0,beatTimer=0,listening=false,saying=false,more=false,fails=0,gone=false;
 const base=()=>baseSpeed(S.speed,S.L),phones=()=>S.mode==='phones',visible=()=>canvas.offsetParent!==null;
 const mine=()=>S.scores[S.me],theirs=()=>S.scores[1-S.me];

 // ---- The game ----
 function serve(to,pause=PAUSE){
  S.to=to;S.hits=0;S.ball=served(to==='me'?1:-1,base(),S.L);S.phase='pause';S.timer=pause;S.pending=S.after=null;S.aim=null;
  showOver(false);
 }
 function newGame(first){
  S.scores=[0,0];
  // Against the computer the first ball goes to the computer, so there is a moment to watch before you must move.
  serve(phones()?(first==='me'||first==='far'?first:Math.random()<.5?'me':'far'):'far',FIRST_PAUSE);
  if(phones())author('serve');
 }
 function launch(){
  S.phase='fly';
  if(S.to==='far')away();
 }
 // The ball sets off for the far paddle. On two phones its picture is slowed a little, by about the time the other phone's
 // answer takes to arrive, so it reaches the far paddle when the answer does and does not stand still there.
 function away(){
  S.stretch=1;
  if(phones()){const t=(S.ball.y-farLine())/Math.abs(S.ball.vy||1);S.lagUsed=S.lag;S.stretch=t/(t+S.lag);}
  else{
   // The computer always goes for the ball. How often it gets there depends on its skill, which follows the player (see point()):
   // at the lowest skill it returns a little under half of the balls, at the highest nine in ten, never all, and a little fewer late in a long rally.
   // When it misses it misses narrowly, lunging past or stopping just short, never by standing still.
   const sure=clamp(.45+.45*S.skill-.012*Math.max(0,S.hits-6),.35,.9),edge=(PW+BALL)/2,side=Math.random()<.5?-1:1;
   const off=Math.random()<sure?(Math.random()*2-1)*(edge-1.5):side*(edge+.8+Math.random()*4);
   S.aim=clamp(arrival(S.ball,farLine())+BALL/2-PW/2+off,PAD_LEFT,PAD_RIGHT);S.wake=.06+(1-S.skill)*.16+Math.random()*.08;
  }
 }
 function hit(who,padX){
  S.hits++;
  S.ball=struck(S.ball,padX,S.hits,base(),who==='me'?-1:1,S.L);S.to=who==='me'?'far':'me';
  if(who==='me'){if(phones())author('hit');away();}
 }
 function miss(who){S.phase='out';S.loser=who;S.stretch=1;}
 // The ball has left the court. The player who missed gives the other a point, and the next ball is served toward the one who missed.
 function point(){
  const loser=S.loser==='me'?S.me:1-S.me,winner=1-loser;S.loser=null;
  S.scores[winner]++;
  // The computer adapts to the player: every point the player wins makes it a little sharper, every point it wins makes it
  // easier by a little more. So it settles where the player wins somewhat more than half of the points: a real game, and beatable.
  if(S.mode==='computer')S.skill=clamp(S.skill+(winner===S.me?.07:-.1),0,1);
  if(S.scores[winner]>=TARGET){S.phase='over';S.ball=null;showOver(true);if(phones())author('over');}
  else{serve(loser===S.me?'me':'far');if(phones())author('serve');}
 }
 function computer(dt){
  if(S.phase==='fly'&&S.to==='far'&&S.aim!==null){
   S.wake-=dt;if(S.wake>0)return;
   const reach=Math.max(80,base()*(1+.5*S.skill))*dt;S.far+=clamp(S.aim-S.far,-reach,reach);
  }else if(S.phase==='fly'||S.phase==='pause'){
   // With the ball on its way to you, the computer drifts back toward the middle.
   const reach=28*dt;S.far+=clamp((PAD_LEFT+PAD_RIGHT)/2-S.far,-reach,reach);
  }
 }
 function step(dt){
  if(S.rest>0){S.rest-=dt;return;}
  if(phones())S.far+=(S.farAim-S.far)*Math.min(1,dt*14);else if(S.mode==='computer')computer(dt);
  if(S.phase==='pause'){S.timer-=dt*1000;if(S.timer<=0)launch();return;}
  if(S.phase==='wait'){
   if(!S.nagged&&performance.now()-S.waitAt>3500){S.nagged=true;toast('Waiting for the other phone…');}
   return;
  }
  if(S.phase!=='fly'&&S.phase!=='out')return;
  const b=S.ball,t=dt*(S.phase==='fly'&&S.to==='far'?S.stretch:1);
  if(S.phase==='out'){
   fly(b,t);
   if(b.y>S.L+1||b.y<-BALL-1){if(S.after){const event=S.after;S.after=null;apply(event);}else point();}
   return;
  }
  const line=S.to==='me'?myLine(S.L):farLine(),left=Math.max(0,(line-b.y)/b.vy);
  if(left>t){fly(b,t);return;}
  // The ball reaches a paddle line within this step.
  fly(b,left);b.y=line;
  if(S.to==='me'){if(meets(b.x,S.pad))hit('me',S.pad);else miss('me');}
  else if(!phones()){if(meets(b.x,S.far))hit('far',S.far);else miss('far');}
  else if(S.pending){const event=S.pending;S.pending=null;incoming(event);}
  else{S.phase='wait';S.waitAt=performance.now();S.nagged=false;}
 }

 // ---- Two phones ----
 const toWire=b=>{const w=S.me?turnBall(b,S.L):b;return [w.x,w.y,w.vx,w.vy].map(n=>Math.round(n*100)/100);};
 const fromWire=a=>{const b={x:a[0],y:a[1],vx:a[2],vy:a[3]};return S.me?turnBall(b,S.L):b;};
 const padOut=()=>Math.round((S.me?turnPad(S.pad):S.pad)*10)/10,padIn=x=>clamp(S.me?turnPad(x):x,PAD_LEFT,PAD_RIGHT);
 // The guess for the delay. A ball that flies away a touch slower is not noticed, a ball that stands still at the far paddle is.
 // So the guess goes up at once when an answer was late, comes down slowly when answers are early, and keeps a little in hand.
 const learn=seconds=>{const felt=clamp(seconds,.03,1.4)+.04;S.lag=clamp(felt>S.lag?S.lag+(felt-S.lag)*.6:S.lag*.85+felt*.15,.08,1.2);};
 function author(kind){
  S.k++;
  S.out={g:S.g,k:S.k,kind,s:[...S.scores],to:S.to==='me'?S.me:1-S.me,b:S.ball?toWire(S.ball):[0,0,0,0],h:S.hits,px:padOut()};
  say();
 }
 function wellFormed(e){
  return !!e&&e.g===S.g&&Number.isInteger(e.k)&&e.k>0&&['serve','hit','over'].includes(e.kind)&&(e.to===0||e.to===1)
   &&Array.isArray(e.s)&&e.s.length===2&&e.s.every(n=>Number.isInteger(n)&&n>=0&&n<=TARGET)
   &&Array.isArray(e.b)&&e.b.length===4&&e.b.every(finite)&&Number.isInteger(e.h)&&e.h>=0&&finite(e.px);
 }
 function receive(message){
  if(!message||message.g!==S.g)return;
  if(finite(message.p))S.farAim=padIn(message.p);
  const event=message.ev;if(!wellFormed(event))return;
  const ownAtSeen=!!S.out&&S.out.k===S.k;
  if(!newer(event,S.k,ownAtSeen,S.me))return;
  // Both phones tapped at the same moment and this phone's tap gives way.
  if(event.k===S.k)S.out=null;
  S.k=event.k;
  const showingAway=S.phase==='fly'&&S.to==='far',waiting=S.phase==='wait';
  if(waiting)learn(S.lagUsed+(performance.now()-S.waitAt)/1000);
  if(event.kind==='hit'&&event.to===S.me){
   if(showingAway){
    // The answer came before the picture of the ball got to the far paddle: the guess for the delay was too long.
    // The picture hurries over what is left, so this phone does not keep the other one waiting in its turn.
    const left=(S.ball.y-farLine())/Math.abs(S.ball.vy||1),shown=left/S.stretch;
    learn(S.lagUsed-shown);S.pending=event;
    if(shown>HURRY)S.stretch=left/HURRY;
   }else incoming(event);
  }else if(event.kind!=='hit'&&(showingAway||waiting)){
   // The other player missed. First the ball is seen leaving the court, then the score changes.
   S.after=event;S.phase='out';S.loser='far';S.stretch=1;
  }else apply(event);
 }
 // The other player hit the ball back: it comes toward this phone, and this phone will judge it.
 function incoming(event){
  S.scores=[...event.s];S.hits=event.h;S.ball=fromWire(event.b);S.ball.y=farLine();S.ball.vy=Math.abs(S.ball.vy);
  S.far=S.farAim=padIn(event.px);S.to='me';S.phase='fly';S.stretch=1;S.pending=S.after=null;showOver(false);
 }
 // A serve or the end of a game, as the other phone decided it.
 function apply(event){
  S.scores=[...event.s];S.pending=S.after=null;S.loser=null;
  if(event.kind==='over'){S.phase='over';S.ball=null;showOver(true);return;}
  S.hits=event.h;S.ball=fromWire(event.b);S.to=event.to===S.me?'me':'far';
  if(event.kind==='hit'){S.phase='fly';if(S.to==='far')away();}
  else{S.phase='pause';S.timer=PAUSE;}
  showOver(false);
 }
 // Every call to the relay leaves this phone's latest word (its paddle, and the last thing it decided) and collects the other phone's.
 const word=()=>({g:S.g,k:S.out?S.out.k:0,ev:S.out,p:padOut()});
 const talking=()=>S.live&&phones()&&!gone&&visible();
 // Listening: one call after another, each held by the relay for a moment and answered the instant the other phone has decided something.
 async function beat(){
  clearTimeout(beatTimer);
  if(!talking()||listening)return;
  if(document.hidden){beatTimer=setTimeout(beat,400);return;}
  const room=code();if(!room){beatTimer=setTimeout(beat,300);return;}
  listening=true;
  const g=S.g;
  try{
   const answer=await send(room,S.me,word(),LISTEN,S.k);
   fails=0;
   if(answer.gone)gone=true;else if(g===S.g&&S.live)receive(answer.other);
  }catch{if(++fails===10)toast('Waiting for the Internet…');}
  finally{listening=false;}
  beatTimer=setTimeout(beat,fails?Math.min(1200,150*fails):0);
 }
 // Something this phone just decided goes out at once, beside the listening call. If it gets lost, the next listening call carries it.
 async function say(){
  if(!talking())return;
  if(saying){more=true;return;}
  const room=code();if(!room)return;
  saying=true;
  const g=S.g;
  try{const answer=await send(room,S.me,word(),0,S.k);if(answer.gone)gone=true;else if(g===S.g&&S.live)receive(answer.other);}
  catch{}
  finally{saying=false;}
  if(more){more=false;say();}
 }

 // ---- Drawing ----
 function size(){
  const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return;
  const ratio=Math.min(3,window.devicePixelRatio||1),w=Math.round(box.width*ratio),h=Math.round(box.height*ratio);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  S.own=W*box.height/box.width;
  // The court takes the shape of this screen whenever no ball is in play. On two phones both use the first phone's court.
  if(!S.L||(S.phase==='idle'&&!(phones()&&S.me===1)))S.L=S.own;
  draw();
 }
 function draw(){
  const cw=canvas.width,ch=canvas.height;if(!cw||!S.L)return;
  const u=cw/W,v=ch/S.L,X=n=>Math.round(n*u),Y=n=>Math.round(n*v);
  // Everything is a block of whole units, so the picture is made of big square pixels. A block may sit a little below its own
  // top line (down), which is how the squares of a number are stacked without a gap between them.
  const block=(x,y,w,h,down=0)=>{const top=Y(y)+Math.round(down*u);ctx.fillRect(X(x),top,X(x+w)-X(x),Y(y)+Math.round((down+h)*u)-top);};
  ctx.fillStyle='#000';ctx.fillRect(0,0,cw,ch);
  const mid=Math.round(S.L/2);
  ctx.fillStyle=GREY;
  for(let x=4;x<W-6;x+=8)block(x,mid-1,4,2);
  const number=(n,y,bright)=>{
   const text=String(clamp(n,0,99)),size=6,width=text.length*3*size+(text.length-1)*size;let x=Math.round((W-width)/2);
   ctx.fillStyle=bright?WHITE:GREY;
   for(const figure of text){const d=DIGITS[Number(figure)];for(let i=0;i<15;i++)if(d[i]==='1')block(x+(i%3)*size,y,size,size,Math.floor(i/3)*size);x+=4*size;}
  };
  // The score: the other player's above the line, yours below it. When a game is over the winner's number turns white.
  const ended=S.phase==='over';
  number(theirs(),mid-16-30,ended&&theirs()>mine());number(mine(),mid+16,ended&&mine()>theirs());
  ctx.fillStyle=WHITE;
  ctx.fillRect(0,0,X(WALL),ch);ctx.fillRect(X(W-WALL),0,cw-X(W-WALL),ch);
  block(Math.round(S.far),EDGE-PH,PW,PH);block(Math.round(S.pad),S.L-EDGE,PW,PH);
  if(S.ball)block(Math.round(S.ball.x),Math.round(S.ball.y),BALL,BALL);
 }
 function showOver(on){
  if(over.hidden===!on)return;
  if(on){
   const won=mine()>theirs();
   result.textContent=`${S.names[won?S.me:1-S.me]} wins`;
   // The line and the button sit in your own half, between your number and your paddle.
   const box=canvas.getBoundingClientRect(),unit=box.height/S.L,top=(S.L/2+46)*unit,bottom=(S.L-EDGE)*unit;
   over.style.top=top+'px';over.style.height=Math.max(0,bottom-top)+'px';
  }
  over.hidden=!on;
 }
 function frame(now){
  raf=0;
  if(!visible()){halt();return;}
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
  // Against the computer the game stands still while the menu or another pop up lies over it.
  if(!(S.mode==='computer'&&covered())){
   // Two short steps to a picture, so a fast ball is judged finely.
   step(dt/2);step(dt/2);
  }else S.rest=.5;
  draw();raf=requestAnimationFrame(frame);
 }
 function run(){if(!raf&&visible()){last=performance.now();raf=requestAnimationFrame(frame);}if(S.live&&phones())beat();}
 function halt(){cancelAnimationFrame(raf);raf=0;clearTimeout(beatTimer);}

 // ---- The slider ----
 const place=()=>{knob.style.left=((S.pad-PAD_LEFT)/(PAD_RIGHT-PAD_LEFT)*100)+'%';slider.setAttribute('aria-valuenow',Math.round((S.pad-PAD_LEFT)/(PAD_RIGHT-PAD_LEFT)*100));};
 const moveTo=clientX=>{const box=track.getBoundingClientRect();if(!box.width)return;S.pad=PAD_LEFT+clamp((clientX-box.left)/box.width,0,1)*(PAD_RIGHT-PAD_LEFT);place();};
 slider.addEventListener('pointerdown',event=>{slider.setPointerCapture(event.pointerId);slider.classList.add('held');moveTo(event.clientX);event.preventDefault();});
 slider.addEventListener('pointermove',event=>{if(slider.hasPointerCapture(event.pointerId))moveTo(event.clientX);});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])slider.addEventListener(name,()=>slider.classList.remove('held'));
 slider.addEventListener('keydown',event=>{
  const way=event.key==='ArrowLeft'?-1:event.key==='ArrowRight'?1:0;if(!way)return;
  S.pad=clamp(S.pad+way*8,PAD_LEFT,PAD_RIGHT);place();event.preventDefault();
 });
 again.addEventListener('click',()=>{if(S.phase==='over'&&(S.mode==='computer'||S.live))newGame();});
 new ResizeObserver(size).observe(canvas);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&visible()){last=performance.now();run();}});

 function reset(){
  S.scores=[0,0];S.ball=null;S.phase='idle';S.hits=0;S.pending=S.after=null;S.loser=null;S.rest=0;S.aim=null;
  S.far=S.farAim=(PAD_LEFT+PAD_RIGHT)/2;showOver(false);
 }
 // The state of the game as both phones hold it: who plays, the ball speed, and a stamp that changes with every Start.
 // seat: 'both' with no second phone, 0 on the phone that started, 1 on the phone that joined, null on a phone that only watches.
 function sync(state,{seat,names}){
  const mode=state?.mode==='computer'||state?.mode==='phones'?state.mode:null,g=finite(state?.g)?state.g:0;
  const me=seat===1?1:0,live=mode==='phones'&&(seat===0||seat===1),playing=mode==='computer'?seat!==1&&seat!==null:live;
  const changed=g!==S.g||mode!==S.mode||me!==S.me||live!==S.live;
  S.names=mode==='computer'?[names[0],'The computer']:[...names];
  // The ball speed can be changed in the middle of a game, from the row under the slider. Against the computer the ball in play
  // changes pace at once. On two phones the new speed counts from the next hit or serve.
  const speed=clamp(Math.round(state?.speed)||1,1,4);
  if(!changed&&speed!==S.speed){if(S.ball&&S.mode==='computer'){const ratio=baseSpeed(speed,S.L)/base();S.ball.vx*=ratio;S.ball.vy*=ratio;}S.speed=speed;}
  if(changed){
   halt();reset();
   // The running number of events starts again only with a new Start. Within one Start it never goes back, so no event is ever taken for an old one.
   if(g!==S.g){S.k=0;S.out=null;}
   S.mode=mode;S.g=g;S.me=me;S.live=live;S.speed=speed;gone=false;fails=0;
   size();
   S.L=me===1&&finite(state?.L)&&state.L>=120&&state.L<=700?state.L:S.own||S.L;
   S.pad=(PAD_LEFT+PAD_RIGHT)/2;place();
   // The phone that started serves the first ball of the game. The phone that joined waits to hear of it.
   if(playing&&g&&(mode==='computer'||me===0))newGame();
  }
  size();run();
 }
 function stop(){halt();reset();S.mode=null;S.g=0;S.live=false;S.k=0;S.out=null;}
 place();
 // For the checks: what the court holds at this moment.
 canvas.peek=()=>({mode:S.mode,phase:S.phase,to:S.to,me:S.me,live:S.live,scores:[...S.scores],mine:mine(),theirs:theirs(),pad:S.pad,far:S.far,ball:S.ball&&{...S.ball},L:S.L,hits:S.hits,k:S.k,lag:S.lag,speed:S.speed,skill:S.skill});
 // Start over: the game begins again at 0 to 0. On two phones either player may do it.
 const restart=()=>{if(S.phase!=='idle'&&(S.mode==='computer'||S.live))newGame();};
 return {sync,stop,restart,length:()=>S.own||S.L,idle:()=>S.phase==='idle'};
}
