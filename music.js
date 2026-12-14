// Render the music-box melodies on demand. Presets and selected files then
// share a single player, including the seek bar, pause position and volume.
function musicBox({notes,beat,chords,bar}){
 const rate=22050
 const beats=notes.reduce((total,[,length])=>total+length,0)
 const size=Math.ceil((beats*beat+1.5)*rate)
 const mix=new Float32Array(size)
 const bells=new Map()
 function ring(key,start,volume){
   if(!bells.has(key)){
     const samples=new Float32Array(rate*2.5)
     const frequency=2*Math.PI*440*2**((key-69)/12)
     for(let i=0;i<samples.length;i++){
       const t=i/rate,phase=frequency*t
       const envelope=Math.min(1,t/.018)*Math.exp(-3.4*t)
       samples[i]=envelope*(Math.sin(phase)+.16*Math.sin(phase*2.002)*Math.exp(-2*t))
     }
     bells.set(key,samples)
   }
   const wave=bells.get(key),offset=Math.round(start*beat*rate)
   for(let i=0;i<wave.length && i+offset<size;i++)mix[i+offset]+=wave[i]*volume
 }
 let at=0
 for(const [key,length] of notes){
   ring(key+12,at,.25)
   at+=length
 }
 for(let i=0;i*bar<beats;i++){
   const root=chords[i%chords.length]
   ring(root,i*bar,.16)
   ring(root+7,i*bar+bar/2,.085)
 }
 // Mono 16-bit PCM WAV.
 const bytes=new ArrayBuffer(44+size*2),view=new DataView(bytes)
 const tag=(offset,text)=>[...text].forEach((ch,i)=>view.setUint8(offset+i,ch.charCodeAt(0)))
 tag(0,'RIFF');view.setUint32(4,36+size*2,true);tag(8,'WAVEfmt ')
 view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true)
 view.setUint32(24,rate,true);view.setUint32(28,rate*2,true)
 view.setUint16(32,2,true);view.setUint16(34,16,true)
 tag(36,'data');view.setUint32(40,size*2,true)
 for(let i=0;i<size;i++)view.setInt16(44+i*2,Math.max(-1,Math.min(1,mix[i]))*32767,true)
 return new Blob([bytes],{type:'audio/wav'})
}

function setupMusic(){
 const verse=[[69,4],[69,2],[72,3],[71,1],[69,2],[67,3],[69,1],[67,2],[64,6]]
 const bells=[[64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,4],
   [65,1],[65,1],[65,1.5],[65,.5],[65,1],[64,1],[64,1],[64,1]]
 const wish=[[67,2],[72,2],[72,1],[74,1],[72,1],[71,1],[69,2],[69,2],[69,2],[74,2],[74,1],[76,1],[74,1],[72,1],[71,2],[67,2],[67,2],
   [76,2],[76,1],[77,1],[76,1],[74,1],[72,2],[69,2],[67,1],[67,1],[69,2],[74,2],[71,2],[72,4]]
 const tracks=[
   {title:'平安夜',beat:.29,bar:6,chords:[48,48,48,48,43,43,48,48,41,41,48,48,41,41,48,48,43,43,48,48,48,43,48,48],
    notes:[[67,3],[69,1],[67,2],[64,6],[67,3],[69,1],[67,2],[64,6],[74,4],[74,2],[71,6],[72,4],[72,2],[67,6],
      ...verse,...verse,[74,4],[74,2],[77,3],[74,1],[71,2],[72,6],[76,6],[72,2],[67,2],[64,2],[67,3],[65,1],[62,2],[60,12]]},
   {title:'铃儿响叮当',beat:.36,bar:4,chords:[48,48,48,48,41,48,43,43,48,48,48,48,41,48,43,48],
    notes:[...bells,[64,1],[62,1],[62,1],[64,1],[62,2],[67,2],...bells,[67,1],[67,1],[65,1],[62,1],[60,4]]},
   {title:'祝你圣诞快乐',beat:.205,bar:6,chords:[48,41,50,43,52,41,43,48],notes:[...wish,...wish]}
 ]
 const audio=$('#audio'),files=$('#musicFiles'),songs=$('#songs')
 const status=$('#songState'),slider=$('#position'),volume=$('#volume')
 let current=tracks[0],source='',error=''
 const time=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
 function syncTime(){
   const duration=Number.isFinite(audio.duration)?audio.duration:0
   slider.disabled=!duration
   slider.max=duration||1
   slider.value=audio.currentTime
   $('#elapsed').textContent=time(audio.currentTime)
   $('#duration').textContent=time(duration)
 }
 function syncPlayback(){
   const playing=!audio.paused&&!error
   music.classList.toggle('playing',playing)
   music.title=playing?'正在播放 · '+current.title:'背景音乐'
   status.textContent=error||((playing?'正在播放':audio.currentTime?'已暂停':'待播放')+' · '+(current.file?'本地歌曲':'八音盒'))
   status.classList.toggle('failed',!!error)
   icon($('#play'),playing?'pause':'play',playing?'暂停':'播放')
 }
 function drawList(){
   $('#songTitle').textContent=current.title
   $('#songTitle').title=current.title
   songs.replaceChildren()
   for(const track of tracks){
     const row=document.createElement('div')
     row.className='trackRow'+(track===current?' current':'')
     const button=document.createElement('button'),title=document.createElement('span')
     title.textContent=track.title
     button.title=track.title
     button.append(title)
     icon(button,track===current?'note':'play')
     if(track===current)button.setAttribute('aria-current','true')
     button.onclick=()=>select(track)
     row.append(button)
     if(track.file){
       const remove=document.createElement('button')
       remove.className='removeSong'
       icon(remove,'close','移除 '+track.title)
       remove.onclick=()=>{
         const idx=tracks.indexOf(track)
         tracks.splice(idx,1)
         if(current===track)select(tracks[idx%tracks.length],!audio.paused)
         else drawList()
       }
       row.append(remove)
     }
     songs.append(row)
   }
   const selected=songs.querySelector('.current')
   if(selected)songs.scrollTop=selected.offsetTop-songs.firstElementChild.offsetTop
 }
 function fail(message){
   error=message
   syncPlayback()
   if(!panel.open)tell(message)
 }
 function play(){
   error=''
   const requested=source
   audio.play().catch(err=>{
     if(requested!==source||err.name==='AbortError')return
     fail(err.name==='NotAllowedError'?'请点击播放按钮开始播放':'无法播放这首歌，请换用 MP3 或 WAV 文件')
   })
 }
 function select(track,autoplay=true){
   audio.pause()
   if(source)URL.revokeObjectURL(source)
   current=track
   error=''
   source=URL.createObjectURL(track.file||musicBox(track))
   audio.src=source
   drawList();syncTime();syncPlayback()
   if(autoplay)play()
 }
 function skip(step){
   select(tracks[(tracks.indexOf(current)+step+tracks.length)%tracks.length])
 }
 music.onclick=()=>{
   openPanel('player')
   if(!source)select(current,false)
   else drawList()
 }
 $('#play').onclick=()=>{
   if(!audio.paused)audio.pause()
   else if(audio.error)select(current)
   else play()
 }
 $('#songPrev').onclick=()=>skip(-1)
 $('#songNext').onclick=()=>skip(1)
 $('#repeat').onclick=()=>{
   audio.loop=!audio.loop
   $('#repeat span').textContent=audio.loop?'单曲循环':'列表循环'
 }
 audio.onended=()=>{if(!audio.loop)skip(1)}
 audio.onerror=()=>fail('无法播放这首歌，请换用 MP3 或 WAV 文件')
 audio.onplay=audio.onpause=syncPlayback
 audio.onloadedmetadata=audio.ontimeupdate=audio.ondurationchange=syncTime
 slider.oninput=()=>{audio.currentTime=Number(slider.value);syncTime()}
 volume.oninput=()=>{audio.volume=volume.value/100}
 volume.oninput()
 $('#chooseMusic').onclick=()=>files.click()
 files.onchange=()=>{
   const added=Array.from(files.files,file=>({file,title:file.name.replace(/\.[^.]+$/,'')||file.name}))
   files.value=''
   if(!added.length)return
   tracks.push(...added)
   select(added[0])
 }
 window.addEventListener('pagehide',event=>{
   audio.pause()
   if(!event.persisted && source)URL.revokeObjectURL(source)
 })
}
setupMusic()
