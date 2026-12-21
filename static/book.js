// Keep the reader's choice across the report, game review and reference pages.
function syncSurface(){
  if(document.body.classList.contains('review'))return;
  try{
    const surface=JSON.parse(localStorage.getItem('cwf-appearance-v1')||'{}').surface;
    document.body.dataset.surface=['charcoal','midnight'].includes(surface)?surface:'light';
  }catch{document.body.dataset.surface='light'}
}
syncSurface();
addEventListener('pageshow',syncSurface);
addEventListener('storage',syncSurface);

// Register from every entry point, including About and Privacy. A history
// restore from the same release must preserve the active game and form state.
if ('serviceWorker' in navigator) {
  const release = 21;
  const workers = navigator.serviceWorker;
  workers.register('./sw.js', {updateViaCache:'none'}).catch(()=>{});
  let reloading = false;
  function checkRestoredPage(){
    const worker = workers.controller;
    if (!worker || !navigator.onLine || reloading) return;
    const channel = new MessageChannel();
    channel.port1.onmessage = ({data})=>{
      channel.port1.close();
      if (!reloading && data?.release > release) {
        reloading = true;
        location.reload();
      }
    };
    worker.postMessage('cwf-release',[channel.port2]);
  }
  addEventListener('pageshow', event=>{
    if(event.persisted || performance.getEntriesByType('navigation')[0]?.type==='back_forward') checkRestoredPage();
  });
}

// A small viewing-angle change on the photograph, independent of the controls.
const cover=document.querySelector('#home .hero-copy');
if(cover){
  const photo=cover.querySelector('.knight');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let x=0,y=0,frame=0;
  function paint(){
    frame=0;
    photo.style.transform=reduce.matches?'none':
      'perspective(950px) scale(1.09) rotateX('+(-y*6)+'deg) rotateY('+x*7+'deg)';
    photo.style.setProperty('--shine',(x*44)+'%');
  }
  function reset(){x=0;y=0;paint()}
  cover.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch'||reduce.matches)return;
    const box=cover.getBoundingClientRect();
    x=(event.clientX-box.left)/box.width-.5;
    y=(event.clientY-box.top)/box.height-.5;
    if(!frame)frame=requestAnimationFrame(paint);
  });
  cover.addEventListener('pointerleave',reset);
  reduce.addEventListener('change',reset);
  reset();
}
