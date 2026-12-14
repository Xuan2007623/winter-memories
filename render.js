const layers=Array.from({length:92},()=>[]),xyz=new V(),matrix=new THREE.Matrix4()
let last=0,clock=0,focusedFrame=null,hoverFrame=null,spin=0,starPulse=-5
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const starPoint={x:0,y:-246,z:0}
const snowSwitch=$('#snow'),rotationSwitch=$('#auto'),speedDial=$('#speed'),cardsSwitch=$('#showCards')
const sparks=[]
let lastScene=0
function render(now){
 requestAnimationFrame(render)
 if(document.hidden)return
 const elapsed=Math.min(.09,(now-last)*.001)
 // Leave the scene still behind modal panels, including the album and music player.
 if(elapsed<.014 || ($('#panel').open && lastScene===world.width && now-last<140))return
 last=now;clock+=elapsed
 lastScene=world.width
 ctx.clearRect(0,0,w,h)
 paintScene(ctx,elapsed,now)
}
function paintScene(c,elapsed,now,printing=false){
 for(const [x,y,r,phase] of shine){
   c.globalAlpha=.53+.39*sin(clock*1.4+phase)
   c.fillStyle='#ffedba';spark(c,x,y,r)
 }
 c.globalAlpha=1
 if(!$('#panel').open){
   if(rotation || focusedFrame)spin=0
   if(!pointers.size){
     angle+=elapsed*(spin+(rotation || (now>stopUntil && !hoverFrame && rotationSwitch.checked && mode==='tree'?speedDial.value*.033:0)))
     spin*=Math.exp(-elapsed*4.1)
   }
   if(abs(spin)<.015)spin=0
   progress.lerp(dest[mode],1-Math.exp(-elapsed*(reduced.matches?22:4.2)))
   if(progress.distanceToSquared(dest[mode])<.000025)progress.copy(dest[mode])
 }
 matrix.makeRotationFromEuler(new THREE.Euler(tilt-.06,angle,0,'XYZ'))
 const {x:a,y:b,z:d}=progress,s=sceneScale()
 c.save();c.translate(cx,cy);c.scale(s,s)
 const body=Math.max(0,(a-.32)/.68)
 if(body>0){
   c.save();c.globalAlpha=body;c.translate(0,210);c.scale(1,.166)
   halo(c,0,0,326,[[0,'#755e44db'],[.47,'#493017b5'],[.72,palette.hot+'7f'],[1,palette.warm+'00']])
   for(let i=0;i<3;i++){
     c.beginPath();c.ellipse(0,0,213+14*i,175+19*i,0,0,TAU)
     c.lineWidth=i===1?1.85:1;c.strokeStyle=palette.bright+(i===1?'d0':'7b');c.stroke()
   }
   c.restore()
   for(let i=0;i<460;i++){
     const t=i*2.4,r=185+sin(i*87.125)*45+sin(i*203.65)*58
     const x=r*cos(t),y=214+r*sin(t)*.115
     c.globalAlpha=body*(.54+.43*sin(clock*2+i))
     c.fillStyle=palette.bright
     if(i%19)spark(c,x,y,1+(i%4)*.35)
     else c.drawImage(pine.light,x-7,y-7,14,14)
   }
   c.globalAlpha=1
   renderPine(c,body,s)
 }
 for(const layer of layers)layer.length=0
 const scatterRadius=Math.min(w*.415/unit,640)
 const count=photoImages.length
 const cols=Math.max(1,Math.ceil(Math.sqrt(count*Math.min(2.34,scatterRadius/226))))
 const rows=Math.max(1,Math.ceil(count/cols))
 const cellW=2*scatterRadius/cols,cellH=462/rows
 const photoSize=Math.min(77,Math.max(38,60*Math.sqrt(10/Math.max(10,frames.length))))+(w<600?4:0)
 function project(p){
   const frame=p.kind===5
   let spreadX=p.sx,spreadY=p.sy
   if(frame){
     const row=Math.floor(p.i/cols),rowSize=Math.min(cols,count-row*cols)
     spreadX=(p.i%cols-(rowSize-1)*.5)*cellW+sin(p.phase)*cellW*.055
     spreadY=(row-(rows-1)*.5)*cellH+sin(p.phase+1.5)*cellH*.085
     if(count<4)spreadY*=.63
   }
   xyz.set(p.x*a+spreadX*b+d*p.hx,p.y*a+spreadY*b+p.hy*d,p.z*a+p.sz*b+p.hz*d)
   xyz.applyMatrix4(matrix)
   if(frame){
     if(p.duplicate&&a<.5)return
     if(a>.98&&xyz.z< -24)return
     p.alpha=Math.min(1,Math.max(0,(xyz.z+24)/60)+b+d)
   }
   const scale=1800/(1800-xyz.z)
   p.px=xyz.x*scale;p.py=xyz.y*scale+(frame?sin(clock+p.phase)*(b*5+1.15):0);p.k=scale
   if(abs(p.px)*s>w/2+90||abs(p.py)*s>h*.68+90)return
   layers[Math.max(0,Math.min(91,Math.floor(xyz.z*.14+45+(frame?b*50+d*26:0))))].push(p)
 }
 const dust=Math.min(1,(1-a)*2.2)
 if(dust>.01)for(const p of particles)project(p)
 if(cardsSwitch.checked)for(const p of frames)project(p)
 visible=[]
 for(let j=0;j<layers.length;j++){
   const depth=Math.min(1,Math.max(.26,(j-18)/34)+b*.38)*dust
   c.globalAlpha=depth
   for(const p of layers[j]){
    const {px:x,py:y,kind,size,color,k,phase}=p,r=size*k
    if(kind===0){
     c.fillStyle=d>.48?(phase>3?'#ed4168':'#ffa2a0'):color
     c.fillRect(x,y,r,r*1.17)
    }else if(kind<=2){
     c.fillStyle=color;c.fillRect(x,y,r,r)
     if(r>1.85&&phase>4.7){
       const l=r*(4+sin(clock*2+phase))
       c.drawImage(pine.light,x-l,y-l,l*2,l*2)
     }
    }else if(kind===3){
     const l=r*(4.5+1.25*sin(clock*2.6+phase))
     c.drawImage(pine.light,x-l,y-l,l*2,l*2)
     if(phase>4.1){c.fillStyle='#fff5bf';spark(c,x,y,l*.58)}
    }else if(kind===4){
     c.drawImage(pine.balls[color],x-r,y-r,r*2,r*2)
    }else{
     c.globalAlpha=p.alpha
     const gentleZoom=p===hoverFrame?1.075:1
     const spreadSize=Math.min(cellW*.7,cellH*.66,116)
     const heartSize=Math.min(photoSize,count<=9?76:count<=16?52:count<=24?44:37)
     if(p.alpha>.2)card(c,p,x,y,(photoSize*a+heartSize*d+spreadSize*b)*k*gentleZoom,clock)
     c.globalAlpha=depth
    }
   }
 }
 c.globalAlpha=1
 projectTree(starPoint)
 if(a>.01){
   const pulse=Math.max(0,1-(clock-starPulse)*1.8)
   star(c,starPoint.sx,starPoint.sy,(33+sin(clock*1.75)*.75+8*pulse)*a,clock)
 }
 c.restore()
 if(snowSwitch.checked && !reduced.matches){
  for(const [u,v,r,phase] of snowflakes){
   const x=w*u+sin(clock*.65+phase)*19,y=((v*h+clock*(r*7+9))%(h+30))-15
   c.globalAlpha=.39+.25*sin(clock+phase)
   if(r>3)c.drawImage(flake,x-r,y-r,r*2,r*2)
   else{c.fillStyle='#effaff';c.beginPath();c.arc(x,y,r*.58,0,TAU);c.fill()}
  }
  c.globalAlpha=1
 }
 if(!printing)drawWishes(c)
}
function sceneScale(){return unit*zoom*(1-progress.z*(w<600?.09:.02))}
function isStar(x,y){
 const s=sceneScale()
 return progress.x>.9 && Math.hypot(x-cx-s*starPoint.sx,y-cy-s*starPoint.sy)<Math.max(26,37*s)
}
function makeWish(){
 if(clock-starPulse<.55 || mode!=='tree')return
 starPulse=clock
 if(reduced.matches){tell($('#wish').textContent);return}
 const mobile=w<700
 for(let j=0;j<5;j++){
   const x=cx+(j%2?-1:1)*w*(.18+Math.random()*.17)
   const y=h*(.19+Math.random()*.3)
   const size=Math.min(w*(mobile?.185:.098),h*.18)
   const color=[palette.bright,'#ffdaba','#ff9f91','#9fe7ff','#ffdc92'][j]
   for(let i=0;i<78;i++){
     const a=i*2.39996,r=size*Math.sqrt(Math.random())
     sparks.push({x,y,born:clock+j*.31,dx:cos(a)*r,dy:sin(a)*r,color,life:1.2+Math.random()*.6})
   }
 }
}
function drawWishes(c){
 if(!sparks.length)return
 c.save();c.globalCompositeOperation='lighter'
 for(let i=sparks.length-1;i>=0;i--){
   const p=sparks[i],age=clock-p.born
   if(age>p.life){sparks.splice(i,1);continue}
   if(age<0)continue
   const f=1-Math.exp(-age*3.25),x=p.x+f*p.dx,y=p.y+f*p.dy+age*age*37
   c.globalAlpha=(1-age/p.life)**1.3;c.strokeStyle=c.fillStyle=p.color
   c.beginPath();c.moveTo(x,y);c.lineTo(x-p.dx*(1-f)*.17,y-p.dy*(1-f)*.17-age*3);c.stroke()
   spark(c,x,y,2+sin(p.dx+age*14)*1.55)
   if(i%4===1)c.drawImage(lamp,x-8,y-8,16,16)
 }
 c.restore()
}
function screenPhoto(p){
 const s=sceneScale()
 return {frame:p.frame,i:p.i,x:cx+s*p.x,y:cy+s*p.y,r:p.r*s,lean:p.lean}
}
// Distance to the rotated card edge in CSS pixels, shared by touch and hand input.
function cardGap(p,x,y){
 const dx=x-p.x,dy=y-p.y
 const u=abs(dx*cos(p.lean)+dy*sin(p.lean))-p.r*.52
 const v=abs(dy*cos(p.lean)-dx*sin(p.lean))-p.r*.59
 return Math.hypot(Math.max(u,0),Math.max(v,0))
}
// Topmost card wins on overlap.
function photoAt(x,y,margin=0){
 let nearest=null,best=margin
 for(let i=visible.length-1;i>=0;i--){
  const p=screenPhoto(visible[i]),gap=cardGap(p,x,y)
  if(gap===0)return p
  if(gap<best){best=gap;nearest=p}
 }
 return nearest
}
function hit(x,y){return photoAt(x,y)?.i??-1}
function start(){
 build();resize();window.addEventListener('resize',resize)
 document.fonts.ready.then(resize)
 requestAnimationFrame(render)
}
