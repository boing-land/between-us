export const CATEGORIES = [
 {id:'memories',label:'Memories',description:'People, places and moments'},
 {id:'whatif',label:'What if…',description:'Choices and imagined lives'},
 {id:'beliefs',label:'Life & beliefs',description:'What matters to you'},
 {id:'playful',label:'Playful',description:'A little less serious'},
 {id:'us',label:'Us',description:'How we see each other'},
 {id:'someday',label:'Someday',description:'Dreams and plans'},
 {id:'guess',label:'Guess me',description:'How well you know each other'},
 {id:'rather',label:'Would you rather',description:'Two choices, pick one'},
 {id:'riddles',label:'Riddles',description:'Easy ones, answer behind a tap'},
 {id:'challenges',label:'Challenges',description:'Small games to play'},
];

export function createGame(cards, settings, recent = [], random = Math.random) {
 if (!Array.isArray(settings.categories) || !settings.categories.length) throw new Error('Choose at least one category.');
 if (!Array.isArray(settings.players) || settings.players.length < 2 || settings.players.length > 6) throw new Error('Choose two to six players.');
 const selected = new Set(settings.categories);
 const seen = new Set(recent);
 const ids = new Set();
 const deck = cards.filter(card => {
  if (!selected.has(card.category) || ids.has(card.id)) return false;
  ids.add(card.id);
  return true;
 }).map(card => ({card, priority:-Math.log(Math.max(Number.MIN_VALUE, Math.min(.999999999, random()))) / (seen.has(card.id) ? .45 : 1)}))
   .sort((a,b) => a.priority-b.priority).map(item => item.card);
 if (!deck.length) throw new Error('There are no cards in this selection. Choose another category.');
 return {version:1,settings:{...settings,players:settings.players.map((name,i) => String(name).trim().slice(0,24) || `Player ${i+1}`)},deck,cursor:0,history:[],view:-1,timer:null,createdAt:Date.now()};
}

export function currentCard(game) {
 const entry = game?.history?.[game.view];
 return entry ? {...entry,card:game.deck[entry.index]} : null;
}

export function drawCard(game, {pass = false} = {}) {
 if (!pass && game.view < game.history.length-1) {
  game.view++;
  return currentCard(game);
 }
 if (game.cursor >= game.deck.length) return null;
 const previous = currentCard(game);
 const turn = previous ? (previous.turn+(pass ? 0 : 1)) % game.settings.players.length : 0;
 game.history = game.history.slice(0,game.view+1);
 game.history.push({index:game.cursor++,turn,follow:false});
 game.view=game.history.length-1;
 return currentCard(game);
}

export function previousCard(game) {
 if (game.view > 0) game.view--;
 return currentCard(game);
}

export function remainingMs(timer, now = Date.now()) {
 if (!timer) return 0;
 const elapsed = Number.isFinite(timer.startedAt) ? Math.max(0,now-timer.startedAt) : 0;
 return Math.max(0,timer.remaining-elapsed);
}

export function markUndo(game, now = Date.now()) {
 const timer = game.timer ? {...game.timer,remaining:remainingMs(game.timer,now),startedAt:null} : null;
 if (timer && timer.state === 'running' && !timer.remaining) timer.state = 'done';
 return {view:game.view,cursor:game.cursor,tail:game.history.slice(game.view+1),timer};
}

export function canUndo(game) {
 const undo = game?.undo;
 return !!undo && Array.isArray(game.history) && Array.isArray(undo.tail) && Number.isInteger(undo.view) && undo.view >= 0 && undo.view < game.history.length && Number.isInteger(undo.cursor) && undo.cursor >= 0 && undo.cursor <= game.cursor;
}

export function undoDraw(game, now = Date.now()) {
 if (!canUndo(game)) { if (game) game.undo = null; return null; }
 const undo = game.undo;
 game.history = [...game.history.slice(0,undo.view+1),...undo.tail];
 game.view = undo.view;
 game.cursor = undo.cursor;
 game.timer = undo.timer ? {...undo.timer,startedAt:undo.timer.state === 'running' ? now : null} : null;
 game.undo = null;
 return currentCard(game);
}

export const isAction = entry => !!(entry?.card?.action && !entry.follow);

export function timerSeconds(entry, settings) {
 if (entry?.card?.category === 'riddles') return 0;
 const own = isAction(entry) ? Number(entry.card.seconds) : NaN;
 return Number.isFinite(own) && own > 0 ? Math.min(own,1800) : settings.answerSeconds;
}

// Add or take away categories during a game. Cards already played stay played.
export function changeCategories(game, cards, categories, random = Math.random) {
 if (!Array.isArray(categories) || !categories.length) throw new Error('Choose at least one category.');
 const selected = new Set(categories), before = new Set(game.settings.categories);
 const drawn = game.deck.slice(0,game.cursor), waiting = game.deck.slice(game.cursor);
 const kept = waiting.filter(card => selected.has(card.category));
 const taken = new Set([...drawn,...kept].map(card => card.id));
 const added = cards.filter(card => selected.has(card.category) && !before.has(card.category) && !taken.has(card.id) && taken.add(card.id));
 const rest = [...kept,...added];
 if (added.length) for (let i = rest.length-1; i > 0; i--) { const j = Math.floor(random()*(i+1)); [rest[i],rest[j]] = [rest[j],rest[i]]; }
 game.deck = [...drawn,...rest];
 game.settings = {...game.settings,categories:[...categories]};
 return {added:added.length,removed:waiting.length-kept.length,left:rest.length};
}
