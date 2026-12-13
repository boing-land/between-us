// Brain gym: the rules, with no screen in them. The game uses these to know when a puzzle is solved, and the checker
// (tools/verify.mjs) uses the very same code to prove that every puzzle in the collection can be solved as promised.

// ---- Stick sums. A digit is up to seven sticks: a top, b upper right, c lower right, d bottom, e lower left, f upper left, g middle.
export const GLYPH={0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg'};
const DIGIT=new Map(Object.entries(GLYPH).map(([d,s])=>[[...s].sort().join(''),d]));
export const isDigit=ch=>ch>='0'&&ch<='9';
// A sign has room for a lying stick (h1), a second lying stick (h2) and a standing stick (v): minus is h1, equals is h1 and h2, plus is h1 and v.
export const cellSlots=ch=>isDigit(ch)?[...'abcdefg']:['h1','h2','v'];
export function eqKeys(text){
 const keys=new Set();
 [...text].forEach((ch,i)=>{const on=isDigit(ch)?[...GLYPH[ch]]:ch==='+'?['h1','v']:ch==='-'?['h1']:['h1','h2'];for(const s of on)keys.add(`${i}:${s}`);});
 return keys;
}
export function eqAllKeys(text){return [...text].flatMap((ch,i)=>cellSlots(ch).map(s=>`${i}:${s}`));}
// A sign may hold nothing, a minus, an equals, a plus or one standing stick. Nothing else can be laid there.
export function signOk(keys,i){const h1=keys.has(`${i}:h1`),h2=keys.has(`${i}:h2`),v=keys.has(`${i}:v`);return !(h2&&!h1)&&!(h2&&v);}
// What the sticks on the table say, read left to right. '?' stands for sticks that form no digit and no sign.
export function eqRead(text,keys){
 return [...text].map((ch,i)=>{
  if(isDigit(ch)){const on=[...'abcdefg'].filter(s=>keys.has(`${i}:${s}`)).join('');return on?DIGIT.get(on)??'?':'';}
  const h1=keys.has(`${i}:h1`),h2=keys.has(`${i}:h2`),v=keys.has(`${i}:v`);
  return !h1&&!h2&&!v?'':h1&&h2&&!v?'=':h1&&v&&!h2?'+':h1&&!h2&&!v?'-':'?';
 }).join('');
}
const sum=side=>{let total=0;for(const m of side.matchAll(/([+-]?)(\d+)/g))total+=(m[1]==='-'?-1:1)*Number(m[2]);return total;};
export function eqTrue(read){
 if(!/^\d+(?:[+\-]\d+)*=\d+(?:[+\-]\d+)*$/.test(read))return false;
 if(/(?:^|[+\-=])0\d/.test(read))return false;
 const [left,right]=read.split('=');return sum(left)===sum(right);
}
export const movedCount=(start,now)=>{let n=0;for(const k of start)if(!now.has(k))n++;return n;};

// ---- Stick squares on a grid of points. 'h,x,y' lies from point (x,y) to (x+1,y); 'v,x,y' stands from (x,y) to (x,y+1).
export function gridAllKeys(w,h){const keys=[];for(let y=0;y<=h;y++)for(let x=0;x<w;x++)keys.push(`h,${x},${y}`);for(let y=0;y<h;y++)for(let x=0;x<=w;x++)keys.push(`v,${x},${y}`);return keys;}
export function squareEdges(x,y,s){const e=[];for(let i=0;i<s;i++)e.push(`h,${x+i},${y}`,`h,${x+i},${y+s}`,`v,${x},${y+i}`,`v,${x+s},${y+i}`);return e;}
export function gridSquares(keys,w,h){
 const found=[];
 for(let s=1;s<=Math.min(w,h);s++)for(let y=0;y+s<=h;y++)for(let x=0;x+s<=w;x++)if(squareEdges(x,y,s).every(k=>keys.has(k)))found.push({x,y,s});
 return found;
}
// Solved when the sticks make exactly the asked number of squares, every stick is a side of a square, and (if asked) all are one size.
export function gridOk(keys,w,h,goal){
 const found=gridSquares(keys,w,h);
 if(found.length!==goal.count)return false;
 if(goal.same&&found.some(q=>q.s!==found[0].s))return false;
 const used=new Set(found.flatMap(q=>squareEdges(q.x,q.y,q.s)));
 for(const k of keys)if(!used.has(k))return false;
 return true;
}

// ---- Coins on a honeycomb of places. A place is 'q,r': x = q + r/2, y = r.
export const coinShape=points=>{const p=points.map(k=>k.split(',').map(Number)).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);const [q0,r0]=p[0];return p.map(([q,r])=>`${q-q0},${r-r0}`).join(' ');};
export const coinsOk=(points,target)=>points.length===target.length&&coinShape(points)===coinShape(target);

// ---- Every way to choose n things out of a list.
export function* choose(list,n,from=0,picked=[]){if(picked.length===n){yield picked.slice();return;}for(let i=from;i<=list.length-(n-picked.length);i++){picked.push(list[i]);yield* choose(list,n,i+1,picked);picked.pop();}}
// Every true sum that is exactly n moved sticks away from the start.
export function eqSolutions(text,n){
 const start=eqKeys(text),all=eqAllKeys(text),on=all.filter(k=>start.has(k)),off=all.filter(k=>!start.has(k)),out=new Map();
 for(const take of choose(on,n))for(const put of choose(off,n)){
  const keys=new Set(start);for(const k of take)keys.delete(k);for(const k of put)keys.add(k);
  if([...text].some((ch,i)=>!isDigit(ch)&&!signOk(keys,i)))continue;
  const read=eqRead(text,keys);if(eqTrue(read)&&!out.has(read))out.set(read,keys);
 }
 return out;
}
export function gridSolutions(start,w,h,mode,n,goal){
 const all=gridAllKeys(w,h),on=all.filter(k=>start.has(k)),off=all.filter(k=>!start.has(k)),out=[];
 for(const take of choose(on,n)){
  if(mode==='remove'){const keys=new Set(start);for(const k of take)keys.delete(k);if(gridOk(keys,w,h,goal))out.push(keys);continue;}
  for(const put of choose(off,n)){const keys=new Set(start);for(const k of take)keys.delete(k);for(const k of put)keys.add(k);if(gridOk(keys,w,h,goal))out.push(keys);}
 }
 return out;
}
// The fewest coins that must move to turn the start into the target shape, and where the shape then lies.
export function coinBest(start,target){
 const S=new Set(start),t=target.map(k=>k.split(',').map(Number));let best=null;
 for(let dq=-12;dq<=12;dq++)for(let dr=-12;dr<=12;dr++){
  const placed=t.map(([q,r])=>`${q+dq},${r+dr}`),stay=placed.filter(k=>S.has(k)).length,moves=start.length-stay;
  if(!best||moves<best.moves)best={moves,placed,count:1};else if(moves===best.moves)best.count++;
 }
 return best;
}

// ---- Stick triangles. The points lie in rows, each row shifted half a step to the right of the one above.
// 'a,i,j' lies from point (i,j) to (i+1,j); 'b,i,j' runs down to the right from (i,j) to (i,j+1); 'c,i,j' runs down to the left from (i+1,j) to (i,j+1).
export function triAllKeys(w,h){const keys=[];for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){if(i<w)keys.push(`a,${i},${j}`);if(j<h){keys.push(`b,${i},${j}`);if(i<w)keys.push(`c,${i},${j}`);}}return keys;}
// The sides of a triangle of size s. up: its point is at the top and its corner box starts at (i,j).
export function triEdges(i,j,s,up){const e=[];for(let k=0;k<s;k++){if(up)e.push(`c,${i+s-1-k},${j+k}`,`b,${i+s},${j+k}`,`a,${i+k},${j+s}`);else e.push(`a,${i+k},${j}`,`b,${i},${j+k}`,`c,${i+s-1-k},${j+k}`);}return e;}
export function triFound(keys,w,h){
 const found=[];
 for(let s=1;s<=Math.min(w,h);s++)for(let j=0;j+s<=h;j++)for(let i=0;i+s<=w;i++)for(const up of [false,true])if(triEdges(i,j,s,up).every(k=>keys.has(k)))found.push({i,j,s,up});
 return found;
}
export function triOk(keys,w,h,goal){
 const found=triFound(keys,w,h);
 if(found.length!==goal.count)return false;
 if(goal.same&&found.some(q=>q.s!==found[0].s))return false;
 const used=new Set(found.flatMap(q=>triEdges(q.i,q.j,q.s,q.up)));
 for(const k of keys)if(!used.has(k))return false;
 return true;
}
export function triSolutions(start,w,h,mode,n,goal){
 const all=triAllKeys(w,h),on=all.filter(k=>start.has(k)),off=all.filter(k=>!start.has(k)),out=[];
 for(const take of choose(on,n)){
  if(mode==='remove'){const keys=new Set(start);for(const k of take)keys.delete(k);if(triOk(keys,w,h,goal))out.push(keys);continue;}
  for(const put of choose(off,n)){const keys=new Set(start);for(const k of take)keys.delete(k);for(const k of put)keys.add(k);if(triOk(keys,w,h,goal))out.push(keys);}
 }
 return out;
}
// A big triangle of n rows, cut into small ones: the picture for "how many triangles".
export function triPicture(n){const keys=new Set();for(let r=0;r<n;r++)for(let i=n-1-r;i<n;i++)for(const k of triEdges(i,r,1,true))keys.add(k);return keys;}

// ---- The hint and the trick of a stick sum, worked out from what changes between the start and the answer.
const SIGN={'+':'plus sign','-':'minus sign','=':'equals sign'};
export const eqPretty=text=>text.replace(/[+\-=]/g,m=>` ${m==='-'?String.fromCharCode(8722):m} `);
export function eqNotes(start,answer,moves){
 const changed=[...start].map((ch,i)=>ch!==answer[i]?i:-1).filter(i=>i>=0);
 const digits=changed.filter(i=>isDigit(start[i])),signs=changed.filter(i=>!isDigit(start[i]));
 const number=[];let n=-1,inside=false;[...start].forEach((ch,i)=>{if(isDigit(ch)){if(!inside)n++;number[i]=n;inside=true;}else inside=false;});
 const place=i=>number[i]===0?'the first number':number[i]===n?'the last number':n===2?'the second number':['','the second number','the third number'][number[i]]||'a number in the middle';
 const list=parts=>parts.length<2?parts[0]:parts.slice(0,-1).join(', ')+' and '+parts[parts.length-1];
 const d=digits[0],e=digits[1],was=i=>start[i],now=i=>answer[i];
 if(moves===1&&digits.length===1&&!signs.length)
  return {hint:`Only ${place(d)} is wrong.`,trick:`One stick turns a ${was(d)} into a ${now(d)}. ${['A number is only sticks.','The stick never leaves its number.','Same sticks, another number.'][(Number(was(d))+Number(now(d)))%3]}`};
 if(moves===1&&digits.length===2&&!signs.length){
  const [g,t]=GLYPH[was(d)].length>GLYPH[now(d)].length?[d,e]:[e,d];
  return {hint:'One number has a stick too many. Another has one too few.',trick:`A stick can travel. The ${was(g)} gives one away and becomes ${now(g)}, the ${was(t)} takes it and becomes ${now(t)}.`};
 }
 if(moves===1&&digits.length===1&&signs.length===1&&start[signs[0]]==='+')
  return {hint:'The plus sign has a stick to spare.',trick:`A plus is a minus with one stick more. Take that stick and the ${was(d)} becomes ${now(d)}.`};
 if(moves===1&&digits.length===1&&signs.length===1&&start[signs[0]]==='-')
  return {hint:'The minus sign is one stick short of a plus.',trick:`The signs are sticks too. The ${was(d)} gives one to the minus: ${now(d)} and a plus.`};
 if(moves===1&&!digits.length&&signs.length===2)
  return {hint:'The numbers are all right. They stay as they are.',trick:'The equals sign does not have to stand where you expect it. It swaps places with the minus.'};
 if(digits.length===1&&!signs.length)
  return {hint:`Only ${place(d)} is wrong, and both sticks stay inside it.`,trick:`Two small moves in one place turn the ${was(d)} into ${now(d)}.`};
 const parts=[...digits.map(place),...signs.map(i=>`the ${SIGN[start[i]]}`)];
 const moved=signs.some(i=>start[i]==='='||answer[i]==='=');
 return {hint:`Look at ${list(parts)}.`,trick:`It reads ${eqPretty(answer).trim()}. ${moved?'Moving the equals sign changes the question, not only the answer.':signs.length?'The signs are sticks too.':'More than one number was wrong. One change would never have been enough.'}`};
}
