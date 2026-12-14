// Tube permutations are equivalent. Hidden prefixes stop at color changes,
// so the actual colors determine exactly how far each pour goes.
function* searchPuzzle(board, shortest=false){
 const initial=board.map(a=>String.fromCharCode(...a.map(x=>65+x)))
 const colors=new Set(initial.join('')).size
 const missing=tubes=>colors-new Set(tubes.filter(Boolean).map(t=>t[0])).size
 // A full run poured onto its own color merges two runs.
 // Every solution needs exactly (runs - colors) such merges. Minimize
 // empty-tube pours and partial transfers by increasing their budget.
 // Each color absent from the bottoms needs at least one such pour.
 for(let budget=shortest?missing(initial):Infinity;;budget++){
  const seen=new Map()
  const pending=[{tubes:initial,left:budget,depth:0}]
  let deferred=false,work=0
  while(pending.length){
   if(++work%256===0)yield
   const node=pending.pop()
   const {tubes,left,depth}=node
   const key=tubes.slice().sort().join('/')
   if(seen.get(key)>=left)continue
   if(shortest&&left<missing(tubes)){deferred=true;continue}
   seen.set(key,left)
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
    // Empty tubes are interchangeable. Moving a uniform tube to one
    // only swaps their positions and cannot improve a shortest path.
    if(!uniform&&empty>=0){
     if(left)moves.push([i,empty,run,0,1])
     else deferred=true
    }
    for(let j=0;j<tubes.length;j++){
     const b=tubes[j]
     if(i===j||b.length===5||b.at(-1)!==color)continue
     const count=Math.min(run,5-b.length)
     const cost=count<run?1:0
     if(cost>left){deferred=true;continue}
     moves.push([i,j,count,b===color.repeat(b.length)?2:1,cost])
    }
   }
   if(done){
    if(!shortest)return depth
    const path=[]
    for(let p=node;p.parent;p=p.parent)path.push(p.move)
    return path.reverse()
   }
   moves.sort((a,b)=>a[3]-b[3])
   for(const [i,j,count,,cost] of moves){
    const next=tubes.slice()
    next[j]+=tubes[i].slice(-count)
    next[i]=tubes[i].slice(0,-count)
    pending.push({tubes:next,depth:depth+1,left:left-cost,
      parent:shortest?node:null,move:[i,j]})
   }
  }
  if(!deferred)return -1
 }
}
