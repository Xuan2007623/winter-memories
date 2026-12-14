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
const baubles=[['#ffeacb','#fa4750','#b20814','#520613','#de2831'],['#fff','#ffe590','#e49028','#824316','#ffc760'],['#fff7d7','#fff0ce','#d0a667','#866238','#fada98']].map(p=>sprite(96,c=>{
 const g=c.createRadialGradient(-.37,-.4,.02,0,0,.96)
 p.forEach((s,i)=>g.addColorStop([0,.18,.52,.86,1][i],s))
 c.fillStyle=g;c.beginPath();c.arc(0,0,.96,0,TAU);c.fill()
 c.fillStyle='#fffee7da';c.beginPath();c.ellipse(-.32,-.5,.24,.1,-.5,0,TAU);c.fill()
 c.strokeStyle='#fff6c36b';c.lineWidth=.04;c.beginPath();c.arc(0,0,.84,.5,1.74);c.stroke()
}))
function landscape(){
 const c=bg
 seed=700
 const horizon=cy+unit*204
 const g=c.createLinearGradient(0,0,0,h)
 ;['#020817','#071329','#102844','#294763','#11223b','#060e1c'].forEach((s,i)=>g.addColorStop([0,.3,.57,.76,.85,1][i],s))
 c.fillStyle=g;c.fillRect(0,0,w,h)
 halo(c,cx,cy,Math.min(w*.85,h*.72),[[0,'#3a896f77'],[.55,'#20516f36'],[1,'#23547500']])
 shine=[]
 for(let i=0;i<w*h/840;i++){
  const x=rand()*w,y=rand()*h*.79,r=.18+pow(rand(),5)*1.13
  c.fillStyle=rand()<.17?'#ffdb93':'#d3e5ff'
  c.globalAlpha=.22+.72*rand();c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  if(i%15===1)shine.push([x,y,2+5*rand(),rand()*9])
 }
 c.globalAlpha=1
 // Snowy ridgelines and layered fir silhouettes.
 const coast=(x)=>pow(abs(x/w-.5)*2,1.35)
 for(let k=0;k<4;k++){
  const heights=[]
  for(let j=0;j<8;j++){
   const step=Math.max(2,w/(8<<j)),offset=rand()*6
   for(let x=0;x<=w;x++){
    heights[x]=(heights[x]||0)+h*.019*pow(.61,j)*sin(x/step*3.14+offset)
   }
  }
  c.fillStyle=['#1d3753','#132b46','#0b1e36','#071427'][k]
  c.beginPath();c.moveTo(0,h)
  for(let x=0;x<=w;x++){
   let y=horizon-h*(.14-.047*k+(.11-.024*k)*coast(x))+heights[x]
   heights[x]=y;c.lineTo(x,y)
  }
  c.lineTo(w,h);c.closePath();c.fill()
  if(k>0)for(let x=0;x<w;x+=1+rand()*5){
    const y=heights[x|0]+5,ht=(.011+pow(rand(),2)*.042)*(1+coast(x)*k)*h*k*.48
    c.beginPath();c.moveTo(x,y-ht)
    for(const dir of [1,-1]){
     for(let j=1;j<=14;j++){
      let t=(dir===1?j:15-j)/14
      c.lineTo(x+dir*ht*t*(.1+rand()*.19),y-ht*(1-t))
      c.lineTo(x+dir*ht*t*.085,y-ht*(1-t+.048*dir))
     }
    }
    c.fill()
  }
 }
 let ice=c.createLinearGradient(0,horizon-12,0,h)
 ice.addColorStop(0,'#22466300');ice.addColorStop(.12,'#19334a');ice.addColorStop(.48,'#0b1b31');ice.addColorStop(1,'#030b19')
 c.fillStyle=ice;c.fillRect(0,horizon-12,w,h)
 c.save();c.translate(cx,horizon+13*unit);c.scale(1,.16)
 halo(c,0,0,420*unit,[[0,'#e8bb66b0'],[.56,'#dfa44f3d'],[1,'#c4a26600']]);c.restore()
 for(let i=0;i<2600;i++){
   const a=rand()*TAU,r=(170+rand()**2*460)*unit,x=cx+r*cos(a),y=horizon+(rand()-.35)*r*.29
   c.globalAlpha=rand()**2*.82;c.fillStyle=pick(['#b4d5ff','#ffd37f','#fff2ce'])
   c.fillRect(x,y,.5+rand()*2,.4+rand()*1.2)
 }
 c.globalAlpha=1
 snowflakes=Array.from({length:Math.max(100,w*h/4900)},()=>[rand(),rand(),1.1+pow(rand(),4)*5,rand()*12])
}
function resize(){
 w=innerWidth;h=innerHeight;dpr=Math.min(2,devicePixelRatio||1)
 for(const c of [world,sky]){c.width=w*dpr;c.height=h*dpr;c.getContext('2d').scale(dpr,dpr)}
 let top=$('main').getBoundingClientRect().bottom+Math.max(10,h*.024)
 let bottom=$('footer').getBoundingClientRect().top-h*.035
 unit=Math.min((bottom-top)/558,w/487)
 cx=w*.5;cy=(top+bottom)/2+unit*18
 landscape()
}
function build(){
 seed=827
 const add=(kind,x,y,z,size,color)=>{particles.push({kind,x,y,z,size,color,phase:rand()*TAU})}
 // Cascading tiers of needle clusters, with a slightly irregular silhouette.
 for(let i=0;i<420;i++){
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
 for(let i=0;i<2900;i++){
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
   const a=rand()*TAU,b=rand()*TAU,f=rand()**.25
   p.hx=222*sin(a)**3*f;p.hy=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))*14*f-46;p.hz=135*sqrt(1-f*f)*sin(b)
   p.sx=bell()*600;p.sy=bell()*410;p.sz=bell()*250
 }
}
function arrange(){
 const n=photoImages.length
 // stagger heights and angles so the photos don't stack in the initial view
 const slots=[[.235,-.77,-.17],[.38,.86,.16],[.535,-1.08,-.13],[.63,.22,.09],[.79,1.05,.18],[.875,-.68,-.15],[.32,3.3,.12],[.59,2.76,-.1],[.84,3.65,.1]]
 frames=Array.from({length:n>0&&n<4?6:n},(_,i)=>{
   const img=photoImages[i%n]
   const [t,a,lean]=n<4?slots[[0,1,4,6,7,8][i]]:slots[i]||[.21+.74*((i*.618)%1),i*2.4,.19*sin(i*10)]
   const r=40+202*t,q=i*TAU/n,u=i*2.4
   const heartSlots=[[0,-105],[106,-159],[165,-38],[111,81],[0,169],[-111,81],[-165,-38],[-106,-159],[0,24]]
   const [hx,hy]=heartSlots[i]||[146*sin(q)**3,-(13*cos(q)-5*cos(2*q)-2*cos(3*q)-cos(4*q))*10-44]
   return {kind:5,img,i:i%n,duplicate:i>=n,x:r*sin(a),y:-223+t*436,z:r*cos(a),lean,phase:i*2,
    hx,hy,hz:124,
    sx:sin(u)*(.24+.65*sqrt(i/n)),sy:cos(u)*(.24+.73*sqrt(i/n))*232,sz:sin(i*22)*65}
 })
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
 c.fillStyle='#fff8e8';c.fillRect(-.5,-.57,1,1.14)
 c.shadowBlur=0;c.shadowOffsetY=0
 const {source,sx,sy,sw,sh}=p.img,m=Math.min(sw,sh)
 c.drawImage(source,sx+(sw-m)/2,sy+(sh-m)/2,m,m,-.445,-.51,.89,.89)
 c.restore()
}

