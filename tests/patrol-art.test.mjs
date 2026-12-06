import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {sprite,enemyArt} from '../web/art.mjs';

test('both avatars, four allies and three encounter silhouettes have packaged WebP artwork',()=>{
  const units=['teacher','welder','radio','courier'].map(id=>sprite(id));
  units.push(sprite('hero','m'),sprite('hero','f'));
  units.push(...[['m1',1],['m2',1],['m3',2]].map(([m,w])=>enemyArt(m,w).url));
  assert.equal(new Set(units).size,9);
  for(const name of units){const bytes=readFileSync(new URL('../web/'+name,import.meta.url));assert.equal(bytes.toString('ascii',8,12),'WEBP');}
});
