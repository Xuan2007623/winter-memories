// A quiet music-box arrangement of Silent Night.
let sound,loop
music.onclick=async()=>{
 if(sound){
  clearInterval(loop);sound.close();sound=null
  icon(music,'note','播放音乐');music.setAttribute('aria-pressed',false);return
 }
 try{
  sound=new AudioContext();await sound.resume()
  icon(music,'pause','暂停音乐');music.setAttribute('aria-pressed',true)
  const tune=[[67,3],[69,1],[67,2],[64,6],[67,3],[69,1],[67,2],[64,6],[74,4],[74,2],[71,6],[72,4],[72,2],[67,6],[69,4],[69,2],[72,3],[71,1],[69,2],[67,3],[69,1],[67,2],[64,6],[69,4],[69,2],[72,3],[71,1],[69,2],[67,3],[69,1],[67,2],[64,6],[74,4],[74,2],[77,3],[74,1],[71,2],[72,6],[76,6],[72,2],[67,2],[64,2],[67,3],[65,1],[62,2],[60,12]]
  const play=(key,at,vol)=>{
   const o=sound.createOscillator(),g=sound.createGain()
   o.frequency.value=440*2**((key-69)/12)
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.024)
   g.gain.exponentialRampToValueAtTime(.0001,at+2.6)
   o.connect(g).connect(sound.destination);o.start(at);o.stop(at+2.7)
  }
  let at=sound.currentTime+.05,beat=0,i=0
  function schedule(){
   while(at<sound.currentTime+1.5){
    const [key,n]=tune[i]
    play(key+12,at,.069);play(key+24,at,.009)
    if(beat%6===0)play([48,48,48,48,43,43,48,48,41,41,48,48,41,41,48,48,43,43,48,48,48,43,48,48][(beat/6)%24],at,.046)
    at+=n*.29;beat+=n;i=(i+1)%tune.length
    if(!i){beat=0;at+=1.5}
   }
  }
  schedule();loop=setInterval(schedule,400)
 }catch{tell('当前浏览器无法播放音乐')}
}
const camera=$('#camera'),video=$('video')
let stream,detector,run=0,recognizing=false
function stopCamera(){
 run++;recognizing=false;rotation=0
 stream?.getTracks().forEach(t=>t.stop());stream=null
 video.srcObject=null;camera.hidden=true
 detector?.close();detector=null
 hand.setAttribute('aria-pressed',false);$('#toast').hidden=true
}
$('#camera button').onclick=stopCamera
window.addEventListener('pagehide',stopCamera)
hand.onclick=async()=>{
 if(recognizing)return stopCamera()
 if(location.protocol==='file:')return tell('手势需要本地服务，请双击项目中的「启动圣诞树.cmd」')
 if(!navigator.mediaDevices?.getUserMedia)return tell('请在支持摄像头的浏览器中用 HTTPS 或本机地址打开')
 const ticket=++run
 recognizing=true;hand.setAttribute('aria-pressed',true)
 tell('正在开启摄像头，再次点击手势可取消')
 try{
  const input=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:480},audio:false})
  if(ticket!==run){input.getTracks().forEach(t=>t.stop());return}
  stream=input;video.srcObject=input;await video.play()
  if(ticket!==run)return
  tell('正在加载本地识别模型…')
  const {GestureRecognizer,FilesetResolver}=await import('./vision.mjs')
  const vision=await FilesetResolver.forVisionTasks('./wasm')
  const model=await GestureRecognizer.createFromOptions(vision,{baseOptions:{modelAssetPath:'./gesture.task'},runningMode:'VIDEO',numHands:1})
  if(ticket!==run){model.close();return}
  detector=model;camera.hidden=false;tell('握拳聚合，张手散开，左右移动旋转')
  let lastCheck=-100,name='',same=0
  function track(t){
   if(ticket!==run)return
   try{
    if(t-lastCheck>85&&video.readyState>=2&&!panel.open){
      lastCheck=t
      const data=model.recognizeForVideo(video,t),result=data.gestures[0]?.[0]
      const x=data.landmarks[0]?.[0].x??.5
      rotation=abs(.5-x)>.09?(.5-x)*3:0
      const gesture=result?.score>.56?result.categoryName:''
      same=gesture===name?same+1:1;name=gesture
      if(same===3&&gesture==='Open_Palm'&&mode!=='scatter')change('scatter')
      if(same===3&&gesture==='Closed_Fist'&&mode!=='tree')change('tree')
    }
    requestAnimationFrame(track)
   }catch{stopCamera();tell('手势识别中断，仍可拖动和点击操作')}
  }
  requestAnimationFrame(track)
 }catch(err){
  if(ticket!==run)return
  const msg=stream?'模型加载失败，请用最新版 Chrome 或 Edge 打开':'摄像头不可用，请检查权限或使用鼠标操作'
  stopCamera();tell(msg)
 }
}
