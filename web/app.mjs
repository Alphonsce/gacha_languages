import { lessons, entries } from './course.mjs';
import { fresh, finishMission, review, finishDaily, pull, spendExp, battle } from './game.mjs';
import { portrait, sprite, enemyArt } from './art.mjs';
import { say, startRec, stopRec, playRec, stopAudio, cue } from './audio.mjs';

const root = document.querySelector('#app'), key = 'nachtwache.v1';
let s = fresh();
try { const data = JSON.parse(localStorage.getItem(key)); if (data && Array.isArray(data.party)) Object.assign(s,data); } catch {}
const save = () => { try { localStorage.setItem(key,JSON.stringify(s)); } catch {} };
const t = (ru,en) => s.lang === 'en' ? en : ru;
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sub = x => String(x ?? '').replaceAll('{name}',()=>s.name);
const tr = x => sub(x?.[s.lang]);
// User answers tolerate case, terminal punctuation and whitespace, not different words.
const norm = x => x.normalize('NFC').trim().toLowerCase().replace(/[.!?]+$/,'').replace(/\s+/g,' ');
const byId = id => entries.find(e=>e.id===id);
const lesson = () => lessons.find(l=>l.id===s.run?.id);
const step = () => lesson()?.steps[s.run.index];
const day = () => { const d=new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'); };
const rank = id => id==='hero' ? 'Rare' : id==='teacher' ? 'Epic' : 'Legendary';
const label = id => ({hero:s.name,teacher:t('Учительница','Teacher'),welder:t('Сварщица','Welder'),radio:t('Радистка','Radio operator'),courier:t('Курьерша','Courier')})[id];
const btn = (act,title,value='',cls='secondary',disabled=false) => `<button type="button" class="${cls}" data-act="${act}" data-value="${esc(value)}" ${disabled?'disabled':''}>${esc(title)}</button>`;
const nav = () => ({journal:t('Журнал','Journal'),dictionary:t('Словарь','Dictionary'),party:t('Отряд','Party'),settings:t('Настройки','Settings')});
let dictionaryFilter='all';
let page=s.name?(step()?'lesson':'journal'):'welcome', draft='', tiles=[], order=[], failed=false, query='', rec='', audioError=false, context=0, daily=null, prize='', detail='';
function stop(){ context++; stopAudio(); rec=''; audioError=false; }
function clean(){ stop(); draft=''; tiles=[]; order=[]; failed=false; }
function go(p){ clean(); page=p; detail=''; render(); window.scrollTo(0,0); }
function welcome(){ return `<section class="journal"><p class="eyebrow">NACHTWACHE / A1</p><h1>${t('Первая смена','First shift')}</h1><p>${t('Начните знакомство на немецком с ночным патрулём.','Meet the night patrol and introduce yourself in German.')}</p><form id="welcome"><label>${t('Ваше имя','Your name')}<input name="name" maxlength="32" required autocomplete="given-name" value="${esc(draft)}"></label><fieldset><legend>${t('Облик героя','Hero appearance')}</legend><div class="hero-grid">${['f','m'].map((a,i)=>`<label class="choice"><img class="portrait" src="${portrait('hero',a)}" alt=""><input type="radio" name="avatar" value="${a}" ${s.avatar===a?'checked':''}>${t('Облик','Look')} ${i+1}</label>`).join('')}</div></fieldset><button class="primary">${t('Вступить в патруль','Join the patrol')}</button></form></section>`; }
function journal(){ return `<section class="journal"><p class="eyebrow">01 / NACHTWACHE</p><h1>${t('Журнал смены','Shift journal')}</h1>${lessons.map((l,i)=>`<article class="card"><p class="eyebrow">A1 / 0${i+1}</p><h2>${esc(tr(l.title))}</h2>${btn('mission',s.run?.id===l.id?t('Продолжить','Resume'):s.completed.includes(l.id)?t('Повторить','Replay'):t('Начать','Start'),l.id,'primary',i>s.completed.length)}</article>`).join('')}</section>`; }
function recorder(){ return `<div class="actions">${btn('rec',rec==='on'?t('Остановить запись','Stop recording'):t('Записать голос','Record voice'),'', 'secondary',rec==='pending')}${rec==='ready'?btn('play',t('Моя запись','My recording')):''}</div>${rec==='denied'?t('Микрофон недоступен. Можно продолжить без записи.','Microphone unavailable. Continue without recording.'):''}`; }
function listen(){ return btn('listen',t('Прослушать','Listen'))+(audioError?`<p>${t('Немецкий голос недоступен.','German voice unavailable.')} ${page==='lesson'&&step()?.kind==='listen'?btn('skip',t('Пропустить аудирование','Skip listening')):''}</p>`:''); }
function stage() {
  const turn = battle(s.party, s.run.index, s.levels);
  const foe = enemyArt(s.run.id, turn.wave);
  const allies = s.party.map(id => `<span class="fighter${id===turn.actor?' acting':''}">
    <img class="ally" src="${sprite(id,s.avatar)}" alt="${esc(label(id))}">
    ${id===turn.actor && turn.action==='guard'?'<i class="ward" aria-hidden="true"></i>':''}
  </span>`).join('');
  return `<div class="battle${s.run.done?' active':''}" data-move="${turn.action}">
    <div class="encounter"><span>${t('Волна','Wave')} ${String(turn.wave).padStart(2,'0')}</span>
      <span>${t(foe.ru,foe.en)}</span></div>
    <div class="formation">${allies}</div>
    <div class="quarry ${foe.id}"><img src="${foe.url}" alt="${t(foe.ru,foe.en)}">
      <i class="hit ${turn.action}" aria-hidden="true"></i></div>
  </div>`;
}
function exercise(){ const l=lesson(), x=step(), e=byId(x.entry);
 let body='';
 if(s.run.done){ const b=battle(s.party,s.run.index,s.levels); body=`<h2>${t('Верно!','Correct!')}</h2><p>${esc(label(b.actor))} · ${({support:t('Поддержка','Support'),guard:t('Защита','Guard'),slash:t('Удар','Strike'),signal:t('Сигнал','Signal'),dash:t('Рывок','Dash')})[b.action]}</p>${btn('next',t('Дальше','Next'),'','primary')}`; }
 else {
 if(x.kind==='learn'||x.kind==='speak') body=`<h2 class="german" lang="de">${esc(sub(x.de))}</h2><p>${esc(sub(e[s.lang]))}</p>${listen()}${x.kind==='speak'?recorder():''}${btn('next',t('Продолжить','Continue'),'','primary')}`;
 if(x.options) body=(x.kind==='listen'?listen():'')+`<div class="choices">${x.options.map((o,i)=>btn('answer',tr(o),i,'choice')).join('')}</div>`;
 if(x.kind==='type') body=`<form id="type"><label>${t('Ваш ответ','Your answer')}<input name="answer" lang="de" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(draft)}" required></label><button class="primary">${t('Проверить','Check')}</button></form>`;
 if(x.kind==='tiles'){ if(!order.length){ order=x.tokens.map((_,i)=>i); for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];} if(order.every((n,i)=>n===i))order.push(order.shift()); }
 body=`<p class="german">${esc(tiles.map(i=>sub(x.tokens[i])).join(' ')||'…')}</p><div class="tiles">${order.map(i=>btn('tile',sub(x.tokens[i]),i,'choice',tiles.includes(i))).join('')}</div>${btn('clear',t('Сбросить','Clear'))}${btn('check',t('Проверить','Check'),'','primary',tiles.length!==order.length)}`; }
 }
 return stage()+`<section class="journal"><p class="eyebrow">${esc(tr(l.title))} · ${s.run.index+1}/${l.steps.length}</p><h1>${esc(tr(x.prompt))}</h1>${body}<p class="feedback" role="status">${failed?esc(tr(x.hint)||({hello:t('При встрече говорят Hallo.','Say Hallo when meeting someone.'),bye:t('Tschüss говорят на прощание.','Tschüss is a farewell.'),'my-name':t('Попробуй: Ich heiße …','Try: Ich heiße …'),'name-du':t('Порядок в вопросе: Wie + heißt + du?','Question order: Wie + heißt + du?'),'i-am':t('Можно сказать Ich bin … или Ich heiße …','Try Ich bin … or Ich heiße …')})[x.entry]||t('Попробуй ещё раз.','Try again.')):''}</p></section>`; }
function modelVoice(){const x=step();if(x&&!s.run.done&&['learn','listen'].includes(x.kind)){audioError=!say(sub(x.de),x.voice||0);if(audioError)render();}}
function grade(ok){ if(!ok)cue('tap'); review(s,step().entry,ok); failed=!ok; if(ok){ stop(); s.run.done=true; cue('battle'); } save(); render(); }
function next(){ const x=step(); if(!s.run.done&&!['speak','learn'].includes(x.kind))return;
 if(!s.seen.includes(x.entry))s.seen.push(x.entry);
 if(++s.run.index>=lesson().steps.length){ const id=s.run.id; prize=finishMission(s,id)?id:'replay'; delete s.run; save(); go('result'); }
 else {s.run.done=false; clean(); save(); render();modelVoice();} }
function dictList(){ const q=query.toLowerCase().trim(); return entries.filter(e=>s.seen.includes(e.id)).filter(e=>dictionaryFilter==='all'||(dictionaryFilter==='fav'?s.favourites?.includes(e.id):s.reviews[e.id]?.wrong>0)).filter(e=>[e.de,e.ru,e.en].some(v=>sub(v).toLowerCase().includes(q))).map(e=>btn('entry',sub(e.de)+' · '+sub(e[s.lang]),e.id,'entry choice')).join('')||(s.seen.length?t('Нет совпадений','No matches'):t('Пройди первое задание — знакомые выражения появятся здесь.','Complete the first exercise to start your word list.')); }
function dictionary(){ if(detail){const e=byId(detail); return `<section class="journal">${btn('backdict',t('К словарю','Back to dictionary'))}<h1 lang="de">${esc(sub(e.de))}</h1><p>${esc(sub(e[s.lang]))}</p><blockquote lang="de">${esc(sub(e.example))}</blockquote>${listen()}${recorder()}${btn('favorite',s.favourites?.includes(e.id)?t('★ В избранном','★ Saved'):t('☆ В избранное','☆ Save'),e.id)}</section>`; }
 return `<section class="journal"><h1>${nav().dictionary}</h1>${btn('daily',t('Повторение дня','Daily review'),'','primary',!s.seen.length||s.daily>=day())}<label>${t('Поиск DE / RU / EN','Search DE / RU / EN')}<input type="search" name="query" value="${esc(query)}"></label><div class="actions">${[['all',t('Все','All')],['fav',t('Избранное','Saved')],['hard',t('С ошибками','Mistakes')]].map(([k,v])=>btn('filter',v,k,k===dictionaryFilter?'primary':'secondary')).join('')}</div><div class="choices" id="matches">${dictList()}</div></section>`; }
function dailyView(){const e=byId(daily.ids[daily.i]); return `<section class="journal"><p class="eyebrow">${t('Повторение','Review')} · ${daily.i+1}/${daily.ids.length}</p><h1>${esc(sub(e[s.lang]))}</h1>${daily.reveal?`<h2 lang="de">${esc(sub(e.de))}</h2>${btn('rate',t('Ещё учу','Still learning'),'0')}${btn('rate',t('Вспомнил','Remembered'),'1','primary')}`:btn('reveal',t('Показать ответ','Show answer'))}</section>`; }
function party(){return `<section class="journal"><h1>${nav().party}</h1><p class="chip">EXP · ${s.exp}</p><div class="hero-grid">${s.owned.map(id=>`<article class="card character"><span class="rarity ${rank(id)}">${rank(id)}</span><button class="view-art" type="button" data-act="inspect" data-value="${id}" aria-label="${esc(label(id))}"><img class="portrait" src="${portrait(id,s.avatar)}" alt=""></button><h2>${esc(label(id))}</h2><p>${t('Уровень','Level')} ${s.levels[id]}</p>${btn('member',s.party.includes(id)?t('Убрать из отряда','Remove from party'):t('В отряд','Add to party'),id,'secondary',s.party.length===1&&s.party[0]===id)}${btn('exp','+1 · 1 EXP',id,'secondary',s.exp<1)}</article>`).join('')}</div><article class="card"><p class="eyebrow">50 / 50</p><h2>${t('Вызов подкрепления','Call for backup')}</h2><p>${esc(label('radio'))} / ${esc(label('courier'))} · ${t('Билеты','Tickets')}: ${s.tickets}</p>${btn('pull',t('Использовать билет','Use ticket'),'','primary',!s.tickets)}<p role="status">${esc(label(prize)||'')}</p></article></section>`; }
function result(){return `<section class="journal"><p class="eyebrow">NACHTWACHE</p><h1>${t('Завершено','Complete')}</h1><p>${({m1:t('Сварщица вступила в отряд. +1 EXP','Welder recruited. +1 EXP'),m2:t('Получен билет. +1 EXP','Ticket earned. +1 EXP'),m3:'+1 EXP',daily:'+1 EXP',replay:t('Материал повторён.','Practice complete.')})[prize]}</p>${btn('nav',nav().journal,'journal','primary')}${btn('nav',nav().party,'party')}</section>`; }
function render(){document.documentElement.lang=s.lang; const views={welcome,journal,lesson:exercise,dictionary,party,daily:dailyView,result,settings:()=>`<section class="journal"><h1>${nav().settings}</h1><p>${t('Язык интерфейса','Interface language')}</p>${btn('lang',s.lang==='ru'?'English':'Русский')}</section>`};
 root.innerHTML=`<header class="topbar"><strong>NACHTWACHE</strong>${btn('lang',s.lang==='ru'?'EN':'RU','','chip')}</header>${views[page]()}${s.name?`<nav class="dock" aria-label="${t('Разделы','Sections')}">${Object.entries(nav()).map(([k,v])=>`<button data-act="nav" data-value="${k}" ${page===k?'aria-current="page"':''}>${v}</button>`).join('')}</nav>`:''}`; }
root.addEventListener('input',e=>{ if(['answer','name'].includes(e.target.name))draft=e.target.value; if(e.target.name==='query'){query=e.target.value;document.querySelector('#matches').innerHTML=dictList();} if(e.target.name==='avatar')s.avatar=e.target.value; });
root.addEventListener('submit',e=>{ e.preventDefault(); const f=new FormData(e.target); if(e.target.id==='welcome'){const n=f.get('name').trim();if(!n)return; s.name=n;s.avatar=f.get('avatar');save();go('journal');} else if(e.target.id==='type')grade(step().answer.some(a=>norm(sub(a))===norm(f.get('answer')))); });
root.addEventListener('click',async e=>{ const el=e.target.closest('button[data-act]');if(!el||el.disabled)return; const {act,value:v}=el.dataset;
 switch(act){
 case 'lang':stop();s.lang=s.lang==='ru'?'en':'ru';save();break;
 case 'nav':return go(v);
 case 'mission':if(s.run?.id!==v)s.run={id:v,index:0,done:false};save();go('lesson');modelVoice();return;
 case 'answer':return grade(Number(v)===step().correct);
 case 'next':return next();
 case 'skip':if(audioError&&step()?.kind==='listen'){s.run.done=true;return next();}break;
 case 'tile':cue('tap');tiles.push(Number(v)); failed=false;break;
 case 'clear':tiles=[];failed=false;break;
 case 'check':return grade(tiles.map(i=>step().tokens[i]).join(' ')===step().tokens.join(' '));
 case 'entry':stop();detail=v;break;
 case 'filter':dictionaryFilter=v;break;
 case 'favorite':s.favourites ||= [];s.favourites=s.favourites.includes(v)?s.favourites.filter(id=>id!==v):[...s.favourites,v];save();break;
 case 'backdict':return go('dictionary');
 case 'listen':{const x=page==='lesson'?step():byId(detail);const recorded=rec==='ready'; stop();audioError=!say(sub(x.de),x.voice||0);if(recorded)rec='ready';break;}
 case 'rec':{const n=++context;if(rec==='on'){const ok=await stopRec();if(n!==context)return;rec=ok?'ready':'denied';}else{stopAudio();rec='pending';render();let ok=false;try{ok=await startRec();}catch{}if(n!==context)return;rec=ok?'on':'denied';}break;}
 case 'play':playRec();break;
 case 'daily':{const seen=s.seen.filter(id=>byId(id));const due=seen.filter(id=>(s.reviews[id]?.due||0)<=Date.now());daily={ids:(due.length?due:seen).slice(0,5),i:0,reveal:false};return go('daily');}
 case 'reveal':daily.reveal=true;break;
 case 'rate':review(s,daily.ids[daily.i],v==='1');daily.reveal=false;if(++daily.i===daily.ids.length){prize=finishDaily(s,day())?'daily':'replay';save();return go('result');}save();break;
 case 'inspect':{const d=document.createElement('dialog');d.className='viewer';d.innerHTML='<img alt="" src="'+portrait(v,s.avatar)+'"><h2>'+esc(label(v))+'</h2><button class="primary">'+t('Закрыть','Close')+'</button>';document.body.append(d);d.showModal();d.onclick=()=>d.close();d.onclose=()=>d.remove();return;}
 case 'member':if(s.party.includes(v)){if(s.party.length>1)s.party=s.party.filter(id=>id!==v);}else s.party.push(v);save();break;
 case 'exp':spendExp(s,v);save();break;
 case 'pull':prize=pull(s)||'';save();if(prize){render();root.querySelector('[data-act=inspect][data-value='+prize+']')?.click();return;}break;
 }render();
});
window.addEventListener('pagehide',stop);
render();
