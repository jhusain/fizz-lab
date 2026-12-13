// A thin trickle breaks into uneven droplets. Only the brief contact
// of each drop produces splash noise, leaving quiet gaps between them.
function waterSamples(rate,depth,flow=.4){
 const duration=flow+.2, data=new Float32Array(Math.round(rate*duration))
 const rand=Math.random, pitch=.92+.04*depth
 function drop(time,freq,amount){
  const start=Math.floor(time*rate),end=Math.min(data.length,start+Math.ceil(.067*rate))
  const decay=.005+rand()*.005, ratio=1.48+rand()*.72
  const filter=1-Math.exp(-2*Math.PI*3200/rate)
  let phase=0,contact=0
  for(let i=start;i<end;i++){
   const t=(i-start)/rate
   contact+=filter*(rand()*2-1-contact)
   phase+=2*Math.PI*freq*(1+.19*(1-Math.exp(-t/.007)))/rate
   const ring=Math.sin(phase)+.38*Math.sin(phase*ratio)*Math.exp(-t/.004)
   const splash=contact*1.35*Math.exp(-t/.003)
   data[i]+=amount*(1-Math.exp(-t/.0008))*(ring*Math.exp(-t/decay)+splash)
  }
 }
 for(let j=0;j<Math.round((duration-.073)/.031);j++){
  const t=.008+(j+rand()*.68)*.031
  const f=(475+rand()**2*1050)*pitch,volume=.55+rand()*.45
  drop(t,f,volume)
  for(let k=0;k<3;k++)drop(t+rand()*.013,900+rand()*2100,volume*(.12+rand()*.24))
 }
 // A rounded swell with zero slope at both ends and a longer release.
 const crest=duration*.41
 let peak=.001
 for(let i=0;i<data.length;i++){
  const t=duration*(i/(data.length-1))
  const u=t<crest?t/crest:(duration-t)/(duration-crest)
  data[i]*=u*u*(3-2*u)
  peak=Math.max(peak,Math.abs(data[i]))
 }
 for(let i=0;i<data.length;i++)data[i]*=.22/peak
 return data
}
let currentPour
function pourSound(depth,flow){
 if(!enabled||!ac)return
 const data=waterSamples(ac.sampleRate,depth,flow)
 const buf=ac.createBuffer(1,data.length,ac.sampleRate)
 buf.copyToChannel(data,0)
 const source=ac.createBufferSource()
 source.buffer=buf;source.connect(ac.destination)
 source.onended=()=>{source.disconnect();if(currentPour===source)currentPour=null}
 currentPour=source
 source.start(ac.currentTime+.31)
}
