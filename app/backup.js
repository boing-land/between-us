import {CATEGORIES} from './game.js';
const categories=new Set(CATEGORIES.map(c=>c.id));
const string=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
const card=value=>value&&string(value.id,100)&&categories.has(value.category)&&string(value.q,230)&&string(value.follow,180);
const settings=value=>value&&Array.isArray(value.players)&&value.players.length>=2&&value.players.length<=6&&value.players.every(name=>string(name,24))&&Array.isArray(value.categories)&&value.categories.length>0&&value.categories.every(c=>categories.has(c))&&Number.isFinite(value.answerSeconds)&&value.answerSeconds>=0&&value.answerSeconds<=1800;
export function parseBackup(text){
 try{
  if(typeof text!=='string'||text.length>2500000)throw Error();
  const value=JSON.parse(text);
  if(value?.version!==1||!settings(value.settings))throw Error();
  for(const key of ['own','saved'])if(!Array.isArray(value[key])||value[key].length>2000||!value[key].every(card))throw Error();
  if(!Array.isArray(value.recent)||value.recent.length>2000||!value.recent.every(id=>string(id,100)))throw Error();
  const game=value.game;
  if(game){
   delete game.undo;
   if(game.version!==1||!settings(game.settings)||!Array.isArray(game.deck)||!game.deck.length||!game.deck.every(card)||!Array.isArray(game.history))throw Error();
   if(!Number.isInteger(game.cursor)||game.cursor<0||game.cursor>game.deck.length||!Number.isInteger(game.view)||game.view< -1||game.view>=game.history.length)throw Error();
   if(!game.history.every(h=>Number.isInteger(h.index)&&h.index>=0&&h.index<game.cursor&&Number.isInteger(h.turn)&&h.turn>=0&&h.turn<game.settings.players.length&&typeof h.follow==='boolean'))throw Error();
   if(game.timer&&(!Number.isFinite(game.timer.remaining)||game.timer.remaining<0||game.timer.remaining>1800000||!['idle','running','paused','done'].includes(game.timer.state)||(game.timer.startedAt!==null&&!Number.isFinite(game.timer.startedAt))))throw Error();
  }
  return {version:1,settings:value.settings,game:game||null,recent:value.recent,saved:value.saved,own:value.own};
 }catch{throw Error('This is not a valid Between Us backup. Your current game has not been changed.');}
}
