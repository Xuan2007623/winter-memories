const layers=Array.from({length:92},()=>[]),xyz=new V(),matrix=new THREE.Matrix4()
let last=0,clock=0,focusedFrame=null
function render(now){
 requestAnimationFrame(render)
 if(document.hidden)return
 const elapsed=Math.min(.06,(now-last)*.001)
 if(elapsed<.015)return
 last=now;clock+=elapsed
 const c=ctx
 c.clearRect(0,0,w,h)
 for(const [x,y,r,phase] of shine){
   c.globalAlpha=.53+.39*sin(clock*1.4+phase)
   c.fillStyle='#ffedba';spark(c,x,y,r)
 }
 c.globalAlpha=1
 if(!$('#panel').open){
   angle+=elapsed*(rotation || (now>stopUntil && $('#auto').checked ? $('#speed').value*.033:0))
   progress.lerp(dest[mode],1-Math.exp(-elapsed*3.5))
 }
 matrix.makeRotationFromEuler(new THREE.Euler(tilt-.065,angle,0,'XYZ'))
 const {x:a,y:b,z:d}=progress,s=unit*zoom*(1-d*(w<600?.09:.02))
 const scatterRadius=Math.min(w*.415/unit,640)
 const photoSize=Math.min(80,Math.max(49,67*Math.sqrt(10/Math.max(10,frames.length))))+(w<600?7:0)
 c.save();c.translate(cx,cy);c.scale(s,s)
 if(a>.01){
   c.globalAlpha=a
   for(let i=0;i<3;i++){
     c.beginPath();c.ellipse(0,217,231+23*i,33+i*5,-.032+i*.018,0,TAU)
     c.lineWidth=i===1?1:.6;c.strokeStyle=i===1?'#ffdf9e9e':'#ffd3815c';c.stroke()
   }
   c.globalAlpha=1
 }
 for(const layer of layers)layer.length=0
 function project(p){
   const frame=p.kind===5
   xyz.set(p.x*a+p.sx*b*(frame?scatterRadius:1)+d*p.hx,p.y*a+p.sy*b+p.hy*d,p.z*a+p.sz*b+p.hz*d)
   xyz.applyMatrix4(matrix)
   if(frame){
     if(p.duplicate&&a<.5)return
     if(a>.98&&xyz.z< -24)return
     p.alpha=Math.min(1,Math.max(0,(xyz.z+24)/57)+b+d)
   }
   const scale=1350/(1350-xyz.z)
   p.px=xyz.x*scale;p.py=xyz.y*scale+(frame?sin(clock+p.phase)*(b*6+1.8):0);p.k=scale
   if(abs(p.px)*s>w/2+90||abs(p.py)*s>h*.68+90)return
   layers[Math.max(0,Math.min(91,Math.floor(xyz.z*.14+45+(frame?b*50+d*26:0))))].push(p)
 }
 for(const p of particles)project(p)
 for(const p of frames)project(p)
 visible=[]
 for(let j=0;j<layers.length;j++){
   if(j===45&&a>.05)garland(c,a)
   const depth=Math.min(1,Math.max(.26,(j-18)/34)+b*.38)
   c.globalAlpha=depth
   for(const p of layers[j]){
    const {px:x,py:y,kind,size,color,k,phase}=p,r=size*k
    if(kind===0){
     c.fillStyle=d>.48?(phase>3?'#de476b':'#ff9b92'):color
     c.fillRect(x,y,r,r*1.17)
    }else if(kind<=2){
     c.fillStyle=color;c.fillRect(x,y,r,r)
     if(r>1.85&&phase>4.7){
       const l=r*(4+sin(clock*2+phase))
       c.drawImage(lamp,x-l,y-l,l*2,l*2)
     }
    }else if(kind===3){
     const l=r*(4.5+1.25*sin(clock*2.6+phase))
     c.drawImage(lamp,x-l,y-l,l*2,l*2)
     if(phase>4.1){c.fillStyle='#fff5bf';spark(c,x,y,l*.58)}
    }else if(kind===4){
     c.fillStyle='#ffda8b';c.fillRect(x-r*.23,y-r*1.15,r*.46,r*.28)
     c.drawImage(baubles[color],x-r,y-r,r*2,r*2)
    }else{
     c.globalAlpha=p.alpha
     if(p.alpha>.2)card(c,p,x,y,photoSize*k,clock);c.globalAlpha=depth
    }
   }
 }
 c.globalAlpha=1
 if(a>.01)star(c,0,-254*cos(tilt),34*a,clock)
 c.restore()
 if($('#snow').checked){
  for(const [u,v,r,phase] of snowflakes){
   const x=w*u+sin(clock*.65+phase)*19,y=((v*h+clock*(r*7+9))%(h+30))-15
   c.globalAlpha=.39+.25*sin(clock+phase)
   if(r>3)c.drawImage(flake,x-r,y-r,r*2,r*2)
   else{c.fillStyle='#effaff';c.beginPath();c.arc(x,y,r*.58,0,TAU);c.fill()}
  }
  c.globalAlpha=1
 }
}
function screenPhoto(p){
 const s=unit*zoom*(1-progress.z*(w<600?.09:.02))
 return {frame:p.frame,i:p.i,x:cx+s*p.x,y:cy+s*p.y,r:p.r*s,lean:p.lean}
}
// Test the rotated rectangle in CSS pixels. Topmost card wins on overlap.
function photoAt(x,y,margin=0){
 let nearest=null,best=margin
 for(let i=visible.length-1;i>=0;i--){
  const p=screenPhoto(visible[i]),dx=x-p.x,dy=y-p.y
  const u=abs(dx*cos(p.lean)+dy*sin(p.lean))-p.r*.52
  const v=abs(dy*cos(p.lean)-dx*sin(p.lean))-p.r*.59
  if(u<=0 && v<=0)return p
  const gap=Math.hypot(Math.max(u,0),Math.max(v,0))
  if(gap<best){best=gap;nearest=p}
 }
 return nearest
}
function hit(x,y){return photoAt(x,y)?.i??-1}
function garland(c,a){
 c.save()
 c.globalAlpha=a*a
 for(let line=0;line<2;line++){
   c.beginPath()
   let start=true
   for(let i=0;i<600;i++){
    const t=i/600,theta=t*TAU*4.7+1.15,r=19+t*213+line*4
    xyz.set(r*sin(theta),-243+t*449+sin(theta*2)*4+line*(6+sin(theta*3)*3),r*cos(theta)).applyMatrix4(matrix)
    if(xyz.z<0){start=true;continue}
    const k=1350/(1350-xyz.z)
    c[start?'moveTo':'lineTo'](xyz.x*k,xyz.y*k)
    start=false
   }
   c.lineJoin='round'
   if(!line){
    c.lineWidth=12;c.strokeStyle='#ffb31c23';c.stroke()
    c.lineWidth=5;c.strokeStyle='#ffc54465';c.stroke()
   }
   c.lineWidth=line?.85:1.8;c.strokeStyle=line?'#ffec96dc':'#fffcc8';c.stroke()
 }
 c.restore()
}
function start(){
 build();resize();window.addEventListener('resize',resize)
 document.fonts.ready.then(resize)
 requestAnimationFrame(render)
}
