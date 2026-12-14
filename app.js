const icons={
 play:'M6 4v16l13-8z',skipBack:'M5 5v14M19 5 9 12l10 7z',skipNext:'M19 5v14M5 5l10 7-10 7z',
 speaker:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12',
 repeat:'m16 2 4 4-4 4M20 6H8a5 5 0 0 0-5 5m5 11-4-4 4-4M4 18h12a5 5 0 0 0 5-5',
 plus:'M12 4v16M4 12h16',
 note:'M9 17V5l11-2v12M9 8l11-2M9 17a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0M20 15a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0',
 pause:'M8 5v14M16 5v14',full:'M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5',exit:'M8 4v5H3M21 9h-5V4M16 20v-5h5M3 15h5v5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.6 2.5Q12 12.5 12 14M12 17h.01',
 scatter:'M10 4c.9 6.5 1.5 7.2 8 8-6.5.9-7.1 1.5-8 8-.9-6.5-1.5-7.1-8-8 6.5-.8 7.1-1.5 8-8ZM19 2v5m-2.5-2.5h5M19 17v5m-2.5-2.5h5',
 tree:'m12 2-7 9h3l-5 7h18l-5-7h3zM12 18v4',
 heart:'M12 21 3.8 13a6.1 6.1 0 0 1 8.2-9 6.1 6.1 0 0 1 8.2 9Z',
 photo:'M20 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h8M3 17l5-5 4 4 2-2 6 5M10 8.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M19 2v7m-3.5-3.5h7',
 hand:'M8 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7c0 9-10 9-13 5l-5-7a1.7 1.7 0 0 1 2.5-2L8 14z',
 settings:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h2m4 0h12M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M9 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 0 1-14 0zM12 6v4',
 close:'M6 6l12 12M6 18 18 6',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7'
}
function icon(el,key,label){
 el.querySelector('svg')?.remove()
 el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[key]+'"/></svg>')
 if(label){el.title=label;el.setAttribute('aria-label',label)}
}
if(matchMedia('(pointer:coarse)').matches)$('#zoomHint').innerText='双指缩放'
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon))
const panel=$('#panel'),hand=$('#hand'),music=$('#music')
let timer
function tell(msg){
 clearTimeout(timer);$('#toast').hidden=false;$('#toast').textContent=msg
 timer=setTimeout(()=>$('#toast').hidden=true,3500)
}
function openPanel(id){
 for(const sec of panel.querySelectorAll('section'))sec.hidden=sec.id!==id
 panel.showModal()
}
$('.close').onclick=$('#done').onclick=$('#ok').onclick=()=>panel.close()
panel.onclick=e=>{if(e.target===panel)panel.close()}
$('#help').onclick=()=>openPanel('guide')
$('#settings').onclick=()=>openPanel('options')
$('#greeting').value=$('#wish').textContent
$('#greeting').oninput=e=>{$('#wish').textContent=e.target.value.trim()||'愿所有美好，如期而至';resize()}
function reset(){angle=tilt=0;zoom=1;stopUntil=performance.now()+2500}
$('#reset').onclick=()=>{reset();panel.close()}
$('#auto').onchange=()=>stopUntil=0
$('#speed').oninput=()=>{$('#auto').checked=true;stopUntil=0}
function change(next){
 mode=next
 icon($('#scatter'),next==='tree'?'scatter':'tree')
 $('#scatter span').textContent=next==='tree'?'散开':'聚合'
 $('#heart').setAttribute('aria-pressed',next==='heart')
 if(next!=='tree'){reset();$('#auto').checked=false}
}
$('#scatter').onclick=()=>change(mode==='tree'?'scatter':'tree')
$('#heart').onclick=()=>change(mode==='heart'?'tree':'heart')
$('#full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{tell('当前浏览器不支持全屏，可使用浏览器全屏功能')}
}
document.onfullscreenchange=()=>icon($('#full'),document.fullscreenElement?'exit':'full',document.fullscreenElement?'退出全屏':'全屏')
const sheet=new Image()
function examples(){
 personal=false
 const tile=sheet.naturalWidth/3
 photoImages=Array.from({length:9},(_,i)=>({source:sheet,sx:i%3*tile+5,sy:Math.floor(i/3)*tile+5,sw:tile-10,sh:tile-10}))
 arrange()
}
sheet.onload=()=>{if(!personal)examples()}
sheet.src='winter.jpg'
$('#restore').onclick=()=>{examples();reset();panel.close();tell('已恢复冬日示例照片')}
$('#add').onclick=()=>$('#photos').click()
$('#photos').onchange=async e=>{
 const files=Array.from(e.target.files)
 if(!files.length)return
 e.target.value=''
 const added=[],capacity=32-(personal?photoImages.length:0)
 if(!capacity)return tell('已达到 32 张上限，可在设置中恢复示例后重新添加')
 $('#add').disabled=true
 for(const file of files){
  if(added.length>=capacity)break
  try{
   const img=await createImageBitmap(file)
   const ratio=Math.min(1,1440/Math.max(img.width,img.height))
   const source=document.createElement('canvas')
   source.width=Math.max(1,Math.round(img.width*ratio));source.height=Math.max(1,Math.round(img.height*ratio))
   source.getContext('2d').drawImage(img,0,0,source.width,source.height);img.close()
   added.push({source,sx:0,sy:0,sw:source.width,sh:source.height})
  }catch{}
 }
 $('#add').disabled=false
 if(!added.length)return tell('无法读取照片，请尝试 JPG 或 PNG 图片')
 photoImages=added.concat(personal?photoImages:[]);personal=true
 arrange();reset();change('tree')
 tell('已添加 '+added.length+' 张照片'+(added.length<files.length?'，其余超出上限或无法读取':'，仅本次打开有效'))
}
let viewing=0
function showPhoto(i){
 viewing=(i+photoImages.length)%photoImages.length
 const {source,sx,sy,sw,sh}=photoImages[viewing],pic=$('#pic')
 pic.width=sw;pic.height=sh
 pic.getContext('2d').drawImage(source,sx,sy,sw,sh,0,0,sw,sh)
 $('#page').textContent=(viewing+1)+' / '+photoImages.length
 if(!panel.open)openPanel('viewer')
}
$('#prev').onclick=()=>showPhoto(viewing-1)
$('#next').onclick=()=>showPhoto(viewing+1)
let swipe
$('#pic').onpointerdown=e=>{swipe=e.clientX;e.target.setPointerCapture(e.pointerId)}
$('#pic').onpointerup=e=>{if(abs(e.clientX-swipe)>35)showPhoto(viewing+Math.sign(swipe-e.clientX))}
const pointers=new Map()
let down,dist,moved
const pinch=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)||1}
const clampZoom=n=>zoom=Math.min(2.45,Math.max(.54,n))
world.onpointerdown=e=>{
 world.setPointerCapture(e.pointerId);down={x:e.clientX,y:e.clientY}
 pointers.set(e.pointerId,down);moved=pointers.size>1
 if(moved)dist=pinch()
 stopUntil=Infinity
}
world.onpointermove=e=>{
 const prev=pointers.get(e.pointerId),x=e.clientX,y=e.clientY
 if(!prev){world.style.cursor=hit(x,y)>=0?'pointer':'grab';return}
 pointers.set(e.pointerId,{x,y})
 if(pointers.size>1){const next=pinch();clampZoom(zoom*next/dist);dist=next;return}
 if(Math.hypot(x-down.x,y-down.y)>5)moved=true
 if(moved){angle+=(x-prev.x)*.009;tilt=Math.max(-.56,Math.min(.56,tilt-(y-prev.y)*.004))}
}
world.onpointerup=world.onpointercancel=e=>{
 pointers.delete(e.pointerId)
 if(!pointers.size)stopUntil=performance.now()+2700
 if(!moved&&e.type==='pointerup'){
  const i=hit(e.clientX,e.clientY);if(i>=0)showPhoto(i)
 }
}
world.onwheel=e=>{e.preventDefault();clampZoom(zoom*Math.exp(-e.deltaY*.001))}
document.addEventListener('keydown',e=>{
 if(panel.open){
  if(!$('#viewer').hidden&&['ArrowLeft','ArrowRight'].includes(e.key))showPhoto(viewing+(e.key==='ArrowLeft'?-1:1))
  return
 }
 if(e.key==='ArrowLeft')angle-=.17
 if(e.key==='ArrowRight')angle+=.17
 if(e.key==='+'||e.key==='=')clampZoom(zoom+.12)
 if(e.key==='-')clampZoom(zoom-.12)
 if(e.key==='Home')reset()
})
start()
