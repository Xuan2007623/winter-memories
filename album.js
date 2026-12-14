// Reuse the tree's image sources. No copies of personal photos leave this page.
;(()=>{
 const album=$('#album'),opener=$('#albumOpen'),viewer=$('#viewer')
 if(!album || !opener)return
 album.innerHTML=`
  <div class="album-heading">
    <h2>冬日相册</h2><span id="albumCount"></span>
  </div>
  <div class="album-tools">
    <span id="albumHint" role="status"></span>
    <button type="button" id="albumEdit" hidden>管理</button>
  </div>
  <div id="albumGrid" role="group" aria-label="照片"></div>
  <div id="albumControls" hidden>
    <div class="album-order">
      <button id="albumFirst">设为首图</button>
      <button id="albumEarlier">前移</button>
      <button id="albumLater">后移</button>
      <button id="albumRemove">移除</button>
    </div>
    <div class="album-secondary">
      <button id="albumRestore">恢复示例</button>
      <button id="albumUndo" disabled>撤销上一步</button>
    </div>
  </div>
  <div id="albumConfirm" hidden>
    <p id="albumPrompt"></p>
    <div><button id="albumKeep">取消</button><button id="albumReplace">恢复示例</button></div>
  </div>
  <button id="albumAdd" class="primary"></button>
  <p class="album-note">照片只在本页使用，刷新后恢复示例。</p>
 `
 const grid=$('#albumGrid'),hint=$('#albumHint'),edit=$('#albumEdit')
 const add=$('#albumAdd'),confirmBox=$('#albumConfirm')
 const back=document.createElement('button')
 back.id='albumBack'
 back.hidden=true
 back.textContent='返回相册'
 viewer.append(back)
 const thumbnails=new WeakMap()
 let managing=false,selected=0,undo=null,internal=false
 const number=idx=>String(idx+1).padStart(2,'0')

 function tile(photo){
   if(thumbnails.has(photo))return thumbnails.get(photo)
   const c=document.createElement('canvas')
   c.width=c.height=240
   const {source,sx,sy,sw,sh}=photo,side=Math.min(sw,sh)
   c.getContext('2d').drawImage(source,sx+(sw-side)/2,sy+(sh-side)/2,side,side,0,0,240,240)
   thumbnails.set(photo,c)
   return c
 }
 function paint(){
   const n=photoImages.length
   if(!personal)managing=false
   selected=Math.min(selected,Math.max(0,n-1))
   $('#albumCount').textContent=personal?n+' / 32 张':'示例 · '+n+' 张'
   edit.hidden=!personal
   edit.textContent=managing?'完成':'管理'
   edit.setAttribute('aria-pressed',String(managing))
   $('#albumControls').hidden=!managing
   confirmBox.hidden=true
   add.hidden=managing
   add.disabled=personal&&n>=32 || $('#add').disabled
   add.textContent=$('#add').disabled?'照片加载中…':personal&&n>=32?'已满 32 张，管理可移除':personal?'继续添加照片':'换成我的照片'
   if(!add.disabled)icon(add,'plus')
   const list=document.createDocumentFragment()
   photoImages.forEach((photo,i)=>{
     const button=document.createElement('button')
     button.className='album-tile'
     button.dataset.index=i
     button.setAttribute('aria-label',(managing?'选择':'查看')+'第 '+(i+1)+' 张照片')
     const badge=document.createElement('span')
     badge.textContent=personal && i===0?'首图':number(i)
     button.append(tile(photo),badge)
     list.append(button)
   })
   grid.replaceChildren(list)
   updateControls()
 }
 function updateControls(){
   hint.textContent=managing?'已选第 '+(selected+1)+' 张 · 点选其他照片':'点击照片查看大图'
   for(const button of grid.children){
     if(managing)button.setAttribute('aria-pressed',String(+button.dataset.index===selected))
     else button.removeAttribute('aria-pressed')
   }
   $('#albumFirst').disabled=$('#albumEarlier').disabled=selected===0
   $('#albumLater').disabled=selected===photoImages.length-1
   $('#albumUndo').disabled=!undo
 }
 function locate(focus=false){
   const item=grid.children[selected]
   if(!item)return
   if(focus)item.focus({preventScroll:true})
   item.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function openAlbum(){
   managing=false
   paint()
   openPanel('album')
   panel.scrollTop=0
   grid.scrollTop=0
 }
 function updateTree(next,index){
   selected=index
   photoImages=next
   internal=true
   try{arrange()}finally{internal=false}
   paint()
   locate()
 }
 function modify(to){
   if(!personal || !managing)return
   if(to===null && photoImages.length===1)return askRestore()
   undo={photos:photoImages,index:selected}
   const next=photoImages.slice()
   const [item]=next.splice(selected,1)
   if(to!==null)next.splice(to,0,item)
   updateTree(next,to??Math.min(selected,next.length-1))
   hint.textContent=to===null?'已移除照片，可撤销':'已移至第 '+(selected+1)+' 张'
 }
 function askRestore(){
   $('#albumControls').hidden=true
   confirmBox.hidden=false
   $('#albumPrompt').textContent='恢复示例会移除本页的 '+photoImages.length+' 张照片，原文件不受影响。'
   $('#albumKeep').focus()
 }
 function cancelRestore(){
   confirmBox.hidden=true
   $('#albumControls').hidden=!managing
 }
 grid.onclick=e=>{
   const item=e.target.closest('.album-tile')
   if(!item)return
   selected=+item.dataset.index
   if(managing){
     cancelRestore()
     updateControls()
     return
   }
   album.hidden=true
   viewer.hidden=false
   back.hidden=false
   panel.scrollTop=0
   showPhoto(selected)
   back.focus({preventScroll:true})
 }
 back.onclick=()=>{
   selected=viewing
   back.hidden=true
   viewer.hidden=true
   album.hidden=false
   panel.scrollTop=0
   locate(true)
 }
 edit.onclick=()=>{
   managing=!managing
   paint()
   locate()
 }
 $('#albumFirst').onclick=()=>modify(0)
 $('#albumEarlier').onclick=()=>modify(selected-1)
 $('#albumLater').onclick=()=>modify(selected+1)
 $('#albumRemove').onclick=()=>modify(null)
 $('#albumUndo').onclick=()=>{
   if(!undo)return
   const {photos,index}=undo
   undo=null
   updateTree(photos,index)
   hint.textContent='已撤销上一步'
 }
 $('#albumRestore').onclick=askRestore
 $('#albumKeep').onclick=cancelRestore
 $('#albumReplace').onclick=()=>{
   undo=null
   selected=0
   examples()
   reset()
   if(!confirmBox.hidden)paint()
   hint.textContent='已恢复示例照片'
 }
 add.onclick=()=>{
   panel.close()
   $('#photos').click()
 }
 opener.onclick=openAlbum
 panel.addEventListener('close',()=>{
   back.hidden=true
   grid.replaceChildren()
   undo=null
   selected=0
   managing=false
 })
 window.albumChanged=()=>{
   if(internal)return
   undo=null
   selected=0
   if(panel.open && !album.hidden)paint()
 }
})()
