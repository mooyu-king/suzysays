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


// Human or Monster? Original illustrated practice. No data sent to the game hosts.
;(() => {
 const scenes=[["rain","Rain on the landing","A woman in a yellow coat holds a folded umbrella by a rainy window.",true,"The grip fits the umbrella and the outline stays consistent. Rain and a worried expression are the distractions."],["blank","The late appointment","A visitor in a business suit has completely smooth skin where a face should be.",false,"Look above the tie. The entire face is missing in clear light. An ordinary suit is a poor reason to open the door."],["teeth","Below the garage","A pale figure crouches between parked cars with an enormous mouth full of teeth.",false,"The jaws extend far beyond a human jawline. The figure is also supported by unnaturally long limbs."],["janitor","A call for help","A cleaner beside a bucket reaches forward with one hand, his other hand on a mop.",true,"The close hand looks large because it is nearest to you. You can trace it back to the same shoulder."],["bags","The shopping trip","Two women stand beside each other under warm lights carrying groceries.",true,"There are two separate people. Each arm belongs to a different side of a visible body. The bags account for the extra shapes."],["arms","The evening gown","A single figure in a black dress has two pairs of arms extending from one torso.",false,"Follow the four arms back to their source. There is only one torso. That rules out two people standing together."]]
 const order=[4,5,0,1,3,2]
 const titles=["Lluvia en el rellano","La cita tardía","Bajo el garaje","Una petición de ayuda","De compras","El vestido de noche"]
 const intro="Wait for visual evidence before following your first impulse. Practise six decisions without sound or a timer."
 const esScenes=[
  ['Una mujer espera junto a la ventana bajo la lluvia.','El brazo termina en la mano que sujeta el paraguas. La lluvia y la expresión de miedo no indican peligro.'],
  ['Una visita con traje de negocios.','La luz ilumina una superficie lisa donde debería estar la cara. El traje distrae la atención.'],
  ['Una figura agachada entre dos coches.','La mandíbula se extiende mucho más de lo normal. Mira también la longitud de las extremidades.'],
  ['Una persona acerca la mano junto al cubo y la fregona.','La mano parece grande por la perspectiva. Puedes seguir el brazo hasta el hombro.'],
  ['Dos compradoras traen bolsas.','Cada brazo corresponde a una de las dos personas. Las bolsas explican las formas que se superponen.'],
  ['Una invitada lleva un vestido negro.','Hay cuatro brazos y un solo torso. No puede tratarse de dos personas juntas.']
 ]
 const icons={enter:'M3 12h12m-5-5 5 5-5 5M16 3h5v18h-5',close:'M3 3h18v18H3zM12 3v18M5 12h4m6 0h4',next:'M3 12h18m-7-7 7 7-7 7',again:'M3 4v6h6M4 9a9 9 0 1 1 1 9',eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0'}
 const icon=k=>'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
 function mount(root){
  const marker=root.querySelector('.lv-tool')
  if(!marker||root.querySelector('.lift-training'))return
  const es=root.dataset.lang==='es',tr=(a,b)=>es?b:a
  const host=document.createElement('section')
  host.className='lift-training'
  host.setAttribute('aria-label',tr('Human or Monster?','¿Persona o monstruo?'))
  const el=host.attachShadow({mode:'open'})
  el.innerHTML=`<style>
   :host{display:block;margin:22px auto;width:100%;color:#f8fafc;font:500 16px/1.5 system-ui,sans-serif;text-align:left}
   *{box-sizing:border-box} [hidden]{display:none!important}
   .deck{border-radius:18px;background:var(--lv-surface,#172536);border:1px solid #ffffff40;overflow:hidden;box-shadow:0 7px 18px #0002}
   .art{display:flex;align-items:center;background:#080e16;min-width:0}.art img{display:block;width:100%;height:auto;max-height:410px;object-fit:contain}
   .panel{padding:clamp(16px,3vw,26px);align-self:center;min-width:0}
   h2{font:750 clamp(21px,3vw,27px)/1.2 system-ui,sans-serif;margin:8px 0;color:#fff;letter-spacing:-.02em}
   p{margin:0 0 16px;color:#f1f5f9;text-align:left;overflow-wrap:anywhere}
   .stat{display:flex;justify-content:space-between;gap:8px;font-weight:750;letter-spacing:.06em;font-size:13px;text-transform:uppercase;color:var(--lv-accent,#b6e2ff)}
   .actions{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr))}
   button{cursor:pointer;display:flex;justify-content:center;align-items:center;gap:7px;font:700 15px/1.3 system-ui,sans-serif;min-height:48px;border-radius:12px;padding:10px 7px;border:1px solid transparent;color:#061521;background:var(--lv-accent,#b6e2ff);transition:transform .12s;touch-action:manipulation}
   button:nth-child(2){border-color:#94a3b8;color:white;background:#172033}button:only-child{grid-column:1/-1}
   button:focus-visible{outline:3px solid white;outline-offset:3px}button:active{transform:scale(.97)}svg{flex:none}
   @media(min-width:820px){.deck.active{display:grid;grid-template-columns:minmax(0,1.26fr) minmax(300px,1fr)}}
   @media(max-height:480px) and (min-width:660px){.deck.active{display:grid;grid-template-columns:1fr 1fr}.panel{padding:15px}.art img{max-height:80svh}}
   @media(prefers-reduced-motion:reduce){button{transition:none}}
   </style><div class="deck"><div class="art" hidden><img alt=""></div><div class="panel"><div class="stat"><span></span><span></span></div><div aria-live="polite" aria-atomic="true"><h2></h2><p></p></div><div class="actions"></div></div></div>`
  const q=s=>el.querySelector(s),art=q('.art'),img=q('img'),actions=q('.actions'),deck=q('.deck')
  let list,pos,missed
  function draw(tag,score,heading,text,buttons,focus=true){
   q('.stat span').textContent=tag;q('.stat span+span').textContent=score
   q('h2').textContent=heading;q('p').textContent=text;actions.replaceChildren()
   for(const [symbol,label,act] of buttons){
    const b=document.createElement('button');b.type='button';b.innerHTML=icon(symbol);b.append(label)
    b.onclick=()=>{if(b.isConnected)act()};actions.append(b)
   }
   if(focus){actions.firstChild.focus({preventScroll:true});host.scrollIntoView({block:'nearest',behavior:'instant'})}
  }
  const start=(items,shuffle=true)=>{
   list=[...items];pos=0;missed=[]
   if(shuffle)for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
   deck.classList.add('active');art.hidden=false;show()
  }
  function show(){
   const id=list[pos],scene=scenes[id],tag=tr('Scene ','Escena ')+(pos+1)+' / '+list.length
   img.alt=tr(scene[2],esScenes[id][0]);img.src='/suzysays-the-last-elevator-'+scene[0]+'.webp'
   const decide=value=>{
    const correct=scene[3]===value
    if(!correct)missed.push(id)
    draw(tag,(pos+1-missed.length)+' / '+list.length,(correct?tr('Correct','Acierto'):tr('Missed','Fallo'))+' · '+(scene[3]?tr('Human','Persona'):tr('Monster','Monstruo')),tr(scene[4],esScenes[id][1]),[['next',pos+1===list.length?tr('See score','Ver resultado'):tr('Next scene','Siguiente escena'),()=>++pos<list.length?show():end()]])
   }
   draw(tag,(pos-missed.length)+' / '+list.length,tr(scene[1],titles[id]),tr('Would you let this passenger in?','¿Dejas entrar a esta visita?'),[['enter',tr('Let in','Dejar entrar'),()=>decide(true)],['close',tr('Close','Cerrar'),()=>decide(false)]])
  }
  function end(){
   art.hidden=true;deck.classList.remove('active')
   const btns=[['again',tr('Play again','Volver a jugar'),()=>start(order)]]
   if(missed.length)btns.unshift(['eye',tr('Retry mistakes','Revisar fallos'),()=>start(missed)])
   draw(tr('Round complete','Ronda completada'),'',(list.length-missed.length)+' / '+list.length+tr(' correct',' aciertos'),missed.length?tr('Try just the scenes you missed or shuffle all six.','Repasa los fallos o mezcla las seis escenas.'):tr('All clear. Try a shuffled round.','Todo en orden. Prueba otra vez con las escenas mezcladas.'),btns)
  }
  draw(tr('Illustrated practice','Práctica ilustrada'),tr('6 scenes','6 escenas'),tr('Human or Monster?','¿Persona o monstruo?'),tr(intro,'Observa el andén antes de abrir la puerta. Busca detalles imposibles y repasa solo los fallos al terminar.'),[['eye',tr('Start practice','Empezar práctica'),()=>start(order,false)]],false)
  marker.before(host)
 }
 function init(){document.querySelectorAll('.lv-page1').forEach(mount)}
 init();new MutationObserver(init).observe(document.body,{subtree:true,childList:true})
})()

// Two Steps Dark — one optional game inside the existing lift selector.
;(() => {
 const origin='https://lastelevator.app'
 const lesson=["Practice a single gate decision without the clock. One charge covers two steps.", "At a backup gate both visitors are doubles. When should the charge begin?", ["One step early", "On the first crossing"], 1, "The gate must cover both crossings. An early block runs out too soon."]
 const svg=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><path d="'+d+'"/></svg>'
 const play=svg('M6 3l14 9-14 9z'),cross=svg('M5 5l14 14M19 5L5 19')
 function mount(nav){
  if(nav.nextElementSibling?.classList.contains('tsd-entry'))return
  const es=nav.closest('[data-lang="es"]')!=null||location.pathname.startsWith('/es/')
  const [tip,q,answers,correct,why]=es?['Prueba la barrera de emergencia. Solo tienes una carga para dos pasos.','Si los dos visitantes son dobles, ¿cuándo activas la barrera?',['En el primer cruce','Un paso antes'],0,'El cierre debe cubrir los dos cruces. Si lo activas antes, entra el segundo doble.']:lesson
  const choose=(en,sp)=>es?sp:en
  const row=document.createElement('section')
  row.className='tsd-entry'
  row.innerHTML='<div><strong>Two Steps Dark</strong><div>'+tip+'</div></div><button type="button" class="tsd-open">'+play+choose('Play','Jugar')+'</button><details><summary>'+choose('One decision before you ride','Una decisión antes de bajar')+'</summary><div>'+q+'</div><div class="tsd-actions"></div><div role="status"></div></details>'
  const out=row.querySelector('[role=status]')
  answers.forEach((a,i)=>{
   const b=document.createElement('button')
   b.type='button'; b.innerHTML=svg('M4 12h16m-7-7 7 7-7 7')+a
   b.onclick=()=>{out.textContent=(i===correct?choose('Correct. ','Correcto. '):choose('Try again. ','Inténtalo de nuevo. '))+why}
   row.querySelector('.tsd-actions').append(b)
  })
  const launch=row.querySelector('.tsd-open')
  launch.onclick=()=>{
   if(document.querySelector('dialog.tsd-stage'))return
   const dialog=document.createElement('dialog')
   dialog.className='tsd-stage';dialog.setAttribute('aria-label','Two Steps Dark')
   dialog.innerHTML='<div class="tsd-tools"><strong>Two Steps Dark</strong><button type="button" class="tsd-close">'+cross+choose('Exit','Salir')+'</button></div><div class="tsd-screen"><div class="tsd-progress"><span role="status"></span><button type="button" hidden>'+play+choose('Retry','Reintentar')+'</button></div></div>'
   document.body.append(dialog)
   const panel=dialog.querySelector('.tsd-screen'),loading=panel.firstChild,retry=loading.querySelector('button'),status=loading.firstChild
   let frame,timer,limit
   function stop(){clearInterval(timer);clearTimeout(limit)}
   function error(){stop();frame?.remove();loading.hidden=false;retry.hidden=false;status.textContent=choose('The lift did not respond.','El ascensor no responde.')}
   function ping(){frame.contentWindow?.postMessage({type:'two-steps:start'},origin)}
   function rx(e){
    if(e.origin!==origin||e.source!==frame?.contentWindow)return
    if(e.data?.type==='two-steps:error')error()
    if(e.data?.type==='two-steps:ready'){stop();loading.hidden=true;frame.focus()}
   }
   function start(){
    stop();frame?.remove();loading.hidden=false;retry.hidden=true
    status.textContent=choose('Calling the lift…','Llamando al ascensor…')
    frame=document.createElement('iframe')
    frame.title='Two Steps Dark';frame.referrerPolicy='strict-origin-when-cross-origin'
    frame.src=origin+'/player/two-steps-dark/'
    frame.onload=ping;panel.append(frame)
    timer=setInterval(ping,300);limit=setTimeout(error,16000)
   }
   const watch=new MutationObserver(()=>{if(!nav.isConnected&&dialog.open)dialog.close()})
   watch.observe(document.body,{subtree:true,childList:true})
   retry.onclick=start
   dialog.querySelector('.tsd-close').onclick=()=>dialog.close()
   dialog.onclose=()=>{
    watch.disconnect();stop();removeEventListener('message',rx);frame?.remove();dialog.remove()
    if(launch.isConnected)launch.focus({preventScroll:true})
   }
   addEventListener('message',rx)
   dialog.showModal();start()
  }
  nav.after(row)
 }
 function init(){
  const menus=document.querySelectorAll('.lv .lv-nav')
  if(!menus.length)return
  if(!document.getElementById('tsd-style')){
   const style=document.createElement('style')
   style.id='tsd-style'
   style.textContent='.lv .tsd-entry{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 16px;align-items:center;padding:16px;margin:12px 0 22px;border:1px solid var(--lv-accent);border-radius:14px;background:var(--lv-surface);color:#f7f7fa;font-size:15px;line-height:1.52;text-align:left}.lv .tsd-entry strong,.lv .tsd-entry summary{color:var(--lv-accent)}.tsd-entry details{grid-column:1/-1}.tsd-entry summary{cursor:pointer;min-height:44px;padding:10px 0}.tsd-actions{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.lv .tsd-entry button,.tsd-stage button{font:inherit;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid #ffffff70;color:white;background:#21242b;min-height:44px;min-width:44px;border-radius:10px;padding:8px 14px;cursor:pointer}.lv .tsd-entry .tsd-open{background:var(--lv-accent);color:#121216;font-weight:700}.tsd-entry button:focus-visible,.tsd-entry summary:focus-visible,.tsd-stage button:focus-visible{outline:3px solid #83dfff;outline-offset:2px}.tsd-entry button:active,.tsd-stage button:active{transform:scale(.96)}.tsd-stage[open]{display:grid;grid-template-rows:48px minmax(0,1fr);position:fixed;inset:0;margin:auto;border:0;padding:0;width:min(1120px,100vw,calc((100dvh - 48px)*16/9));max-width:100vw;max-height:100dvh;overflow:hidden;background:#101317;color:white;border-radius:12px;font:16px/1.3 system-ui}.tsd-stage::backdrop{background:#020306ef}.tsd-stage .tsd-tools{display:flex;justify-content:space-between;align-items:center;padding:0 8px 0 16px}.tsd-screen{position:relative;width:100%;aspect-ratio:16/9}.tsd-stage iframe,.tsd-progress{position:absolute;inset:0;width:100%;height:100%;border:0}.tsd-progress{background:#101317;z-index:1;display:grid;gap:12px;place-content:center}.tsd-stage [hidden]{display:none}html:has(.tsd-stage[open]){overflow:hidden}@media(max-width:700px),(max-height:550px){.tsd-stage[open]{width:100vw;height:100dvh;border-radius:0}.tsd-screen{height:100%;aspect-ratio:auto}}@media(max-width:480px){.lv .tsd-entry{grid-template-columns:1fr}}'
   document.head.append(style)
  }
  menus.forEach(mount)
 }
 init();new MutationObserver(init).observe(document.body,{subtree:true,childList:true})
})()

