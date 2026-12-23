// 委托给文档，兼容客户端路由切换与静态生成页面。
;(() => {
 if (document.documentElement.hasAttribute('data-lift-ready')) return
 document.documentElement.setAttribute('data-lift-ready','')
 const pick=(e,q)=>e.querySelector(q)
 const all=(e,q)=>Array.from(e.querySelectorAll(q))
 function size(box,value) {
   box.classList.toggle('lv-wide',value)
   if(!value&&document.fullscreenElement===box)document.exitFullscreen().catch(()=>{})
 }
 const memory=new Map()
 function notebook(t,save=false){
   const key='lv-notes-v1-'+t.dataset.night
   if(save)memory.set(key,t.value)
   try{
     if(save){localStorage.setItem(key,t.value);return true}
     t.value=memory.get(key)??localStorage.getItem(key)??''
   }catch{if(!save)t.value=memory.get(key)||'';return false}
 }
 const loaded=new WeakSet()
 function show(t){
   if(loaded.has(t))return
   loaded.add(t)
   notebook(t)
 }
 function init(){
   document.querySelectorAll('.lv textarea').forEach(show)
 }
 init()
 new MutationObserver(init).observe(document.body,{childList:true,subtree:true})
 document.addEventListener('input',e=>{
   const t=e.target
   if(t.matches('.lv input[type=range]')){
     const box=t.closest('.lv-tool')
     pick(box,'b').textContent=t.value
     pick(box,'output').textContent=''
     all(box,'[data-lv=score]').forEach(b=>b.removeAttribute('aria-pressed'))
   }
   if(t.matches('.lv textarea')){
     memory.set('lv-notes-v1-'+t.dataset.night,t.value)
     pick(t.closest('.lv-tool'),'output').textContent=''
   }
 })
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape')document.querySelectorAll('.lv-wide').forEach(b=>size(b,false))
 })
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-lv]')
   if(!b)return
   const root=b.closest('.lv')
   if(!root)return
   const es=root.dataset.lang==='es',tr=(en,s)=>es?s:en
   const op=b.dataset.lv,id=b.dataset.id,game=pick(root,'.lv-play')
   const tool=pick(root,'.lv-tool'),out=pick(tool,'output')
   const press=()=>all(tool,'[data-lv="'+op+'"]').forEach(btn=>btn.setAttribute('aria-pressed',String(b===btn)))
   if(op==='pick'){
     press()
     const a=pick(root,'[data-route="'+id+'"]')
     const link=document.createElement('a')
     link.href=a.href;link.textContent=pick(a,'h2').textContent+' →'
     out.replaceChildren(tr('Your match  ','Tu opción  '),link)
   }
   if(op==='score'){
     press()
     const total=Number(pick(tool,'input').value)*Number(id)
     out.textContent=total+tr(' rescued · ',' a salvo · ')+(15-total)+tr(' still missing',' pendientes')
   }
   if(op==='save'){
     out.textContent=notebook(pick(tool,'textarea'),true)?tr('Saved in this browser.','Guardado en este navegador.'):tr('Storage unavailable. Copy your note before leaving.','Sin almacenamiento. Copia tu nota antes de salir.')
   }
   if(op==='night'){
     const t=pick(tool,'textarea')
     press();t.dataset.night=id;notebook(t);out.textContent=''
   }
   if(op==='next'||op==='predict'){
     const tower=!!root.querySelector('[data-src*="/tower/"]')
     const prompts=tower&&!es?[
       ['An ordinary runner is still outside. No change in the count.',0,'Allow time for a genuine passenger to cross.'],
       ['One visitor has a second pair of arms growing out of the same shoulders.',1,'An impossible silhouette signals a mimic.'],
       ['A passenger has boarded. Another shape is rushing from the ceiling.',1,'Protect the passenger already inside.']
     ]:[
       [tr('A runner still looks human. The passenger count has not changed.','La persona parece humana. El contador sigue igual.'),0,tr('Give the runner time to board.','Espera a que entre.')],
       [tr('The count rises. A pursuer is closing in.','Sube el contador y se acerca una criatura.'),1,tr('The survivor is inside. Shut the doors.','El pasajero ya está dentro. Cierra.')],
       [tr('The runner’s face changes before boarding.','El rostro cambia antes de entrar.'),1,tr('A disguise has been revealed. Keep it out.','Es una criatura disfrazada. Cierra antes de que entre.')]
     ]
     const j=Number(tool.dataset.index||0)
     const next=pick(tool,'[data-lv=next]')
     if(op==='predict'){
       press()
       out.textContent=(+id===prompts[j][1]?tr('Correct. ','Bien. '):tr('Look again. ','Revisa la pista. '))+prompts[j][2]
       next.hidden=false
     }else{
       const k=(j+1)%prompts.length
       tool.dataset.index=String(k);pick(tool,'.lv-prompt').textContent=prompts[k][0]
       out.textContent='';next.hidden=true
       all(tool,'[data-lv=predict]').forEach(x=>x.removeAttribute('aria-pressed'))
       pick(tool,'[data-lv=predict]').focus()
     }
   }
   if(!game)return
   const screen=pick(game,'.lv-screen'),msg=pick(game,'.lv-message'),old=pick(screen,'iframe')
   if(op==='full'){
     if(document.fullscreenElement===game){document.exitFullscreen().catch(()=>{});return}
     if(game.classList.contains('lv-wide'))return size(game,false)
     if(game.requestFullscreen)game.requestFullscreen().catch(()=>size(game,true))
     else size(game,true)
   }
   if(op==='quit'){
     old?.remove();size(game,false);msg.textContent='';game.classList.remove('lv-active')
     pick(game,'[data-lv=play]').focus()
   }
   if(op==='play'||op==='reload'){
     if(old&&!confirm(tr('Restart this game? Unsaved progress may be lost.','¿Reiniciar? Puedes perder el progreso.')))return
     old?.remove()
     const f=document.createElement('iframe')
     f.title='The Last Elevator · '+game.dataset.name
     f.src=game.dataset.src;f.referrerPolicy='strict-origin-when-cross-origin'
     f.allow='fullscreen; gamepad; autoplay';f.allowFullscreen=true
     msg.textContent=tr('Loading… Use the arrow to open the host if the screen stays blank.','Cargando… Si no ves el juego, usa la flecha para abrirlo aparte.')
     f.addEventListener('load',()=>{if(f.isConnected){msg.textContent='';f.focus()}})
     game.classList.add('lv-active');screen.append(f);game.scrollIntoView({block:'center',behavior:'instant'})
   }
 })
})()
