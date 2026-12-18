import test from 'node:test';
import assert from 'node:assert/strict';
import {playerSide,keyMoments} from '../static/highlights.js';
import {LABELS} from '../static/appearance.js';

test('import resolves the queried account, independent of capitalization',()=>{
 const header={White:'Alice', Black:'Bobby'};
 assert.equal(playerSide(header,' BOBBY '),'b');
 assert.equal(playerSide(header,'alice'),'w');
 assert.equal(playerSide(header,'viewer'),null);
 assert.equal(playerSide({White:'?',Black:'?'},'?'),null);
});
test('guided review ranks major errors, winning shots and mate over routine moves',()=>{
 const moves=Array.from({length:40},(_,i)=>({san:'Nf3',loss:1,label:'Excellent',color:i%2?'b':'w'}));
 moves[7].loss=23;moves[15].label='Brilliant';moves[39].san='Qh4#';
 assert.deepEqual(keyMoments(moves,'b'),[8,16,40]);
 moves.forEach(m=>m.loss=10);
 assert.equal(keyMoments(moves,'b').length,5);
 assert.ok(keyMoments(moves,'b').every(p=>p%2===0));
});
test('quiet games offer a useful stop and never duplicate the last move',()=>{
 assert.deepEqual(keyMoments([{san:'e4',color:'w',loss:1}],'w'),[1]);
 assert.deepEqual(keyMoments([],null),[]);
});
test('Good has a visible checkmark distinct from Excellent',()=>{
 assert.equal(LABELS.Good.symbol,'✓');
 assert.notEqual(LABELS.Good.symbol,LABELS.Excellent.symbol);
});
