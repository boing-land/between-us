// Brick wall (1976), stood upright for a phone. The rules are the machine's.
// Eight rows of 14 bricks. Knock them out with the ball and your paddle. The two bottom rows score 1, then 3, 5, and 7 at the top.
// The ball speeds up after the 4th hit, after the 12th, and the first time it breaks into the orange rows and the red rows.
// When the ball first hits the back wall, the paddle shrinks to half. Where the ball meets the paddle sets its angle.
// Three balls. Clear the wall and a second wall comes. Clear both and you have the top score, 896.
import {W,WHITE,GREY,clamp} from './runner.js';

const COLS=14,ROWS=8,WALL=1.5,TOP=24,BH=4,GAP=.8;
const SHADE=['#fff','#fff','#d6d6d6','#d6d6d6','#a8a8a8','#a8a8a8','#7a7a7a','#7a7a7a'];
const VALUE=[7,7,5,5,3,3,1,1];
const ANGLES=[-60,-45,-30,-15,15,30,45,60].map(d=>d*Math.PI/180);
const BASE=[68,82,98,116];

const fill=()=>Array.from({length:ROWS},()=>Array(COLS).fill(true));
function serve(st){
 st.ball=null;st.wait=1.1;st.hits=0;st.boost=1;st.orange=false;st.red=false;
}

export const brickwall={
 id:'brickwall',name:'Brick wall',controls:'slider',
 intro:['Slide to move the paddle.', 'Knock out every brick. Don\'t let the ball past you.', 'The ends of the paddle send the ball off steeply.', 'Rows score 1 · 3 · 5 · 7 from the bottom up.'],
 goal:'Knock out every brick in the wall.',
 rules:['Slide the white circle under the screen to move your paddle. Keep the ball from falling past it.','Where the ball meets the paddle sets its angle: the ends send it off steeply, the middle more upright.','The bottom rows score 1 point, then 3, 5 and 7 at the top.','The ball speeds up after a few hits and when it breaks into the higher rows. When it first hits the back wall, your paddle shrinks to half.','You have three balls. Clear the wall and a second one comes.'],
 create(level,L){
  const st={level,L,score:0,balls:3,wallNo:1,bricks:fill(),pw:16,small:false,px:W/2-8,boost:1};
  serve(st);return st;
 },
 step(st,dt,input){
  const L=st.L,py=L-14,bw=(W-2*WALL)/COLS,rowsTop=TOP+8;
  // The paddle follows the slider, as quickly as a hand turns the knob.
  const target=WALL+input.x*(W-2*WALL-st.pw);
  st.px+=clamp(target-st.px,-260*dt,260*dt);st.px=clamp(st.px,WALL,W-WALL-st.pw);
  if(!st.ball){
   st.wait-=dt;
   if(st.wait<=0){
    // The serve comes from below the bricks, toward you, at a slant.
    const a=ANGLES[Math.floor(Math.random()*8)]*.7;
    st.ball={x:WALL+8+Math.random()*(W-2*WALL-19),y:rowsTop+ROWS*(BH+GAP)+14,a,dir:1};
   }
   return;
  }
  const b=st.ball,v=BASE[st.level-1]*st.boost;
  let left=dt;
  // Small steps, so the ball never passes through a brick.
  while(left>0){
   const h=Math.min(left,.004);left-=h;
   const vx=Math.sin(b.a)*v,vy=Math.cos(b.a)*v*b.dir;
   b.x+=vx*h;b.y+=vy*h;
   if(b.x<WALL){b.x=WALL;b.a=Math.abs(b.a);}
   if(b.x>W-WALL-2.5){b.x=W-WALL-2.5;b.a=-Math.abs(b.a);}
   if(b.y<TOP+WALL){b.y=TOP+WALL;b.dir=1;
    // The back wall shrinks the paddle to half, once.
    if(!st.small){st.small=true;const mid=st.px+st.pw/2;st.pw=8;st.px=mid-4;}}
   // Bricks.
   const r=Math.floor((b.y-rowsTop)/(BH+GAP)),r2=Math.floor((b.y+2.5-rowsTop)/(BH+GAP));
   for(const row of new Set([r,r2])){
    if(row<0||row>=ROWS)continue;
    const c1=Math.floor((b.x-WALL)/bw),c2=Math.floor((b.x+2.5-WALL)/bw);
    let broke=false;
    for(const col of new Set([c1,c2])){
     if(col<0||col>=COLS||!st.bricks[row][col])continue;
     st.bricks[row][col]=false;broke=true;st.score+=VALUE[row];
     if(row<=3&&row>=2&&!st.orange){st.orange=true;st.boost*=1.15;}
     if(row<=1&&!st.red){st.red=true;st.boost*=1.15;}
    }
    if(broke){b.dir*=-1;b.y+=b.dir*1.2;break;}
   }
   // The paddle.
   if(b.dir>0&&b.y+2.5>=py&&b.y+2.5<=py+3&&b.x+2.5>st.px&&b.x<st.px+st.pw){
    const zone=clamp(Math.floor((b.x+1.25-st.px)/st.pw*8),0,7);
    b.a=ANGLES[zone];b.dir=-1;b.y=py-2.5;st.hits++;
    if(st.hits===4||st.hits===12)st.boost*=1.15;
   }
   if(b.y>L+4){
    st.balls--;
    if(st.balls<=0){st.over=true;return;}
    serve(st);return;
   }
  }
  // The wall is cleared.
  if(st.bricks.every(row=>row.every(x=>!x))){
   if(st.wallNo===2){st.title='You cleared both walls';st.over=true;return;}
   st.wallNo=2;st.bricks=fill();serve(st);
  }
 },
 draw(st,g){
  const L=st.L,py=L-14,bw=(W-2*WALL)/COLS,rowsTop=TOP+8;g.clear();
  g.number(st.score,6,5,3.4,WHITE);
  g.number(st.balls,W-6-g.numWidth(st.balls,3.4),5,3.4,GREY);
  g.block(0,TOP,WALL,L-TOP,GREY);g.block(W-WALL,TOP,WALL,L-TOP,GREY);g.block(0,TOP,W,WALL,GREY);
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(st.bricks[r][c])g.block(WALL+c*bw+.35,rowsTop+r*(BH+GAP),bw-.7,BH,SHADE[r]);
  g.block(st.px,py,st.pw,3,WHITE);
  if(st.ball)g.block(st.ball.x,st.ball.y,2.5,2.5,WHITE);
 }
};
