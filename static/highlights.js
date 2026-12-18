// Return one-based half-move indices, independent of board orientation.
export function playerSide(header,username){
  const name=String(username||'').trim().toLowerCase();
  if(!name)return null;
  const matches=['White','Black'].filter(side=>header[side]?.trim().toLowerCase()===name);
  return matches.length===1?matches[0][0].toLowerCase():null;
}

export function keyMoments(moves,side){
  if(!moves.length)return [];
  const ranked=moves.map((m,i)=>{
    const own=m.color===side;
    const exceptional=m.label==='Brilliant'||m.label==='Great';
    const loss=Number(m.loss)||0;
    const score=m.san.endsWith('#')?200:exceptional?85+(own?18:0):
      loss>=5?Math.min(loss,75)+(own?20:0):0;
    return {ply:i+1,score};
  }).filter(m=>m.score>0).sort((a,b)=>b.score-a.score||a.ply-b.ply);
  const cap=Math.min(9,Math.max(2,Math.ceil(moves.length/8)));
  const picks=ranked.slice(0,cap).map(m=>m.ply);
  if(!picks.length){
    // Quiet games: the player's largest loss and the final position.
    const candidates=moves.map((m,i)=>({...m,ply:i+1})).filter(m=>!side||m.color===side);
    const hardest=candidates.sort((a,b)=>b.loss-a.loss)[0];
    if(hardest?.loss>0)picks.push(hardest.ply);
    if(!picks.includes(moves.length))picks.push(moves.length);
  }
  return picks.sort((a,b)=>a-b);
}
