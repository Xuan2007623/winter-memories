// 冬日留影 • 3D positions and camera transforms in Three.js, depth-sorted Canvas sprites.
const $=s=>document.querySelector(s), sky=$('#sky'), world=$('#world')
const ctx=world.getContext('2d'), bg=sky.getContext('2d')
const {sin,cos,PI,pow,abs,sqrt}=Math, TAU=PI*2, V=THREE.Vector3
let seed=21943
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const bell=()=>rand()+rand()+rand()-1.5, pick=a=>a[Math.floor(rand()*a.length)]
let w,h,cx,cy,unit,dpr,angle=0,tilt=0,zoom=1,mode='tree',rotation=0,stopUntil=0
let photoImages=[],personal=false,visible=[],particles=[],frames=[],snowflakes=[],shine=[]
const progress=new V(1,0,0),dest={tree:new V(1,0,0),scatter:new V(0,1,0),heart:new V(0,0,1)}
const colors=['#fffed7','#ffcb65','#ffdf8e','#fff7bc','#ffad45']
function halo(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 for(const [p,v] of col) g.addColorStop(p,v)
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function spark(c,x,y,r){
 c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x+.05*r,y-.06*r,x+.73*r,y)
 c.quadraticCurveTo(x+.05*r,y+.06*r,x,y+r);c.quadraticCurveTo(x-.05*r,y+.06*r,x-.73*r,y)
 c.quadraticCurveTo(x-.05*r,y-.06*r,x,y-r);c.fill()
}
function sprite(size,paint){
 const c=document.createElement('canvas');c.width=c.height=size
 const p=c.getContext('2d');p.translate(size/2,size/2);p.scale(size/2,size/2);paint(p);return c
}
const lamp=sprite(96,c=>{
 halo(c,0,0,1,[[0,'#ffffff'],[.1,'#fffbb1'],[.21,'#ffc53aa1'],[.46,'#ff972538'],[1,'#ff760000']])
})
const flake=sprite(64,c=>halo(c,0,0,1,[[0,'#fff'],[.27,'#ebf5fff2'],[1,'#b8e2ff00']]))
const valley=new Image()
valley.onload=()=>{if(w)landscape()}
valley.src='valley.jpg'
function landscape(){
 const c=bg
 seed=700
 const g=c.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#020817');g.addColorStop(.74,'#15325a');g.addColorStop(1,'#060d17')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 if(valley.naturalWidth){
   const width=Math.max(w,h*1.19)
   // Keep the horizon under the trunk even on tall screens.
   c.drawImage(valley,(w-width)/2,0,width,h)
   const veil=c.createLinearGradient(0,0,0,h)
   veil.addColorStop(0,'#01091c55');veil.addColorStop(.6,'#010a1e04')
   veil.addColorStop(.77,'#060d231c');veil.addColorStop(1,'#010617cf')
   c.fillStyle=veil;c.fillRect(0,0,w,h)
 }
 halo(c,cx,cy,unit*355,[[0,'#4ba39a52'],[.54,'#56a7c227'],[1,'#31758e00']])
 shine=[]
 for(let i=0;i<Math.min(480,w*h/2350);i++){
  const x=rand()*w,y=rand()*h*.79,r=.28+pow(rand(),5)*1.08
  c.fillStyle=rand()<.3?'#ffdda1':'#d3e5ff'
  c.globalAlpha=.22+.72*rand();c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  if(i%10===1)shine.push([x,y,2+5*rand(),rand()*9])
 }
 c.globalAlpha=1
 snowflakes=Array.from({length:Math.max(84,Math.min(300,w*h/4600))},()=>[rand(),rand(),1.1+pow(rand(),4)*5,rand()*12])
}
function resize(){
 w=innerWidth;h=innerHeight;dpr=Math.min(2,devicePixelRatio||1)
 for(const c of [world,sky]){c.width=w*dpr;c.height=h*dpr;c.getContext('2d').scale(dpr,dpr)}
 let top=$('main').getBoundingClientRect().bottom+Math.max(10,h*.024)
 let bottom=$('footer').getBoundingClientRect().top-h*.035
 unit=Math.max(.15,Math.min((bottom-top)/542,w/454))
 cx=w*.5;cy=(top+bottom)/2+unit*22
 landscape()
}
function build(){
 buildPine()
 seed=827
 const add=(kind,x,y,z,size,color)=>{particles.push({kind,x,y,z,size,color,phase:rand()*TAU})}
 // Cascading tiers of needle clusters, with a slightly irregular silhouette.
 for(let i=0;i<180;i++){
  const t=rand()**.82,a=i*2.39996,reach=(.74+.27*rand())*(22+188*t)
  for(let j=0;j<34;j++){
   const s=.19+.84*sqrt(rand()),r=reach*s,b=a+bell()*.19
   const y=-239+t*429+(s-.5)*(23+t*58)+bell()*22
   const hue=pick(['#075147','#0c7960','#1a9d79','#54b490','#157662','#0c6454','#2dbc86','#73cdaa'])
   add(0,sin(b)*r,y,cos(b)*r,.5+rand()**2*2.45,hue)
  }
 }
 for(let i=0;i<1350;i++){
  const t=sqrt(rand()),a=rand()*TAU,r=(14+t*202)*(.7+.35*rand())
  add(1,r*sin(a),-236+t*444+bell()*18,r*cos(a),.45+rand()**3*2.1,pick(colors))
 }
 // A spiral of thousands of warm points with a soft secondary trail.
 for(let i=0;i<1300;i++){
  const t=rand(),a=t*TAU*4.7+1.15,r=19+t*213+bell()*(i%4?6:19)
  add(2,r*sin(a),-243+t*449+bell()*(i%4?5:18)+sin(a*2)*4,r*cos(a),.45+rand()**2*1.7,pick(colors))
 }
 for(let i=0;i<204;i++){
   const t=sqrt(rand()),a=TAU*rand(),r=16+201*t
   add(3,r*sin(a),-226+t*435+bell()*14,r*cos(a),2+rand()*2.75,0)
 }
 for(let i=0;i<86;i++){
   const t=sqrt((i+1)/87),a=i*2.39996,r=(15+t*191)*(.91+.12*rand())
   add(4,r*sin(a),-227+t*429+bell()*17,r*cos(a),4.2+rand()*6.3,pick([0,0,1,1,2]))
 }
 // 3D heart volume and dispersed targets. Positions remain stable across transitions.
 for(const p of particles){
   const a=rand()*TAU,b=rand()*TAU,f=p.kind===2?.96+bell()*.06:rand()**.33
   p.hx=222*sin(a)**3*f;p.hy=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))*14*f-46;p.hz=135*sqrt(Math.max(0,1-f*f))*sin(b)
   p.sx=bell()*600;p.sy=bell()*410;p.sz=bell()*250
 }
}
function arrange(){
 const n=photoImages.length
 // stagger heights and angles so the photos don't stack in the initial view
 const slots=[[.235,-.77,-.17],[.38,.86,.16],[.535,-1.08,-.13],[.63,.22,.09],[.79,1.05,.18],[.845,-.68,-.15],[.32,3.3,.12],[.59,2.76,-.1],[.84,3.65,.1]]
 let heartSlots=[[0,-105],[106,-159],[165,-38],[111,81],[0,169],[-111,81],[-165,-38],[-106,-159],[0,24]]
 if(n>9){
   // Fill the silhouette in rows. Interleave rows to avoid clumping when partially filled.
   const rows=n<=16?[4,5,4,2,1]:n<=24?[4,6,6,4,3,1]:[4,6,7,6,5,3,1]
   const grid=[]
   rows.forEach((count,row)=>{
     for(let col=0;col<count;col++){
       const x=(col-(count-1)/2)*(rows.length===5?78:rows.length===6?62:54)
       grid.push([x+(row===0?Math.sign(x)*43:0),-162+row*323/(rows.length-1)])
     }
   })
   heartSlots=Array.from({length:n},(_,i)=>grid[Math.round(i*(grid.length-1)/(n-1))])
 }
 frames=Array.from({length:n>0&&n<4?6:n},(_,i)=>{
   const img=photoImages[i%n]
   const [t,a,lean]=n<4?slots[[0,1,4,6,7,8][i]]:slots[i]||[.21+.74*((i*.618)%1),i*2.4,.19*sin(i*10)]
   const r=42+187*t
   const [hx,hy]=heartSlots[i]
   return {kind:5,img,i:i%n,duplicate:i>=n,x:r*sin(a),y:-221+t*407,z:r*cos(a),lean,phase:i*2,
    hx,hy,hz:124,
    sx:0,sy:0,sz:sin(i*22)*65}
 })
 window.albumChanged?.()
}
function star(c,x,y,r,now){
 c.save();c.translate(x,y);c.scale(r,r)
 halo(c,0,0,2.95,[[0,'#fff9ccee'],[.25,'#ffcd54a8'],[.53,'#ffb22741'],[1,'#ff962200']])
 c.fillStyle='#fff3b781';spark(c,0,0,1.62+sin(now*2)*.17)
 const pt=i=>[sin(i*PI/5)*(i%2?.445:1),-cos(i*PI/5)*(i%2?.445:1)]
 for(let i=0;i<10;i++){
   c.beginPath();c.moveTo(0,0);c.lineTo(...pt(i));c.lineTo(...pt(i+1));c.closePath()
   c.fillStyle=['#fff5b3','#ffbc36','#ffe080','#fffadc','#ffca43','#fff5b0','#ffe477','#ffc539','#ffe67a','#fffde1'][i]
   c.fill();c.lineWidth=.015;c.strokeStyle='#fff1ab';c.stroke()
 }
 c.restore()
}
function card(c,p,x,y,r,time){
 const lean=p.lean+.033*sin(time+p.phase)
 visible.push({frame:p,i:p.i,x,y,r,lean})
 c.save();c.translate(x,y);c.rotate(lean);c.scale(r,r)
 if(p===focusedFrame){
   c.shadowColor='#ffb42e';c.shadowBlur=18
   c.strokeStyle='#ffdf72';c.lineWidth=.05
   c.strokeRect(-.56,-.63,1.12,1.26)
   c.strokeStyle='#fffcd5';c.lineWidth=.014
   c.strokeRect(-.565,-.635,1.13,1.27)
 }
 c.shadowColor='#000b';c.shadowBlur=9;c.shadowOffsetY=4
 const paper=c.createLinearGradient(-.4,-.5,.42,.56)
 paper.addColorStop(0,'#fffef6');paper.addColorStop(1,'#f4e3ca')
 c.fillStyle=paper;c.fillRect(-.5,-.57,1,1.14)
 c.shadowBlur=0;c.shadowOffsetY=0
 const {source,sx,sy,sw,sh}=p.img,m=Math.min(sw,sh)
 c.drawImage(source,sx+(sw-m)/2,sy+(sh-m)/2,m,m,-.445,-.51,.89,.89)
 c.fillStyle='#5132157a';c.fillRect(-.065,-.58,.14,.15)
 c.drawImage(pine.balls[1],-.075,-.627,.15,.15)
 c.fillStyle='#b38751';spark(c,0,.475,.06)
 c.restore()
}

