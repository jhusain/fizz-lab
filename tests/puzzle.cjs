const assert=require('node:assert/strict')
const fs=require('node:fs')
const {deal,solved,waterSamples}=new Function(fs.readFileSync('puzzle.js','utf8')+fs.readFileSync('water.js','utf8')+';return {deal,solved,waterSamples}')()
for(let level=1;level<=120;level++){
 const trace=[],{board}=deal(level,trace)
 assert.equal(board.length,8+Math.floor((level-1)/24))
 assert.equal(board.at(-1).length,0)
 assert(board.slice(0,-1).every(a=>a.length===5&&new Set(a).size>=2))
 assert(!solved({board,masks:board.map(()=>0)}))
 for(const [to,from] of trace.reverse()){
  assert(board[from].length>0&&board[to].length<5)
  assert(!board[to].length||board[from].at(-1)===board[to].at(-1))
  board[to].push(board[from].pop())
 }
 assert(solved({board,masks:board.map(()=>0)}))
 board.find(a=>!a.length).push(board.find(a=>a.length).pop())
 assert(!solved({board,masks:board.map(()=>0)}))
}
assert(!solved({board:Array.from({length:8},(_,i)=>Array(i<4?4:3).fill(i)),masks:Array(8).fill(0)}))
assert(!solved({board:[...Array(7).fill(Array(5).fill(0)),[]],masks:Array(8).fill(0)}))
for(const r of [44100,48000,96000])for(let n=0;n<5;n++){
 const data=waterSamples(r,n)
 assert(data.every(x=>Number.isFinite(x)&&Math.abs(x)<.221))
 assert(data.some(x=>Math.abs(x)>.219))
 assert(data[0]===0&&data.at(-1)===0)
 const energy=(a,b)=>data.subarray(Math.round(a*r),Math.round(b*r)).reduce((sum,x)=>sum+x*x,0)
 const middle=energy(.19,.31)
 assert(energy(0,.08)<middle*.12)
 assert(energy(.52,.60)<middle*.12)
}
console.log('120 reverse solves, invalid wins and 15 pour buffers passed')
const logic=new Function(fs.readFileSync('puzzle.js','utf8')+';return {difficulty,transfer,undoMove}')()
// Each donor contributes one contiguous run to each recipient.
// Collapse repeated layer transfers between that pair into one action.
function pours(trace){
 const pairs=new Map()
 for(const move of trace.slice().reverse())pairs.set(move.join(','),move)
 return pairs.values()
}
function checkMasks({board,masks}){
 assert.equal(board.length,masks.length)
 board.forEach((a,i)=>{
  const h=masks[i]
  assert(Number.isInteger(h)&&h>=0&&h<=Math.max(0,a.length-1))
  for(let j=0;j<h;j++)assert.notEqual(a[j],a[j+1])
 })
}
let previous=0,minMoves=0,concealed=0
for(let level=1;level<=120;level++){
 const trace=[],state=deal(level,trace),before=structuredClone(state)
 const {board,masks}=state
 const {score,cuts,hidden}=logic.difficulty(state)
 assert(score>previous&&cuts+1>=minMoves&&hidden>=concealed)
 previous=score;minMoves=cuts+1;concealed=hidden
 checkMasks(state)
 for(const [to,from] of pours(trace)){
  assert.equal(logic.transfer(state,from,to),true)
  checkMasks(state)
 }
 assert(solved(state))
 // Each move merges at most one pair of runs. The first move into
 // the empty tube merges none. Reaching cuts+1 proves optimality.
 assert.equal(state.history.length,cuts+1,'level '+level)
 masks[board.findIndex(a=>a.length)]=1
 assert(!solved(state))
 masks.fill(0)
 while(state.history.length){logic.undoMove(state);checkMasks(state)}
 assert.deepEqual(state,before)
}
assert.throws(()=>deal(121))
console.log('120 increasing scores, reveals and full undo histories passed')
const completeTube=new Function(fs.readFileSync('puzzle.js','utf8')+';return completeTube')()
for(let n=0;n<=5;n++)assert.equal(completeTube(Array(n).fill(2),0),n===5)
assert(!completeTube([1,2,2,2,2],0))
const masked={board:[[2],[2,2,2,2]],masks:[0,1],history:[]}
logic.transfer(masked,0,1)
assert(!completeTube(masked.board[1],masked.masks[1]))
assert.equal(masked.masks[1],1)
logic.undoMove(masked)
assert.equal(masked.masks[1],1)
console.log('Full tube reaction and mask restoration passed')
const {addTube,canPour}=new Function(fs.readFileSync('puzzle.js','utf8')+';return {addTube,canPour}')()
const test={board:[[1,2],[1],[2,2,2,2,2],[]],masks:[0,0,0,0],history:[]}
for(const [from,to] of [[0,0],[0,1],[0,2],[3,0]]){
 const snapshot=structuredClone(test)
 assert(!canPour(test.board,from,to))
 assert(!logic.transfer(test,from,to))
 assert.deepEqual(test,snapshot)
}
for(let level=1;level<=120;level++){
 const trace=[],state=deal(level,trace)
 addTube(state);addTube(state)
 const extra=state.board.length-1
 const first=trace.at(-1)[1]
 assert(logic.transfer(state,first,extra))
 logic.undoMove(state)
 for(const [to,from] of pours(trace))assert(logic.transfer(state,from,to))
 assert(solved(state))
 const full=state.board.findIndex(a=>a.length===5)
 assert(logic.transfer(state,full,extra))
 assert(solved(state))
}
console.log('Invalid pours blocked, all 120 levels passed with added tubes and relocated colors')
for(const [source,dest,count] of [
 [[2,1,1,1],[],3],[[2,1,1,1],[1],3],[[2,1,1,1],[3,3,3,1],1],
 [[0,0,0,0,0],[],5],[[1,2,1],[1],1]
]){
 const state={board:[source,dest],masks:[0,0],history:[]}
 const original=structuredClone(state)
 assert(logic.transfer(state,0,1))
 assert.deepEqual(source,original.board[0].slice(0,-count))
 assert.deepEqual(dest,original.board[1].concat(original.board[0].slice(-count)))
 assert.equal(state.history.length,1)
 logic.undoMove(state)
 assert.deepEqual(state,original)
}
const legacy={board:[[3],[2,2]],masks:[0,0],history:[[0,1,0,0]]}
logic.undoMove(legacy)
assert.deepEqual(legacy.board,[[3,2],[2]])
console.log('Run boundaries, capped pours, hidden layers and legacy undo passed')

const run={board:[[3,2,2,2,1],[]],masks:[4,0],history:[]}
const snapshot=structuredClone(run)
assert(logic.transfer(run,0,1))
assert.deepEqual(run.masks,[1,0])
assert.deepEqual(run.board,[[3,2,2,2],[1]])
logic.undoMove(run)
assert.deepEqual(run,snapshot)
console.log('Atomic hidden run reveal, visibility checks and optimal move counts passed')

const {moveCount,restoreTubeHistory}=new Function(fs.readFileSync('puzzle.js','utf8')+';return {moveCount,restoreTubeHistory}')()
for(const level of [1,57,120]){
 const state=deal(level),initial=structuredClone(state)
 const spare=state.board.length-1
 assert(logic.transfer(state,0,spare))
 const poured=structuredClone(state)
 addTube(state)
 const added=structuredClone(state)
 assert(logic.transfer(state,1,spare+1))
 const used=structuredClone(state)
 addTube(state)
 const saved=JSON.parse(JSON.stringify(state))
 restoreTubeHistory(saved)
 assert.equal(moveCount(saved),2)
 for(const expected of [used,added,poured,initial]){
  logic.undoMove(saved)
  assert.deepEqual(saved,expected)
 }
 logic.undoMove(saved)
 assert.deepEqual(saved,initial)
 // Simulate an old save with two extra tubes and no addition records.
 state.history=state.history.filter(Array.isArray)
 restoreTubeHistory(state)
 restoreTubeHistory(state)
 while(state.history.length)logic.undoMove(state)
 assert.deepEqual(state,initial)
}
console.log('Interleaved additions, pours, reload, move count and older saves passed')
