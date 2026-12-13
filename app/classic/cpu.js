// The computer as the other player in the six turn games. It always plays seat 1.
// level 1 is relaxed and makes mistakes, 2 plays sensibly, 3 is hard to beat.
// The computer sees only what a player at the table could see: it never looks at hidden cards or hidden ships.
// Every function takes the game's state and gives back one action for the rules in games.js.

const ME=1,YOU=0;
const pickOne=list=>list[Math.floor(Math.random()*list.length)];
const chance=p=>Math.random()<p;

// ---- Tic tac toe ----
const THREES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const tttWinner=cells=>{for(const [a,b,c] of THREES)if(cells[a]!==null&&cells[a]===cells[b]&&cells[a]===cells[c])return cells[a];return null;};
const tttEmpty=cells=>cells.map((c,i)=>c===null?i:-1).filter(i=>i>=0);
// The square that completes a line for player p, if there is one.
const tttFinish=(cells,p)=>tttEmpty(cells).filter(i=>{const t=[...cells];t[i]=p;return tttWinner(t)===p;});
function tttScore(cells,turn,depth){
 const w=tttWinner(cells);if(w===ME)return 10-depth;if(w===YOU)return depth-10;
 const free=tttEmpty(cells);if(!free.length)return 0;
 const scores=free.map(i=>{const t=[...cells];t[i]=turn;return tttScore(t,1-turn,depth+1);});
 return turn===ME?Math.max(...scores):Math.min(...scores);
}
function tictactoe(state,level){
 const cells=state.cells,free=tttEmpty(cells),win=tttFinish(cells,ME),block=tttFinish(cells,YOU);
 if(level===1){
  if(win.length&&chance(.5))return {cell:pickOne(win)};
  if(block.length&&chance(.3))return {cell:pickOne(block)};
  return {cell:pickOne(free)};
 }
 if(win.length)return {cell:pickOne(win)};
 if(block.length)return {cell:pickOne(block)};
 if(level===2&&chance(.45))return {cell:pickOne(free)};
 // Perfect play: the best result whatever the other player does. Among equal moves, any one.
 const scored=free.map(i=>{const t=[...cells];t[i]=ME;return [i,tttScore(t,YOU,1)];}),best=Math.max(...scored.map(s=>s[1]));
 return {cell:pickOne(scored.filter(s=>s[1]===best).map(s=>s[0]))};
}

// ---- Four in a row ----
const C=7,R=6;
const fourOpen=cells=>[3,2,4,1,5,0,6].filter(c=>cells[c]===null);
function fourDrop(cells,col,p){let r=R-1;while(r>=0&&cells[r*C+col]!==null)r--;if(r<0)return null;const t=[...cells];t[r*C+col]=p;return t;}
function fourWins(cells,p){
 for(let r=0;r<R;r++)for(let c=0;c<C;c++)for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
  let k=0;while(k<4){const rr=r+dr*k,cc=c+dc*k;if(rr<0||rr>=R||cc<0||cc>=C||cells[rr*C+cc]!==p)break;k++;}
  if(k===4)return true;
 }
 return false;
}
// How promising a board is for the computer: every window of four that only one player uses counts, the fuller the more.
function fourValue(cells){
 let v=0;
 for(let r=0;r<R;r++)if(cells[r*C+3]===ME)v+=3;else if(cells[r*C+3]===YOU)v-=3;
 for(let r=0;r<R;r++)for(let c=0;c<C;c++)for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
  const er=r+dr*3,ec=c+dc*3;if(er<0||er>=R||ec<0||ec>=C)continue;
  let mine=0,yours=0;for(let k=0;k<4;k++){const x=cells[(r+dr*k)*C+c+dc*k];if(x===ME)mine++;else if(x===YOU)yours++;}
  if(mine&&!yours)v+=mine===3?50:mine===2?6:1;
  else if(yours&&!mine)v-=yours===3?60:yours===2?7:1;
 }
 return v;
}
function fourSearch(cells,depth,alpha,beta,turn){
 const open=fourOpen(cells);
 if(!open.length)return 0;
 if(depth===0)return fourValue(cells);
 let best=turn===ME?-Infinity:Infinity;
 for(const col of open){
  const t=fourDrop(cells,col,turn);
  if(fourWins(t,turn))return turn===ME?100000+depth:-100000-depth;
  const s=fourSearch(t,depth-1,alpha,beta,1-turn);
  if(turn===ME){best=Math.max(best,s);alpha=Math.max(alpha,s);}else{best=Math.min(best,s);beta=Math.min(beta,s);}
  if(alpha>=beta)break;
 }
 return best;
}
function four(state,level){
 const cells=state.cells,open=fourOpen(cells);
 const win=open.filter(c=>fourWins(fourDrop(cells,c,ME),ME)),block=open.filter(c=>fourWins(fourDrop(cells,c,YOU),YOU));
 if(level===1){
  if(win.length&&chance(.6))return {col:win[0]};
  if(block.length&&chance(.4))return {col:block[0]};
  // Mostly near the middle, as a beginner would.
  return {col:chance(.5)?pickOne(open.slice(0,3)):pickOne(open)};
 }
 if(win.length)return {col:win[0]};
 if(block.length)return {col:block[0]};
 const depth=level===2?2:6;
 const scored=open.map(col=>[col,fourSearch(fourDrop(cells,col,ME),depth-1,-Infinity,Infinity,YOU)+(level===2?Math.random()*14:Math.random()*.5)]);
 const best=Math.max(...scored.map(s=>s[1]));
 return {col:scored.find(s=>s[1]===best)[0]};
}

// ---- Dots and boxes ----
function dotsBoard(state){
 const n=state.n||4,lines=[];
 for(let i=0;i<n*(n+1);i++){if(!state.h[i])lines.push({line:'h',index:i});if(!state.v[i])lines.push({line:'v',index:i});}
 const sidesOf=(r,c)=>[['h',r*n+c],['h',(r+1)*n+c],['v',r*(n+1)+c],['v',r*(n+1)+c+1]];
 // The boxes on either side of a line.
 const boxesOf=({line,index})=>{
  const out=[];
  if(line==='h'){const r=Math.floor(index/n),c=index%n;if(r>0)out.push([r-1,c]);if(r<n)out.push([r,c]);}
  else{const r=Math.floor(index/(n+1)),c=index%(n+1);if(c>0)out.push([r,c-1]);if(c<n)out.push([r,c]);}
  return out;
 };
 return {n,lines,sidesOf,boxesOf};
}
const drawn=(st,[k,i])=>st[k][i];
const sidesDrawn=(st,b,r,c)=>b.sidesOf(r,c).filter(s=>drawn(st,s)).length;
function dotsTakes(st,b){return b.lines.filter(l=>b.boxesOf(l).some(([r,c])=>sidesDrawn(st,b,r,c)===3));}
// A line that hands no box to the other player: it gives no box its third side.
function dotsSafe(st,b){return b.lines.filter(l=>b.boxesOf(l).every(([r,c])=>sidesDrawn(st,b,r,c)<2));}
// How many boxes the other player could then take in a row, after this line.
function dotsGiven(st,line){
 let s={...st,h:[...st.h],v:[...st.v]};s[line.line][line.index]=true;let given=0;
 for(let guard=0;guard<100;guard++){
  const b=dotsBoard(s),take=dotsTakes(s,b);if(!take.length)break;
  const l=take[0];s={...s,h:[...s.h],v:[...s.v]};s[l.line][l.index]=true;
  for(const [r,c] of b.boxesOf(l))if(sidesDrawn(s,b,r,c)===4)given++;
 }
 return given;
}
function dots(state,level){
 const b=dotsBoard(state),take=dotsTakes(state,b),safe=dotsSafe(state,b);
 if(level===1){
  if(take.length&&chance(.5))return pickOne(take);
  if(safe.length&&chance(.5))return pickOne(safe);
  return pickOne(b.lines);
 }
 if(take.length&&(level===3||chance(.85)))return pickOne(take);
 if(safe.length)return pickOne(safe);
 if(level===2)return pickOne(b.lines);
 // Every line now hands something over: hand over as little as possible.
 const scored=b.lines.map(l=>[l,dotsGiven(state,l)]),least=Math.min(...scored.map(s=>s[1]));
 return pickOne(scored.filter(s=>s[1]===least).map(s=>s[0]));
}

// ---- Memory pairs ----
// seen: the cards the computer has watched being turned, place to picture. The level decides how much of it comes back to mind.
const RECALL=[0,.35,.7,1];
function memory(state,level,seen){
 const open=state.cards.map((_,i)=>i).filter(i=>state.owner[i]===null);
 const known=new Map();for(const i of open)if(seen.has(i)&&!state.up.includes(i)&&chance(RECALL[level]))known.set(i,seen.get(i));
 const unknown=open.filter(i=>!known.has(i)&&!state.up.includes(i));
 if(state.up.length===0){
  // A pair it remembers both cards of: turn the first.
  const byPicture=new Map();
  for(const [i,p] of known){if(byPicture.has(p))return {flip:byPicture.get(p)};byPicture.set(p,i);}
  return {flip:unknown.length?pickOne(unknown):pickOne(open)};
 }
 const first=state.up[0],picture=state.cards[first];
 for(const [i,p] of known)if(p===picture&&i!==first)return {flip:i};
 const rest=open.filter(i=>i!==first);
 const fresh=unknown.filter(i=>i!==first);
 return {flip:fresh.length?pickOne(fresh):pickOne(rest)};
}

// ---- Sticks: whoever takes the last stick loses ----
function sticksBest(rows){
 const nonzero=rows.map((n,i)=>[n,i]).filter(([n])=>n>0),big=nonzero.filter(([n])=>n>1),ones=nonzero.filter(([n])=>n===1).length;
 if(!big.length)return {row:nonzero[0][1],take:1};
 if(big.length===1){
  // Leave an odd number of single sticks, so the other player takes the last one.
  const [n,row]=big[0],leave=ones%2===1?0:1;
  return {row,take:n-leave};
 }
 const x=rows.reduce((a,n)=>a^n,0);
 if(x){for(const [n,row] of nonzero){const want=n^x;if(want<n)return {row,take:n-want};}}
 return null;
}
function sticksRandom(rows){const row=pickOne(rows.map((n,i)=>n>0?i:-1).filter(i=>i>=0));return {row,take:1+Math.floor(Math.random()*Math.min(rows[row],3))};}
function sticks(state,level){
 const rows=state.rows;
 if(level===1)return sticksRandom(rows);
 const best=sticksBest(rows);
 if(best&&(level===3||chance(.6)))return best;
 // A lost position, or a slip at level 2: take one stick from the longest row and wait for a mistake.
 if(level===3){const max=Math.max(...rows);return {row:rows.indexOf(max),take:1};}
 return sticksRandom(rows);
}

// ---- Battleships ----
// The computer fires at Player 1's grid. It knows only its own shots, which were hits, and which ships have sunk.
function battle(state,level,game){
 const n=state.n,shots=state.shots[ME],tried=new Set(shots),all=Array.from({length:n*n},(_,i)=>i),free=all.filter(c=>!tried.has(c));
 const sunkShips=game.sunk(state,YOU),sunkCells=new Set(sunkShips.flat());
 const hits=shots.filter(c=>game.hit(state,ME,c)&&!sunkCells.has(c));
 const near=c=>{const r=Math.floor(c/n),k=c%n,out=[];if(r>0)out.push(c-n);if(r<n-1)out.push(c+n);if(k>0)out.push(c-1);if(k<n-1)out.push(c+1);return out;};
 const around=[...new Set(hits.flatMap(near))].filter(c=>!tried.has(c));
 if(level===1){
  if(around.length&&chance(.35))return {cell:pickOne(around)};
  return {cell:pickOne(free)};
 }
 if(level===2){
  if(hits.length){
   // Two hits side by side: carry on along that line first, at either end.
   const next=(x,d)=>{const y=x+d;if(y<0||y>=n*n)return null;if((d===1||d===-1)&&Math.floor(y/n)!==Math.floor(x/n))return null;return y;};
   const line=[];
   for(const h of hits)for(const d of [1,n]){
    if(next(h,d)===null||!hits.includes(h+d))continue;
    let a=h;while(next(a,-d)!==null&&hits.includes(a-d))a-=d;
    let z=h+d;while(next(z,d)!==null&&hits.includes(z+d))z+=d;
    for(const c of [next(a,-d),next(z,d)])if(c!==null&&!tried.has(c))line.push(c);
   }
   if(line.length)return {cell:pickOne(line)};
   if(around.length)return {cell:pickOne(around)};
  }
  return {cell:pickOne(free)};
 }
 // Level 3: for every square, count how many ways the ships still afloat could lie across it,
 // given the misses, the sunk ships, and with great weight on squares next to a hit that is not yet sunk.
 const left=[...game.fleet];for(const ship of sunkShips){const k=left.indexOf(ship.length);if(k>=0)left.splice(k,1);}
 const blocked=c=>(tried.has(c)&&!hits.includes(c))||sunkCells.has(c);
 const weight=new Array(n*n).fill(0);
 for(const length of left)for(let r=0;r<n;r++)for(let c=0;c<n;c++)for(const across of [true,false]){
  if(across?c+length>n:r+length>n)continue;
  const cells=Array.from({length},(_,k)=>across?r*n+c+k:(r+k)*n+c);
  if(cells.some(blocked))continue;
  const covered=cells.filter(x=>hits.includes(x)).length;
  if(hits.length&&!covered)continue;
  const w=hits.length?Math.pow(30,covered):1;
  for(const x of cells)if(!tried.has(x))weight[x]+=w;
 }
 const best=Math.max(...free.map(c=>weight[c]));
 if(best<=0)return {cell:pickOne(free)};
 return {cell:pickOne(free.filter(c=>weight[c]>=best*.999))};
}

export function cpuMove(G,state,level,seen=new Map()){
 const l=[1,2,3].includes(level)?level:2;
 if(G.id==='tictactoe')return tictactoe(state,l);
 if(G.id==='four')return four(state,l);
 if(G.id==='dots')return dots(state,l);
 if(G.id==='memory')return memory(state,l,seen);
 if(G.id==='sticks')return sticks(state,l);
 if(G.id==='battle')return battle(state,l,G);
 return null;
}
