const camera=$('#camera'),video=$('#camera video')
let stream,detector,run=0,recognizing=false,cameraFrame=0
function stopCamera(){
 run++;recognizing=false;resetGestures()
 cancelAnimationFrame(cameraFrame);cameraFrame=0
 document.body.classList.remove('tracking')
 stream?.getTracks().forEach(t=>t.stop());stream=null
 video.srcObject=null;camera.hidden=true
 detector?.close();detector=null
 hand.querySelector('span').textContent='手势'
 hand.removeAttribute('aria-busy')
 hand.setAttribute('aria-pressed',false);$('#toast').hidden=true
}
$('#camera button').onclick=stopCamera
window.addEventListener('pagehide',stopCamera)
hand.onclick=async()=>{
 if(recognizing)return stopCamera()
 if(location.protocol==='file:')return tell('请从 GitHub Pages 网站打开，或使用本地服务器开启手势')
 if(!navigator.mediaDevices?.getUserMedia)return tell('请在支持摄像头的浏览器中用 HTTPS 或本机地址打开')
 const ticket=++run
 recognizing=true;hand.setAttribute('aria-pressed',true)
 hand.setAttribute('aria-busy','true')
 tell('正在开启摄像头，再次点击手势可取消')
 try{
  const input=await navigator.mediaDevices.getUserMedia({
    video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24}},audio:false
  })
  if(ticket!==run){input.getTracks().forEach(t=>t.stop());return}
  input.getVideoTracks()[0].addEventListener('ended',()=>{
    if(ticket===run){stopCamera();tell('摄像头已关闭')}
  })
  stream=input;video.srcObject=input;await video.play()
  if(ticket!==run)return
  hand.querySelector('span').textContent='加载中'
  tell('正在加载手势模型，首次使用可能需要一点时间…')
  const {GestureRecognizer,FilesetResolver}=await import('./vision.js')
  if(ticket!==run)return
  const vision=await FilesetResolver.forVisionTasks('./wasm')
  if(ticket!==run)return
  const model=await GestureRecognizer.createFromOptions(vision,{baseOptions:{modelAssetPath:'./gesture.task'},runningMode:'VIDEO',numHands:1})
  if(ticket!==run){model.close();return}
  detector=model;camera.hidden=false;document.body.classList.add('tracking')
  hand.removeAttribute('aria-busy')
  hand.querySelector('span').textContent='手势'
  tell(dwell.value==='0'?'比耶变爱心，食指选中后捏合取照':'比耶变爱心，食指停留或捏合取照')
  let lastCheck=-Infinity,lastVideoTime=-1,interval=66,failures=0,paused=false,stalled=false
  function track(t){
   if(ticket!==run)return
   // Don't spend CPU on inference behind the settings, music or album panels.
   if(document.hidden || (panel.open && $('#viewer').hidden) || pointers.size){
     if(!paused)resetGestures()
     paused=true
     cameraFrame=requestAnimationFrame(track)
     return
   }
   paused=false
   try{
    if(t-lastCheck>=interval && video.readyState>=2 && video.currentTime!==lastVideoTime){
      lastCheck=t
      lastVideoTime=video.currentTime
      stalled=false
      const started=performance.now()
      const data=model.recognizeForVideo(video,t)
      // Budget more time for scene rendering if inference blocks the main thread.
      const duration=performance.now()-started
      interval=Math.min(135,Math.max(62,interval*.75+duration*.75))
      applyHand(readHand(data,video.videoWidth,video.videoHeight),t)
      failures=0
    }else if(t-lastCheck>350 && lastVideoTime!==-1 && !stalled){
      // A stalled camera must not leave the tree spinning or a pinch armed.
      resetGestures();stalled=true
      feedback('等待摄像头恢复')
    }
   }catch{
     resetGestures()
     if(++failures>=3){stopCamera();tell('手势识别中断，仍可拖动和点击操作');return}
     feedback('正在恢复识别')
   }
   cameraFrame=requestAnimationFrame(track)
  }
  cameraFrame=requestAnimationFrame(track)
 }catch(err){
  if(ticket!==run)return
  const reasons={
    NotAllowedError:'摄像头权限未开启，可在浏览器的网站设置中允许访问',
    NotFoundError:'未找到摄像头，仍可拖动和点击操作',
    NotReadableError:'无法读取摄像头，请检查是否被其他应用占用'
  }
  const msg=stream?'手势模型加载失败，请检查网络后重试':reasons[err.name]||'摄像头不可用，请检查权限或使用鼠标操作'
  stopCamera();tell(msg)
 }
}
