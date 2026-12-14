const assert=require('node:assert/strict')
const fs=require('node:fs')
const {deal,solved,waterSamples}=new Function(fs.readFileSync('puzzle.js','utf8')+fs.readFileSync('water.js','utf8')+';return {deal,solved,waterSamples}')()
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
console.log('invalid wins and 15 pour buffers passed')
const logic=new Function(fs.readFileSync('puzzle.js','utf8')+';return {transfer,undoMove,rewind}')()
assert.throws(()=>deal(121))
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

const {moveCount}=new Function(fs.readFileSync('puzzle.js','utf8')+';return {moveCount}')()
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

 assert.equal(moveCount(saved),2)
 for(const expected of [used,added,poured,initial]){
  logic.undoMove(saved)
  assert.deepEqual(saved,expected)
 }
 logic.undoMove(saved)
 assert.deepEqual(saved,initial)
}
console.log('Interleaved additions, pours, reload and move count passed')
const mixed=deal(1)
const initialBoard=structuredClone(mixed)
for(let i=0;i<5;i++){
 addTube(mixed)
 assert(logic.transfer(mixed,i,mixed.board.length-1))
}
logic.rewind(mixed)
assert.equal(moveCount(mixed),0)
assert.equal(mixed.history.length,1)
logic.undoMove(mixed)
assert.deepEqual(mixed,initialBoard)
console.log('Five-pour rewind across tube additions passed')

const html=fs.readFileSync('index.html','utf8')
const sw=fs.readFileSync('sw.js','utf8')
const gameJS=fs.readFileSync('game.js','utf8')
const scripts=Array.from(html.matchAll(/<script src="([^"]+)"/g),m=>m[1])
assert.deepEqual(scripts.map(path=>path.split('?')[0]),['solver.js','puzzle.js','water.js','game.js'])
for(const path of scripts)assert(sw.includes("'"+path+"'"))
for(const [,id] of gameJS.matchAll(/\$\('#([\w-]+)'\)/g))assert(html.includes('id="'+id+'"'),id)
console.log('Page controls, script order and offline cache passed')

// Level 1 becomes unwinnable after seven pours but still allows two more.
const trapped=deal(1)
const legal=new Function(fs.readFileSync('puzzle.js','utf8')+'\n'+
 gameJS.slice(gameJS.indexOf('function hasLegalPour'),gameJS.indexOf('function check()'))+
 'return hasLegalPour')()
for(const [a,b] of [[1,8],[6,1],[7,6],[7,1],[7,8],[1,7],[2,1],[3,2],[4,3]]){
 assert(legal(trapped))
 logic.transfer(trapped,a-1,b-1)
}
assert(!legal(trapped))
logic.rewind(trapped)
assert(legal(trapped))
console.log('Legal pours remain available until the board is blocked')
