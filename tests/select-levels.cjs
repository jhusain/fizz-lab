// Audit campaign difficulty independently of the in-game dead-end search.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {campaign,deal,transfer,undoMove,solved,rewind,addTube,maskLimit,searchPuzzle}=
 new Function(fs.readFileSync('puzzle.js','utf8')+fs.readFileSync('solver.js','utf8')+
 ';return {campaign,deal,transfer,undoMove,solved,rewind,addTube,maskLimit,searchPuzzle}')()

function checkMasks(state){
 state.board.forEach((tube,i)=>assert(state.masks[i]>=0&&state.masks[i]<=maskLimit(tube)))
}
function reach(board){
 const search=searchPuzzle(board)
 let r
 do{r=search.next()}while(!r.done)
 return r.value
}
// Breadth-first search using actual game actions, including hidden layers.
// Keep tube indices in each path, deduplicate equivalent permutations.
function shortest(start){
 const queue=[start],seen=new Set()
 for(let head=0;head<queue.length;head++){
  const state=queue[head],{board,masks,history}=state
  if(solved(state))return history
  const key=board.map((a,i)=>masks[i]+':'+a.join('.')).sort().join('/')
  if(seen.has(key))continue
  seen.add(key)
  for(let i=0;i<board.length;i++)for(let j=0;j<board.length;j++){
   if(!transfer(state,i,j))continue
   checkMasks(state)
   queue.push({board:board.map(a=>a.slice()),masks:masks.slice(),history:history.slice()})
   undoMove(state)
  }
 }
 return null
}
let previous=[0,0,0,0,0,0],score=0,dead=0,total=0
assert.equal(campaign.length,120)
for(let level=1;level<=120;level++){
 const game=deal(level),before=structuredClone(game)
 const {board,masks}=game,n=board.length-1
 assert.equal(board.at(-1).length,0)
 assert(board.slice(0,n).every(a=>a.length===5&&new Set(a).size>=2))
 for(let i=0;i<n;i++)assert.equal(board.flat().filter(c=>c===i).length,5)
 checkMasks(game)
 const path=shortest(game)
 assert(path,'Unsolvable level '+level)
 assert.equal(path.length,campaign[level-1][2])
 let cuts=0,depth=0,spread=0
 for(const a of board){
  spread+=new Set(a).size
  for(let i=1;i<a.length;i++)if(a[i]!==a[i-1]){cuts++;depth+=a.length-i}
 }
 const hidden=masks.reduce((x,y)=>x+y,0)
 const missing=n-new Set(board.flatMap((a,i)=>a.slice(masks[i]))).size
 const metrics=[n,path.length,cuts,spread,hidden,missing]
 const rating=path.length*6+cuts*3+spread*2+depth+hidden*5+missing*4
 assert(metrics.every((x,i)=>x>=previous[i])&&rating>score,'Difficulty regression '+level)
 previous=metrics;score=rating
 if(level===1||level%10===0)console.log(level,metrics.join(' '))
 for(const [i,j] of path){
  assert(reach(board)>=0)
  assert(transfer(game,i,j))
  checkMasks(game)
  total++
 }
 assert(solved(game))
 while(game.history.length)undoMove(game)
 assert.deepEqual(game,before)
 // Classify every opening and cross-check dead ends using real game moves.
 for(let i=0;i<n;i++){
  const state=structuredClone(game)
  transfer(state,i,n)
  if(reach(state.board)!==-1)continue
  assert.equal(shortest(state),null)
  rewind(state)
  assert.deepEqual(state,before)
  dead++
 }
 addTube(game)
 for(const [i,j] of path)assert(transfer(game,i===n?n+1:i,j===n?n+1:j))
 assert(solved(game))
}
console.log('Verified all optimal solutions,',total,'pours and',dead,'losing openings')
// Take a losing turn after several valid pours, even though further
// color matches are available. Both recovery options must work here.
function recoveryTest(){
 for(let level=1;level<=120;level++){
  const game=deal(level),past=[]
  for(const [a,b] of shortest(game)){
   const n=game.board.length
   if(past.length>=5){
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
     const trial=structuredClone(game)
     if(!transfer(trial,i,j)||reach(trial.board)!==-1)continue
     const {board}=trial
     if(!board.some((x,k)=>x.length&&board.some((y,l)=>k!==l&&y.length<5&&x.at(-1)===y.at(-1))))continue
     const extra=structuredClone(trial)
     addTube(extra)
     if(reach(extra.board)<0)continue
     console.log('Recoverable dead end',level,trial.history.map(([a,b])=>[a+1,b+1]))
     rewind(trial)
     assert.deepEqual(trial,past.at(-4))
     return
    }
   }
   past.push(structuredClone(game))
   transfer(game,a,b)
  }
 }
 assert.fail('Missing late dead end')
}
recoveryTest()
