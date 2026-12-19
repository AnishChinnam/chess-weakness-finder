// node scripts/evaluate-forecast.mjs /path/to/Kasparov.pgn ...
import {spawn} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import {createInterface} from 'node:readline';
import {analyze} from '../static/app.js';
import {timeline,forecast} from '../static/forecast.js';

function engine(){
  const sf=spawn('stockfish',[],{stdio:['pipe','pipe','inherit']});
  const lines=createInterface({input:sf.stdout})[Symbol.asyncIterator]();
  const send=s=>sf.stdin.write(s+'\n');
  async function until(prefix) {
    let cp;
    for(;;){
      const {value,done}=await lines.next();
      if(done)throw Error('Engine closed');
      const m=value.match(/score (cp|mate) (-?\d+)/);
      if(m)cp=m[1]==='cp'?Number(m[2]):Math.sign(Number(m[2]))*10000;
      if(value.startsWith(prefix))return {value,cp};
    }
  }
  return {
    async init(){send('uci');await until('uciok');send('isready');await until('readyok')},
    newGame(){send('ucinewgame')},
    async analyse(fen){
      send('position fen '+fen);send('go nodes 1000');
      const {cp,value}=await until('bestmove ');
      return {whiteCp:cp*(fen.split(' ')[1]==='w'?1:-1),bestUci:value.split(' ')[1]};
    },
    quit(){send('quit')}
  };
}
for (const path of process.argv.slice(2)){
  const name=basename(path,'.pgn');
  const days=new Map();
  for(const game of readFileSync(path,'latin1').replaceAll('\r','').split(/(?=^\[Event ")/m)){
    const date=game.match(/\[Date "(\d{4}\.\d{2}\.\d{2})"/)?.[1];
    if(!date || days.has(date) || game.includes('[FEN '))continue;
    const normalized=game.replace(/\[(White|Black) "([^"]+)"\]/g,(_,side,player)=>
      '['+side+' "'+(player.split(',')[0].trim()===name?name:player)+'"]');
    if(normalized.includes(' "'+name+'"]'))days.set(date,normalized);
  }
  const selected=[...days].sort(([a],[b])=>a.localeCompare(b)).slice(0,100).reverse();
  const themes=[];
  const report=await analyze({username:name,site:'lichess',timeControl:'both',numGames:100},
    {onProgress(){},cancelled(){return false}},
    {engineFactory:engine,fetchGames:async()=>selected.map(x=>x[1]),onLabels:labels=>themes.push(...labels)});
  console.log(JSON.stringify({name,from:selected.at(-1)[0],to:selected[0][0],games:report.games_analyzed,themes,result:forecast(themes)}));
}
