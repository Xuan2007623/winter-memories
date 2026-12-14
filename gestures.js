// Mirror the front camera. Normalizing in video pixels keeps pinch thresholds
// independent of the frame aspect ratio and the hand's distance from the camera.
function readHand(data,width,height){
 const points=data.landmarks?.[0]
 if(!points || points.length<21 || !width || !height)return null
 const distance=(i,j)=>Math.hypot((points[i].x-points[j].x)*width,(points[i].y-points[j].y)*height)
 const palm=Math.max(distance(5,17),distance(0,9)*.85)
 if(!Number.isFinite(palm) || palm<Math.min(width,height)*.025)return null
 const result=data.gestures?.[0]?.[0]
 let name=result?.score>.56?result.categoryName:''
 const stretched=tip=>distance(0,tip)>distance(0,tip-2)*1.14
 const otherFingers=[12,16,20].filter(stretched).length
 // Catch an angled V even if the classifier briefly reports "None".
 // Use actual finger separation so two parallel fingers don't count.
 const vee=stretched(8)&&stretched(12)&&otherFingers===1&&
   distance(8,12)>Math.max(palm*.38,distance(5,9)*1.35) && distance(4,8)>palm*.5
 if(vee && (!name || name==='None' || name==='Pointing_Up'))name='Victory'
 const pointing=name!=='Victory' && (name==='Pointing_Up'||(stretched(8)&&otherFingers<=1))
 const clamp=n=>Math.max(0,Math.min(1,n))
 return {
   name,pointing,spread:distance(4,8)/palm,wrist:points[0].x,
   single:pointing && (otherFingers===0 || name==='Pointing_Up'),
   x:w*clamp((.86-points[8].x)/.72),y:h*clamp((points[8].y-.06)/.74)
 }
}

const tip=$('#fingertip'),handStatus=$('#handStatus')
const dwell=$('#dwell'),ring=$('#dwellRing')
const aim={x:0,y:0,last:-Infinity,armed:false,closing:0,since:0,spread:0,anchorX:0,anchorY:0,elapsed:0}
let lastPose='',held=0,blockPalm=false,lastSample=-Infinity,lastSeen=-Infinity,poseSince=0,issued=false
const pageMotion={samples:[],until:0}
const returnText=$('#returnHint').lastChild
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
function feedback(text){
 if(handStatus.textContent!==text)handStatus.textContent=text
}
function restartDwell(){
 aim.anchorX=aim.x;aim.anchorY=aim.y;aim.elapsed=0
 tip.classList.remove('counting')
 ring.style.strokeDashoffset='100'
}
dwell.onchange=()=>{
 restartDwell()
 $('#pickHint').textContent=dwell.value==='0'?'捏合取照':'停留或捏合取照'
}
function clearAim(){
 focusedFrame=null
 aim.last=-Infinity;aim.armed=false;aim.closing=0;aim.since=0
 restartDwell()
 tip.hidden=true;tip.classList.remove('locked')
}
function resetGestures(){
 clearAim()
 rotation=0;lastPose='';held=0;blockPalm=false;lastSample=lastSeen=-Infinity
 pageMotion.samples.length=0;pageMotion.until=0
 feedback('请举起一只手')
}
function takePhoto(target,t){
 clearAim()
 pageMotion.samples.length=0;pageMotion.until=t+380
 showPhoto(target.i)
 if(reduceMotion.matches || !panel.animate)return
 const rect=panel.getBoundingClientRect()
 const dx=target.x-rect.left-rect.width/2,dy=target.y-rect.top-rect.height/2
 panel.animate([
  {transform:'translate('+dx+'px,'+dy+'px) rotate('+target.lean+'rad) scale('+target.r/rect.width+')',opacity:.65},
  {transform:'none',opacity:1}
 ],{duration:350,easing:'cubic-bezier(.17,.82,.2,1)'})
}
// Keep the current photo on small excursions across a shared edge. Crossing
// into the next photo's center still switches immediately, even in a dense grid.
function pickNearby(margin){
 const {x,y}=aim
 const next=photoAt(x,y,margin)
 if(!focusedFrame || next?.frame===focusedFrame)return next
 const card=visible.find(item=>item.frame===focusedFrame)
 if(!card)return next
 const previous=screenPhoto(card)
 const gap=cardGap(previous,x,y)
 if(!next)return gap<=margin+10?previous:null
 const distance=p=>Math.hypot(x-p.x,y-p.y)
 if(distance(next)<next.r*.4)return next
 const score=p=>cardGap(p,x,y)+distance(p)*.24
 return score(previous)<=score(next)+Math.min(14,next.r*.22)?previous:next
}
function pointAtPhoto(pose,t,continuous){
 // Filter small tremors more than a deliberate sweep. The screen-space snap
 // is visual only, so it cannot feed back into the next hand sample.
 const dt=t-aim.last
 const gap=Math.hypot(pose.x-aim.x,pose.y-aim.y)
 const margin=Math.max(30,Math.min(58,Math.min(w,h)*.092))
 const tau=gap<margin*.6?205:gap<margin*1.5?90:32
 const smooth=tip.hidden?1:1-Math.exp(-dt/tau)
 aim.x+=(pose.x-aim.x)*smooth
 aim.y+=(pose.y-aim.y)*smooth
 const target=pickNearby(margin)
 const switched=(target?.frame??null)!==focusedFrame
 if(switched){
   aim.since=t;aim.armed=false
   restartDwell()
 }
 focusedFrame=target?.frame??null
 aim.last=t;aim.spread=pose.spread;aim.closing=0
 aim.armed=!!target && (aim.armed || (pose.spread>.55 && t-aim.since>=65))
 let x=aim.x,y=aim.y
 if(target){
   const pull=Math.min(.76,.28+cardGap(target,x,y)/margin*.53)
   x+=(target.x-x)*pull;y+=(target.y-y)*pull
 }
 tip.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)'
 tip.hidden=false
 tip.classList.toggle('locked',aim.armed)
 if(!target){
   feedback(cardsSwitch.checked?'食指靠近照片':'照片已隐藏')
   return
 }
 // Count only sampled time on a steady target. A missed camera frame,
 // hand leaving the area, or a slow sweep across the card cannot finish it.
 const delay=Number(dwell.value)
 const still=Math.hypot(aim.x-aim.anchorX,aim.y-aim.anchorY)<=Math.max(21,margin*.66)
 const inside=cardGap(target,pose.x,pose.y)<=margin+4
 if(!delay || !pose.single || !still || !inside || dt>230)restartDwell()
 else if(!switched && continuous){
   aim.elapsed+=Math.min(dt,155)
   if(aim.armed && aim.elapsed>=delay)return takePhoto(target,t)
   tip.classList.toggle('counting',aim.armed)
   ring.style.strokeDashoffset=String(100*(1-aim.elapsed/delay))
 }
 feedback(!aim.armed?'已选中照片':!pose.single?'只伸出食指':delay?'停留或捏合':'捏合取照')
}

// Track a short horizontal stroke rather than absolute hand position. The
// return movement and stationary hands cannot keep advancing the album.
function moveThroughAlbum(pose,t){
 const history=pageMotion.samples
 if(photoImages.length<2 || t<pageMotion.until || !pose?.single || pose.spread<.5 ||
    pose.name==='Open_Palm' || pose.name==='Closed_Fist'){
   history.length=0
   return
 }
 const x=pose.x/w,y=pose.y/h
 while(history.length && t-history[0].t>550)history.shift()
 history.push({x,y,t})
 if(history.length<3 || t-history[0].t<105)return
 const dx=x-history[0].x
 if(Math.abs(dx)<.19)return
 let travel=0,minY=y,maxY=y
 for(let i=0;i<history.length;i++){
   minY=Math.min(history[i].y,minY);maxY=Math.max(history[i].y,maxY)
   if(i)travel+=Math.abs(history[i].x-history[i-1].x)
 }
 if(maxY-minY>.14 || travel>Math.abs(dx)*1.4)return
 const direction=dx<0?1:-1
 pageMotion.until=t+770
 history.length=0
 showPhoto(viewing+direction)
 const image=$('#pic')
 if(!reduceMotion.matches && image.animate){
   image.animate([{transform:'translateX('+direction*8+'%)',opacity:.4},{transform:'none',opacity:1}],{duration:240,easing:'ease-out'})
 }
}

// A pinch must start on a highlighted card. Lock the last target while the
// index finger bends towards the thumb, even if its tip leaves that card.
function applyHand(pose,t){
 if(t-lastSample>350){clearAim();held=0;pageMotion.samples.length=0}
 const continuous=lastSample===aim.last
 lastSample=t
 const priorRotation=rotation
 rotation=0
 // A brief tracking dropout as the fingers meet should not lose the selected photo.
 if(!pose && !panel.open && !pointers.size && aim.armed && t-lastSeen<210){
   aim.closing=0;held=0
   return
 }
 if(!pose || (panel.open && $('#viewer').hidden) || pointers.size){
   if(!tip.hidden || focusedFrame)clearAim()
   held=0;lastPose='';pageMotion.samples.length=0
   if(!pose){
     feedback('请举起一只手')
     if(t-lastSeen>180)blockPalm=false
   }
   return
 }
 lastSeen=t
 const {name,pointing,spread,wrist}=pose
 if(name!==lastPose || !held){held=0;poseSince=t;issued=false}
 held++;lastPose=name
 const stable=held>=3 && t-poseSince>=125
 if(name!=='Open_Palm' && held>=2)blockPalm=false
 if(panel.open){
   if(!tip.hidden || focusedFrame)clearAim()
   moveThroughAlbum(pose,t)
   if(name==='Open_Palm' && stable && !blockPalm){
     blockPalm=true;panel.close();stopUntil=t+900
     feedback('照片已放回')
   }
   return
 }
 if(name==='Victory'){
   if(!tip.hidden || focusedFrame)clearAim()
   spin=0;stopUntil=t+850
   // Wait out the two-finger phase when a palm opens or closes.
   if(stable && t-poseSince>=220 && !issued){
     issued=true
     if(mode!=='heart')change('heart')
   }
   feedback(mode==='heart'?'已变成爱心':'比耶稍停')
   return
 }
 if(name==='Open_Palm' && blockPalm)return
 if(name==='Open_Palm' || name==='Closed_Fist'){
   // Ignore a transient classifier label during a pinch.
   if(!stable && aim.armed && t-aim.last<220)return
   if(!tip.hidden || focusedFrame)clearAim()
   if(stable && !issued){
     issued=true
     if(name==='Open_Palm' && mode!=='scatter')change('scatter')
     if(name==='Closed_Fist' && mode!=='tree')change('tree')
   }
 }else if(aim.armed && t-aim.last<600 && (spread<.5 || (spread<.68 && aim.spread-spread>.12))){
   // The index tip starts travelling before the two fingertips touch.
   // Freeze the highlighted photo as soon as their distance shrinks.
   restartDwell()
   stopUntil=t+850
   const card=visible.find(item=>item.frame===focusedFrame)
   if(!card){clearAim();return}
   const target=screenPhoto(card)
   const drift=Math.hypot((pose.x-target.x)/w,(pose.y-target.y)/h)
   if(drift>.34){clearAim();return}
   feedback('捏合取照')
   if(spread<.34)aim.closing++
   else if(spread>.4)aim.closing=0
   if(aim.closing>=2)takePhoto(target,t)
   return
 }else if(pointing && spread>=.50){
   spin=0;stopUntil=t+850
   pointAtPhoto(pose,t,continuous)
   return
 }else if(t-aim.last<310){
   return
 }else if(!tip.hidden || focusedFrame)clearAim()
 const offset=.5-wrist
 const speed=Math.sign(offset)*Math.max(0,abs(offset)-.075)*3
 rotation=speed ? priorRotation*.52+speed*.48 : 0
 feedback(rotation?'左右移动旋转':'伸出食指选照片')
}
panel.addEventListener('close',()=>{
 pageMotion.samples.length=0
 if(!$('#viewer').hidden){
   clearAim()
   if(lastPose==='Open_Palm')blockPalm=true
 }
})
function refreshReturnHint(){
 const label=photoImages.length>1?'食指左右滑动翻页 · 张掌放回':'张开手掌放回照片'
 if(returnText.nodeValue!==label)returnText.nodeValue=label
}
refreshReturnHint()
new MutationObserver(refreshReturnHint).observe($('#viewer'),{attributes:true,attributeFilter:['hidden']})
window.addEventListener('resize',resetGestures)
document.addEventListener('visibilitychange',resetGestures)
