// Alien rows (1978), stood upright for a phone. The artwork is our own; the rules are the machine's.
// 55 invaders in 5 rows of 11 march side to side and step down at each edge. The fewer are left, the faster they march.
// You have one shot in the air at a time. Four shields wear away under fire. A saucer crosses the top now and then.
// Top row 30 points, middle rows 20, bottom rows 10. Saucer 50 to 300. Three cannons, one more at 1500.
// If the invaders reach your row, the game is over. Clear them all and a new wave starts a little lower.
import {W,WHITE,GREY,LIGHT,clamp,hitBox} from './runner.js';

const SAUCER=[['...#####...','.#########.','##.##.##.##','###########','..##...##..'],['...#####...','.#########.','##.##.##.##','###########','.##.....##.']];
const ROBOT=[['.....#.....','..#######..','..#.###.#..','..#######..','.#########.','#.#.....#.#','..##...##..'],['.....#.....','..#######..','..#.###.#..','..#######..','.#########.','..#.....#..','.##.....##.']];
const JELLY=[['....###....','..#######..','.##.#.#.##.','###########','#.#.#.#.#.#','#.#.#.#.#.#'],['....###....','..#######..','.##.#.#.##.','###########','.#.#.#.#.#.','.#.#.#.#.#.']];
const CANNON=['.....#.....','....###....','.#########.','###########','###########'];
const SHIP=['....########....','..############..','.##.##.##.##.##.','################','...###....###...'];
const BURST=['#...#...#','.#..#..#.','..#...#..','##.....##','..#...#..','.#..#..#.','#...#...#'];
const WRECK=['#..#...#..#','.#..#.#..#.','..#.....#..','###.#.#.###','.#.##.##.#.'];
const SHIELD=['....############....','..################..','.##################.','####################','####################','####################','######........######','#####..........#####','####............####'];
const ROWS=[SAUCER,ROBOT,ROBOT,JELLY,JELLY],POINTS=[30,20,20,10,10];
const S=.8,AW=11*S,AH=7*S,COLS=11,DX=11.5,DY=10,CELL=.75;
const PACE=[1,1.25,1.55,1.9];

function newWave(st){
 const drop=Math.min(3,st.wave-1)*6;
 st.aliens=[];
 for(let r=0;r<5;r++)for(let c=0;c<COLS;c++)st.aliens.push({r,c,alive:true});
 st.fx=8;st.fy=26+drop;st.dir=1;st.march=0;st.frame=0;st.bombs=[];st.shot=null;st.bombTimer=1.2;st.ufoTimer=16+Math.random()*8;st.ufo=null;
}
const pos=(st,a)=>({x:st.fx+a.c*DX+(a.r===0?0:0),y:st.fy+a.r*DY,w:AW,h:AH});

export const invaders={
 id:'invaders',name:'Alien rows',controls:'slider',
 intro:['Slide to move. Your cannon fires by itself.', 'Shoot every invader before they reach you.', 'Hide under the shields.', 'Top row 30 · middle 20 · bottom 10 · saucer up to 300'],
 goal:'Shoot down every invader before they reach you.',
 rules:['Slide the white circle under the screen to move your cannon left and right. It fires by itself, one shot at a time.','The invaders march from side to side and step down at each edge. The fewer are left, the faster they march.','Hide under the four shields. They crumble a little with every hit.','Top row 30 points, middle rows 20, bottom rows 10. The saucer across the top is worth 50 to 300.','You have three cannons and get one more at 1500 points. If the invaders reach your row, the game is over.'],
 create(level,L){
  const st={level,L,score:0,lives:3,extra:false,wave:1,px:W/2-5.5,dead:0,booms:[],shields:[],fireWait:0};
  // Four shields, each a grid of small cells that wears away.
  for(let k=0;k<4;k++){const x0=10+k*38.5,y0=L-46,cells=[];SHIELD.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch==='#')cells.push({x:x0+i*CELL,y:y0+j*CELL,on:true});}));st.shields.push(cells);}
  newWave(st);return st;
 },
 step(st,dt,input){
  const L=st.L,pace=PACE[st.level-1]||1,py=L-20,ground=L-12;
  st.booms=st.booms.filter(b=>(b.t-=dt)>0);
  // The cannon follows the slider, at the speed the machine allowed.
  const target=3+input.x*(W-6-11);
  if(st.dead>0){st.dead-=dt;if(st.dead<=0){if(st.lives<=0){st.over=true;return;}st.bombs=[];}}
  else st.px+=clamp(target-st.px,-120*dt,120*dt);
  // The march: one step at a time, quicker as invaders fall.
  const alive=st.aliens.filter(a=>a.alive);
  if(!alive.length){st.wave++;newWave(st);return;}
  st.march-=dt;
  if(st.march<=0&&st.dead<=0){
   st.march=Math.max(.018,.62*alive.length/55)/pace;st.frame^=1;
   let minX=Infinity,maxX=-Infinity;for(const a of alive){const p=pos(st,a);minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x+AW);}
   if((st.dir>0&&maxX+2>=W-2)||(st.dir<0&&minX-2<=2)){st.fy+=4;st.dir*=-1;}else st.fx+=2*st.dir;
  }
  // Invaders that reach your row win.
  for(const a of alive){const p=pos(st,a);if(p.y+AH>=py){st.lives=0;st.dead=1.2;st.booms.push({x:st.px,y:py,t:1.2,s:WRECK});st.over=true;return;}
   // Invaders crush the shields they pass through.
   for(const sh of st.shields)for(const c of sh)if(c.on&&hitBox(p,{x:c.x,y:c.y,w:CELL,h:CELL}))c.on=false;}
  // Your shot: one in the air at a time, fired on its own.
  if(st.dead<=0){
   if(!st.shot){st.fireWait-=dt;if(st.fireWait<=0){st.shot={x:st.px+5,y:py-4};st.fireWait=.08;}}
  }
  if(st.shot){
   st.shot.y-=210*dt;const s={x:st.shot.x,y:st.shot.y,w:1,h:4};
   if(st.shot.y<10)st.shot=null;
   else{
    let hit=false;
    for(const a of alive){const p=pos(st,a);if(hitBox(s,p)){a.alive=false;st.score+=POINTS[a.r];st.booms.push({x:p.x,y:p.y,t:.25,s:BURST});hit=true;break;}}
    if(!hit&&st.ufo&&hitBox(s,{x:st.ufo.x,y:16,w:16,h:5})){const pts=[50,100,150,300][Math.floor(Math.random()*4)];st.score+=pts;st.booms.push({x:st.ufo.x,y:16,t:1,n:pts});st.ufo=null;hit=true;}
    if(!hit)hit=chip(st,s,1);
    if(!hit)for(const b of st.bombs)if(hitBox(s,{x:b.x-1,y:b.y,w:3,h:3})){b.gone=true;hit=true;break;}
    if(hit)st.shot=null;
   }
  }
  // Bombs: from the lowest invader of a column, more of them at higher levels.
  st.bombTimer-=dt;
  if(st.bombTimer<=0&&st.dead<=0){
   st.bombTimer=(.55+Math.random()*.9)/pace;
   if(st.bombs.length<2+st.level){
    const cols=[...new Set(alive.map(a=>a.c))];
    // Half the time the column above the cannon fires, as on the machine.
    const near=cols.reduce((b,c)=>Math.abs(st.fx+c*DX+AW/2-(st.px+5.5))<Math.abs(st.fx+b*DX+AW/2-(st.px+5.5))?c:b,cols[0]);
    const c=Math.random()<.5?near:cols[Math.floor(Math.random()*cols.length)];
    const low=alive.filter(a=>a.c===c).reduce((b,a)=>a.r>b.r?a:b);const p=pos(st,low);
    st.bombs.push({x:p.x+AW/2,y:p.y+AH,v:(48+st.wave*3)*pace,k:Math.random()<.5});
   }
  }
  for(const b of st.bombs){
   b.y+=b.v*dt;const box={x:b.x-1,y:b.y,w:2,h:3};
   if(b.y>ground)b.gone=true;
   else if(chip(st,box,2))b.gone=true;
   else if(st.dead<=0&&hitBox(box,{x:st.px+1,y:py+1,w:9,h:4})){b.gone=true;st.lives--;st.dead=1.4;st.shot=null;st.booms.push({x:st.px,y:py,t:1.4,s:WRECK});}
  }
  st.bombs=st.bombs.filter(b=>!b.gone);
  // The saucer.
  st.ufoTimer-=dt;
  if(!st.ufo&&st.ufoTimer<=0&&alive.length>7){const d=Math.random()<.5?1:-1;st.ufo={x:d>0?-16:W,d};st.ufoTimer=20+Math.random()*10;}
  if(st.ufo){st.ufo.x+=st.ufo.d*26*dt;if(st.ufo.x<-18||st.ufo.x>W+2)st.ufo=null;}
  if(!st.extra&&st.score>=1500){st.extra=true;st.lives++;}
 },
 draw(st,g){
  const L=st.L,py=L-20;g.clear();
  g.number(st.score,4,4,2,WHITE);
  for(let i=0;i<Math.max(0,st.lives-1);i++)g.sprite(CANNON,W-4-(i+1)*10+2,5,GREY,.7);
  for(const a of st.aliens)if(a.alive){const p=pos(st,a);g.sprite(ROWS[a.r][st.frame],p.x,p.y,a.r<3?WHITE:LIGHT,S);}
  for(const sh of st.shields)for(const c of sh)if(c.on)g.block(c.x,c.y,CELL,CELL,GREY);
  if(st.ufo)g.sprite(SHIP,st.ufo.x,16,WHITE,1);
  for(const b of st.booms){if(b.n)g.number(b.n,b.x+2,16,1.2,WHITE);else g.sprite(b.s,b.x+(b.s===BURST?0:0),b.y,b.s===WRECK&&Math.floor(b.t*8)%2?GREY:WHITE,b.s===BURST?1:1);}
  if(st.dead<=0)g.sprite(CANNON,st.px,py,WHITE);
  if(st.shot)g.block(st.shot.x,st.shot.y,1,4,WHITE);
  for(const b of st.bombs){const z=Math.floor(b.y/2)%2;g.block(b.x+(b.k&&z?-.6:0),b.y,1,1.5,WHITE);g.block(b.x+(b.k&&!z?-.6:0),b.y+1.5,1,1.5,WHITE);}
  g.block(0,L-12,W,.6,GREY);
 }
};
// A shot or a bomb wears a shield away where it lands. Returns true if it hit a shield.
function chip(st,box,radius){
 for(const sh of st.shields)for(const c of sh)if(c.on&&hitBox(box,{x:c.x,y:c.y,w:CELL,h:CELL})){
  const cx=c.x,cy=c.y;for(const d of sh)if(d.on&&Math.hypot(d.x-cx,d.y-cy)<=radius*CELL*1.6&&Math.random()<.8)d.on=false;c.on=false;return true;
 }
 return false;
}
