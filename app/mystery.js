// Mystery for two: the screens. Two people, two phones, one case. Each phone shows different clues and nothing travels between
// the phones, so it plays with no Internet at all. Both pick the same case, each says who holds the phone, and then they solve
// it by talking: after the clues of a chapter both phones ask the same question, and both tap the answer they agreed on.
// A wrong answer gives a hint and costs nothing. Nothing is kept when the app is closed.
import {CASES} from './mystery-cases.js';

const $=id=>document.getElementById(id);
const h=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;};
let host=null,S=null;
const fresh=()=>({view:'cases',which:null,seat:null,chapter:-1,clue:0,pick:null,hint:''});
const story=()=>CASES.find(c=>c.id===S.which);
function names(){const raw=host.names()||[];const two=[0,1].map(i=>String(raw[i]??'').trim()||`Player ${i+1}`);return two[0]===two[1]?['Player 1','Player 2']:two;}
// The cards of the step on screen: the opening of the case for both phones, or this phone's clues of a chapter.
function cards(){const c=story();return S.chapter<0?[c.intro,c.people]:c.chapters[S.chapter][S.seat?'b':'a'];}

function row(name,about,pressed,action){
 const b=h('button','category-choice');b.type='button';if(pressed!==null)b.setAttribute('aria-pressed',String(pressed));
 b.append(h('span','row-name',name));if(about)b.append(h('span','row-about',about));b.addEventListener('click',action);return b;
}
function footer(main,links,last){
 const f=h('footer','app-footer');
 if(main){const b=h('button','primary',main[0]);b.type='button';b.id='mystery-primary';b.addEventListener('click',main[1]);f.append(b);}
 if(links.length){const line=h('div','footer-links');for(const [text,action] of links){const b=h('button','pass text-button',text);b.type='button';b.addEventListener('click',action);line.append(b);}f.append(line);}
 const b=h('button','text-button',last[0]);b.type='button';b.addEventListener('click',last[1]);f.append(b);
 return f;
}
function card(item){
 const box=h('div','sample-card m-card');box.append(h('p','sample-example',item.label));
 if(item.log){const log=h('span','m-log');for(const [when,what] of item.log)log.append(h('b','',when),h('span','',what));box.append(log);}
 else{const lines=h('p','m-lines',item.text);if(item.text.length>400)lines.classList.add('longest');else if(item.text.length>230)lines.classList.add('long');box.append(lines);}
 return box;
}
function openRules(){
 const body=host.sheet('How to play');
 for(const text of ['Each phone shows different clues. Keep your screen to yourself, and tell the other what yours says.','After the clues, both phones ask the same question. Agree by talking. Then both tap the same answer.','A wrong answer costs nothing. You get a hint and try again.'])body.append(host.copy(text));
}
const go=change=>{Object.assign(S,change);render();};
const inCase=()=>S.view==='clue'||S.view==='question'||S.view==='after';
const quit=()=>{S=fresh();host.leave();};
// Leaving a case that is under way asks once: nothing of it is kept.
const leave=()=>{if(inCase())host.confirm('Leave this case?','Your place in the case is not kept.',quit,'Leave');else quit();};

function render(){
 const view=$('mystery-view'),c=S.which?story():null,total=c?c.chapters.length:0;
 const place=c?`${c.name} · ${S.chapter<0?'The case':`Chapter ${S.chapter+1} of ${total}`}`:'';
 const setup=(title,line,rows,foot)=>{const main=h('main','setup-view m-setup'),intro=h('div','intro'),list=h('div','categories list');intro.append(h('h1','',title),h('p','',line));list.append(...rows);main.append(intro,list);view.replaceChildren(main,foot);};
 const stage=(who,middle,foot)=>{const s=h('section','m-view'),info=h('div','turn-info'),mid=h('div','m-middle');info.append(h('p','',who),h('p','quiet',place));mid.append(...middle);s.append(info,mid);view.replaceChildren(s,foot);};
 view.dataset.view=S.view;
 if(S.view==='cases'){
  setup('Mystery for two.','Pick a case. You solve it by talking.',CASES.map(k=>row(k.name,`${k.kind} · ${k.minutes} minutes`,null,()=>go({view:'who',which:k.id,seat:null}))),footer(null,[],['Back',leave]));
 }else if(S.view==='who'){
  setup('Who holds this phone?','Each phone gets different clues. Keep your screen to yourself.',names().map((name,i)=>row(name,'',S.seat===i,()=>go({seat:i}))),
   footer(['Open the case',()=>{if(S.seat===null)host.toast('Tap the name of whoever holds this phone.');else go({view:'clue',chapter:-1,clue:0});}],[],['Back',()=>go({view:'cases',which:null})]));
 }else if(S.view==='clue'){
  const list=cards(),last=S.clue===list.length-1,opening=S.chapter<0;
  const next=()=>last?(opening?go({chapter:0,clue:0}):go({view:'question',pick:null,hint:''})):go({clue:S.clue+1});
  const links=[];if(S.clue>0)links.push([opening?'Back':'Previous clue',()=>go({clue:S.clue-1})]);links.push(['Rules',openRules]);
  stage(opening?'Both phones':`${names()[S.seat]}’s clues`,[card(list[S.clue]),h('p','quiet m-count',opening?`${S.clue+1} of ${list.length}`:`Clue ${S.clue+1} of ${list.length}`)],
   footer([last?(opening?'Start chapter 1':'To the question'):(opening?'Next':'Next clue'),next],links,['Leave this game',leave]));
 }else if(S.view==='question'){
  const ch=c.chapters[S.chapter],list=h('div','categories list');
  ch.answers.forEach((answer,i)=>{const b=h('button','category-choice m-row',answer.t);b.type='button';b.setAttribute('aria-pressed',String(S.pick===i));b.addEventListener('click',()=>go({pick:i,hint:''}));list.append(b);});
  const hint=h('p','m-hint',S.hint?`Not that one. ${S.hint}`:'Agree by talking. Then both tap the same answer.');if(S.hint)hint.classList.add('wrong');hint.setAttribute('role','status');
  const answer=()=>{
   if(S.pick===null){host.toast('Tap an answer first.');return;}const chosen=ch.answers[S.pick];
   if(!chosen.right){go({hint:chosen.hint,pick:null});return;}
   if(S.chapter===total-1)go({view:'ending'});else go({view:'after'});
  };
  stage('Both phones',[h('p','m-q',ch.q),hint,list],footer(['Answer',answer],[['See my clues again',()=>go({view:'clue',clue:0})],['Rules',openRules]],['Leave this game',leave]));
 }else if(S.view==='after'){
  stage('Both phones',[card({label:'Right',text:c.chapters[S.chapter].after}),h('p','quiet m-count',`Chapter ${S.chapter+1} of ${total} is solved`)],
   footer(['Next chapter',()=>go({view:'clue',chapter:S.chapter+1,clue:0})],[['Rules',openRules]],['Leave this game',leave]));
 }else{
  stage('Both phones',[card(c.ending),h('p','quiet m-count','You solved it together')],footer(['Back to the cases',()=>{S=fresh();render();}],[],['Leave this game',leave]));
 }
}

// The one door from the app. It hands over the players' names, its pop up helpers, and how to show and leave this screen.
export function mysteryForTwo(app){host=app;S=fresh();return {open(){S=fresh();host.show();render();},shown:()=>!$('mystery-view').hidden,inCase,rules:openRules,restart(){go({view:'clue',chapter:-1,clue:0,pick:null,hint:''});},cases(){S=fresh();render();},quit};}
