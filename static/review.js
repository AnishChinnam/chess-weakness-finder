import {mountTraining} from './training.js';
import {drawCurve,feedbackIn} from './coach-motion.js';
import {playerSide,keyMoments} from './highlights.js?v=15';
import { Chess } from './vendor/chess.js';
import { Engine } from './engine.js?v=20261022-overlay1';
import { fetchChesscom, fetchLichess } from './app.js?v=14';
import { reviewGame, parseGame, STARTER_PGN, chances, evaluationText, feedback, principalLine, moveFromUci } from './review-core.js?v=20261022-overlay1';
import {point,BOARD_THEMES,LABELS,DEFAULT_APPEARANCE,loadAppearance,saveAppearance,reviewBoard} from './appearance.js?v=15';

const $=id=>document.getElementById(id);
const esc=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let report=null, cursor=0, whiteBottom=true, controller=null, fetching=null, imported=[], variation=null, variationMoves=[], selected=null, variationEngine=null, variationController=null, variationRequest=0;
let beforeMode=false,appearance,side=null,moments=[];
function nextStop(){
  return $('tour-mode').value==='all' ? (cursor<report.moves.length?cursor+1:null) : moments.find(p=>p>cursor);
}
function updateTour(){
  const all=$('tour-mode').value==='all', index=moments.indexOf(cursor);
  $('moment-track').hidden=all;
  $('tour-count').textContent=all?cursor+' / '+report.moves.length:
    index<0?moments.length+' moments':(index+1)+' of '+moments.length;
  $('moment-track').querySelectorAll('button').forEach(b=>b.setAttribute('aria-current',Number(b.value)===cursor?'step':'false'));
  $('continue').textContent=!nextStop()?'Back to summary':all?'Next move':'Next key moment';
}
function buildTour(){
  moments=keyMoments(report.moves,side);
  $('tour-mode').value='highlights';
  $('start-review').textContent='Review '+moments.length+(moments.length===1?' key moment':' key moments');
  $('moment-track').replaceChildren(...moments.map((ply,i)=>{
    const move=report.moves[ply-1],b=document.createElement('button');
    b.type='button';b.value=ply;b.textContent=i+1;
    b.title=(move.color==='w'?'White':'Black')+' · '+move.san+' · '+move.label;
    b.setAttribute('aria-label','Moment '+(i+1)+', '+b.title);
    b.onclick=()=>{showPosition(ply);frameReview()};
    return b;
  }));
}
$('tour-mode').onchange=updateTour;

try{appearance=loadAppearance(window.localStorage);}catch{appearance={...DEFAULT_APPEARANCE};}
try{
 if(JSON.parse(localStorage.getItem("chess-recall-v1"))?.deck?.length){
   $('saved-practice').hidden=false;
   mountTraining($('saved-practice'),[],null,appearance)
 }
}catch{}
function selectTab(name){for(const key of ['overview','review','analysis']){$('pane-'+key).hidden=key!==name;$('tab-'+key).setAttribute('aria-selected',String(key===name));}}
const error=message=>{$('review-error').textContent=message;$('review-error').hidden=!message;};
function stopVariation(){variationRequest++;variationController?.abort();variationController=null;variationEngine?.quit();variationEngine=null;$('evaluate-variation').disabled=false;}
function busy(value){document.querySelectorAll('.setup button,.setup input,.setup textarea,.setup select').forEach(el=>el.disabled=value);}
function resetVariation(){stopVariation();variation=null;variationMoves=[];selected=null;$('variation-status').textContent='';}
function shownBoard(){return variation||new Chess(report.positions[beforeMode&&cursor>0?cursor-1:cursor].fen);}
function drawBoard(position=report.positions[cursor]){
  const board=shownBoard(), arrows=[],move=variation?null:report.moves[cursor-1];
  if(move)arrows.push({from:move.from,to:move.to,color:LABELS[move.label]?.color||'#7f9c59'});
  const best=beforeMode&&move?move.bestUci:!move?position.bestUci:null;
  if(!variation&&best)arrows.push({from:best.slice(0,2),to:best.slice(2,4),color:'#84b84d'});
  const legalSquares=selected?board.moves({verbose:true}).filter(m=>m.from===selected).map(m=>m.to):[];
  $('review-board').innerHTML=reviewBoard(board.fen(),{appearance,whiteBottom,move,selected,legal:legalSquares,arrows,before:beforeMode});
  document.querySelector('.eval-bar').style.alignItems=whiteBottom?'end':'start';
  const top=whiteBottom?'b':'w',bottom=whiteBottom?'w':'b';
  for(const [place,color] of [['top',top],['bottom',bottom]]){
    const strip=$(place+'-player').closest('.player-strip'),avatar=strip.querySelector('.avatar');
    avatar.textContent=color==='w'?'♙':'♟';
    avatar.classList.toggle('light-avatar',color==='w');
    $(place+'-player').textContent=report.summary[color].name+(side===color?' (you)':'');
    $(place+'-rating').textContent=report.header[color==='w'?'WhiteElo':'BlackElo']||'';
    $(place+'-result').textContent=report.header.Result||'';
  }
  $('board-legend').innerHTML=move?`<span class="legend-dot" style="background:${LABELS[move.label]?.color}"></span><strong>${esc(move.label)}</strong><span>${esc(move.san)}${beforeMode?' · before move':''}</span>`:'<span>Initial position · choose a move or Start review</span>';
  const legal=board.game_over()?[]:board.moves({verbose:true});
  $('legal-move').innerHTML=legal.length?legal.map(m=>`<option value="${esc(m.san)}">${esc(m.san)}</option>`).join(''):'<option>No legal moves</option>';
  $('play-variation').disabled=!legal.length;$('evaluate-variation').disabled=board.game_over();
  $('variation-line').textContent=variationMoves.length?'Your variation: '+variationMoves.join(' '):'';
}
function setEval(position){
  const black=side==='b';
  const score=black?{...position,whiteCp:-position.whiteCp,whiteMate:position.whiteMate==null?null:-position.whiteMate}:position;
  $('position-eval').textContent=evaluationText(score);
  $('position-eval').title='Evaluation for '+(black?'Black':'White');
  $('eval-white').style.height=chances(position.whiteCp)+'%';
}
let graphed;
function graph(){
  const box=$('eval-graph'),n=report.positions.length-1;
  const x=i=>7+446*i/n;
  const y=i=>7+96*(1-chances(report.positions[i].whiteCp)/100);
  if(graphed!==report){
    graphed=report;
    const points=report.positions.map((_,i)=>x(i)+','+y(i)).join(' ');
    box.innerHTML=`<svg viewBox="0 0 460 110" role="img" aria-label="White evaluation by position. Use the move slider for keyboard navigation.">
      <defs><linearGradient id="advantage-ink" x2="0" y2="1"><stop stop-color="var(--accent)" stop-opacity=".34"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".02"/></linearGradient></defs>
      <rect width="460" height="110" fill="var(--sheet)" rx="5"/>
      <polygon class="advantage" points="7,110 ${points} 453,110" fill="url(#advantage-ink)"/>
      <line x1="0" y1="55" x2="460" y2="55" stroke="var(--rule)" stroke-dasharray="3 4"/>
      <polyline points="${points}" fill="none" stroke-linejoin="round" stroke="var(--accent)" stroke-width="2.5"/>
      <line class="playhead" y1="0" y2="110" stroke="var(--ink)"/>
      <circle class="position-dot" r="5" fill="var(--accent)" stroke="var(--sheet)" stroke-width="2"/>
      <line class="probe" y1="0" y2="110" stroke="var(--dim)" stroke-dasharray="3 3" opacity="0"/>
    </svg><span class="move-tip" hidden></span>`;
    const index=e=>{
      const r=box.querySelector('svg').getBoundingClientRect();
      return Math.round(n*Math.min(1,Math.max(0,((e.clientX-r.left)*460/r.width-7)/446)));
    };
    const tip=box.querySelector('.move-tip'),probe=box.querySelector('.probe');
    box.onpointermove=e=>{
      const i=index(e),m=report.moves[i-1];
      tip.textContent=(m?m.number+(m.color==='w'?'. ':'… ')+m.san:'Start')+' · '+evaluationText(report.positions[i]);
      tip.style.left=Math.min(75,Math.max(25,x(i)*100/460))+'%';tip.hidden=false;
      probe.setAttribute('x1',x(i));probe.setAttribute('x2',x(i));probe.setAttribute('opacity','1');
    };
    box.onpointerleave=()=>{tip.hidden=true;probe.setAttribute('opacity','0')};
    box.onclick=e=>showPosition(index(e));
    drawCurve(box.querySelector('svg'));
  }
  const line=box.querySelector('.playhead'),dot=box.querySelector('.position-dot');
  line.setAttribute('x1',x(cursor));line.setAttribute('x2',x(cursor));
  dot.setAttribute('cx',x(cursor));dot.setAttribute('cy',y(cursor));
}
let feedbackSlide;
function animatePosition(from,to){
  if(from===to||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const board=$('review-board'),back=from>to,move=report.moves[back?to:to-1];
  if(!move)return;
  const jump=Math.abs(to-from)>1;
  const easing='cubic-bezier(.23,1,.32,1)',duration=jump?300:200;
  function glide(start,end){
    if(back)[start,end]=[end,start];
    const piece=board.querySelector('[data-piece-at="'+end+'"]');
    if(!piece)return;
    const a=point(start,whiteBottom),b=point(end,whiteBottom);
    const pieces=board.querySelectorAll('[data-piece-at]');
    pieces[pieces.length-1].after(piece);
    piece.animate([{transform:'translate('+(a.x-b.x)+'px,'+(a.y-b.y)+'px)'},{transform:'translate(0,0)'}],{duration,easing});
  }
  glide(move.from,move.to);
  if(move.piece==='k'&&Math.abs(move.from.charCodeAt(0)-move.to.charCodeAt(0))===2){
    const kingSide=move.to[0]==='g',rank=move.from[1];
    glide((kingSide?'h':'a')+rank,(kingSide?'f':'d')+rank);
  }
  const badge=board.querySelector('[data-move-badge]');
  badge?.animate([{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'scale(1)'}],{duration:180,delay:duration-55,fill:'backwards',easing});
  if(jump)board.animate([{opacity:.68},{opacity:1}],{duration:160,easing});
  const feedback = $('move-feedback');
  const dir = (back ? -1 : 1) * (getComputedStyle(feedback).direction === 'rtl' ? -1 : 1);
  const start = feedbackSlide?.playState === 'running' ? getComputedStyle(feedback).translate : dir*12+'px';
  feedbackSlide?.cancel();
  feedbackSlide = feedback.animate([{translate:start}, {translate:'0px'}], {duration:180,easing});
  feedbackIn([$('move-class')]);
}
function showPosition(index){
  const previous=cursor,skipMotion=beforeMode||!!variation;

  resetVariation();beforeMode=false;$('before-move').checked=false;cursor=Math.max(0,Math.min(report.moves.length,index));const position=report.positions[cursor], move=report.moves[cursor-1];
  drawBoard();setEval(position);
  if(!skipMotion)animatePosition(previous,cursor);
  $('position-label').textContent=`Position ${cursor} / ${report.moves.length} · ${new Chess(position.fen).turn()==='w'?'White':'Black'} to move`;
  $('move-heading').textContent=move?`${move.number}${move.color==='w'?'.':'…'} ${move.san}`:'Initial position';
  $('move-class').textContent=move?.label||'Start';$('move-class').className='pill label-'+(move?.label||'good').toLowerCase();

  const linePosition=report.positions[move?cursor-1:cursor];
  const line=principalLine(linePosition.fen,linePosition.pv);
  $('line-context').textContent=move?'ENGINE ALTERNATIVE BEFORE THIS MOVE':'ENGINE CONTINUATION';
  $('show-best').textContent=move?'Compare engine line':'Play engine line';
  $('best-line').textContent=line.length?line.join(' '):position.terminal||'No continuation available from this search.';
  $('show-best').disabled=!line.length;$('move-slider').value=cursor;
  $('first-move').disabled=$('prev-move').disabled=cursor===0;
  $('last-move').disabled=$('next-move').disabled=cursor===report.moves.length;
  document.querySelectorAll('[data-ply]').forEach(b=>{const active=Number(b.dataset.ply)===cursor;b.classList.toggle('active',active);b.setAttribute('aria-current',active?'step':'false');});
  updateCoach(move);
  graph();
}
function render(){
  $('game-title').textContent=`${report.summary.w.name} vs ${report.summary.b.name}`;
  $('game-details').textContent=[report.header.Event,report.header.Date,report.header.Result,report.mode==='deeper'?'Deeper search':'Quick search',`${report.moves.length} half-moves`].filter(Boolean).join(' · ');
  $('player-summary').innerHTML=['w','b'].map(c=>{const s=report.summary[c];return `<article class="player-card"><h3>${c==='w'?'♔ White':'♚ Black'} · ${esc(s.name)}</h3><strong>${s.accuracy===null?'—':s.accuracy.toFixed(1)}</strong> <small>accuracy estimate / 100</small></article>`;}).join('');
  $('classification-summary').innerHTML=Object.entries(LABELS).map(([name,meta])=>`<div class="classification-row"><strong>${report.summary.w.counts[name]||0}</strong><span><i style="background:${meta.color}">${meta.symbol}</i>${name}</span><strong>${report.summary.b.counts[name]||0}</strong></div>`).join('');
  // A FEN can begin with Black to move; keep the first cell blank in that case.
  $('move-list').innerHTML=(report.moves[0].color==='b'?'<span></span>':'')+report.moves.map((m,i)=>`<button type="button" data-ply="${i+1}" aria-label="Move ${m.number} ${m.color==='w'?'White':'Black'} ${esc(m.san)}, ${m.label}"><span>${m.number}${m.color==='w'?'.':'…'} ${esc(m.san)}</span><small class="label-${m.label.toLowerCase()}">${m.label}</small></button>`).join('');
  $('move-slider').max=report.moves.length;$('review-output').hidden=false;document.body.classList.add('reviewing');selectTab('overview');showPosition(0);
  mountTraining($('training'),report.moves,side,appearance);
  $('review-output').focus({preventScroll:true});
  $('review-output').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
}
async function start(pgn,playedAs=null){
  if(controller||fetching)return;
  error('');resetVariation();
  try{parseGame(pgn);}catch(e){error(e.message);return;}
  const run=new AbortController();controller=run;busy(true);$('review-progress').hidden=false;$('review-output').hidden=true;document.body.classList.remove('reviewing');$('review-bar').value=0;$('review-progress-text').textContent='Starting Stockfish…';
  try{
    const next=await reviewGame(pgn,{signal:run.signal,mode:$('search-mode').value,onProgress:(fraction,text)=>{if(controller!==run)return;$('review-bar').value=Math.round(fraction*100);$('review-progress-text').textContent=text+' · '+Math.round(fraction*100)+'%';}});
    if(controller!==run)return;report=next;cursor=0;side=playedAs;whiteBottom=side!=='b';buildTour();render();
  }catch(e){if(e.name!=='AbortError')error(e.message||'Review failed. Please retry.');}
  finally{if(controller===run){controller=null;busy(false);$('review-progress').hidden=true;}}
}
$('pgn-form').onsubmit=e=>{e.preventDefault();start($('pgn').value,$('player-side').value||null);};
$('load-example').onclick=()=>{$('pgn').value=STARTER_PGN;$('pgn').focus();};
$('pgn-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;error('');if(f.size>100000){error('Choose a PGN under 100 KB.');return;}$('pgn').value=await f.text();$('import-status').textContent=`Loaded ${f.name}. Choose Review this game to begin.`;};
$('recent-form').onsubmit=async e=>{
  e.preventDefault();if(fetching||controller)return;const user=$('review-user').value.trim();if(!user)return;
  error('');const run=new AbortController();fetching=run;busy(true);$('game-picker').hidden=true;$('import-status').textContent='Finding recent games…';
  try{
    const fetcher=$('review-site').value==='chesscom'?fetchChesscom:fetchLichess;
    const pgns=await fetcher(user,10,$('review-tc').value,run.signal);
    imported=pgns.map(pgn=>{try{const game=parseGame(pgn);return {...game,side:playerSide(game.header,user)};}catch{return null;}}).filter(Boolean);
    if(!imported.length)throw new Error('No supported games found. Try pasting a PGN.');
    $('game-choice').innerHTML=imported.map((g,i)=>`<option value="${i}">${esc([g.header.Date,g.header.White+' vs '+g.header.Black,g.header.Result,g.side?(g.side==='b'?'You played Black':'You played White'):''].filter(Boolean).join(' · '))}</option>`).join('');
    $('game-picker').hidden=false;$('import-status').textContent=`Found ${imported.length} games. Choose one to review.`;
  }catch(e){error(e.message||'Could not load games. Paste a PGN instead.');$('import-status').textContent='';}
  finally{fetching=null;busy(false);}
};
$('review-selected').onclick=()=>{const game=imported[Number($('game-choice').value)];if(game)start(game.pgn,game.side);};
$('review-cancel').onclick=()=>{controller?.abort();$('review-progress-text').textContent='Cancelling…';};
$('new-review').onclick=()=>{resetVariation();document.body.classList.remove('reviewing');$('review-output').hidden=true;document.querySelector('.modes button[aria-pressed=true]').focus({preventScroll:true});document.querySelector('.import-panel').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
$('first-move').onclick=()=>showPosition(0);$('prev-move').onclick=()=>showPosition(cursor-1);$('next-move').onclick=()=>{selectTab('review');showPosition(cursor+1)};$('last-move').onclick=()=>showPosition(report.moves.length);
$('flip-board').onclick=()=>{whiteBottom=!whiteBottom;drawBoard();};
$('move-slider').oninput=e=>showPosition(Number(e.target.value));
$('move-list').onclick=e=>{const button=e.target.closest('[data-ply]');if(button){selectTab('review');showPosition(Number(button.dataset.ply));}};
$('next-mistake').onclick=()=>{const candidates=report.moves.map((m,i)=>m.loss>=5&&(!side||m.color===side)?i+1:null).filter(Boolean);const next=candidates.find(i=>i>cursor)??candidates[0];if(next!==undefined)showPosition(next);else $('move-feedback').textContent='No inaccuracies, mistakes or blunders found for the selected side.';};
document.addEventListener('keydown',e=>{if(!report||$('review-output').hidden||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();showPosition(cursor+(e.key==='ArrowRight'?1:-1));}});
function playMove(san){
  stopVariation();if(!variation)variation=new Chess(shownBoard().fen());selectTab('analysis');
  const move=variation.move(san);if(!move)return;variationMoves.push(move.san);selected=null;drawBoard();$('position-eval').textContent='Variation · not evaluated';$('position-label').textContent=variation.turn()==='w'?'White to move':'Black to move';$('variation-status').textContent='Choose Analyze this position for a fresh engine score.';
}
$('play-variation').onclick=()=>playMove($('legal-move').value);
$('review-board').onclick=e=>{const square=e.target.getAttribute('data-square');if(!square||!report)return;const board=shownBoard();if(selected){const matching=board.moves({verbose:true}).filter(m=>m.from===selected&&m.to===square);if(matching.length===1){playMove(matching[0].san);return;}if(matching.length>1){$('variation-status').textContent='Choose a promotion in the legal move selector, then Play move.';$('legal-move').value=matching.find(m=>m.promotion==='q').san;return;}}selected=board.get(square)?.color===board.turn()?square:null;drawBoard();};
$('reset-variation').onclick=()=>showPosition(cursor);
$('show-best').onclick=()=>{
  resetVariation();const p=report.positions[cursor>0?cursor-1:cursor];variation=new Chess(p.fen);
  for(const text of (p.pv||[]).slice(0,6)){const move=moveFromUci(variation,text);if(!move)break;variationMoves.push(move.san);}
  drawBoard();$('position-eval').textContent='Engine line · not evaluated';$('position-label').textContent=variation.turn()==='w'?'White to move':'Black to move';$('variation-status').textContent='Showing up to six half-moves of the engine alternative from before the selected move (or the initial position). Return to game to resume replay.';
};
$('evaluate-variation').onclick=async()=>{
  if(!report||variationEngine)return;const board=shownBoard();if(board.game_over())return;
  const id=++variationRequest, run=new AbortController(), engine=new Engine(run.signal);variationController=run;variationEngine=engine;$('evaluate-variation').disabled=true;$('variation-status').textContent='Evaluating this position…';
  try{await engine.init();const result=await engine.analyse(board.fen(),1000,{nodes:200000,details:true});if(id!==variationRequest)return;setEval(result);$('variation-status').textContent=`Depth ${result.depth} · Best line: ${principalLine(board.fen(),result.pv).join(' ')||'unavailable'}`;}
  catch(e){if(e.name!=='AbortError'&&id===variationRequest)$('variation-status').textContent=e.message;}
  finally{engine.quit();if(id===variationRequest){variationEngine=null;variationController=null;$('evaluate-variation').disabled=false;}}
};
$('download-review').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='chess-game-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};

$('before-move').onchange=e=>{resetVariation();beforeMode=e.target.checked;drawBoard();const p=report.positions[beforeMode&&cursor>0?cursor-1:cursor];setEval(p);$('position-label').textContent=(beforeMode?'Before':'After')+' move '+cursor;};
for(const button of document.querySelectorAll('[data-tab]'))button.onclick=()=>selectTab(button.dataset.tab);
function frameReview(){
  const board=document.querySelector('.board-column');
  const bounds=board.getBoundingClientRect();
  if(bounds.top<0||bounds.bottom>innerHeight)
    board.scrollIntoView({block:'start',behavior:'instant'});
}
$('start-review').onclick=()=>{
  selectTab('review');
  $('tour-mode').value='highlights';
  showPosition(moments[0]);
  $('continue').focus({preventScroll:true});
  frameReview();
};
function applyAppearance(persist=false){
  document.body.dataset.surface=appearance.surface;
  const example=new Chess();
  for(const san of ['f3','e5','g4','Qh4#'])example.move(san);
  $('sample-board').innerHTML=reviewBoard(example.fen(),{appearance,move:{from:'d8',to:'h4',san:'Qh4#'}});
  $('board-theme').value=appearance.board;$('piece-theme').value=appearance.pieces;$('surface-theme').value=appearance.surface;
  for(const [key,id] of [['badges','show-badges'],['arrows','show-arrows'],['coordinates','show-coordinates'],['highlights','show-highlights']])$(id).checked=appearance[key];
  const demo=new Chess();demo.move('e4');
  $('appearance-preview').innerHTML=reviewBoard(demo.fen(),{appearance,move:{from:'e2',to:'e4',san:'e4',label:'Brilliant'},arrows:[{from:'e2',to:'e4',color:LABELS.Brilliant.color}]});
  if(report&&!$('review-output').hidden)drawBoard();
  if(persist){let saved=false;try{saved=saveAppearance(window.localStorage,appearance);}catch{}$('appearance-status').textContent=saved?'Appearance saved on this device.':'Applied for this visit. Browser storage is unavailable.';}
}
$('appearance-open').onclick=()=>$('appearance-dialog').showModal();$('appearance-close').onclick=()=>$('appearance-dialog').close();
for(const [id,key] of [['board-theme','board'],['piece-theme','pieces'],['surface-theme','surface']])$(id).onchange=e=>{appearance[key]=e.target.value;applyAppearance(true);};
for(const [id,key] of [['show-badges','badges'],['show-arrows','arrows'],['show-coordinates','coordinates'],['show-highlights','highlights']])$(id).onchange=e=>{appearance[key]=e.target.checked;applyAppearance(true);};
$('appearance-reset').onclick=()=>{appearance={...DEFAULT_APPEARANCE};applyAppearance(true);};
applyAppearance();

// Coach styles interpret the same local engine result.
const coaches={
 rook:{name:'Pip',style:'Guided',intro:'I’ll explain each move and show you what to compare.',art:'<path fill="#faac53" d="M10 62V38A22 22 0 0154 38V62Z"/><path fill="#213e60" d="M29 15V6h6v9"/><circle cx="32" cy="7" r="5" fill="#f59546"/><rect x="6" y="14" width="52" height="38" rx="15" fill="#ffda8a"/><rect x="12" y="21" width="40" height="24" rx="10" fill="#172f46"/><path d="M23 29v5m18-5v5" stroke="#d6ffff" stroke-width="5" stroke-linecap="round"/><path d="M28 37q4 4 8 0" stroke="#d6ffff" fill="none" stroke-width="2"/>'},
 owl:{name:'Iris',style:'Calculation',intro:'I’ll give you a short line to calculate before you play it out.',art:'<path fill="#38527c" d="M7 7l16 8h18l16-8-3 38q-22 32-44 0Z"/><path fill="#92b7dd" d="M18 64q14-30 28 0"/><circle cx="21" cy="31" r="13" fill="#f7e3be"/><circle cx="43" cy="31" r="13" fill="#f7e3be"/><path d="M27 39h10l-5 9Z" fill="#ffae38"/><path d="M22 29v4m20-4v4" stroke="#182435" stroke-width="7" stroke-linecap="round"/>'},
 fox:{name:'Kit',style:'Quick tips',intro:'I’ll keep it short. One move, one suggestion.',art:'<path fill="#df6a3b" d="M8 5l16 13h16L56 5l-1 24 7 9-30 22L2 38l7-9Z"/><path fill="#fff2d4" d="M2 38l18-2 12 11 12-11 18 2-30 22Z"/><path d="M26 46h12l-6 7Z" fill="#2b2b39"/><path d="M19 30l4 2m22-2-4 2" stroke="#292839" stroke-width="4" stroke-linecap="round"/>'}
};
function updateCoach(move){
 const key=$('coach').value, c=coaches[key];
 const art='<svg viewBox="0 0 64 64" width="64" height="64">'+c.art+'</svg>';
 $('review-face').innerHTML=art;
 document.querySelectorAll('[data-coach]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.coach===key)));
 $('coach-name').textContent=c.name+' · '+c.style;
 $('coach-intro').textContent=c.intro;
 $('coach-note').textContent=move?move.san+' · '+move.label:c.intro;
 let message=feedback(move);
 if(move){
   const best=move.bestSan, hasBest=best && best!=='—';
   const line=move.line?.slice(0,4).join(' ');
   if(key==='owl' && line)message='From the position before '+move.san+', calculate '+line+'. '+(best===move.san?'You found the first move.':'Compare the two positions after the first move.');
   if(key==='fox' && hasBest)message=move.san===best?move.san+' matches the engine.':move.san+' was played. Try '+best+' instead.';
   if(move.san.endsWith('#'))message=move.san+' is checkmate. '+(key==='rook'?'The king has no legal escape. Replay the previous move to look for a defense.':'Go back one move to check the alternatives.');
 }
 if(move&&side)message=(side===move.color?'Your move. ':'Opponent’s move. ')+message;
 $('move-feedback').textContent=message;
 const list=$('move-list'),active=list.querySelector('[aria-current="step"]');
 if(active && !list.closest('[hidden]')){
   const pos=active.getBoundingClientRect(),box=list.getBoundingClientRect();
   if(pos.y<box.y||pos.bottom>box.bottom)list.scrollTop+=pos.y-box.y-48;
 }
 if(report)updateTour();
}
$('coach').onchange=()=>{try{localStorage.setItem('review-coach', $('coach').value)}catch{} updateCoach(report?.moves[cursor-1]);};
$('switch-coach').onclick=()=>{$('coach').selectedIndex=($('coach').selectedIndex+1)%3;$('coach').onchange()};
$('continue').onclick=()=>{
 const next=nextStop();
 if(next){showPosition(next);frameReview();}
 else{selectTab('overview');$('tab-overview').focus()}
};
$('instant').onclick=()=>start(STARTER_PGN);
try{const saved=localStorage.getItem('review-coach');if(Object.hasOwn(coaches,saved))$('coach').value=saved}catch{}
const roster=document.querySelector('.roster');
for(const [key,c] of Object.entries(coaches)){
 const b=document.createElement('button');
 b.type='button';b.dataset.coach=key;
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 64 64">'+c.art+'</svg><span>'+c.name+'<small>'+c.style+'</small></span>';
 b.onclick=()=>{$('coach').value=key;$('coach').onchange()};
 roster.append(b);
}
document.querySelectorAll('.modes button').forEach(button=>button.onclick=()=>{
 document.querySelectorAll('.modes button').forEach(b=>{
   const active=b===button;
   b.setAttribute('aria-pressed',String(active));
   $(b.getAttribute('aria-controls')).hidden=!active;
 });
 error('');$('import-status').textContent='';
});
updateCoach(null);
