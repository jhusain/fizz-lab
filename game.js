const $=q=>document.querySelector(q),cv=$('canvas'),c=cv.getContext('2d'),dlg=$('dialog')
const colors=['#d60979','#00c6ba','#ffc107','#8a36ef','#00ab55','#f7630c','#125bed','#ea1636','#9ac900','#00a6f5','#c764ff']
const names=['magenta','turquoise','gold','violet','emerald','orange','sapphire','ruby','peridot','sky blue','orchid']
const {sin,cos,PI,random,min,max}=Math,clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
let game,enabled=true,ac,selected=-1,anim,particles=[],notice,won=false
try{game=JSON.parse(localStorage.fizzLabGame);enabled=localStorage.fizzLabSound!=='off'}catch{}
if(game?.version!==7)game=deal(min(lastLevel,max(1,game?.level||1)))

function save(){try{localStorage.fizzLabGame=JSON.stringify(game);localStorage.fizzLabSound=enabled?'on':'off'}catch{}}
function audio(){if(enabled){ac??=new AudioContext();ac.resume()}}
function ping(f,d=.15,delay=0,end=f){
 if(!enabled||!ac)return
 let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay
 o.connect(g).connect(ac.destination);o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,t+d)
 g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.09,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+d);o.start(t);o.stop(t+d)
}

let buttons
function setupBoard(){
 $('#targets').replaceChildren()
 buttons=game.board.map((_,i)=>{let b=document.createElement('button');$('#targets').append(b);b.onclick=()=>pick(i);return b})
 resize()
}
function update(message){
 queueDraw()
 clearTimeout(notice)
 $('#level').textContent=game.level+' / '+lastLevel;$('#moves').textContent=moveCount(game)
 $("#undos").textContent=game.undos??0
 $('#msg').textContent=message||(selected<0?'Tap a tube to pick it up':'Pick a match or an empty tube')
 if(message)notice=setTimeout(()=>update(),1400)
 buttons.forEach((b,i)=>{b.setAttribute('aria-label','Tube '+(i+1)+', '+(game.board[i].map((k,j)=>j<game.masks[i]?"hidden":names[k]).reverse().join(', ')||'empty'));b.setAttribute('aria-pressed',selected===i)})
 $('#sound').setAttribute('aria-pressed',enabled);$('#waves').setAttribute('d',enabled?'M16 8q4 4 0 8M19 4q8 8 0 16':'M16 9l6 6m0-6-6 6')
 save()
}
const play=$('#play'),bar=$('#debugBar'),toast=$('#toast')
let assistant=null,logoTap=null,toastTimer
function debugMode(on){
 bar.hidden=!on
 clearTimeout(toastTimer)
 toast.hidden=!on
 if(on)toastTimer=setTimeout(()=>toast.hidden=true,1600)
}
debugMode(new URLSearchParams(location.search).get('debug')==='true')
$('.logo').onclick=e=>{
 if(logoTap!==null&&(e.timeStamp-logoTap<=400||e.detail===2)){
  logoTap=null
  debugMode(bar.hidden)
 }else logoTap=e.timeStamp
}
function stopAssistant(){
 assistant=null
 play.textContent='Finish Level'
}
$('#next').onclick=()=>requestPlay(false)
play.onclick=()=>{
 if(!assistant)return requestPlay(true)
 stopAssistant()
 update()
 if(!anim)check()
}
document.addEventListener('click',event=>{
 if(assistant&&event.target!==play&&!$('#sound').contains(event.target)){
  stopAssistant()
  update()
 }
},true)
function requestPlay(continuous){
 if(anim||won||dlg.open||stuck.open)return
 selected=-1
 const task=assistant={continuous,route:[]}
 audio()
 play.textContent='Stop'
 update('Finding the shortest solution…')
 const search=searchPuzzle(game.board,true)
 function step(){
  if(task!==assistant)return
  const result=search.next()
  if(!result.done){setTimeout(step,0);return}
  if(result.value===-1||!result.value.length){
   stopAssistant()
   check()
   return
  }
  task.route=result.value
  playNext(task)
 }
 step()
}
function playNext(task){
 if(task!==assistant)return
 const [from,to]=task.route.shift()
 const count=pourCount(game,from,to)
 if(!count){stopAssistant();check();return}
 beginPour(from,to,count)
}
function pick(i){
 if(anim||won||stuck.open)return
 audio()
 if(selected===i){selected=-1;update();return}
 if(selected<0){if(!game.board[i].length)return update('Pick a tube with liquid');selected=i;update();return}
 if(game.board[i].length===capacity){ping(210);return update('That tube is full!')}
 const count=pourCount(game,selected,i)
 if(!count)return update('Match the top color or use an empty tube')
 beginPour(selected,i,count)
}
function beginPour(from,i,count){
 selected=-1
 document.body.classList.add("pour")
 const duration=.4+.14*(count-1)
 anim={from,to:i,count,duration,start:performance.now(),color:game.board[from].at(-1)}
 pourSound(game.board[i].length,duration)
 update(assistant?.continuous?'Autoplay · Tap Stop to pause':'Pouring…')
}
function finish(){
 document.body.classList.remove("pour")
 let {from,to,color}=anim;anim=null
 transfer(game,from,to)
 const task=assistant
 const more=task?.continuous&&task.route.length>0&&!solved(game)
 if(task&&!more)stopAssistant()
 update(more?'Autoplay · Tap Stop to pause':undefined)
 if(completeTube(game.board[to],game.masks[to]))burst(to,!solved(game))
 if(more)setTimeout(()=>playNext(task),130)
 else check()
}
function startLevel(level){
 stopAssistant()
 game=deal(level)
 selected=-1;won=false;particles=[]
 setupBoard()
 update(level===3?'Uncover ? layers by pouring.':undefined)
}
$('#choose').onclick=()=>{
 if(anim||won||dlg.open||stuck.open)return
  const answer=window.prompt('Go to which level? (1–'+lastLevel+')',String(game.level))
  if(answer===null)return
  const level=Number(answer)
  if(!/^\d+$/.test(answer.trim())||level<1||level>lastLevel){
   update('Enter a whole number from 1 to '+lastLevel)
   return
  }
  if(level!==game.level)startLevel(level)
}
const stuck=$('#stuck')
function hasLegalPour(state){
 return state.board.some((_,from)=>state.board.some((_,to)=>pourCount(state,from,to)>0))
}
function check(){
 if(!solved(game)){
  if(stuck.open||hasLegalPour(game))return
  const count=min(5,moveCount(game))
  $('#back').textContent='Go back '+count+(count===1?' move':' moves')
  $('#dismiss').hidden=bar.hidden
  selected=-1
  update()
  stuck.showModal()
  resize();queueDraw()
  return
 }
 won=true
 update('Level complete!')
 ;[523,659,784,1047].forEach((f,i)=>ping(f,.45,i*.13))
 const last=game.level===lastLevel
 setTimeout(()=>modal(last?'All 120 levels complete!':'Level '+game.level+' complete!',
  'You sorted '+game.board.filter(a=>a.length).length+' colors in '+moveCount(game)+' moves with '+(game.undos??0)+(game.undos===1?' undo.':' undos.'),
  last?'Play again from level 1':'Next level',()=>{
   startLevel(last?1:game.level+1)
  }),950)
}
function celebrate(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const layer=$('#confetti'),ctx=layer.getContext('2d')
 const w=layer.width=innerWidth,h=layer.height=innerHeight
 const rect=dlg.getBoundingClientRect()
 const origin=rect.top+$('#celebration').offsetHeight*.8
 const palette=['#ffe236','#ff398a','#25efd1','#a474ff','#ff8239','#52bfff']
 const pieces=Array.from({length:135},(_,i)=>({
  vx:(random()-.5)*min(w,980)*1.25,vy:h*(1.55+random()*1.08),
  delay:random()*.17,phase:random()*PI*2,color:palette[i%6],ribbon:i%7===0
 }))
 const start=performance.now()+140
 function frame(now){
  if(!dlg.open||!won)return
  ctx.clearRect(0,0,w,h)
  const time=(now-start)/1000
  if(time>3)return
  for(const p of pieces){
   const t=time-p.delay
   if(t<0)continue
   const x=w/2+p.vx*(1-Math.exp(-t*1.6))*.68+12*sin(t*6+p.phase)
   const y=origin-t*p.vy+h*t*t*1.25
   if(y>h+110)continue
   ctx.save()
   ctx.translate(x,y)
   const angle=p.phase+t*9
   if(p.ribbon){
    ctx.strokeStyle=p.color
    ctx.lineWidth=4
    ctx.rotate(.4*sin(angle*.5))
    ctx.beginPath()
    for(let j=0;j<=70;j+=2)ctx.lineTo(7*sin(angle+j*.19),j-35)
    ctx.stroke()
   }else{
    ctx.fillStyle=p.color
    ctx.rotate(angle)
    ctx.scale(1,cos(angle*1.4))
    ctx.fillRect(-3,-6,6,12)
   }
   ctx.restore()
  }
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
function modal(title,msg,label,fn){
 dlg.querySelector('h2').textContent=title;dlg.querySelector('p').textContent=msg;let b=dlg.querySelector('.action');b.textContent=label;b.onclick=()=>{dlg.close();fn?.()};dlg.querySelector('.close').hidden=won;dlg.classList.toggle('victory',won)
 dlg.showModal();b.focus()
 if(won)celebrate()
}
dlg.oncancel=e=>{if(won)e.preventDefault()};$('.close').onclick=()=>dlg.close()
$('#help').onclick=()=>{if(!anim&&!won)modal('How to play','Tap a tube, then another to pour as many matching top layers as will fit. Pour into an empty tube or onto the same color. Tap the selected tube to put it down. Complete each tube with five visible layers of one color. Pour off visible layers to reveal the ? underneath. Undo reverses the last pour or tube addition.','Got it')}
$('#sound').onclick=()=>{enabled=!enabled;if(!enabled)currentPour?.stop();audio();ping(650);update()}
function undoPress(state,reverse){
 reverse(state)
 state.undos=(state.undos??0)+1
}
$('#back').onclick=()=>{
 stuck.close()
 undoPress(game,rewind)
 particles=[];selected=-1
 setupBoard()
 update()
 check()
}
$('#extra').onclick=()=>{stuck.close();giveTube()}
$('#dismiss').onclick=()=>{if(!bar.hidden)stuck.close()}
stuck.oncancel=e=>{if(bar.hidden)e.preventDefault()}
stuck.onclose=()=>{resize();queueDraw()}
let swipe
stuck.onpointerdown=e=>{
 if(!bar.hidden&&e.isPrimary&&e.button===0){
  swipe=e.clientY
  e.target.setPointerCapture(e.pointerId)
 }
}
stuck.onpointercancel=()=>swipe=undefined
stuck.onpointerup=e=>{
 if(bar.hidden||!e.isPrimary)return
 if(e.clientY-swipe>36){
  // Suppress a synthetic click on a recovery button after a swipe.
  const cancel=event=>event.stopImmediatePropagation()
  stuck.addEventListener('click',cancel,true)
  setTimeout(()=>stuck.removeEventListener('click',cancel,true),300)
  stuck.close()
 }
 swipe=undefined
}
$('#add').onclick=giveTube
function giveTube(){
 if(anim||won)return
 addTube(game)
 setupBoard()
 update('Empty tube added')
 check()
}
$('#undo').onclick=()=>{
 if(anim||won)return
 selected=-1
 if(!game.history.length)return update('Nothing to undo')
 undoPress(game,undoMove)
 particles=[]
 if(buttons.length!==game.board.length)setupBoard()
 ping(450,.18,0,240)
 update()
 check()
}
$('#restart').onclick=()=>{if(anim||won)return;if(!game.history.length&&!game.undos){selected=-1;return update('Already at the start!')}modal('Restart level?','Reset the puzzle and remove any added tubes?','Restart',()=>startLevel(game.level))}
let W,H,S,pos
function resize(){
 W=cv.clientWidth;H=cv.clientHeight;let d=min(2,devicePixelRatio);cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0)
 let short=H<=550&&W>H,small=!short&&(W<=760||W<=H),rows=small?Math.max(2,Math.ceil(buttons.length/6)):Math.ceil(buttons.length/Math.max(13,Math.floor(W/70)))
 const cols=Math.ceil(buttons.length/rows)
 let pitch=H*(small?.56:short?.46:.47)/rows
 let center=H*(small?.5:short?.433:.485)
 if(stuck.open){
  const top=center-pitch*rows/2
  const bottom=min(center+pitch*rows/2,innerHeight-stuck.offsetHeight-6)
  pitch=(bottom-top)/rows
  center=(top+bottom)/2
 }
 S=min(W/(cols*150),Math.min(pitch*.79,H*(small?.22:short?.39:.362))/300,1.42)
 let step=min(W*.91/cols,S*153)
 pos=buttons.map((b,i)=>{let x=W/2+(i%cols-(min(cols,buttons.length-Math.floor(i/cols)*cols)-1)/2)*step,y=center+(Math.floor(i/cols)-(rows-1)/2)*pitch-150*S
 Object.assign(b.style,{left:x-step*.48+'px',width:step*.96+'px',top:y-16*S+'px',height:335*S+'px'});return{x,y}})
}
function oval(x,y,w,h,fill,line,l=1){c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);if(fill){c.fillStyle=fill;c.fill()}if(line){c.lineWidth=l;c.strokeStyle=line;c.stroke()}}
function star(x,y,r,fill,n=4){c.beginPath();for(let j=0;j<n*2;j++){let a=j*PI/n,s=j%2?r*.35:r;c.lineTo(x+sin(a)*s,y-cos(a)*s)}c.closePath();c.fillStyle=fill;c.fill()}
function burst(i,music=true){
 if(music)[740,988,1318].forEach((f,j)=>ping(f,.38,.09*j))
 for(let j=0;j<65;j++){let a=random()*2.6-1.3,s=125+random()*350;particles.push({i,t:performance.now(),vx:s*sin(a),vy:-s*cos(a),r:3+random()*10,color:['#fff','#ffed47','#ff82df','#52fbff','#fffaaa'][j%5]})}
}
// Integrate the projected depth of the rounded vessel across its width.
const depths=Array.from({length:48},(_,i)=>243+Math.sqrt(46**2-((i-23.5)*92/48)**2))
function volume(a,h){
 let sum=0
 for(let i=0;i<48;i++)sum+=max(0,depths[i]-max(6,(h-(i-23.5)*92/48*sin(a))/cos(a)))
 return sum/48/54
}
function solve(test,hi){let lo=0;for(let i=0;i<14;i++){let mid=(lo+hi)/2;if(test(mid))lo=mid;else hi=mid}return lo}
function tilt(v){return solve(a=>volume(a,46*sin(a)+6*cos(a))>v,PI/2)}
function shell(r,y){c.beginPath();c.moveTo(-r,y);c.lineTo(-r,243);c.arc(0,243,r,PI,0,true);c.lineTo(r,y)}
function tube(i,x,y,a,delta,t,splash=0){
 c.save();c.translate(x,y);c.scale(S,S);c.rotate(a)
 const edge=i===selected?'#48e4dc':'#f3f3f6'
 shell(52,0);c.fillStyle='#000';c.fill()
 c.lineWidth=5;c.lineCap='round';c.strokeStyle=edge;c.stroke()
 for(const side of [-1,1]){
  c.beginPath();c.moveTo(side*52,0);c.lineTo(side*61,0);c.stroke()
 }
 c.save();shell(46,6);c.clip();c.rotate(-a)
 const layers=game.board[i],amount=layers.length+delta
 const size=Math.ceil(amount)
 const visibleTop=delta<0?layers.length-anim.count:layers.length
 for(let j=size-1;j>=0;j--){
  const v=min(j+1,amount)
  if(v<=0)continue
  const h=a?solve(h=>volume(a,h)>v,320):279-54*v
  const top=h+(j===size-1?3*splash*sin(t*37):0)
  const hidden=j<game.masks[i]&&j<visibleTop
  c.fillStyle=hidden?'#32323e':colors[layers[j]??anim.color];c.fillRect(-350,top,700,400)
  if(hidden&&!a){
   c.fillStyle='#eeeef5';c.font='bold 34px sans-serif';c.textAlign='center'
   c.fillText('?',0,top+38)
  }
 }
 c.restore();c.restore()
}
let pending=false
function queueDraw(){if(!pending){pending=true;requestAnimationFrame(draw)}}
function draw(now){
 pending=false
 let t=now/1000;c.clearRect(0,0,W,H)
 pos.forEach(({x,y},i)=>{
 if(anim&&(i===anim.from||i===anim.to))return
 if(i===selected)y-=S*24
 tube(i,x,y,0,0,t)
 })
 if(anim){
 let {from,to,color,start,count,duration}=anim,p=(now-start)/1000,A=pos[from],B=pos[to],dir=B.x>W/2?1:-1
 let stop=.31+duration
 let f=count*ease((p-.31)/duration),g=count*ease((p-.39)/duration),m=ease(p/.31)-ease((p-stop)/.31)
 let a=dir*tilt(game.board[from].length-f)*m
 let lx=B.x-dir*15*S,ly=B.y-48*S
 let x=A.x*(1-m)+m*(lx-dir*49*S*cos(a)),y=(A.y-24*S)*(1-m)+m*(ly-dir*49*S*sin(a))
 tube(to,B.x,B.y,0,g,t,p>.38?1-ease((p-stop)/.3):0)
 if(p>.31&&p<stop+.08){
 c.save();c.translate(lx,ly);c.scale(S,S);c.scale(dir,1)
 let bottom=48+279-(game.board[to].length+g)*54,top=clamp((p-stop)/.08)**2,end=clamp((p-.31)/.08)**2
 function stream(w,col,dx){
 c.beginPath();for(let j=0;j<=32;j++){let v=top+(end-top)*j/32;c.lineTo(dx+15*Math.sqrt(v)+sin(v*9-t*26)*v*1.4,bottom*v)}
 c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.stroke()}
 stream(13,colors[color],0)
 if(end===1)for(let j=0;j<8;j++){let q=(p*6+j*.37)%1;oval(15+(j%2?1:-1)*q*26,bottom-80*q*(1-q),3*(1-q),5*(1-q),colors[color])}
 c.restore()}
 tube(from,x,y,a,-f,t)
 if(p>=stop+.31)finish()
 }
 particles=particles.filter(b=>now-b.t<1250)
 for(let b of particles){let u=(now-b.t)/1000,{x,y}=pos[b.i];c.save();c.translate(x+b.vx*u*S,y+(b.vy*u+360*u*u)*S);c.rotate(u*6);c.globalAlpha=clamp(1.7-u*1.4);star(0,0,b.r*S,b.color,5);c.restore()}
 if(anim||particles.length)queueDraw()
}
onresize=()=>{resize();queueDraw()};setupBoard();update();check();queueDraw()
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn)
