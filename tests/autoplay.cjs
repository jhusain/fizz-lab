const assert=require('node:assert/strict')
const fs=require('node:fs')
const {deal,transfer,undoMove,solved,addTube,searchPuzzle,campaign}=new Function(
 fs.readFileSync('puzzle.js','utf8')+fs.readFileSync('solver.js','utf8')+
 ';return {deal,transfer,undoMove,solved,addTube,searchPuzzle,campaign}')()
function plan(game){
 const gen=searchPuzzle(game.board,true)
 for(let i=0;i<20000;i++){
  const result=gen.next()
  if(result.done)return result.value
 }
 throw Error('Search too slow on level '+game.level)
}
for(let level=1;level<=120;level++){
 const game=deal(level),before=structuredClone(game)
 const path=plan(game)
 assert.equal(path.length,campaign[level-1][2])
 for(const [i,j] of path)assert(transfer(game,i,j))
 assert(solved(game))
 while(game.history.length)undoMove(game)
 assert.deepEqual(game,before)
 const mid=Math.floor(path.length/2)
 for(const [i,j] of path.slice(0,mid))transfer(game,i,j)
 assert.equal(plan(game).length,path.length-mid)
 addTube(game)
 const withExtra=plan(game)
 assert(withExtra.length<=path.length-mid)
 for(const [i,j] of withExtra)assert(transfer(game,i,j))
 assert(solved(game))
}
const trap=deal(1)
for(const [a,b] of [[1,8],[6,1],[7,6],[7,1],[7,8],[1,7],[2,1]])transfer(trap,a-1,b-1)
assert.equal(plan(trap),-1)
console.log('120 optimal routes, mid-level routes, extra tubes, undo and dead end passed')
