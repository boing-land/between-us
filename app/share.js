// Talks to the small relay on the server so other phones can follow the game master's cards, or play a classic game on the same board.
const API='./sync.php';
// A call that gets no answer is given up after a few seconds, so a weak connection can not leave a phone waiting for ever.
const PATIENCE=7000;
async function post(action,body,patience=PATIENCE){
 const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),patience);
 try{
  const response=await fetch(`${API}?action=${action}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:stop.signal});
  let data={};try{data=await response.json();}catch{}
  return {status:response.status,data};
 }finally{clearTimeout(timer);}
}
export async function createRoom(){
 const {status,data}=await post('create',{});
 if(status!==200||!data.code)throw Error('create');
 return {code:data.code,secret:data.secret};
}
async function owner(action,room,extra={}){
 const {status,data}=await post(action,{code:room.code,secret:room.secret,...extra});
 if(status===404||status===403)return {gone:true};
 if(status!==200)throw Error(action);
 return {followers:data.followers||0,seq:Number.isInteger(data.seq)?data.seq:-1};
}
export const pushRoom=(room,state)=>owner('push',room,{state});
export const beatRoom=room=>owner('beat',room);
export async function stopRoom(room){try{await post('stop',{code:room.code,secret:room.secret});}catch{}}
export async function getRoom(code,client,seq){
 const {status,data}=await post('get',{code,client,seq});
 if(status===404)return null;
 if(status!==200)throw Error('get');
 return data;
}
// A move in a classic game, from either phone. It is taken only if this phone has seen the latest board (seq). If not, the latest board comes back.
export async function playRoom(code,seq,state,client){
 const {status,data}=await post('play',{code,seq,state,client});
 if(status===200&&Number.isInteger(data.seq))return {seq:data.seq};
 if(status===409&&Number.isInteger(data.seq))return {conflict:true,seq:data.seq,state:data.state};
 if(status===404)return {gone:true};
 // The game master's phone is not showing a classic game at this moment.
 if(status===403)return {closed:true};
 throw Error('play');
}
// Tennis on two phones: each phone leaves its latest word (its paddle, and what it decided about the ball) and collects the other phone's.
// Each phone writes only its own word, so the two never get in each other's way. A call that gets no answer is given up quickly.
// wait: how long the relay may hold the call, in milliseconds, for an event with a higher number than seen. The answer comes the instant there is one.
export async function ballRoom(code,side,msg,wait=0,seen=0){
 const {status,data}=await post('ball',{code,side,msg,wait,seen},2500);
 if(status===404)return {gone:true};
 if(status!==200)throw Error('ball');
 return {other:data.other||null};
}
