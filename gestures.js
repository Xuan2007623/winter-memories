// Mirror the front camera. Normalizing in video pixels keeps pinch thresholds
// independent of the frame aspect ratio and the hand's distance from the camera.
function readHand(data,width,height){
 const points=data.landmarks[0]
 if(!points)return null
 const distance=(i,j)=>Math.hypot((points[i].x-points[j].x)*width,(points[i].y-points[j].y)*height)
 const palm=Math.max(distance(5,17),distance(0,9)*.85)
 if(!width || !height || palm<Math.min(width,height)*.025)return null
 const result=data.gestures[0]?.[0]
 const name=result?.score>.56?result.categoryName:''
 const stretched=tip=>distance(0,tip)>distance(0,tip-2)*1.14
 const otherFingers=[12,16,20].filter(stretched).length
 const pointing=name==='Pointing_Up'||(stretched(8)&&otherFingers<=1)
 const clamp=n=>Math.max(0,Math.min(1,n))
 return {
   name,pointing,spread:distance(4,8)/palm,wrist:points[0].x,
   x:w*clamp((.86-points[8].x)/.72),y:h*clamp((points[8].y-.06)/.74)
 }
}

const tip=$('#fingertip'),handStatus=$('#handStatus')
const aim={x:0,y:0,last:-Infinity,armed:false,closing:0}
let lastPose='',held=0,blockPalm=false,lastSample=-Infinity,lastSeen=-Infinity
function feedback(text){
 if(handStatus.textContent!==text)handStatus.textContent=text
}
function clearAim(){
 focusedFrame=null
 aim.last=-Infinity;aim.armed=false;aim.closing=0
 tip.hidden=true;tip.classList.remove('locked')
}
function resetGestures(){
 clearAim()
 rotation=0;lastPose='';held=0;blockPalm=false;lastSample=-Infinity
 feedback('请举起一只手')
}
function takePhoto(target){
 clearAim()
 showPhoto(target.i)
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const rect=panel.getBoundingClientRect()
 const dx=target.x-rect.left-rect.width/2,dy=target.y-rect.top-rect.height/2
 panel.animate([
  {transform:'translate('+dx+'px,'+dy+'px) rotate('+target.lean+'rad) scale('+target.r/rect.width+')',opacity:.65},
  {transform:'none',opacity:1}
 ],{duration:350,easing:'cubic-bezier(.17,.82,.2,1)'})
}
function pointAtPhoto(handPose,t){
 const smooth=tip.hidden?1:.62
 aim.x+=(handPose.x-aim.x)*smooth
 aim.y+=(handPose.y-aim.y)*smooth
 tip.style.transform='translate('+aim.x+'px,'+aim.y+'px) translate(-50%,-50%)'
 tip.hidden=false
 const target=photoAt(aim.x,aim.y,Math.min(30,w*.052))
 focusedFrame=target?.frame??null
 aim.last=t
 aim.armed=!!target && handPose.spread>.50
 aim.closing=0
 tip.classList.toggle('locked',!!target)
 feedback(target?'捏合取出照片':'食指对准照片')
}

// A pinch must start on a highlighted card. Lock the last target while the
// index finger bends towards the thumb, even if its tip leaves that card.
function applyHand(pose,t){
 if(t-lastSample>500){clearAim();held=0}
 lastSample=t
 rotation=0
 // A brief tracking dropout as the fingers meet should not lose the selected photo.
 if(!pose && !panel.open && !pointers.size && aim.armed && t-aim.last<180)return
 if(!pose || (panel.open && $('#viewer').hidden) || pointers.size){
   clearAim();held=0;lastPose=''
   if(!pose){
     feedback('请举起一只手')
     if(t-lastSeen>180)blockPalm=false
   }
   return
 }
 lastSeen=t
 const {name,pointing,spread,wrist}=pose
 held=name===lastPose?held+1:1;lastPose=name
 if(name!=='Open_Palm' && held>=2)blockPalm=false
 if(panel.open){
   clearAim()
   if(name==='Open_Palm' && held>=3 && !blockPalm){
     blockPalm=true;panel.close();stopUntil=t+900
     feedback('照片已放回')
   }
   return
 }
 if(name==='Open_Palm' && blockPalm)return
 if(name==='Open_Palm' || name==='Closed_Fist'){
   clearAim()
   if(held===3){
     if(name==='Open_Palm' && mode!=='scatter')change('scatter')
     if(name==='Closed_Fist' && mode!=='tree')change('tree')
   }
 }else if(aim.armed && spread<.50 && t-aim.last<540){
   stopUntil=t+850
   const card=visible.find(item=>item.frame===focusedFrame)
   if(!card){clearAim();return}
   aim.closing=spread<.34?aim.closing+1:0
   if(aim.closing>=2)takePhoto(screenPhoto(card))
   return
 }else if(pointing && spread>=.50){
   stopUntil=t+850
   pointAtPhoto(pose,t)
   return
 }else if(t-aim.last<320){
   return
 }else clearAim()
 rotation=abs(.5-wrist)>.09?(.5-wrist)*3:0
 feedback(rotation?'左右移动旋转':'伸出食指选照片')
}
panel.addEventListener('close',()=>{
 if(!$('#viewer').hidden){
   clearAim()
   if(lastPose==='Open_Palm')blockPalm=true
 }
})
window.addEventListener('resize',clearAim)
document.addEventListener('visibilitychange',resetGestures)
