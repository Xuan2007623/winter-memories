// Render a print-sized scene independent of the device's pixel ratio and toolbars.
;(()=>{
 const preview=$('#previewCard'),wish=$('#cardWish'),save=$('#downloadCard')
 const base=document.createElement('canvas')
 const W=1600,H=2000
 function compose(){
   base.width=W;base.height=H
   const c=base.getContext('2d')
   c.fillStyle='#07132a';c.fillRect(0,0,W,H)
   if(valley.naturalWidth)c.drawImage(valley,-W*.4,0,W*1.8,H)
   else c.drawImage(sky,0,0,W,H)
   const veil=c.createLinearGradient(0,0,0,H)
   veil.addColorStop(0,'#050b1c52');veil.addColorStop(.56,'#03112b00')
   veil.addColorStop(.81,'#04112b37');veil.addColorStop(1,'#020b1ef4')
   c.fillStyle=veil;c.fillRect(0,0,W,H)
   // Keep the live camera and hit-test state intact.
   const snapshot=[w,h,cx,cy,unit,dpr,zoom,visible,focusedFrame,hoverFrame,progress.clone()]
   try{
     w=W;h=H;cx=W/2;cy=1080;dpr=1;zoom=1;unit=2.48
     focusedFrame=null;hoverFrame=null;progress.copy(dest[mode])
     paintScene(c,0,performance.now(),true)
   }finally{
     const oldProgress=snapshot.pop()
     ;[w,h,cx,cy,unit,dpr,zoom,visible,focusedFrame,hoverFrame]=snapshot
     progress.copy(oldProgress)
   }
   c.globalAlpha=1;c.textAlign='center'
   c.lineWidth=2;c.strokeStyle='#ffdf9ba0'
   c.strokeRect(48,48,W-96,H-96)
   c.lineWidth=1;c.strokeRect(60,60,W-120,H-120)
   const gold=c.createLinearGradient(0,76,0,320)
   gold.addColorStop(0,'#fffdda');gold.addColorStop(1,'#ffbf69')
   c.fillStyle=gold;c.shadowColor='#ffc35669';c.shadowBlur=22
   c.font='206px Great, cursive';c.fillText('Merry Christmas',W/2,276,W-260)
   for(const x of [54,W-54])for(const y of [54,H-54])spark(c,x,y,31)
   for(const x of [694,906])spark(c,x,1880,10)
   spark(c,W/2,1880,22)
   c.fillRect(718,1879,53,2);c.fillRect(829,1879,53,2)
 }
 function lettering(){
   preview.width=W;preview.height=H
   const c=preview.getContext('2d')
   c.drawImage(base,0,0)
   c.fillStyle='#fff1cb';c.textAlign='center'
   c.shadowColor='#030714';c.shadowBlur=12
   c.font='bold 61px STSong, SimSun, serif'
   c.fillText(Array.from(wish.value.trim()||'愿所有美好，如期而至').join(' '),W/2,1812,W-276)
 }
 $('#postcard').onclick=async()=>{
   wish.value=$('#wish').textContent
   openPanel('cardMaker')
   save.disabled=true
   await document.fonts.ready
   if(!panel.open||$('#cardMaker').hidden)return
   compose();lettering();save.disabled=false
 }
 wish.oninput=lettering
 save.onclick=()=>{
   preview.toBlob(blob=>{
     if(!blob){tell('无法保存贺卡，请重试');return}
     const link=document.createElement('a')
     link.href=URL.createObjectURL(blob)
     link.download='冬日留影-圣诞贺卡.png'
     document.body.append(link);link.click();link.remove()
     setTimeout(()=>URL.revokeObjectURL(link.href),60000)
   },'image/png')
 }
 panel.addEventListener('close',()=>{
   if($('#cardMaker').hidden)return
   base.width=preview.width=1
 })
})()
