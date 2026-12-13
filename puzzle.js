const capacity=5,lastLevel=120
function pure(a){return a.length>0&&a.every(k=>k===a[0])}
function completeTube(a,hidden){return hidden===0&&a.length===capacity&&pure(a)}
function solved({board,masks}){
 const filled=board.filter(a=>a.length)
 return filled.length>=7&&filled.length<=11&&filled.length<board.length &&
  board.every((a,i)=>a.length?completeTube(a,masks[i]):masks[i]===0) &&
  new Set(filled.map(a=>a[0])).size===filled.length
}
// A mask counts a single prefix, bottom first. Never cross an equal pair.
function maskLimit(a){
 let h=0
 while(h+1<a.length&&a[h]!==a[h+1])h++
 return h
}
function difficulty({board,masks}){
 let cuts=0,depth=0
 for(const a of board)for(let i=1;i<a.length;i++){
  if(a[i]!==a[i-1]){cuts++;depth+=a.length-i}
 }
 const hidden=masks.reduce((sum,h)=>sum+h,0)
 return {cuts,hidden,depth,score:cuts*3+depth+hidden*4+board.length}
}
function generate(n,seed,hidden,trace){
 function int(k){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return Math.floor(k*seed/4294967296)
 }
 function shuffle(items){
  for(let i=items.length-1;i>0;i--){
   const j=int(i+1)
   ;[items[i],items[j]]=[items[j],items[i]]
  }
  return items
 }
 const ids=Array.from({length:n},(_,i)=>i)
 const board=shuffle(ids.map(i=>Array(capacity).fill(i)))
 board.push([])
 const moves=[]
 const order=shuffle(ids.slice())
 // In reverse, take from each still-uniform donor once. Each layer
 // leaves behind its own color or an empty tube, so the inverse is legal.
 // The final donor fills all five vacancies and becomes the spare.
 const holes=[n]
 const bias=int(6)
 for(const src of order){
  const count=src===order.at(-1)?capacity:
   Math.min(4,Math.max(1,1+int(3+bias)))
  for(let j=0;j<count;j++){
   const choices=holes.filter(i=>board[i].length<capacity)
   const different=choices.filter(i=>board[i].at(-1)!==board[src].at(-1))
   const pool=different.length?different:choices
   const dst=pool[int(pool.length)]
   board[dst].push(board[src].pop())
   moves.push([src,dst])
  }
  holes.push(src)
 }
 if(board.some(a=>a.length&&pure(a)))return null
 const spare=order.at(-1)
 ;[board[spare],board[n]]=[board[n],board[spare]]
 const remap=i=>i===n?spare:i===spare?n:i
 const masks=Array(n+1).fill(0)
 const available=board.map(maskLimit)
 for(let j=0;j<hidden;j++){
  const choices=ids.filter(i=>masks[i]<available[i])
  if(!choices.length)return null
  masks[choices[int(choices.length)]]++
 }
 trace?.push(...moves.map(([a,b])=>[remap(a),remap(b)]))
 return {board,history:[],masks,version:6}
}

// Preselected by tests/select-levels.cjs to avoid a search on mobile.
const seeds=[
 4126602299,774461458,33169603,3495845054,764044286,1559368093,2632024653,4201478417,
 2157905687,3014406346,3058288344,160123220,873795425,1861739231,2864211962,32745638,
 3397709986,556047520,1713499300,3349651864,303560215,3932600022,2857814167,16151701,
 1547540638,1621245774,3273881716,350991525,1368758469,3674701240,1424744874,675635207,
 4027259795,219188784,1638337693,1555874615,502670209,2117241324,1394811177,4157873283,
 3322437820,981057587,1307452875,2190633054,1398360489,893699285,4092299277,1947106538,
 1289420738,1384707323,3217047381,3925621515,1040113329,36276591,944947125,3141793486,
 1262630659,74839488,2990926190,1311094475,497240461,527782699,123210928,1861748789,
 888582943,531848264,1006170077,192316063,1005653824,753682772,3016462645,2533382890,
 3925086991,1744973043,309589791,98827184,1188390999,1536367736,3651221084,2928790937,
 3733887009,1473734501,1206893113,1818180021,3810938610,4285260423,630979296,3394041402,
 3171893488,2610729626,1775294163,1892162197,2802021896,1622472414,971073850,465223481,
 912865774,2121722141,3397277308,1356848196,2544205580,473105576,2480899433,1003966325,
 3638646436,3852801696,3631419070,568844043,451459756,207730393,3936859633,2047065240,
 3810504647,434321561,3087098092,746483147,1513938269,2959766698,2535991808,1782620277
]
function deal(level,trace){
 if(!Number.isInteger(level)||level<1||level>lastLevel)throw RangeError('Level out of range')
 const n=7+Math.floor((level-1)/24)
 const hidden=Math.max(0,Math.floor((level-5)*12/115))
 const state=generate(n,seeds[level-1],hidden,trace)
 if(!state)throw Error('Invalid level '+level)
 return {...state,level}
}
// Revealing the top of a concealed run uncovers the entire run at once.
function reveal(a,hidden){
 if(!a.length)return 0
 if(hidden<a.length)return hidden
 let first=a.length-1
 while(first>0&&a[first-1]===a[first])first--
 return first
}
function canPour(board,from,to){
 const source=board[from],dest=board[to]
 return from!==to&&source.length>0&&dest.length<capacity&&
  (dest.length===0||source.at(-1)===dest.at(-1))
}
function pourCount({board,masks},from,to){
 if(!canPour(board,from,to))return 0
 const source=board[from],limit=Math.min(source.length-masks[from],capacity-board[to].length)
 if(limit<=0)return 0
 let count=1
 while(count<limit&&source.at(-1-count)===source.at(-1))count++
 return count
}
function moveCount(state){
 return state.history.filter(action=>action!=='addTube').length
}
function restoreTubeHistory(state){
 // Earlier saves recorded pours only. Undo those before removing older extras.
 const original=8+Math.floor((state.level-1)/24)
 const recorded=state.history.length-moveCount(state)
 const missing=state.board.length-original-recorded
 if(missing>0)state.history=Array(missing).fill('addTube').concat(state.history)
}
function addTube(state){
 state.history.push('addTube')
 state.board.push([])
 state.masks.push(0)
}
function transfer(state,from,to){
 const count=pourCount(state,from,to)
 if(!count)return false
 const {board,masks,history}=state
 history.push([from,to,masks[from],masks[to],count])
 board[to].push(...board[from].splice(-count))
 masks[from]=reveal(board[from],masks[from])
 return true
}
function undoMove(state){
 const action=state.history.pop()
 if(!action)return
 if(action==='addTube'){
  state.board.pop()
  state.masks.pop()
  return
 }
 const [from,to,mask=0,destMask,count=1]=action
 state.board[from].push(...state.board[to].splice(-count))
 state.masks[from]=mask
 if(destMask!==undefined)state.masks[to]=destMask
}
