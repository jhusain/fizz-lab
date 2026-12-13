// Reproduce the campaign seeds, keeping optimal moves nondecreasing.
const fs=require('node:fs')
const {generate,difficulty,expected}=new Function(fs.readFileSync('puzzle.js','utf8')+';return {generate,difficulty,expected:seeds}')()
let seeds=[],prev=0,prevCuts=0
for(let level=1;level<=120;level++){
 const n=7+Math.floor((level-1)/24)
 const hidden=Math.max(0,Math.floor((level-5)*12/115))
 const cuts=8+Math.floor((level-1)*14/119)
 let best=null,low=999
 for(let k=0;k<(level>=110?150000:20000);k++){
  const seed=(Math.imul(level*200000+k,2654435761)>>>0)
  const g=generate(n,seed,hidden)
  if(!g)continue
  const d=difficulty(g)
  if(d.score>prev&&d.cuts<=22&&d.cuts>=Math.max(cuts,prevCuts)&&d.score<low){
   best=[seed,d];low=d.score
   if(low===prev+1)break
  }
 }
 if(!best)throw Error("No board for level "+level)
 seeds.push(best[0]);prev=low;prevCuts=best[1].cuts
}
require('node:assert/strict').deepEqual(seeds,expected)
