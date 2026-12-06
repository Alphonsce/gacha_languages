import test from 'node:test';
import assert from 'node:assert/strict';
import {say,startRec,stopRec,playRec,stopAudio,cue} from '../web/audio.mjs';

test('unavailable or denied microphone is not fatal',async()=>{
  assert.equal(await startRec(),false); assert.equal(await stopRec(),false);
  assert.equal(playRec(),false); assert.doesNotThrow(stopAudio); assert.doesNotThrow(()=>cue('tap'));
});
test('native synthesis receives the requested German phrase and voice',()=>{
  let spoken; globalThis.Nacht={stop(){},speak(...args){spoken=args;}};
  try {assert.equal(say('Wie heißt du?',1),true);assert.deepEqual(spoken,['Wie heißt du?',1]);}
  finally {delete globalThis.Nacht;}
});
