import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {forecast,timeline} from '../static/forecast.js';

test('one largest drop per game, oldest first',()=>{
  assert.deepEqual(timeline([{game_num:1,theme:'a',drop:.3},{game_num:2,theme:'b',drop:.5},{game_num:1,theme:'c',drop:.4}]),['b','c']);
});
test('no prediction on tiny samples, and no target leakage',()=>{
  assert.equal(forecast(['a','a']),null);
  const r=forecast(['a','a','a','a','a','b']);
  assert.equal(r.tested,1);
  assert.equal(r.hits,0);
  assert.equal(r.baseline,0);
  assert.equal(r.useModel,false);
});
test('learns a repeating transition',()=>{
  const r=forecast(Array.from({length:25},(_,i)=>i%2?'a':'b'));
  assert.ok(r.useModel);assert.equal(r.pick,'a');
});
test('replicates all archived player scores',()=>{
  for(const line of readFileSync('docs/forecast-results.jsonl','utf8').trim().split('\n')){
    const {themes,result}=JSON.parse(line);
    assert.deepEqual(forecast(themes),result);
  }
});
