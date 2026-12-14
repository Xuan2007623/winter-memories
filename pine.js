// Geometry in tree coordinates. Each shoot has independent 3D endpoints.
// Only the needles on a shoot share a texture. Depth and foreshortening are
// recomputed on every camera move, even on browsers without WebGL.
const palettes={
 classic:{pine:['#01141b','#012721','#05432e','#13673f','#3f9762','#a3d99b'],frost:'#caefe5',tip:.12,
  bright:'#ffe7a0',hot:'#ffbb42',warm:'#ff8122',ornaments:['#af0824','#e7a333','#fff0bc'],ribbon:'#bf112f'},
 frost:{pine:['#09243d','#164465','#256086','#428db3','#74b5cf','#d6f4ff'],frost:'#e6faff',tip:.41,
  bright:'#f0faff',hot:'#81dfff',warm:'#349aff',ornaments:['#1a66d4','#85dcff','#e9edff'],ribbon:'#396dbf'},
 rose:{pine:['#361c35','#63354e','#94415a','#cd7180','#ec9fae','#ffcece'],frost:'#ffe3e5',tip:.24,
  bright:'#fff0cd',hot:'#ffc291',warm:'#ff659b',ornaments:['#ce2252','#ffb996','#ffeedd'],ribbon:'#ad204b'}
}
let theme='classic',palette=palettes.classic
const pine={shoots:[],sprays:[],decor:[],balls:[],light:null,texture:document.createElement('canvas'),key:'',shimmer:[]}
const lerp=(a,b,t)=>a+(b-a)*t
function mixHex(a,b,t){
 const color=n=>Math.round(lerp(parseInt(a.slice(n,n+2),16),parseInt(b.slice(n,n+2),16),t)).toString(16).padStart(2,'0')
 return '#'+color(1)+color(3)+color(5)
}
function makeShoot(variant){
 const canvas=document.createElement('canvas')
 canvas.width=320;canvas.height=190
 const c=canvas.getContext('2d'),tones=palette.pine
 c.translate(22,96)
 c.lineCap='round'
 function stroke(x,y,u,v,size,color){
   c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 // Fan-shaped lateral sprays. The shaded undersides separate successive tiers.
 function twig(x,y,u,v,bright){
   const dx=u-x,dy=v-y,length=Math.hypot(dx,dy),nx=-dy/length,ny=dx/length
   stroke(x,y,u,v,5,tones[0])
   for(let j=0;j<72;j++){
     const a=rand(),side=j%2?-1:1
     const x0=x+dx*a,y0=y+dy*a
     const l=(.65+.55*rand())*(1-.46*a)
     const z=side*(7+rand()*13)*l
     const x1=x0+(dx/length)*21*l+nx*z,y1=y0+(dy/length)*21*l+ny*z
     const tint=Math.max(0,Math.min(5,Math.floor(bright+rand()*2.6+a*1.3)-1))
     stroke(x0,y0,x1,y1,1.2+rand()*2.7,tones[tint])
     if(j%6===1)stroke(x0,y0,x1,y1,1.1,tones[Math.min(5,tint+1)])
     if(side<0&&rand()<palette.tip*bright*.36)stroke(lerp(x0,x1,.6),lerp(y0,y1,.6),x1,y1,rand()*2.6+1,palette.frost)
   }
 }
 stroke(0,0,255,0,9,tones[0])
 for(let k=0;k<22;k++){
   const a=k/22,side=k%2?-1:1
   const x=178*a+rand()*9
   twig(x,0,x+68+rand()*28,side*(64-44*a)*(.7+.4*rand()),(side>0?.15:1.15)+a*1.3+variant*.4)
 }
 twig(166,0,274,-4,1.7+variant*.55)
 return canvas
}
function glassBall(color,variant){
 return sprite(144,c=>{
   const g=c.createRadialGradient(-.37,-.52,0,0,0,.99)
   ;[[0,'#fffde2'],[.1,mixHex(color,'#fffbc2',.73)],[.29,mixHex(color,'#fffbee',.21)],[.54,color],
     [.74,mixHex(color,'#210911',.52)],[.9,mixHex(color,'#16071b',.72)],[1,mixHex(color,'#ffd186',.71)]].forEach(([p,col])=>g.addColorStop(p,col))
   c.beginPath();c.arc(0,0,.972,0,TAU);c.fillStyle=g;c.fill();c.clip()
   c.fillStyle='#fff8da36'
   c.beginPath();c.ellipse(-.18,-.48,.64,.28,-.22,0,TAU);c.fill()
   c.lineWidth=.045;c.strokeStyle='#fffac994'
   c.beginPath();c.arc(0,0,.84,.13,2.6);c.stroke()
   if(variant){
     for(const y of [-.18,.15]){
       c.beginPath();c.moveTo(-1,y-.1);c.quadraticCurveTo(0,y+.55,1,y-.1);c.stroke()
     }
     c.fillStyle='#fff1c6'
     for(let k=-2;k<=2;k++)spark(c,k*.37,.26-k*k*.05,.14)
   }
   c.fillStyle='#fffff2'
   c.beginPath();c.ellipse(-.39,-.52,.21,.118,-.52,0,TAU);c.fill()
   spark(c,.48,-.45,.17)
 })
}
function buildPine(){
 seed=275
 pine.shoots=[];pine.decor=[]
 const polar=(r,a,y)=>({x:r*sin(a),y,z:r*cos(a)})
 const shoot=(start,end,width,type)=>pine.shoots.push({start,end,width,type})
 for(let tier=0;tier<9;tier++){
   const t=tier/8,reach=34+166*t,base=-190+t*350,arms=8+Math.round(t*15)
   for(let j=0;j<arms;j++){
     const a=j*TAU/arms+1.91*tier+bell()*.12,r=reach*(.92+.115*rand())
     const y=base+bell()*11,fall=48+t*46
     const start=polar(r*.07,a,y-fall)
     const tip=polar(r,a,y-3)
     shoot(start,tip,49+t*20,0)
     for(let k=0;k<4;k++){
       const f=(k+.35)/4,side=k%2===0?-1:1
       const p=polar(r*f*.77,a,y-fall*(1-f*.69)-5)
       const dest=polar(r*(.36+.67*f),a+side*(.29-.12*f+rand()*.15),y-fall*.67*(1-f)+bell()*13)
       shoot(p,dest,32+t*16+rand()*13,k%3+1)
     }
     // Short upturned tips, alternating with the hanging lower branchlets.
     shoot(polar(r*.56,a,y-fall*.42),polar(r*1.04,a+.05,y-10*rand()),27+t*10,4)
   }
 }
 const add=(r,a,y,type,size,variant=0)=>pine.decor.push({...polar(r,a,y),type,size,variant,phase:rand()*TAU})
 for(let k=0;k<108;k++){
   const t=Math.sqrt((k+.4)/108),u=k*2.399963
   const r=16+t*174
   add(r,u,-221+t*381, k%11===5?'bow':'ball',(6.2+t*4.7)*(.75+.54*rand()),pick([0,0,1,1,2,3,4,5]))
 }
 for(let k=0;k<360;k++){
   const t=Math.sqrt(rand())
   add((15+t*183)*(.82+.2*rand()),rand()*TAU,-223+t*386,'bulb',rand()**2*1.75+1.05)
 }
 // Two strands sag between anchor points on each turn.
 for(let k=0;k<600;k++){
   const t=k/599,a=t*TAU*4.25+1.15,r=25+177*t
   const y=-215+t*375+sin(a*3+.22)*(3+7*t)
   add(r,a,y,'bead',k%5?1.06:2)
   if(k%2===0)add(r+1,a,y+3+10*t*(1+sin(a*3-1)),'bead',1.16)
   if(k%9===1)add(r+2,a,y,'bulb',2.18)
 }
 setPalette(theme)
}
function setPalette(name){
 if(!Object.hasOwn(palettes,name))return
 theme=name;palette=palettes[name];seed=717
 pine.sprays=Array.from({length:5},(_,i)=>makeShoot(i))
 pine.small=pine.sprays.map(large=>{
   const small=document.createElement('canvas')
   small.width=112;small.height=66
   const p=small.getContext('2d')
   p.imageSmoothingQuality='high'
   p.drawImage(large,0,0,112,66)
   return small
 })
 pine.balls=Array.from({length:6},(_,i)=>glassBall(palette.ornaments[i%3],i>2))
 pine.light=sprite(96,c=>halo(c,0,0,1,[[0,'#ffffff'],[.085,'#fffff7'],[.142,palette.bright],[.24,palette.hot+'af'],[.47,palette.warm+'44'],[1,palette.warm+'00']]))
 pine.key=''
 document.querySelectorAll('[data-theme]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.theme===theme))
}
function bow(c,x,y,r,color){
 c.save();c.translate(x,y);c.scale(r,r)
 const g=c.createLinearGradient(0,-1,0,1)
 ;[[0,mixHex(color,'#fff1cb',.55)],[.3,color],[.57,mixHex(color,'#260416',.52)],[.8,color],[1,mixHex(color,'#250812',.7)]].forEach(([p,col])=>g.addColorStop(p,col))
 for(let k=0;k<2;k++){
   c.scale(-1,1)
   c.fillStyle=g;c.lineWidth=.036;c.strokeStyle='#ffcf87bc'
   c.beginPath();c.moveTo(0,0);c.lineTo(.56,1.42);c.lineTo(.75,1.09);c.lineTo(1.17,1.15);c.lineTo(.37,0);c.fill();c.stroke()
   c.beginPath();c.moveTo(.06,0);c.bezierCurveTo(1.43,-1.48,1.59,-.75,1.54,.12)
   c.bezierCurveTo(1.49,.76,.79,.39,.06,0);c.fill();c.stroke()
   c.fillStyle='#34081b88';c.beginPath();c.ellipse(.86,.11,.57,.16,.17,0,TAU);c.fill()
 }
 c.drawImage(pine.balls[1],-.28,-.29,.56,.58)
 c.restore()
}
function gift(c,x,y,r,body,band,turn){
 c.save();c.translate(x,y);c.scale(turn*r,r)
 c.fillStyle='#02081b7d';c.beginPath();c.ellipse(0,.01,.82,.13,0,0,TAU);c.fill()
 function face(points,color){
   c.fillStyle=color;c.beginPath()
   for(const p of points)c.lineTo(...p)
   c.closePath();c.fill()
 }
 function box(left,right,top,low,color){
   const satin=c.createLinearGradient(left,top,.18,low)
   satin.addColorStop(0,mixHex(color,'#fffce0',.31));satin.addColorStop(.37,color)
   satin.addColorStop(1,mixHex(color,'#280518',.34))
   face([[left,top-.11],[.18,top],[.18,low],[left,low-.11]],satin)
   face([[.18,top],[right,top-.2],[right,low-.2],[.18,low]],mixHex(color,'#0b1025',.39))
   face([[left,top-.11],[-.17,top-.29],[right,top-.2],[.18,top]],mixHex(color,'#ffedc9',.38))
 }
 box(-.55,.55,-.7,0,body)
 box(-.59,.59,-.88,-.7,mixHex(body,'#fff3cd',.1))
 const ribbon=c.createLinearGradient(-.28,0,-.13,0)
 ribbon.addColorStop(0,band);ribbon.addColorStop(.52,mixHex(band,'#fff5cf',.47));ribbon.addColorStop(1,band)
 face([[-.28,-.94],[-.13,-.92],[-.13,-.04],[-.28,-.07]],ribbon)
 c.fillStyle='#ffefd69c'
 for(let j=0;j<3;j++)spark(c,-.42,-.29-j*.19,.036)
 face([[.31,-.94],[.42,-1],[.42,-.13],[.31,-.07]],mixHex(band,'#260713',.2))
 face([[-.28,-.94],[-.13,-.92],[.23,-1.11],[.08,-1.13]],band)
 bow(c,-.02,-1.05,.216,band)
 c.restore()
}
function presents(c){
 const [red,gold,white]=palette.ornaments
 const groups=[[-125,213,47,red,white,1],[-165,220,32,gold,red,-1],[-76,222,34,white,red,1],[-107,228,29,red,gold,-1],
 [116,217,53,red,gold,-1],[160,220,34,white,red,1],[70,226,40,gold,red,-1],[133,230,28,red,white,1]]
 for(const group of groups)gift(c,...group)
}
function projectTree(p){
 const e=matrix.elements
 const z=p.x*e[2]+p.y*e[6]+p.z*e[10],k=1800/(1800-z)
 p.sx=(p.x*e[0]+p.y*e[4]+p.z*e[8])*k
 p.sy=(p.x*e[1]+p.y*e[5]+p.z*e[9])*k
 p.depth=z;p.k=k
 return p
}
function drawPine(c,moving){
 const queue=[]
 for(const shoot of pine.shoots){
   const a=projectTree(shoot.start),b=projectTree(shoot.end)
   shoot.depth=.34*a.depth+.66*b.depth
   if(moving && shoot.depth<-24 && shoot.type>0 && shoot.type<4)continue
   queue.push(shoot)
 }
 for(const d of pine.decor){
   projectTree(d)
   if(d.depth<-9&&d.type!=='bulb')continue
   d.depth+=d.type==='bead'?30:17
   queue.push(d)
 }
 queue.sort((a,b)=>a.depth-b.depth)
 pine.shimmer=[]
 for(const item of queue){
   if(item.start){
     const a=item.start,b=item.end
     const dx=b.sx-a.sx,dy=b.sy-a.sy
     const len=Math.hypot(dx,dy)
     if(len<3)continue
     const width=item.width*b.k*(item.type?1:1.27)
     c.save();c.translate(a.sx,a.sy);c.rotate(Math.atan2(dy,dx))
     const sprites=moving&&len<126?pine.small:pine.sprays
     c.drawImage(sprites[item.type],-len*.084,-width*.5,len*1.14,width)
     c.restore()
     continue
   }
   const {sx:x,sy:y,type,variant:v,k,phase}=item,r=item.size*k
   if(type==='bulb'){
     if(item.depth<0)continue
     const radius=r*6.3
     c.drawImage(pine.light,x-radius,y-radius,radius*2,radius*2)
     if(r>1.55)pine.shimmer.push({x,y,r,phase})
   }else if(type==='ball'){
     c.fillStyle='#f5cd80';c.fillRect(x-r*.2,y-r*1.18,r*.4,r*.4)
     c.drawImage(pine.balls[v],x-r,y-r,r*2,r*2)
   }else if(type==='bow')bow(c,x,y,r*1.16,palette.ribbon)
   else{
     c.fillStyle=palette.bright;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
   }
 }
 // A lit gold wire joins the beads only on the near side of the branches.
 for(let strand=0;strand<2;strand++){
   c.beginPath()
   let start=true
   for(let i=0;i<=360;i++){
     const t=i/360,a=t*TAU*4.25+1.15,r=25+177*t+strand
     const y=-215+t*375+sin(a*3+.22)*(3+7*t)+strand*(3+10*t*(1+sin(a*3-1)))
     const point=projectTree({x:r*sin(a),y,z:r*cos(a)})
     if(point.depth<0){start=true;continue}
     c[start?'moveTo':'lineTo'](point.sx,point.sy);start=false
   }
   c.lineWidth=strand?2:5;c.strokeStyle=palette.hot+'42';c.stroke()
   c.lineWidth=strand?.72:1.3;c.strokeStyle=palette.bright;c.stroke()
 }
}
function renderPine(c,alpha,scale){
 // Reuse the detailed geometry when the camera is still. Lights and snow keep moving.
 const moving=!panel.open && (pointers.size || spin || rotation || (rotationSwitch.checked && !hoverFrame && performance.now()>stopUntil))
 const density=Math.min(moving?1:3,Math.ceil(scale*dpr*4)/4)
 const key=[angle,tilt,density,theme,!!moving].join('/')
 if(pine.key!==key){
   const canvas=pine.texture
   const width=Math.ceil(504*density),height=Math.ceil(606*density)
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   const p=canvas.getContext('2d')
   p.setTransform(density,0,0,density,252*density,308*density)
   p.clearRect(-252,-308,505,607)
   const bark=p.createLinearGradient(-14,0,14,0)
   bark.addColorStop(0,'#2e1d1c');bark.addColorStop(.42,'#804727');bark.addColorStop(1,'#251915')
   p.fillStyle=bark;p.fillRect(-13,99,26,111)
   drawPine(p,moving);pine.key=key
 }
 c.save();c.globalAlpha=alpha
 c.drawImage(pine.texture,-252,-308,504,606)
 for(const {x,y,r,phase} of pine.shimmer){
   const glow=(1+sin(clock*2.45+phase))*.5
   const l=r*(4+glow*4)
   c.globalAlpha=alpha*glow*.87
   c.drawImage(pine.light,x-l,y-l,l*2,l*2)
   if(phase>4.65){c.fillStyle='#fffce2';spark(c,x,y,l*.67)}
 }
 c.globalAlpha=alpha;presents(c);c.restore()
}
