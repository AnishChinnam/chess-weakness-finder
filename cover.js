// The artwork is isolated from the app so the first action works without a framework.
(() => {
 const base=new URL(".",document.currentScript.src);
 const type=new FontFace("CoverDisplay","url("+new URL("display.ttf",base)+")");
 document.fonts.add(type);
 type.load().catch(()=>{ /* system fallback keeps the title visible offline */ });
 customElements.define("project-cover",class extends HTMLElement {
  connectedCallback(){
   if(this.shadowRoot)return;
   const root=this.attachShadow({mode:'open'});
   root.innerHTML=`<style>
    :host{display:block;isolation:isolate;position:relative;z-index:40;background:#100d1e;color:#fff3e1;overflow:hidden;font:500 16px/1.4 system-ui,sans-serif}
    *{box-sizing:border-box}
    section{height:100vh;height:100svh;min-height:480px;position:relative;overflow:hidden}
    .frame,.art,.beam,.front,.photo{position:absolute;inset:0;pointer-events:none}
    .frame{overflow:hidden}
    .title{position:absolute;inset:10% 0 auto;text-align:center;letter-spacing:-.052em;font-family:CoverDisplay,Georgia,serif;font-weight:400;line-height:.98;white-space:nowrap;margin:0}

    .actions{display:flex;align-items:center;gap:clamp(14px,2vw,36px)}
    .shortcut{font:500 15px/1.25 system-ui,sans-serif;color:inherit;white-space:nowrap;text-decoration:none;position:relative;padding:12px 0}
    .shortcut:after{content:'';position:absolute;bottom:6px;left:0;right:0;height:1px;background:currentColor;transform-origin:left;transform:scaleX(.28)}
    .shortcut:focus-visible:after{transform:scaleX(1)}
    .foot button{box-shadow:0 4px 20px #040e1814}
    @media(prefers-reduced-motion:no-preference){.shortcut:after{transition:transform .32s ease}}
    @media(max-width:820px){.foot{flex-direction:column;gap:14px}.foot p{text-align:center}}
    @media(max-width:450px){.shortcut{font-size:13px}.foot button{gap:9px;padding:13px 15px;font-size:14px}.actions{gap:16px}}
    @media(max-width:359px){.actions{gap:10px}.foot button{font-size:13px;padding:10px 11px}.shortcut{font-size:12px}}
    .beam{background:linear-gradient(108deg,transparent 26%,#fff3da0a 40%,#fff9df52 50%,#fff8e00a 58%,transparent 72%);transform:translateX(-120%);z-index:3}
    .foot{position:absolute;inset:auto 5% max(5%,env(safe-area-inset-bottom)) 5%;display:flex;align-items:center;justify-content:space-between;gap:18px;z-index:4}
    .foot p{margin:0;text-align:left;font:450 clamp(16px,1.45vw,23px)/1.35 system-ui,sans-serif;max-width:32ch;text-wrap:balance}
    button{background:#fff3e1;color:#100d1e;border:none;border-radius:60px;cursor:pointer;display:inline-flex;align-items:center;gap:24px;padding:16px 23px;font:600 15px/1.2 system-ui,sans-serif;white-space:nowrap}
    button span{font-size:20px;font-weight:400}
    button:focus-visible{outline:3px solid #fff3e1;outline-offset:5px}
    .frame:after{content:"";position:absolute;inset:60% 0 0;background:linear-gradient(transparent,#100d1e 99%);pointer-events:none}
    @media(max-width:650px){.foot{flex-direction:column;gap:20px;bottom:6%}.foot p{text-align:center}.title{top:18%}button{padding:14px 20px}}
    @media(prefers-reduced-motion:no-preference){
      .beam{animation:cross 1.85s .3s cubic-bezier(.32,.1,.32,1) both}
      .title{animation:rise 1.1s cubic-bezier(.19,.82,.26,1) backwards}
      .foot{animation:rise .85s .22s cubic-bezier(.19,.82,.26,1) backwards}
      button span{transition:transform .3s}

      @keyframes cross{from{transform:translateX(-115%)}to{transform:translateX(115%)}}
      @keyframes rise{from{opacity:0;transform:translateY(30px)}}
      @supports(animation-timeline:view()){
        .frame{animation:drift linear both;animation-timeline:view();animation-range:exit 0% exit 100%}
        @keyframes drift{to{transform:translateY(7%)}}
      }
    }

    .frame{background:radial-gradient(ellipse at 32% 35%,#673d73,#23162f 47%,#100d1e 75%)}
    .photo,.front{inset:auto;width:max(111vw,155svh);aspect-ratio:2;top:25%;left:52%;transform:translateX(-50%);background:url("${new URL('knight.jpg',base)}") center/100% 100% no-repeat}
    .photo{mask-image:linear-gradient(transparent,#000 34%)}
    .title{top:0;font-size:min(28vw,37svh);line-height:1;letter-spacing:-.082em}
    .title span{display:block;position:relative;font:500 clamp(21px,3.5vw,60px)/1.2 system-ui,sans-serif;letter-spacing:-.04em;text-align:left;margin-left:6%}
    .photo{mask-image:linear-gradient(transparent,#000 34%)}
    .front{clip-path:polygon(45.4% 1%,48% 5%,52% 3%,55% 2%,61% 8%,63% 13%,66% 21%,68% 30%,67% 45%,65% 56%,61% 63%,61% 71%,65% 80%,66% 100%,37% 100%,38% 80%,41% 70%,41% 59%,49% 37%,46% 35%,42% 39%,41% 44%,37% 43%,36% 36%,42% 18%,42% 13%,44% 10%,43.7% 3%,45.4% 7%)}
    @media(max-width:750px){.title{font-size:min(36vw,21svh);top:15%}.title span{position:absolute;bottom:106%;width:100%;margin:0;text-align:center;font-size:min(6.5vw,4svh)}.photo,.front{width:140svh;top:calc(15% + min(27vw,16svh))}}


    .mast,.facts{position:absolute;left:5%;right:5%;display:flex;align-items:center;justify-content:space-between;z-index:5;font:500 clamp(13px,1.05vw,17px)/1.2 system-ui,sans-serif;letter-spacing:-.018em}
    .mast{top:max(1.6%,env(safe-area-inset-top))}
    .mast span,.mast a{display:inline-flex;align-items:center;gap:10px}
    .mast a{color:inherit;text-decoration:none;min-height:42px}
    .mast svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}
    .mast a svg{width:17px;height:17px}
    .facts{bottom:max(3%,env(safe-area-inset-bottom));padding-top:clamp(12px,2svh,24px);border-top:1px solid color-mix(in srgb,currentColor 32%,transparent)}
    .facts span{display:inline-flex;gap:10px;align-items:center}
    .facts svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:1.55;stroke-linecap:round;stroke-linejoin:round}
    .foot{bottom:12%;gap:20px}
    .foot p{font:500 clamp(22px,2.5vw,50px)/1.09 system-ui,sans-serif;letter-spacing:-.045em;max-width:26ch;text-wrap:balance}
    .foot button{border-radius:9px;position:relative;overflow:hidden;padding:17px 23px}
    .foot button:before{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 20%,#fff7,transparent 75%);transform:translateX(-110%)}
    .foot .shortcut{font-size:15px}
    .mast a,.actions :is(button,a){min-height:44px;box-sizing:border-box}
    .actions a{display:inline-flex;align-items:center}
    .mast:focus-within,.foot:focus-within{animation:none}
    :is(a,button):focus-visible{outline:3px solid currentColor;outline-offset:3px;box-shadow:0 0 0 4px #fff,0 0 0 6px #111;transition:none}
    .shortcut:focus-visible:after{transition:none}
    section:after{content:"";position:absolute;inset:49% 0 0;background:linear-gradient(transparent,#100d1e 84%);pointer-events:none}
    @media(prefers-reduced-motion:no-preference){
      .mast{animation:rise .65s ease-out backwards}
      .facts span{animation:rise .7s .38s cubic-bezier(.2,.75,.2,1) backwards}
      .facts span:nth-child(2){animation-delay:.48s}
      .facts span:nth-child(3){animation-delay:.58s}
      @media(hover:hover) and (pointer:fine){
        .shortcut:hover:after{transform:scaleX(1)}
        button:hover span{transform:translateY(3px)}
        .foot button:hover:before{transform:translateX(110%);transition:transform .38s}
      .mast a svg{transition:transform .2s}
      .mast a:hover svg{transform:translate(2px,-2px)}
      }
    }
    @media(max-width:820px){
      .mast{top:max(6px,env(safe-area-inset-top));font-size:13px}
      .mast svg{width:21px}
      .foot{bottom:13%;gap:15px}
      .foot p{font-size:clamp(20px,5.6vw,27px);max-width:27ch}
      .facts{font-size:clamp(11px,3.1vw,14px);gap:10px;text-align:center;align-items:start}
      .facts span{flex:1;flex-direction:column;gap:5px;text-wrap:balance}
      .facts svg{width:16px;height:16px}
      .foot button{padding:14px 15px;font-size:14px}
      .foot .shortcut{font-size:13px}
    }
    @media(max-height:700px) and (max-width:820px){.facts svg{display:none}.facts{padding-top:9px}.foot p{font-size:18px}.foot{gap:10px}}
    @media(max-height:570px){.facts{display:none}.foot{bottom:5%}.mast{top:0}.foot p{font-size:18px}}
    @media(max-width:360px){.foot button{padding:13px 10px;font-size:13px}.actions{gap:10px}}
@media(min-width:751px){.title{top:3%}.title span{font-size:clamp(21px,3vw,54px);margin-left:5%}}@media(prefers-reduced-motion:no-preference){
    .actions button{transition:translate 140ms ease-out,scale 150ms ease-out,background-color 160ms}
    .actions button:active{scale:.97;transition-duration:150ms}
   }
    @media(min-width:900px) and (min-aspect-ratio:6/5){
      .title{top:15%;left:4%;text-align:left;font-size:min(23vw,34svh)}
      .title span{margin-left:1%;font:italic 400 min(5.7vw,8svh)/1.05 Georgia,serif;letter-spacing:-.06em}
      .photo,.front{top:10%;left:72%;width:max(109vw,169svh)}
      .photo{mask-image:linear-gradient(transparent,#000 18%),linear-gradient(90deg,transparent 8%,#000 44%);mask-composite:intersect}
      .foot p{max-width:22ch}
    }
    @media(prefers-reduced-motion:no-preference){
      .beam{display:none}
      .frame{animation:brush 1.15s cubic-bezier(.35,.05,.15,1) backwards}
      @keyframes brush{
        from{clip-path:polygon(0 0,-30% 0,-10% 10%,-24% 20%,0 29%,-18% 40%,-3% 54%,-25% 63%,-5% 76%,-27% 84%,-4% 95%,-21% 100%,0 100%)}
        to{clip-path:polygon(0 0,100% 0,120% 10%,106% 20%,130% 29%,112% 40%,127% 54%,105% 63%,125% 76%,103% 84%,126% 95%,109% 100%,0 100%)}
      }
    }
</style><section aria-label="Chess Weakness Finder"><div class="frame"><div class="photo"></div><div class="title" role="heading" aria-level="1">Chess<span>Weakness Finder</span></div><div class="front"></div></div>
   <div class="mast"><span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 21h16M6 18c0-5 6-5 6-10l-6 5-3-3 6-7 5 1 3-2v4q5 5 1 12H6Z"/></svg>Chess training</span><a href="https://github.com/AnishChinnam/chess-weakness-finder" target="_blank" rel="noopener">Source code<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></a></div><div class="beam"></div><div class="foot"><p>Replay your turning points. Train the moves you missed.</p><div class="actions"><button type="button">Analyze games <span aria-hidden="true">↓</span></button><a class="shortcut" href="./review.html">Game review ↗</a></div></div><div class="facts"><span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 21h14M7 18l2-7-4-2V3h3v3h3V3h2v3h3V3h3v6l-4 2 2 7H7Z"/></svg>Stockfish analysis</span><span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 4h18v16H3zM9 4v16m6-16v16M3 9h18M3 15h18"/></svg>300 games studied</span><span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h18v15H3zM3 10h18M7 3v5m10-5v5M8 15l3 3 5-5"/></svg>7-day drills</span></div></section>`;
   const button=root.querySelector('button');
   const go=(e)=>{
    const target=document.querySelector(this.getAttribute('target')||'.wrap');
    if(!target)return;
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    target.scrollIntoView({behavior:e.detail===0||matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});
   };
   button.onclick=go;
   import(new URL("entrance.js",base).href).then(({mount})=>{
     if(this.isConnected)this.release=mount(this);
   }).catch(()=>{ /* The static cover and native jump remain usable offline. */ });


  }
  disconnectedCallback(){this.release?.()}
 });
})();
