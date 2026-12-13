// Classic games: the rules only. Nothing here touches the screen, so the same rules can later run one game across two phones.
// Every game has: id, name, create(starter) giving a fresh plain state, move(state, action) giving the new state
// (the very same state when the move is not allowed), and status(state) giving {turn, over, winner, line}.
// Each game also carries its rules in plain words, shown to the players behind the Rules link, and beside them a demo:
// a starting state and a short list of actions that ends on a win. The Rules pop up plays it through move(), like any game.
// A state holds only numbers, booleans, null, arrays and plain objects, so it survives JSON.parse(JSON.stringify(state)).

const other=p=>1-p;
const seat=p=>p===1?1:0;
const whole=n=>Number.isInteger(n);
// A demo is a list of beats. Each beat has a sentence (say) with {a} and {b} for the two players, and may make a move,
// or only mark sticks (pick) before they are taken. quick: a beat that needs less reading time.
// before: moves made quietly ahead of the beat's own move (the other player's turn, when the demo does not dwell on it). ms: how long the beat stays, when it needs more reading time.
const demoOf=(start,beats)=>({start,beats,get moves(){return beats.flatMap(b=>[...(b.before||[]),...(b.move?[b.move]:[])]);}});

// ---- Tic tac toe: 3 by 3, three in a row wins. Action {cell: 0..8} ----
const THREES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
export const tictactoe={
 id:'tictactoe',name:'Tic tac toe',
 goal:'The goal: get three of your marks in a line.',
 rules:['You take turns. One mark each turn, in any empty square.','A line can go across, down or corner to corner. If every square is filled and nobody has three in a line, it is a draw.'],
 // The first player takes the top row.
 demo:demoOf(()=>tictactoe.create(0),[
  {move:{cell:0},say:'{a} puts a circle in a square.'},
  {move:{cell:4},say:'{b} puts a cross in another square.'},
  {move:{cell:1},say:'{a} now has two circles side by side.'},
  {move:{cell:8},say:'{b} puts a cross in a corner and does not stop {a}.'},
  {move:{cell:2},say:'Three circles in a line. {a} wins.'}]),
 create(starter=0){return {cells:Array(9).fill(null),turn:seat(starter),moves:0,last:null};},
 move(state,action){
  const i=action?.cell;
  if(!whole(i)||i<0||i>8||state.cells[i]!==null||tictactoe.status(state).over)return state;
  const cells=[...state.cells];cells[i]=state.turn;
  return {cells,turn:other(state.turn),moves:state.moves+1,last:i};
 },
 status(state){
  for(const line of THREES){
   const p=state.cells[line[0]];
   if(p!==null&&line.every(i=>state.cells[i]===p))return {turn:state.turn,over:true,winner:p,line:[...line]};
  }
  return {turn:state.turn,over:state.cells.every(c=>c!==null),winner:null,line:[]};
 }
};

// ---- Four in a row: 7 columns, 6 rows, discs fall to the lowest free place. Action {col: 0..6} ----
// Cell number = row * 7 + column, with row 0 at the top.
const COLS=7,ROWS=6;
export const four={
 id:'four',name:'Four in a row',cols:COLS,rows:ROWS,
 goal:'The goal: get four of your pieces in a line.',
 rules:['You take turns. Tap a column and your piece falls to the lowest empty place.','A line can go across, up and down, or on a slant. If the board fills up and nobody has four, it is a draw.'],
 // The second player stacks on top each time, and the first player lines up four along the bottom.
 demo:demoOf(()=>four.create(0),[
  {move:{col:2},say:'{a} drops a piece. It falls to the bottom.'},
  {move:{col:2},say:'{b} drops a piece in the same column. It lands on top.'},
  {move:{col:3},say:'{a} drops a second piece beside the first.'},
  {move:{col:3},say:'{b} drops another piece.',quick:true},
  {move:{col:4},say:'{a} now has three in a line.'},
  {move:{col:4},say:'{b} does not stop {a}.',quick:true},
  {move:{col:5},say:'Four in a line. {a} wins.'}]),
 create(starter=0){return {cells:Array(COLS*ROWS).fill(null),turn:seat(starter),moves:0,last:null};},
 move(state,action){
  const col=action?.col;
  if(!whole(col)||col<0||col>=COLS||four.status(state).over)return state;
  let row=ROWS-1;while(row>=0&&state.cells[row*COLS+col]!==null)row--;
  if(row<0)return state;
  const cells=[...state.cells];cells[row*COLS+col]=state.turn;
  return {cells,turn:other(state.turn),moves:state.moves+1,last:row*COLS+col};
 },
 status(state){
  const at=(r,c)=>r<0||r>=ROWS||c<0||c>=COLS?undefined:state.cells[r*COLS+c];
  const won=new Set();let winner=null;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
   const p=at(r,c);if(p===null)continue;
   for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
    if([1,2,3].every(k=>at(r+dr*k,c+dc*k)===p)){winner=p;for(let k=0;k<4;k++)won.add((r+dr*k)*COLS+c+dc*k);}
   }
  }
  if(winner!==null)return {turn:state.turn,over:true,winner,line:[...won].sort((a,b)=>a-b)};
  return {turn:state.turn,over:state.cells.every(c=>c!==null),winner:null,line:[]};
 }
};

// ---- Dots and boxes: 5 by 5 dots, 4 by 4 boxes. Action {line: 'h' or 'v', index} ----
// The state carries n, the number of boxes along a side: 4 in play, 2 in the small demo. With n = 4:
// h holds the 20 lines that run sideways: index = row * 4 + column, row 0..4, column 0..3.
// v holds the 20 lines that run up and down: index = row * 5 + column, row 0..3, column 0..4.
// A box (row, column) is closed by h[row*4+col], h[(row+1)*4+col], v[row*5+col] and v[row*5+col+1].
const BOX=4;
const side=state=>state.n||BOX;
const sidesOf=(n,r,c)=>[['h',r*n+c],['h',(r+1)*n+c],['v',r*(n+1)+c],['v',r*(n+1)+c+1]];
export const dots={
 id:'dots',name:'Dots and boxes',size:BOX,
 goal:'The goal: close more boxes than the other player.',
 rules:['You take turns drawing one line between two dots that sit next to each other.','Whoever draws the fourth side of a box gets the box and goes again. When every box is taken, the most boxes wins.'],
 // A small board of two by two boxes. The second player closes three boxes, going again after each, and the first player the last one.
 demo:demoOf(()=>dots.create(0,2),[
  {move:{line:'h',index:0},say:'{a} draws one line.',quick:true},
  {move:{line:'v',index:0},say:'{b} draws one line.',quick:true},
  {move:{line:'h',index:2},say:'{a} draws a third side of that box. One more side closes it.'},
  {move:{line:'v',index:1},say:'{b} draws the fourth side. The box belongs to {b}.'},
  {say:'{b} closed a box, so {b} goes again.'},
  {move:{line:'h',index:1},say:'{b} draws one line.',quick:true},
  {move:{line:'v',index:2},say:'{a} draws a third side again.'},
  {move:{line:'h',index:3},say:'{b} closes a second box and goes again.'},
  {move:{line:'v',index:3},say:'{b} draws one line.',quick:true},
  {move:{line:'h',index:4},say:'{a} draws one line.',quick:true},
  {move:{line:'v',index:4},say:'{b} closes a third box and goes again.'},
  {move:{line:'h',index:5},say:'{b} draws one line.',quick:true},
  {move:{line:'v',index:5},say:'{a} closes the last box.'},
  {say:'Every box is taken. {b} has 3, {a} has 1. {b} wins.'}]),
 create(starter=0,n=BOX){return {n,h:Array(n*(n+1)).fill(false),v:Array(n*(n+1)).fill(false),boxes:Array(n*n).fill(null),turn:seat(starter),moves:0,last:null};},
 move(state,action){
  const line=action?.line,index=action?.index,n=side(state);
  if((line!=='h'&&line!=='v')||!whole(index)||index<0||index>=n*(n+1)||state[line][index]||dots.status(state).over)return state;
  const next={n,h:[...state.h],v:[...state.v],boxes:[...state.boxes],turn:state.turn,moves:state.moves+1,last:{line,index}};
  next[line][index]=true;
  let closed=0;
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){
   if(next.boxes[r*n+c]!==null)continue;
   if(sidesOf(n,r,c).every(([kind,i])=>next[kind][i])){next.boxes[r*n+c]=state.turn;closed++;}
  }
  // Closing a box gives another turn.
  if(!closed)next.turn=other(state.turn);
  return next;
 },
 count(state){return [0,1].map(p=>state.boxes.filter(b=>b===p).length);},
 status(state){
  const over=state.boxes.every(b=>b!==null),[a,b]=dots.count(state);
  return {turn:state.turn,over,winner:over&&a!==b?(a>b?0:1):null,line:[]};
 }
};

// ---- Memory pairs: 16 cards, 8 pairs (the small demo uses 6 cards). Actions {flip: 0..15} and {settle: true} ----
// cards holds the picture number (0..7) under each place. owner says who kept the card. up lists the cards turned up this turn.
// Two cards that do not match stay up until {settle: true} turns them back and passes the turn.
const PAIRS=8;
export const memory={
 id:'memory',name:'Memory pairs',pairs:PAIRS,
 goal:'The goal: find more matching pairs than the other player.',
 rules:['You take turns turning over two cards.','A match: you keep the pair and go again. No match: the cards turn back over and the other player goes. When every pair is found, the most pairs wins.'],
 // Six cards in a known order. The first player misses, the cards turn back, and the second player then finds all three pairs.
 demo:demoOf(()=>({...memory.create(0,Math.random,3),cards:[0,1,2,1,2,0]}),[
  {move:{flip:0},say:'{a} turns over one card.',quick:true},
  {move:{flip:1},say:'{a} turns over a second card. The two do not match.'},
  {move:{settle:true},say:'The cards turn back over. Now {b} goes.'},
  {move:{flip:1},say:'{b} turns over a card {a} just showed.'},
  {move:{flip:3},say:'{b} finds its match. {b} keeps the pair and goes again.'},
  {move:{flip:2},say:'{b} turns over another card.',quick:true},
  {move:{flip:4},say:'A match again. {b} keeps that pair too.'},
  {move:{flip:0},say:'{b} turns over one of the last two cards.',quick:true},
  {move:{flip:5},say:'Every pair is found. {b} has 3, {a} has none. {b} wins.'}]),
 create(starter=0,random=Math.random,pairs=PAIRS){
  const cards=Array.from({length:pairs*2},(_,i)=>i%pairs);
  for(let i=cards.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
  return {cards,owner:Array(pairs*2).fill(null),up:[],turn:seat(starter),moves:0};
 },
 move(state,action){
  if(action?.settle===true){
   if(state.up.length!==2)return state;
   return {...state,up:[],turn:other(state.turn),moves:state.moves+1};
  }
  const i=action?.flip;
  if(!whole(i)||i<0||i>=state.cards.length||state.up.length>=2||state.owner[i]!==null||state.up.includes(i))return state;
  const up=[...state.up,i],next={...state,up,moves:state.moves+1};
  // A match keeps the pair and gives another turn.
  if(up.length===2&&state.cards[up[0]]===state.cards[up[1]]){next.owner=[...state.owner];next.owner[up[0]]=next.owner[up[1]]=state.turn;next.up=[];}
  return next;
 },
 count(state){return [0,1].map(p=>state.owner.filter(o=>o===p).length/2);},
 status(state){
  const over=state.owner.every(o=>o!==null),[a,b]=memory.count(state);
  return {turn:state.turn,over,winner:over&&a!==b?(a>b?0:1):null,line:[]};
 }
};

// ---- Sticks: rows of 1, 3, 5 and 7. Take any number from one row. Whoever takes the last stick loses. Action {row, take} ----
const START=[1,3,5,7];
export const sticks={
 id:'sticks',name:'Sticks',start:START,
 goal:'The goal: do not be the one who takes the last stick.',
 rules:['You take turns. Tap a stick: it is picked, together with the ones after it in the same row. Then tap Take.','Take one stick, a few, or a whole row, but only from one row each turn.'],
 // Each take is shown in two beats: first the sticks are picked, then they are taken. It ends with one stick left for the second player.
 demo:demoOf(()=>sticks.create(0),[
  {pick:{row:3,from:4},say:'{a} picks 3 sticks in the bottom row.'},
  {move:{row:3,take:3},say:'{a} takes them. Only from that one row.'},
  {pick:{row:2,from:0},say:'{b} picks a whole row.'},
  {move:{row:2,take:5},say:'{b} takes all five.',quick:true},
  {pick:{row:3,from:0},say:'{a} picks the rest of the bottom row.'},
  {move:{row:3,take:4},say:'{a} takes them.',quick:true},
  {pick:{row:1,from:2},say:'{b} picks just one stick.'},
  {move:{row:1,take:1},say:'{b} takes it.',quick:true},
  {pick:{row:1,from:0},say:'{a} picks the two that are left in that row.'},
  {move:{row:1,take:2},say:'{a} takes them. One stick is left.'},
  {pick:{row:0,from:0},say:'{b} has no choice and must take the last stick.'},
  {move:{row:0,take:1},say:'{b} took the last stick. {a} wins.'}]),
 create(starter=0){return {rows:[...START],turn:seat(starter),moves:0,last:null};},
 move(state,action){
  const row=action?.row,take=action?.take;
  if(!whole(row)||row<0||row>=state.rows.length||!whole(take)||take<1||take>state.rows[row])return state;
  const rows=[...state.rows];rows[row]-=take;
  return {rows,turn:other(state.turn),moves:state.moves+1,last:{row,take}};
 },
 status(state){
  const over=state.rows.every(n=>n===0);
  // The turn has already passed to the player who did not take the last stick. That player wins.
  return {turn:state.turn,over,winner:over?state.turn:null,line:[]};
 }
};

// ---- Battleships, the classic game: each player has five ships hidden on a grid of 10 by 10. Actions {cell} and {settle: true} ----
// fleets[p] holds player p's ships, each a list of cell numbers (row * n + column). The game places them, sideways or upright.
// the maker found a small grid with three ships "way too easy" and "childish", so the sizes are the classic ones.
// shots[p] lists the cells player p has fired at, on the other player's grid.
// The real rule, kept at the maker’s word ("If those are the rules then those are the rules"): a ship sinks only when every one of its squares has been hit.
// A shot first shows its result: wait is true and the turn stays. Then {settle: true} passes the turn. The shot that sinks the last ship ends the game at once.
const SEA=10,FLEET=[5,4,3,3,2];
function placeShips(n,lengths,random){
 for(let attempt=0;attempt<200;attempt++){
  const taken=new Set(),ships=[];
  for(const length of lengths){
   let cells=null;
   for(let t=0;t<80&&!cells;t++){
    const across=random()<.5,row=Math.floor(random()*(across?n:n-length+1)),col=Math.floor(random()*(across?n-length+1:n));
    const tryCells=Array.from({length},(_,k)=>across?row*n+col+k:(row+k)*n+col);
    if(tryCells.every(c=>!taken.has(c)))cells=tryCells;
   }
   if(!cells)break;
   cells.forEach(c=>taken.add(c));ships.push(cells);
  }
  if(ships.length===lengths.length)return ships;
 }
 // Never reached on a board this size, but a board must always come out whole.
 return lengths.map((length,i)=>Array.from({length},(_,k)=>i*n+k));
}
export const battle={
 id:'battle',name:'Battleships',size:SEA,fleet:FLEET,
 goal:'The goal: find and sink all five of the other player’s ships.',
 rules:['Each player has five ships hidden on a grid of their own. The ships cover 5, 4, 3, 3 and 2 squares, sideways or upright. The game hides them for you.','You take turns guessing one square: tap it, then tap Fire. Waves mean only water: a miss. A cross means you found part of a ship: a hit. A ship sinks only when every one of its squares has been hit. Then the ship shows itself.'],
 // The demo is the real game: the same grid and the same five ships. It shows only the grid Player 1 guesses on.
 // It first shows Player 2's ships, then hides them, so a beginner sees what is being looked for.
 // Player 2's own guesses, on the other grid, are explained once and then made quietly. After one ship is sunk step by step, the rest of the game is run through in one go.
 demo:{...demoOf(()=>({n:SEA,fleets:[[[0,1,2,3,4],[20,21,22,23],[40,41,42],[60,61,62],[80,81]],[[11,12,13,14,15],[37,47,57,67],[71,72,73],[29,39,49],[95,96]]],shots:[[],[]],turn:0,wait:false,moves:0,last:null}),[
  {reveal:true,say:'{b} has five ships on this grid, of 5, 4, 3, 3 and 2 squares.',ms:7500},
  {say:'Now the ships are hidden. {a} has to guess where.',ms:5500},
  {move:{cell:55},say:'{a} guesses a square. Waves: only water there. A miss.',ms:6000},
  {move:{cell:9},say:'Then {b} guesses a square on the grid of {a}. One guess each, in turns.',ms:6000},
  {move:{cell:72},say:'{a} guesses again. A cross: part of a ship is here. A hit.',ms:6000},
  {say:'One hit does not sink a ship. Every square of the ship must be hit.',ms:6500},
  {before:[{cell:19}],move:{cell:71},say:'{a} guesses the square beside the cross. A second hit. Still not sunk.',ms:6000},
  {before:[{cell:29}],move:{cell:73},say:'{a} hits the third square. The whole ship is hit, so it is sunk.',ms:7000},
  {before:[{cell:39},{cell:11},{cell:49},{cell:12},{cell:59},{cell:13},{cell:69},{cell:14},{cell:79},{cell:15},{cell:89},{cell:37},{cell:99},{cell:47},{cell:5},{cell:57},{cell:6},{cell:67},{cell:7},{cell:29},{cell:8},{cell:39},{cell:10},{cell:49},{cell:11},{cell:95},{cell:12}],move:{cell:96},say:'It goes on like this. When all five ships of {b} are sunk, {a} wins.',ms:9000}]),seat:0},
 create(starter=0,random=Math.random){return {n:SEA,fleets:[placeShips(SEA,FLEET,random),placeShips(SEA,FLEET,random)],shots:[[],[]],turn:seat(starter),wait:false,moves:0,last:null};},
 move(state,action){
  if(action?.settle===true){
   if(!state.wait||battle.status(state).over)return state;
   return {...state,wait:false,turn:other(state.turn),moves:state.moves+1};
  }
  const cell=action?.cell,n=state.n;
  if(state.wait||!whole(cell)||cell<0||cell>=n*n||state.shots[state.turn].includes(cell)||battle.status(state).over)return state;
  const shots=[[...state.shots[0]],[...state.shots[1]]];shots[state.turn].push(cell);
  return {...state,shots,wait:true,moves:state.moves+1,last:cell};
 },
 // Is this cell, fired at by player `by`, part of one of the other player's ships?
 hit(state,by,cell){return state.fleets[other(by)].some(ship=>ship.includes(cell));},
 // The ships of `owner` that have been hit on every square.
 sunk(state,owner){const fired=state.shots[other(owner)];return state.fleets[owner].filter(ship=>ship.every(c=>fired.includes(c)));},
 // How many ships each player still has afloat.
 count(state){return [0,1].map(p=>state.fleets[p].length-battle.sunk(state,p).length);},
 status(state){
  const [a,b]=battle.count(state),winner=b===0?0:a===0?1:null;
  return {turn:state.turn,over:winner!==null,winner,line:[]};
 }
};

export const GAMES=[tictactoe,four,dots,memory,sticks,battle];

// ---- Tennis: not a turn taking game. It is played live, by classic/tennis.js. Here it has its place in the list, and the little
// that both phones must agree on before a ball is served: who plays, the ball speed, the length of the court, and a stamp that changes with every Start. ----
export const tennis={
 id:'tennis',name:'Tennis',live:true,speeds:true,
 // sv: when the ball speed was last chosen, so that of two phones the later choice counts.
 create(){return {mode:null,speed:1,sv:0,g:0,L:0,moves:0};},
 move(state){return state;},
 status(){return {turn:0,over:false,winner:null,line:[]};}
};
// ---- Air hockey: played live too, by classic/hockey.js. It has no ball speed: the puck goes as hard as it is hit. ----
export const hockey={
 id:'hockey',name:'Air hockey',live:true,
 create(){return {mode:null,speed:1,sv:0,g:0,L:0,moves:0};},
 move(state){return state;},
 status(){return {turn:0,over:false,winner:null,line:[]};}
};
// The games that are played live come after the turn taking games in the list.
export const LIVE=[tennis,hockey];
export const gameById=id=>GAMES.find(g=>g.id===id)||LIVE.find(g=>g.id===id)||null;
