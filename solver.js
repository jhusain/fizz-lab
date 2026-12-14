// Each color occurs exactly five times. Valid hidden prefixes end at a
// color change, so the top run and every legal pour depend only on colors.
// Use one character per layer. Permuting tube positions changes no moves.
function* searchPuzzle(board, shortest=false){
 const initial=board.map(a=>String.fromCharCode(...a.map(x=>65+x)))
 const seen=new Set()
 const pending=[{tubes:initial,depth:0}]
 let head=0
 while(pending.length>head){
  const {tubes,depth}=shortest?pending[head++]:pending.pop()
  const key=tubes.slice().sort().join('/')
  if(seen.has(key))continue
  seen.add(key)
  if(seen.size%256===0)yield
  let done=true
  const empty=tubes.indexOf(''),moves=[]
  for(let i=0;i<tubes.length;i++){
   const a=tubes[i]
   if(!a)continue
   const color=a.at(-1)
   let run=1
   while(a.at(-run-1)===color)run++
   const uniform=run===a.length
   if(uniform&&run===5)continue
   done=false
   // All empty destinations are equivalent. Moving a uniform tube to
   // an empty one only swaps their positions.
   if(!uniform&&empty>=0)moves.push([i,empty,run,0])
   for(let j=0;j<tubes.length;j++){
    const b=tubes[j]
    if(i===j||b.length===5||b.at(-1)!==color)continue
    const count=Math.min(run,5-b.length)
    moves.push([i,j,count,(count===run?2:0)+(b===color.repeat(b.length)?2:0)])
   }
  }
  if(done)return depth
  if(!shortest)moves.sort((a,b)=>a[3]-b[3])
  for(const [i,j,count] of moves){
   const next=tubes.slice()
   next[j]+=tubes[i].slice(-count)
   next[i]=tubes[i].slice(0,-count)
   pending.push({tubes:next,depth:depth+1})
  }
 }
 return -1
}
