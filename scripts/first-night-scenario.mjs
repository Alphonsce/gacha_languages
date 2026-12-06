import { lessons } from '../web/course.mjs';
export async function run({evaluate:ev,assert,sleep}){
 const click=(act,value)=>ev(`document.querySelector(${JSON.stringify('[data-act="'+act+'"]'+(value==null?'':'[data-value="'+value+'"]'))}).click()`);
 const state=()=>ev("JSON.parse(localStorage.getItem('nachtwache.v1'))");
 await ev("document.querySelector('[name=name]').value='Alex';document.querySelector('#welcome').requestSubmit()");
 for(const [li,l] of lessons.entries()){
  await click('mission',l.id);
  for(const [i,x] of l.steps.entries()){
    if(li===0&&i===1){const before=(await state()).run;await click('lang');assert.equal((await state()).lang,'en');assert.deepEqual((await state()).run,before);await click('lang');}
    if(x.kind==='listen'||x.kind==='choice'){
      if(x.kind==='listen')await click('listen');
      if(!li && x.kind==='choice'){await click('answer',1-x.correct);assert.ok(await ev("document.querySelector('.feedback').textContent.length>0"));}
      await click('answer',x.correct);
    }else if(x.kind==='type'){
      await ev(`document.querySelector('[name=answer]').value=${JSON.stringify(x.answer[0].replace('{name}','Alex'))};document.querySelector('#type').requestSubmit()`);
    }else if(x.kind==='tiles'){
      for(let j=0;j<x.tokens.length;j++)await click('tile',j);await click('check');
    }
    await click('next');
  }
  assert.ok((await state()).completed.includes(l.id)); 
  if(li===1){await click('nav','party');await click('pull');assert.equal((await state()).tickets,0);await ev("document.querySelector('dialog').close()");await click('exp','welder');await click('member','welder');}
  await click('nav','journal');
 }
 await click('nav','dictionary');await click('daily');
 while(await ev("!!document.querySelector('[data-act=reveal]')")){await click('reveal');await click('rate',1);}
 assert.ok((await state()).daily);
 await ev('location.reload()');await sleep(250);assert.equal((await state()).completed.length,3);
 await click('mission','m1');assert.equal(await ev("document.querySelector('.battle').getBoundingClientRect().width <= innerWidth"),true);
}
