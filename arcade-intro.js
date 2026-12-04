/* Zika Fighter - jingle ZIKACOM automatiquement joué si le moteur l'autorise.
   Le fondu suit audio.currentTime. Un navigateur qui bloque autoplay affiche un déblocage explicite,
   au lieu de sauter silencieusement le jingle. */
(() => {
  'use strict';
  if(document.getElementById('zf-intro')) return;
  const overlay=document.createElement('div');
  overlay.id='zf-intro';
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-label','Introduction Zika Fighter');
  overlay.innerHTML=[
    '<div class="zf-screen zf-legal" id="zf-legal" aria-label="Crédits de lancement ZIKAPCOM">',
      '<canvas id="zf-legal-canvas" width="1448" height="1086" aria-hidden="true"></canvas>',
    '</div>',
    '<div class="zf-screen zf-splash" id="zf-splash" hidden>',
      '<div class="zf-zikacom-official" aria-label="ZIKAPCOM"><img id="zf-zikapcom-logo" src="./assets/zikapcom-logo.png" alt="ZIKAPCOM"></div>',
      '<div class="zf-zikacom-shine" aria-hidden="true"><img src="./assets/zikapcom-logo.png" alt=""></div>',
      '<button type="button" class="zf-unlock-sound" id="zf-unlock-sound" hidden>ACTIVER LE SON POUR LANCER LE JEU</button>',
      '<p id="zf-sound-error" class="zf-sound-error" hidden>Jingle introuvable : assets/zikacom-intro.mp3</p>',
    '</div>',
    '<div class="zf-screen zf-cinematic" id="zf-cinematic" hidden aria-label="Animation du titre Zika Fighter">',
      '<canvas id="zf-cinematic-canvas" width="640" height="480" aria-hidden="true"></canvas>',
    '</div>',
    '<div class="zf-screen zf-title" id="zf-title" hidden>',
      '<canvas id="zf-title-canvas" width="640" height="480" aria-hidden="true"></canvas>',
      '<button type="button" class="zf-start" id="zf-start" aria-label="Menu du jeu">MENU</button>',
    '</div>',
    '<div class="zf-screen zf-options" id="zf-options" hidden aria-label="Option Mode">',
      '<canvas id="zf-options-canvas" width="1448" height="1086" aria-label="Options de Zika Fighter"></canvas>',
    '</div>'
  ].join('');
  document.body.appendChild(overlay);
  // L'interface historique reste invisible jusqu'à ce que la véritable
  // introduction ait été construite et montée au-dessus de la page.
  document.documentElement.classList.add('zf-intro-booted');
  const zikapcomLogo=document.getElementById('zf-zikapcom-logo');
  zikapcomLogo.addEventListener('error',()=>{
    // Text fallback until approved PNG is added to assets.
    overlay.classList.add('zf-zikapcom-fallback');
  });
  for(const [filename,cls] of [['zikacom-splash.png','zf-splash-ready'],['zika-fighter-title.png','zf-title-ready']]){
    const img=new Image();
    img.onload=()=>{if(img.naturalWidth>0)overlay.classList.add(cls);};
    img.src='./assets/'+filename;
  }
  // Animation par palette de pixels : seuls les tons or changent, pas les contours bleus.
  const logoImage=document.getElementById('zf-zikapcom-logo');
  let paletteCanvas=null,paletteCtx=null,paletteBase=null,paletteRendered=false;
  function preparePalette(){
    try{
      const source=document.createElement('canvas');
      const scale=Math.min(1,700/logoImage.naturalWidth);
      source.width=Math.max(1,Math.round(logoImage.naturalWidth*scale));
      source.height=Math.max(1,Math.round(logoImage.naturalHeight*scale));
      const ctx=source.getContext('2d',{willReadFrequently:true});
      if(!ctx)return;
      ctx.drawImage(logoImage,0,0,source.width,source.height);
      const raw=ctx.getImageData(0,0,source.width,source.height);
      // Recadrage du logo sur ses pixels colorés pour éviter les grandes marges noires du PNG.
      let x0=source.width,y0=source.height,x1=0,y1=0;
      for(let y=0;y<source.height;y++)for(let x=0;x<source.width;x++){
        const p=(y*source.width+x)*4;
        if(raw.data[p+3]>90&&Math.max(raw.data[p],raw.data[p+1],raw.data[p+2])>75){
          x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
        }
      }
      if(x1<=x0||y1<=y0)return;
      const pad=5,w=x1-x0+1+pad*2,h=y1-y0+1+pad*2;
      paletteCanvas=document.createElement('canvas');
      paletteCanvas.width=w;paletteCanvas.height=h;
      paletteCanvas.className='zf-palette-canvas';
      paletteCtx=paletteCanvas.getContext('2d',{willReadFrequently:true});
      if(!paletteCtx){paletteCanvas=null;return;}
      paletteCtx.drawImage(source,x0-pad,y0-pad,w,h,0,0,w,h);
      paletteBase=paletteCtx.getImageData(0,0,w,h);
      // Supprimer seulement les pixels noirs du fond. Garder les contours bleus.
      for(let p=0;p<paletteBase.data.length;p+=4){
        const r=paletteBase.data[p],g=paletteBase.data[p+1],b=paletteBase.data[p+2];
        if(Math.max(r,g,b)<25)paletteBase.data[p+3]=0;
      }
      paletteCtx.putImageData(paletteBase,0,0);
      logoImage.hidden=true;
      logoImage.parentElement.appendChild(paletteCanvas);
      document.querySelector('.zf-zikacom-shine').style.display='none';
      overlay.classList.add('zf-palette-ready');
    }catch(err){paletteCanvas=null;paletteCtx=null;paletteBase=null;}
  }
  if(logoImage.complete&&logoImage.naturalWidth)preparePalette();
  else logoImage.addEventListener('load',preparePalette,{once:true});
  function renderPalette(t){
    if(!paletteCtx||!paletteBase)return;
    const active=t>=2.46&&t<=3.03;
    if(!active&&paletteRendered===false)return;
    paletteRendered=active;
    const out=new ImageData(new Uint8ClampedArray(paletteBase.data),paletteBase.width,paletteBase.height);
    if(active){
      const progress=(t-2.46)/.57;
      const travel=progress<.5?progress*2:(1-progress)*2;
      const eased=travel*travel*(3-2*travel);
      const center=.93-.86*eased;
      for(let y=0;y<out.height;y++){
        const distance=Math.abs((y+.5)/out.height-center);
        const stripe=Math.exp(-Math.pow(distance/.20,2));
        for(let x=0;x<out.width;x++){
          const p=(y*out.width+x)*4;
          const r=paletteBase.data[p],g=paletteBase.data[p+1],b=paletteBase.data[p+2];
          if(r>95&&g>60&&r>b*1.45&&g>b*1.3){
            const a=stripe*.90;
            const targetR=255,targetG=248,targetB=185;
            out.data[p]=r+(targetR-r)*a;
            out.data[p+1]=g+(targetG-g)*a;
            out.data[p+2]=b+(targetB-b)*a;
          }
        }
      }
    }
    paletteCtx.putImageData(out,0,0);
  }
  const legal=document.getElementById('zf-legal');
  const legalCanvas=document.getElementById('zf-legal-canvas');
  const legalCtx=legalCanvas.getContext('2d',{alpha:false});
  const approvedLegal=new Image();
  approvedLegal.src='https://static.wixstatic.com/media/685632_10295a3ce7ed4ea392f845c0a243472f~mv2.png';
  approvedLegal.onerror=()=>{if(!approvedLegal.src.includes('approved-legal.svg'))approvedLegal.src='./assets/approved-legal.svg';};
  approvedLegal.addEventListener('load',()=>{if(phase==='legal'||phase==='legal-preview')drawLegalFrame(phase==='legal-preview'?1.5:(performance.now()-legalStartedAt)/1000);});
  const splash=document.getElementById('zf-splash');
  const title=document.getElementById('zf-title');
  const optionsScreen=document.getElementById('zf-options');
  const optionsCanvas=document.getElementById('zf-options-canvas');
  const optionsCtx=optionsCanvas.getContext('2d',{alpha:false});
  const approvedOptions=new Image();
  approvedOptions.crossOrigin='anonymous';
  approvedOptions.src='https://static.wixstatic.com/media/685632_9ffbfcbed80e4abfac3914d16b94a23e~mv2.png';
  approvedOptions.onerror=()=>{if(!approvedOptions.src.includes('approved-options.svg'))approvedOptions.src='./assets/approved-options.svg';};
  approvedOptions.addEventListener('load',()=>{if(phase==='options')renderOptions();});
  optionsCanvas.setAttribute('tabindex','0');
  optionsCanvas.setAttribute('role','application');
  optionsCanvas.setAttribute('aria-label','Options Zika Fighter : flèches pour naviguer, gauche/droite pour régler, Entrée pour tester et Échap pour revenir');
  const titleCanvas=document.getElementById('zf-title-canvas');
  const titleCtx=titleCanvas.getContext('2d',{alpha:false});
  const OPTIONS_STORAGE_KEY='zikafighter-options-v2';
  const defaultSettings={difficulty:3,timeLimit:true,players:1,controlPreset:0,controlPresetP2:0,stereo:true,musicTest:10,seTest:0,musicVolume:7,fxVolume:8,turbo:3};
  let settings={...defaultSettings};
  try{
    const saved=JSON.parse(localStorage.getItem(OPTIONS_STORAGE_KEY)||'null');
    if(saved&&typeof saved==='object'){
      for(const key of Object.keys(defaultSettings)){
        if(typeof saved[key]===typeof defaultSettings[key])settings[key]=saved[key];
      }
    }
  }catch(_){}
  const persistSettings=()=>{
    try{localStorage.setItem(OPTIONS_STORAGE_KEY,JSON.stringify(settings));}catch(_){}
    window.ZikaFighterSettings={...settings};
    window.dispatchEvent(new CustomEvent('zika:settings-changed',{detail:{...settings}}));
  };
  persistSettings();
  let titleSelection=0,optionSelection=0,optionsFrame=0;
  // Etape distincte avant le choix TURBO / NORMAL / OPTION.
  let titleMenuOpen=false;
  let battleSubmenuOpen=false,battleSelection=0,pendingGameMode='turbo';
  let musicTestAudio=null,seTestAudio=null;

  let titleFrame=0;
  const cinematic=document.getElementById('zf-cinematic');
  let cinematicFrame=null;
  let titleVisualStartedAt=0;
  const CINEMATIC_LENGTH=5.40;
  const startButton=document.getElementById('zf-start');
  const unblock=document.getElementById('zf-unlock-sound');
  const errorText=document.getElementById('zf-sound-error');
  const audio=new Audio('./assets/zikacom-intro.mp3');
  audio.preload='auto';
  audio.load();
  audio.volume=.95*Math.max(0,Math.min(10,settings.musicVolume))/10;
  window.addEventListener('zika:settings-changed',event=>{
    audio.volume=.95*Math.max(0,Math.min(10,event.detail.musicVolume))/10;
  });
  const music=window.ZikaArcadeAudio;
  // Déplacement : bruitage WAV fourni par l'utilisateur, compressé en MP3 pour le web.
  const cursorMoveSound=new Audio('data:audio/mpeg;base64,SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAzAAAAAAAAAAAAAAD/81jAAAAAAAAAAAAASW5mbwAAAA8AAAASAAAFxAArKysrKzg4ODg4OEREREREUVFRUVFRXV1dXV1qampqamp2dnZ2doODg4ODg4+Pj4+PnJycnJycqKioqKiotbW1tbXBwcHBwcHOzs7Oztra2tra2ufn5+fn8/Pz8/Pz//////8AAAAATGF2YzYxLjE5AAAAAAAAAAAAAAAAJAP3AAAAAAAABcRZB7PMAAAAAAAAAAAAAAD/8yjEAAo4BeIWAEYAZBUogTRgW84kvKEzFqnBg+soMOH9/Hvz//OJR//3nP//9JD9+cP6ZBYEgLGEEPaiIK7ZC1ePvp6im1//8yjEEgnIAgFMCEQA5DFmuT9SPp/7f/+kPIf9rHD63izlVRU5EWXHiiirJ19s7nbavjHCjXlJAXsDQtZK9db21foFhOinuT//8yjEJQvQBgFFQBAAs/2q2ue98IIJBVXwAkBu7sG+Ke6AOwA3+Wi8QQPTAICACifJxFMrgepcDUGIwEBvsm9xnSHDNE6Xv3v/8yjEMBbSXpgBjaAA8fRFSsRInSJ/6kDTkkPAYrBEEK5o3//6aHN1LR////UtFInD+3//yjRVRNVxytgOMIaXgAJEeKLJPRT/8yjEDxDq+tpfzWgCVIospKijWj6yVBMkq30f62f+Owoo////RE1Fqj///+S5Cd////ULIt////iAHUf///ojFPJBxxAOKEX/8yjEBg3a9tZeUNoykoAKf8IqEsUcm5Z1CEB9+6HTs67pfyc3tt9f/zAo///9fK3////kmUv///5s////85VS22AWuiiwABD/8yjECQ6pStpeQwR0PD1aso1HieZabWRPLU20fUjcgwX76nULjj1bKR2cyp8EL6Klmqln/8WNY7///1k//0KBgQEAQuAAyGr/8yjECQ8C+qkemCgSWpeo6DWqCJMXUuktSCaH/+bDF////TFmiaf///WoO8V7///+sXaH///5wN0V0v///yBqAEggCyAHd4D/8yjECA6q+rZeoA+gKj/3QXV3NOtAzBoxFGRfrf6zNJatD5Hkl////FoHl+jckMr1f//+MFv///4LyX///8stAPACqgGL4Az/8yjECA2S9rG+oA+gH/6qrJ9egZggSjQfVR76SC6SF/j+bft6//1CnL7fEJyt///8Vf///41b//9fx5UEAiCiATF//X2fWtH/8yjEDAzCjpz0oAWgUaF8BzUHGDZFWzrUnqZrqr+Rrf/v/9AV4b//Vv///4sf///+C//rBAcACmgAYKm//r2qzVwKRB2TYur/8yjEFAyKjpz+mAug2dJa7aCkKnv8xPf///eOsemf+IN////CP///+Dj0qgA2C5ahtgA3//rSd3IQhO+9un27LJA+OnI90+3/8yjEHAwijsm+UA+i/8R37LZYmf//v288JBad///7KBFqcE26/vAA7///KYwiUICij6GWtJUMrqyOtAoMXdW3te3/UIjtHWn/8yjEJgyqjqx+K0rgT//3f///+Ev///8QLQA4BdvhdgAN2RjjzbqwVgOtfOU1WOmo6sbf4lEqOrHTUZJt1+yOawkApd/9f///8yjELgxhSqW+EBQMD//5ZQULRdvAB0GAaGN/6CCCDf0Cp////0A+EBBm9NBBBBBBv9BBH/6aaaaf00000xBTQEHf+tUJQUn/8yjENwzSIsB+AprGAAJ/n/W1rWjPnymEmOEFQVBUFQafiYGg7+z/BkNAqCrvg0DWWBoGg75YS5Y9//IqKEH/////xUWaaWL/8yjEPgyYcnw+CB5En/8V////+LC7DISFhURmRguIRUVEdUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/8yjERggYASQMAES4VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=');
  cursorMoveSound.preload='auto';
  cursorMoveSound.volume=1;
  cursorMoveSound.load();
  // Validation fournie par l'utilisateur (WAV original converti en MP3 compact).
  const cursorConfirmSound=new Audio('data:audio/mpeg;base64,SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAzAAAAAAAAAAAAAAD/40TAAAAAAAAAAAAASW5mbwAAAA8AAAAOAAAGAAAwMDAwMDAwQEBAQEBAQFBQUFBQUFBgYGBgYGBgcHBwcHBwcICAgICAgICQkJCQkJCQoKCgoKCgoKCwsLCwsLCwwMDAwMDAwNDQ0NDQ0NDg4ODg4ODg8PDw8PDw8P////////8AAAAATGF2YzYxLjE5AAAAAAAAAAAAAAAAJAN4AAAAAAAABgBLOp2+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/4yTEAAAAA0gAAAAAAEJLNFKAFQH8SQJlQ/oQWOK2/mYEYULVwuONENVhYyAauwUUPhtIWjixjHpMQFXyDvMC4smT40UfyJlAghbFmClDE1OGJcDV/8XGb34yS0f/63b/4yTEUwAAA0gAAAAAW9NNl/okd/5+7LP//+v//9/+XQmCWADMgWkiZsQu5mVRc+cHMNiOHyDVRgMBEMcAw0ewAgIHvBqsAgBpkhgoExGhmagYDAId4BgACClxax5m58P/4yTEpgAAA0gBQAAA8R4iCg2GIIRD1g1B7bnAsC5ggXzYgQgw1+GMT7eSZPyLk+bjloP9yBmVvUQEcaBPuyeke/JU9z7emQx00ooEBA6ro/vhg57cp/xGAQgADh5g6wn/4yTE+Rlx4oWTj6gAQAMQYYC1BEQIRJbQnwc7zIZYQG6aaYhUDHpADmJSFCghvjVgLBgPp4AY7jNk+ISjlESIb83dDIERJg9wc4nsh4zaXNRmtReIsicIEQ3/+gAsGDH/4yTE5iK6MnQrkqgAOTRPJpJYSFCZX+EhQ27/zBaKqKnRMtP/7f8pEIv/KaTzhP/8svpkSV/mJ///XaXiYjukycM/g9+ruP9gVx9VWWiKMBhiwChxEIsgoBGsDYEF1R//4yTEriIrHoWVjaAAJwVuISCVJFtRDmWgnAiVAzYEaJAC+EA0DHChyy1akii60HSOmHzj/ifzQ3TL7pCa8iGTRPP+ipJalJmBxX9W//Yigxg8G7tds84rcker1o///v//4yTEeCFL2owBmKAA/7/////7J//rT+VvyioEoUsUfn6ofhEh5YOSHGZpn3e5lrI8g7qIYCMSVxTg1eeeUwRkWEG+r6XUgxL9PS6H73///2/ZyNfq/Jg//2I5v////V//4yTERRGKUqgBipAA9FUUUROZBdH6KP1l31MZAUwhyDB2hMEi4A6SWNxEQyIbnooUG5pdRsr60/ofX+af/+Ykh/QHn+cMW/uQ89/1F1v/R/f+V+/T+pW4FCQI2qdmM47/4yTEURHSIqQBjZAA5ot3HJFjchgwi8Xi6XDJMupPzErk+8SESAixk5MAXEsvf6kv+d/m3Q36epL//r/+3/ymk//JU////////+qcjHgBGTAqJA7SlTStTdRlmJPEPMT/4yTEXBHCUqgBh5AAuoMph4GPGTHWZhQyFmigWgMWUG2RAMXAakWISFaDUCBmyw5RVghJgb4OAcBNzRDqRrQMHs6kdPTIqfaklHUox6iiepu/5DSX/mhEn/W4lomf+uT/4yTEaCF7jowrjaAAaIu39ZcGcEbN///6m7fV1P//8zb/878wT/J1B/8iBCKCjTYgYYbEAAA8AL5gLuFBd8QiBqNAzYUxJ0sO2wzJHEeM6QEZ4mj/4EDAGgAE+MmTn/7/4yTENRTSarm3gqACi+t//8d6Caaalf//7OyKlnajJ///9Ii4jshUUVTdqgpgAesTJrmaZkc3c2LuMYJ8BFaI4L/CAXGUZMjSkRcZQPh1QalgNGREJBhGgEQgGPIFwWX/4yTENByLPnwjkKAAEb80W6clTEtF4yMyK/i3Wkhl1AzMqlf1f1uiig6S0Ef+W0BYBvoan5kSopIdyK2///9///////1Gr/uln/VVJB5ntVf0SS00ijlEQCRwkAiWmhb/4yTEFBGRAWwpxkgBBINNhUESWCIhFJLAiFRNMhFQqJmwqCJLQqFIpJYLImrQyCsRUL//+gvBvQo4FdBFcG9VTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=');
  cursorConfirmSound.preload='auto';
  cursorConfirmSound.volume=1;
  cursorConfirmSound.load();
  // Soundbank decoded before any interaction. At key/button press we resume
  // the WebAudio context and trigger an AudioBufferSourceNode immediately.
  // This avoids HTMLAudioElement .play() races and hidden media-element gains.
  const MenuAC=window.AudioContext||window.webkitAudioContext;
  let menuContext=null;
  const menuBuffers={move:null,confirm:null};
  const menuPending={move:null,confirm:null};
  const menuMedia={move:cursorMoveSound,confirm:cursorConfirmSound};
  window.ZikaMenuAudioState={movePlays:0,confirmPlays:0,lastError:null,moveReady:false,confirmReady:false};
  function prepareMenuSfx(){
    if(!MenuAC)return;
    if(!menuContext){
      try{
        menuContext=new MenuAC();
        for(const kind of ['move','confirm']){
          const url=menuMedia[kind].src;
          const encoded=url.split(',')[1];
          const binary=atob(encoded);
          const data=new Uint8Array(binary.length);
          for(let i=0;i<binary.length;i++)data[i]=binary.charCodeAt(i);
          menuPending[kind]=menuContext.decodeAudioData(data.buffer).then(buffer=>{
            menuBuffers[kind]=buffer;
            window.ZikaMenuAudioState[kind+'Ready']=true;
            return buffer;
          }).catch(err=>{
            window.ZikaMenuAudioState.lastError=String(err);
            console.warn('Zika Fighter : décodage du WAV du menu',kind,err);
            return null;
          });
        }
      }catch(err){window.ZikaMenuAudioState.lastError=String(err);}
    }
    if(menuContext&&menuContext.state==='suspended'){
      const p=menuContext.resume();
      if(p&&p.catch)p.catch(err=>{window.ZikaMenuAudioState.lastError=String(err);});
    }
  }
  function playMenuSfx(kind){
    // Débloquer le bus commun immédiatement pendant l'action utilisateur :
    // même référence de volume pour les menus et les combats.
    window.ZikaArcadeAudio?.unlock?.();
    prepareMenuSfx();
    window.ZikaMenuAudioState[kind+'Plays']++;
    const context=menuContext;
    const playBuffer=(buffer)=>{
      if(!buffer)return;
      // Lecture normalisée par le même bus que les autres bruitages/voix.
      if(window.ZikaArcadeAudio?.playSample?.(buffer))return;
      if(!context)return;
      try{
        const source=context.createBufferSource(),gain=context.createGain();
        source.buffer=buffer;
        const normal=window.ZikaArcadeAudio?.sampleGain?.(buffer)??1;
        gain.gain.value=normal*(Math.max(0,Math.min(10,settings.fxVolume))/10);
        source.connect(gain);gain.connect(context.destination);
        source.start(context.currentTime);
      }catch(err){window.ZikaMenuAudioState.lastError=String(err);}
    };
    if(context){
      const decoded=menuBuffers[kind]?Promise.resolve(menuBuffers[kind]):menuPending[kind];
      const resumed=context.state==='running'?Promise.resolve():context.resume();
      Promise.all([decoded,resumed]).then(([buffer])=>{
        if(buffer&&context.state==='running')playBuffer(buffer);
        else window.ZikaMenuAudioState.lastError='Contexte audio non activé';
      }).catch(err=>{
        window.ZikaMenuAudioState.lastError=String(err);
        console.warn('Zika Fighter : impossible d’activer le bruitage',err);
      });
    }else{
      const el=menuMedia[kind];
      try{
        el.currentTime=0;el.volume=Math.max(0,Math.min(10,settings.fxVolume))/10;
        const p=el.play();if(p&&p.catch)p.catch(err=>window.ZikaMenuAudioState.lastError=String(err));
      }catch(err){window.ZikaMenuAudioState.lastError=String(err);}
    }
  }
  let cursorSoundAt=0;
  function cursorMove(){
    const now=performance.now();
    if(now-cursorSoundAt<65)return;
    cursorSoundAt=now;
    playMenuSfx('move');
  }
  function cursorConfirm(){playMenuSfx('confirm');}
  // Même bruitage fourni par l'utilisateur pour les menus ET pour le déplacement
  // des curseurs de sélection 1P/2P. Une seule source sonore et un seul réglage FX.
  window.ZikaFighterMenuSfx=Object.freeze({
    move:cursorMove,
    // Son de confirmation conservé pour les menus; la confirmation des
    // combattants sera remplacée lorsque l'utilisateur fournira son extrait.
    confirm:cursorConfirm,
    getState:()=>({...window.ZikaMenuAudioState})
  });
  // Pre-decode on load; playback only starts on user menu input.
  prepareMenuSfx();
  let lastTitleNav=null,lastOptionsNav=null;
  const titleMusic=new Audio('./assets/zika-title-theme.mp3');
  titleMusic.preload='auto';
  titleMusic.loop=true;
  titleMusic.volume=.70*Math.max(0,Math.min(10,settings.musicVolume))/10;
  window.addEventListener('zika:settings-changed',event=>{
    titleMusic.volume=.70*Math.max(0,Math.min(10,event.detail.musicVolume))/10;
    if(musicTestAudio)musicTestAudio.volume=.70*Math.max(0,Math.min(10,event.detail.musicVolume))/10;
  });
  // Décalage établi par comparaison spectrale avec la vidéo de référence :
  // le thème MP3 est avancé de 0.64 s par rapport aux images du titre.
  const TITLE_MUSIC_OFFSET=0.64;
  let titleMusicAvailable=true;
  titleMusic.addEventListener('error',()=>{titleMusicAvailable=false;});
  function playTitleMusic(){
    if(closed||!overlay.isConnected||!titleMusicAvailable||!['title','options'].includes(phase))return;
    try{const p=titleMusic.play();if(p&&typeof p.catch==='function')p.catch(()=>{});}catch(_){}
  }
  let phase='legal',status='pending',closed=false,raf=0;
  // Fondu écran complet : se fermer au noir, changer d'écran, réapparaître.
  function transitionTo(action,opts){
    const t=window.ZikaFighterScreens;
    if(t)return t.change(action,opts);
    action();return true;
  }
  let visualStartedAt=0;
  const legalStartedAt=performance.now();
  let legalFrame=0;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function fade(seconds){
    const smooth=n=>{const t=clamp(n,0,1);return t*t*(3-2*t)};
    const entrance=smooth((seconds-.45)/.9);
    const departure=1-smooth((seconds-3.15)/.67);
    overlay.style.setProperty('--zf-logo-opacity',String(entrance*departure));
    // Palette métallique réelle : or -> jaune clair -> or, par hauteur des pixels.
    renderPalette(seconds);
    const shine=document.querySelector('.zf-zikacom-shine');
    shine.style.opacity='0';
    overlay.style.setProperty('--zf-palette-pulse','0');
  }
  // Séquence observée à 30 fps dans la vidéo fournie :
  // 0-1.2 petit logo ; 1.25-2.16 très grand lettrage rouge/or/ivoire défilant ;
  // 2.3-3.16 pixels jaune/rose tournant sur une bande bleue ;
  // 3.28-3.62 titre stabilisé et sous-titre rouge.
  // Le rendu de l'introduction ZIKAPCOM précédente reste entièrement indépendant.
  const movie=document.getElementById('zf-cinematic-canvas');
  const mctx=movie.getContext('2d',{alpha:false});
  const titleSprite=new Image();
  titleSprite.src='./assets/zika-fighter-title.png';
  let titleSpriteCanvas=null, titleSpritePixels=null, mosaic=null, giantLetters=null, coarseSprites=[], legalPinkSprite=null;
  const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  function prepareGiantZika(){
    const word='ZIKA';
    const face='ZikaCPS1';
    const fontSize=142;
    const probe=makeCanvas(1,1).getContext('2d');
    probe.font=fontSize+'px "'+face+'"';
    const textWidth=Math.ceil(probe.measureText(word).width);
    // Croper aux lettres : pas de grande marge noire qui déformerait le balayage.
    const width=Math.max(180,Math.min(850,textWidth+20));
    const img=makeCanvas(width,172),gc=img.getContext('2d');
    gc.imageSmoothingEnabled=false;
    gc.font=fontSize+'px "'+face+'"';
    gc.textBaseline='middle';
    const gradient=gc.createLinearGradient(0,11,0,155);
    // Référence vidéo : dégradé VERTICAL du TURBO, rouge en haut,
    // orange au milieu, jaune clair en bas. Pas de rendu métallique inversé.
    gradient.addColorStop(0,'#ed1438');
    gradient.addColorStop(.25,'#f33232');
    gradient.addColorStop(.52,'#fa8131');
    gradient.addColorStop(.77,'#ffd04b');
    gradient.addColorStop(1,'#fff6a8');
    gc.fillStyle='#2c0920';
    gc.fillText(word,10,84,Math.max(160,width-20));
    gc.fillStyle=gradient;
    gc.fillText(word,8,82,Math.max(160,width-20));
    giantLetters=img;
  }
  function prepareTitleSprite(){
    try{
      const src=makeCanvas(480,240),cx=src.getContext('2d',{willReadFrequently:true});
      // Ne découper QUE les deux lignes du vrai logo (sans PUSH START).
      cx.imageSmoothingQuality='high';
      cx.drawImage(titleSprite,125,40,1200,570,0,0,480,240);
      const pixels=cx.getImageData(0,0,480,240);
      for(let p=0;p<pixels.data.length;p+=4){
        const r=pixels.data[p],g=pixels.data[p+1],b=pixels.data[p+2];
        const isBlue=(b>45&&b>r*1.25&&b>g*1.22);
        if(isBlue)pixels.data[p+3]=0;
      }
      // Référence SNES : les zones rouges du logo tirent vers le rose-magenta.
      // On conserve l'or, le jaune, les contours noirs et le logo validé d'origine.
      for(let p=0;p<pixels.data.length;p+=4){
        const r=pixels.data[p],g=pixels.data[p+1],b=pixels.data[p+2];
        if(pixels.data[p+3]<40)continue;
        const redness=r-g;
        if(r>110&&redness>48&&r>b*1.3){
          const transition=Math.min(1,Math.max(0,(redness-48)/125));
          pixels.data[p]=Math.min(255,r+6*transition);
          pixels.data[p+1]=g*(1-.32*transition)+43*transition;
          pixels.data[p+2]=b+(166-b)*transition;
        }
      }
      cx.putImageData(pixels,0,0);titleSpriteCanvas=src;
      // Matrice de pixels SNES (mode 7) à partir du logo Zika approuvé.
      // Le navigateur ne doit PAS lisser ce sprite pendant la rotation.
      titleSpritePixels=makeCanvas(160,80);
      const pixelCtx=titleSpritePixels.getContext('2d');
      pixelCtx.imageSmoothingEnabled=false;
      pixelCtx.drawImage(src,0,0,160,80);
      // Toute mise à l'échelle ultérieure est faite en nearest-neighbor.

      // Version magenta du logo officiel pour l'apparition PARTIELLE en bas
      // de l'écran de crédits SNES, sans police de substitution.
      legalPinkSprite=makeCanvas(480,240);
      const pc=legalPinkSprite.getContext('2d');
      pc.drawImage(src,0,0);
      pc.globalCompositeOperation='source-in';
      pc.fillStyle='#d64aa7';
      pc.fillRect(0,0,480,240);
      pc.globalCompositeOperation='source-over';
      if(phase==='options')renderOptions();
      if(phase==='legal-preview')drawLegalFrame(1.5);
      const sm=makeCanvas(144,72),sc=sm.getContext('2d',{willReadFrequently:true});
      sc.imageSmoothingEnabled=true;sc.imageSmoothingQuality='high';
      sc.drawImage(src,0,0,144,72);
      mosaic=sc.getImageData(0,0,144,72);
      // Résolutions successives observées : quelques gros blocs,
      // puis un logo de plus en plus détaillé durant la rotation.
      coarseSprites=[[96,48],[104,52],[112,56],[120,60],[128,64],[136,68],[144,72],[160,80]].map(([ww,hh])=>{
        const layer=makeCanvas(ww,hh),layerCtx=layer.getContext('2d');
        // Réduction uniquement pour fabriquer une tuile — jamais de lissage
        // à l'affichage sur les frames SNES.
        // Filtrer uniquement à la création des niveaux de détail :
        // les diagonales et les lettres ne deviennent pas des carrés illisibles.
        layerCtx.imageSmoothingEnabled=true;
        layerCtx.imageSmoothingQuality='high';
        layerCtx.drawImage(titleSpritePixels||src,0,0,ww,hh);
        return layer;
      });
      // Grand mot ZIKA distinct du logo, qui traverse la scène comme
      // le TURBO de l'introduction SFII SNES. Un sprite de texte, pas le logo.
      prepareGiantZika();
      document.fonts?.load?.('148px "ZikaCPS1"','ZIKA')
        ?.then?.(()=>prepareGiantZika()).catch(()=>{});
    }catch(_){titleSpriteCanvas=null;mosaic=null;}
  }
  if(titleSprite.complete&&titleSprite.naturalWidth)prepareTitleSprite();
  else titleSprite.addEventListener('load',prepareTitleSprite,{once:true});
  const ease=x=>{const p=clamp(x,0,1);return p*p*(3-2*p);};
  function finishCinematic(){
    if(phase!=='cinematic'||closed)return;
    if(cinematicFrame!==null)cancelAnimationFrame(cinematicFrame);
    cinematicFrame=null;
    phase='transition';
    transitionTo(()=>{
      cinematic.hidden=true;title.hidden=false;
      phase='title';titleMenuOpen=false;battleSubmenuOpen=false;titleSelection=0;
      // Apparition fixe du logo et de PRESS START, sans revoir le défilement.
      titleVisualStartedAt=performance.now()-7000;
      titleFrame=requestAnimationFrame(drawTitleFrame);
      startButton.focus({preventScroll:true});
    });
  }
    // L'écran-titre continue au même temps musical ; le thème n'est pas relancé.
  // PRESS START: fond noir. Bleu/vert uniquement si TURBO/NORMAL sélectionné.
  function renderTitleFrame(t){
    if(!titleCtx)return;
    const ctx=titleCtx,w=320,h=180;
    // 640x480 = 4:3, contenu natif 320x180 centré sans étirement.
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle='#000';ctx.fillRect(0,0,640,480);
    ctx.setTransform(2,0,0,2,0,60);
    ctx.imageSmoothingEnabled=false;
    ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
    // Aucune alternance intempestive bleu/vert. Ce fond n'appartient
    // qu'au choix actif TURBO (bleu) ou NORMAL (vert).
    const band=titleMenuOpen&&!battleSubmenuOpen
      ?(titleSelection===0?'#225ab4':titleSelection===1?'#66c83e':null)
      :null;
    if(band){ctx.fillStyle=band;ctx.fillRect(15,15,290,89);}
    if(titleSpriteCanvas){
      ctx.drawImage(titleSpritePixels||titleSpriteCanvas,42,6,236,110);
    }else{
      ctx.textAlign='center';ctx.fillStyle='#ffe62a';
      ctx.font='34px "ZikaCPS1"';ctx.fillText('ZIKA FIGHTER',160,85);
    }
    // Sur PRESS START, conserver le sous-titre historique de l'accueil.
    // Dans les menus TURBO/NORMAL et GAME START/V.S., il est absent.
    if(!titleMenuOpen)pixelSerif(ctx,'HYPER FIGHTING',160,122,132,13,17);
    ctx.font='6px "ZikaSFII"';
    ctx.fillStyle='#d99a70';ctx.fillText('© ZIKAPCOM 2027',160,178);
    if(titleMenuOpen){
      // Deuxième écran du jeu original : GAME START / V.S. BATTLE.
      if(battleSubmenuOpen)drawBattleSubmenu(ctx);
      else drawTitleChoices(ctx);
    }else if(Math.floor(performance.now()/480)%2===0){
      // Ecran-titre SNES : PRESS START clignotant.
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      pixelSerif(ctx,'PRESS START',160,150,126,16,17);
      ctx.restore();
    }
    // Ne jamais introduire de flashes de fond durant PRESS START.
    // Les changements de palette se produisent uniquement sur une option
    // sélectionnée et ne passent jamais en surimpression blanche.
    // Le fondu vers le menu/options est déclenché uniquement par START,
    // comme sur la console : il ne doit jamais se produire tout seul.
  }
  function drawTitleFrame(){
    if(phase!=='title'||closed)return;
    // Horloge visuelle continue même lorsque le fichier MP3 boucle.
    // La lecture musicale reste continue, sans relancer le titre.
    const elapsed=Math.max(0,(performance.now()-titleVisualStartedAt)/1000);
    renderTitleFrame(elapsed);
    titleFrame=requestAnimationFrame(drawTitleFrame);
  }

  // Curseur : le Z découpé du lettrage officiel ZIKA, avec ses couleurs.
  function drawZCursor(ctx,x,y){
    if(titleSpriteCanvas){
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.drawImage(titleSpriteCanvas,0,0,204,153,x,y-13,18,16);
      ctx.restore();
    }else{
      ctx.font='15px "ZikaCPS1"';
      ctx.fillStyle='#ffbc21';ctx.fillText('Z',x,y);
    }
  }
  function menuText(ctx,text,x,y,size=10,color='#b9b9b9',align='left'){
    ctx.save();
    ctx.textAlign=align;
    ctx.font=size+'px "ZikaCPS1"';
    ctx.textBaseline='alphabetic';
    ctx.fillStyle='#17161a';ctx.fillText(text,x+1,y+1);
    ctx.fillStyle=color;ctx.fillText(text,x,y);
    ctx.restore();
  }


  // Trois libellés 16 bits provenant du visuel choisi par l'utilisateur.
  // Les caractères ne sont pas remplacés par une police web.
  const titleChoicesReference=new Image();
  titleChoicesReference.crossOrigin='anonymous';
  titleChoicesReference.decoding='async';
  const titleChoiceSlices={
    turbo:[770,659,179,36],
    normal:[766,719,199,39],
    option:[762,783,216,45],
    star:[969,658,42,37],
    cursor:[668,781,53,50]
  };
  const titleChoiceTop=[133,146,159];
  const titleChoiceLeft=116;
  let titleChoiceSprites=null;
  function cropTitleChoice(rect){
    const [sx,sy,sw,sh]=rect;
    const img=titleChoicesReference;
    const widthScale=img.naturalWidth/1897,heightScale=img.naturalHeight/892;
    const cv=document.createElement('canvas');cv.width=sw;cv.height=sh;
    const c=cv.getContext('2d',{willReadFrequently:true});
    c.drawImage(img,sx*widthScale,sy*heightScale,sw*widthScale,sh*heightScale,0,0,sw,sh);
    const frame=c.getImageData(0,0,sw,sh),d=frame.data;
    for(let i=0;i<d.length;i+=4){
      const r=d[i],g=d[i+1],b=d[i+2],v=Math.max(r,g,b);
      // Dégradé original conservé, fond presque noir rendu transparent.
      const isWarm=r>g+11&&r>b+16;
      const isHighlight=v>128&&r>g*.95&&g>=b*.8;
      d[i+3]=(isWarm||isHighlight)?Math.max(0,Math.min(255,(v-27)*4.8)):0;
    }
    c.putImageData(frame,0,0);
    return cv;
  }
  function prepareTitleChoices(){
    if(!titleChoicesReference.complete||!titleChoicesReference.naturalWidth)return;
    try{
      const sprites={};
      for(const name of Object.keys(titleChoiceSlices))
        sprites[name]=cropTitleChoice(titleChoiceSlices[name]);
      titleChoiceSprites=sprites;
    }catch(err){
      titleChoiceSprites=null;
      console.warn('Zika Fighter : image de référence du menu indisponible',err);
    }
  }
  titleChoicesReference.addEventListener('load',prepareTitleChoices);
  titleChoicesReference.src='https://static.wixstatic.com/media/685632_e25b7adc382240fcbed0222e97844c63~mv2.png';
  if(titleChoicesReference.complete&&titleChoicesReference.naturalWidth)prepareTitleChoices();
  function drawTitleChoices(ctx){
    const oldSmooth=ctx.imageSmoothingEnabled;
    ctx.save();ctx.imageSmoothingEnabled=false;
    const names=['turbo','normal','option'];
    if(titleChoiceSprites){
      names.forEach((name,i)=>{
        const sprite=titleChoiceSprites[name];
        const w=sprite.width*.27,h=sprite.height*.25;
        ctx.drawImage(sprite,titleChoiceLeft,titleChoiceTop[i],w,h);
      });
      // Les étoiles Turbo font partie de la capture et restent réglables 0–4.
      const star=titleChoiceSprites.star;
      for(let i=0;i<settings.turbo;i++){
        ctx.drawImage(star,169+i*11,titleChoiceTop[0]-1,11,9);
      }
      // Le curseur conserve les pixels du lettrage arcade, à chaque ligne.
      const cursor=titleChoiceSprites.cursor;
      ctx.drawImage(cursor,92,titleChoiceTop[titleSelection]-4,14,13);
    }else{
      // Secours hors connexion : le menu reste entièrement fonctionnel.
      menuText(ctx,'TURBO',titleChoiceLeft,titleChoiceTop[0]+9,11,'#f0a861');
      menuText(ctx,'NORMAL',titleChoiceLeft,titleChoiceTop[1]+9,11,'#f0a861');
      menuText(ctx,'OPTION',titleChoiceLeft,titleChoiceTop[2]+9,11,'#f0a861');
      for(let i=0;i<settings.turbo;i++)menuText(ctx,'★',169+i*11,titleChoiceTop[0]+9,11,'#f6ba51');
      drawZCursor(ctx,92,titleChoiceTop[titleSelection]+9);
    }
    ctx.restore();
    ctx.imageSmoothingEnabled=oldSmooth;
  }


  // Police et dégradés extraits de la capture du menu SNES fournie.
  // Le jeu garde son propre logo ZIKA FIGHTER en haut de l'écran.
  const battleChoicesReference=new Image();
  battleChoicesReference.crossOrigin='anonymous';
  battleChoicesReference.decoding='async';
  // Recadrages mesurés sur la capture SNES originale (1230×870).
  // GAME START commence à x443 et V.S. BATTLE à x443. La marge gauche
  // x435 et les marges verticales gardent toutes les lettres et leurs reliefs.
  // L'ancien début x503 coupait les deux mots : ne pas le réintroduire.
  const battleChoiceRects={
    game:[435,654,361,56],
    versus:[435,717,399,53]
  };
  let battleChoiceSprites=null;
  function cropBattleChoice(rect){
    const [x,y,w,h]=rect;
    const cv=document.createElement('canvas');
    cv.width=w;cv.height=h;
    const c=cv.getContext('2d',{willReadFrequently:true});
    const sx=x*battleChoicesReference.naturalWidth/1230;
    const sy=y*battleChoicesReference.naturalHeight/870;
    const sw=w*battleChoicesReference.naturalWidth/1230;
    const sh=h*battleChoicesReference.naturalHeight/870;
    c.drawImage(battleChoicesReference,sx,sy,sw,sh,0,0,w,h);
    const pixels=c.getImageData(0,0,w,h),d=pixels.data;
    // Pixels chauds et reliefs clairs conservés ; fond sombre transparent.
    for(let i=0;i<d.length;i+=4){
      const r=d[i],g=d[i+1],b=d[i+2];
      const strength=Math.max(r,g,b);
      const warm=r>g+7&&r>b+12;
      const bright=strength>92&&r>=g*.95&&g>b*.82;
      const alpha=(warm||bright)?Math.max(0,Math.min(255,(strength-42)*4.2)):0;
      d[i+3]=alpha;
    }
    c.putImageData(pixels,0,0);
    return cv;
  }
  function prepareBattleChoices(){
    if(!battleChoicesReference.complete||!battleChoicesReference.naturalWidth)return;
    try{
      const image={};
      for(const [name,rect] of Object.entries(battleChoiceRects))
        image[name]=cropBattleChoice(rect);
      battleChoiceSprites=image;
    }catch(err){
      battleChoiceSprites=null;
      console.warn('Zika Fighter : police GAME START indisponible',err);
    }
  }
  battleChoicesReference.addEventListener('load',prepareBattleChoices);
  battleChoicesReference.src='https://static.wixstatic.com/media/685632_48fffa2998304f8b9ac0c600bbf792ef~mv2.png';
  if(battleChoicesReference.complete&&battleChoicesReference.naturalWidth)prepareBattleChoices();
  // Mêmes dimensions et alignement que TURBO / NORMAL / OPTION :
  // texte à x115, curseur à x92, lignes espacées de 13 unités SNES.
  const battleRows=[141,154];
  const battleTextLeft=115;
  function drawBattleSubmenu(ctx){
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    const names=['game','versus'];
    const labels=['GAME START','V.S. BATTLE'];
    names.forEach((name,index)=>{
      const src=battleChoiceRects[name];
      // Correspondance pixel pour pixel de la capture vers le menu 320×180.
      // Hauteur : 12 ou 11 pixels, comme les 9–11 px du menu principal.
      const w=Math.round(src[2]*320/1230);
      const h=Math.round(src[3]*180/870);
      const x=battleTextLeft;
      const y=index===0?135:148;
      if(battleChoiceSprites?.[name]){
        ctx.globalAlpha=1;
        ctx.drawImage(battleChoiceSprites[name],x,y,w,h);
      }else{
        menuText(ctx,labels[index],x,y+h,10,'#f0ac70');
      }
    });
    // Même curseur Z que le menu TURBO, positionné avant les glyphes.
    const cursorX=92;
    const cursorY=battleRows[battleSelection]-7;
    if(titleChoiceSprites?.cursor)
      ctx.drawImage(titleChoiceSprites.cursor,cursorX,cursorY,14,13);
    else drawZCursor(ctx,cursorX,battleRows[battleSelection]+6);
    ctx.restore();
  }

  // Option Mode, dessin natif 4:3 selon capture approuvée 1448 x 1086.
  const optionRows=[195,264,337,405,801,870,940];
  // Fichiers fournis par l'utilisateur : pack local assets/audio, non publié sur GitHub.
  const userMusicFiles=[null,"Capcom (SNES) - Logo Intro(1).mp3","Street Fighter II Turbo Snes Music - Opening Theme(1).mp3","3-character-select.mp3","4-versus.mp3","5-ryu-s-theme.mp3","6-ken-s-theme.mp3","7-chun-li-s-theme.mp3","8-guile-s-theme.mp3","9-victory-screen.mp3","10-bonus-stage.mp3","11-zangief-s-theme.mp3","12-blanka-s-theme.mp3","13-pause.mp3","14-dhalsim-s-theme.mp3","15-e-honda-s-theme.mp3","16-here-comes-a-new-challenger.mp3","17-m-bison-s-theme.mp3","18-balrog-s-theme.mp3","19-sagat-s-theme.mp3","20-continue.mp3","21-game-over.mp3","22-high-score.mp3","23-vega-s-theme.mp3","24-ryu-s-ending-the-fight-is-all.mp3"];
  const userEffectFiles=["2.mp3","2ah.mp3","2bh.mp3","2ch.mp3","2dh.mp3","2eh.mp3","2fh.mp3","3.mp3","3bh.mp3","3ch.mp3","3dh.mp3","4.mp3","5.mp3","6.mp3","7.mp3","8.mp3","8ah.mp3","8b.mp3","9.mp3","20h.mp3","21h.mp3","22h.mp3","23h.mp3","fight.mp3","final.mp3","grab-1.mp3","hadouken.mp3","luz.mp3","perfect.mp3","round.mp3","ya.mp3","you-lose.mp3","you-win-street-fighter.mp3"];
  const musicChoices=userMusicFiles.map((_,i)=>i);
  const effectChoices=userEffectFiles;
  const testAsset=(name)=>'./assets/audio/'+encodeURIComponent(name);
  window.ZikaFighterSoundBank={
    music:userMusicFiles.slice(),effects:userEffectFiles.slice(),
    musicCount:userMusicFiles.length-1,effectCount:userEffectFiles.length,
    directory:'assets/audio'
  };
  const clampPreset=n=>(n+3)%3;



  // OPTION MODE : image de référence inchangée ; sprites extraits à leurs
  // coordonnées réelles (1448 × 1086). Aucune police HTML sur les 6 touches.
  const OPT_W=1448,OPT_H=1086;
  const optionPicture=document.createElement('canvas');
  optionPicture.width=OPT_W;optionPicture.height=OPT_H;
  const optionPictureCtx=optionPicture.getContext('2d',{willReadFrequently:true});
  const optionLabelBoxes=[
    [152,148,380,58],[153,220,373,58],[151,294,255,57],
    [151,362,376,55],[104,754,487,66],[104,825,385,66],[106,895,343,68]
  ];
  const keyOriginals=[
    [730,450,32,32],[730,497,32,32],[733,543,30,33],
    [732,591,31,32],[732,638,34,33],[732,686,32,32]
  ];
  const keySecond=[
    [1114,450,33,32],[1114,497,31,32],[1112,544,32,32],
    [1113,591,32,32],[1111,638,35,33],[1112,686,32,33]
  ];
  const keyNames=['Y','X','L','B','A','R'];
  let optionRaw=null,optionClear=null;
  const keySprites={};
  const optionDigitSprites={};
  const isWhite=(r,g,b)=>Math.min(r,g,b)>139&&Math.max(r,g,b)-Math.min(r,g,b)<47;
  const isYellow=(r,g,b)=>r>120&&g>90&&b<135&&r>g*.88&&g>b*1.55;
  function getOptionSource(){
    if(optionRaw)return optionRaw;
    if(!approvedOptions.complete||!approvedOptions.naturalWidth)return null;
    try{
      optionPictureCtx.clearRect(0,0,OPT_W,OPT_H);
      optionPictureCtx.drawImage(approvedOptions,0,0,OPT_W,OPT_H);
      optionRaw=optionPictureCtx.getImageData(0,0,OPT_W,OPT_H);
      return optionRaw;
    }catch(err){
      console.warn('Zika Fighter : capture dynamique des sprites indisponible',err);
      return null;
    }
  }
  function originalSprite(rect,predicate,color){
    const source=getOptionSource();
    if(!source)return null;
    const [x,y,w,h]=rect,cv=document.createElement('canvas');
    cv.width=w;cv.height=h;
    const out=cv.getContext('2d').createImageData(w,h);
    for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
      const a=((y+yy)*OPT_W+x+xx)*4,b=(yy*w+xx)*4;
      const r=source.data[a],g=source.data[a+1],bl=source.data[a+2];
      if(predicate(r,g,bl)){
        out.data[b]=color?color[0]:r;
        out.data[b+1]=color?color[1]:g;
        out.data[b+2]=color?color[2]:bl;
        out.data[b+3]=255;
      }
    }
    cv.getContext('2d').putImageData(out,0,0);
    return cv;
  }
  function getKeySprite(key){
    const i=keyNames.indexOf(key);
    if(i<0)return null;
    if(!keySprites[key])keySprites[key]=originalSprite(keyOriginals[i],isWhite,[248,248,248]);
    return keySprites[key];
  }
  function maskedBackground(rect,kind){
    const source=getOptionSource();
    if(!source)return null;
    const [x,y,w,h]=rect,cv=document.createElement('canvas');
    cv.width=w;cv.height=h;
    const patch=cv.getContext('2d').createImageData(w,h);
    const data=source.data;
    const masked=(r,g,b)=>kind==='yellow'?isYellow(r,g,b):isWhite(r,g,b);
    for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
      const idx=((y+yy)*OPT_W+x+xx)*4,dst=(yy*w+xx)*4;
      let r=data[idx],g=data[idx+1],b=data[idx+2];
      if(masked(r,g,b)){
        // Reconstruction du logo derrière chaque caractère, par voisins.
        let rr=0,gg=0,bb=0,sum=0;
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
          for(let dist=1;dist<=18;dist++){
            const ax=x+xx+dx*dist,ay=y+yy+dy*dist;
            if(ax<0||ax>=OPT_W||ay<0||ay>=OPT_H)break;
            const at=(ay*OPT_W+ax)*4,pr=data[at],pg=data[at+1],pb=data[at+2];
            if(!masked(pr,pg,pb)){
              const weight=1/(dist+.1);
              rr+=pr*weight;gg+=pg*weight;bb+=pb*weight;sum+=weight;
              break;
            }
          }
        }
        if(sum){r=rr/sum;g=gg/sum;b=bb/sum;}
        else r=g=b=0;
      }
      patch.data[dst]=r;patch.data[dst+1]=g;patch.data[dst+2]=b;patch.data[dst+3]=255;
    }
    cv.getContext('2d').putImageData(patch,0,0);
    return cv;
  }
  function getCleanKeys(){
    if(optionClear)return optionClear;
    const source=getOptionSource();
    if(!source)return null;
    optionClear=document.createElement('canvas');
    optionClear.width=OPT_W;optionClear.height=OPT_H;
    const c=optionClear.getContext('2d');
    c.putImageData(source,0,0);
    for(const rect of [...keyOriginals,...keySecond]){
      const patchRect=[rect[0]-2,rect[1]-2,rect[2]+4,rect[3]+4];
      const patch=maskedBackground(patchRect,'white');
      if(patch)c.drawImage(patch,patchRect[0],patchRect[1]);
    }
    return optionClear;
  }
  function replaceLabelTint(ctx,rect,from,to){
    const [x,y,w,h]=rect,raw=ctx.getImageData(x,y,w,h),d=raw.data;
    for(let k=0;k<d.length;k+=4){
      const r=d[k],g=d[k+1],b=d[k+2];
      const match=from==='red'?(r>107&&r>g*1.55&&r>b*1.35):from==='yellow'?isYellow(r,g,b):isWhite(r,g,b);
      if(!match)continue;
      const luminance=Math.max(.52,Math.min(1,Math.max(r,g,b)/255));
      const c=to==='red'?[235,62,69]:to==='yellow'?[255,233,0]:[246,246,246];
      d[k]=c[0]*luminance;d[k+1]=c[1]*luminance;d[k+2]=c[2]*luminance;
    }
    ctx.putImageData(raw,x,y);
  }
  function drawNumber(ctx,value,x,y){
    const digits=String(value).padStart(2,'0');
    const digitFont={
      '0':['01110','10001','10011','10101','11001','10001','01110'],
      '1':['00100','01100','00100','00100','00100','00100','01110'],
      '2':['01110','10001','00001','00010','00100','01000','11111'],
      '3':['11110','00001','00001','01110','00001','00001','11110'],
      '4':['10010','10010','10010','11111','00010','00010','00010'],
      '5':['11111','10000','10000','11110','00001','00001','11110'],
      '6':['01111','10000','10000','11110','10001','10001','01110'],
      '7':['11111','00001','00010','00100','00100','00100','00100'],
      '8':['01110','10001','10001','01110','10001','10001','01110'],
      '9':['01110','10001','10001','01111','00001','00001','11110']
    };
    // Chiffres d'origine pour 0 et 1 ; police bitmap seulement pour 2–9.
    const existing={
      '0':[674,861,31,34],
      '1':[643,861,22,34]
    };
    ctx.save();ctx.imageSmoothingEnabled=false;
    for(let i=0;i<2;i++){
      const d=digits[i],xx=x+i*40;
      if(existing[d]){
        if(!optionDigitSprites[d])optionDigitSprites[d]=originalSprite(existing[d],isYellow,[255,235,0]);
        if(optionDigitSprites[d]){ctx.drawImage(optionDigitSprites[d],xx+(d==='1'?5:0),y);continue;}
      }
      const pattern=digitFont[d];
      ctx.fillStyle='#f9e900';
      for(let row=0;row<7;row++)for(let col=0;col<5;col++)
        if(pattern[row][col]==='1')ctx.fillRect(xx+col*6,y+row*5,6,5);
    }
    ctx.restore();
  }
  function renderOptions(){
    const ctx=optionsCtx;
    if(!ctx||!approvedOptions.complete||!approvedOptions.naturalWidth)return;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(approvedOptions,0,0,OPT_W,OPT_H);
    const raw=getOptionSource();
    if(!raw)return;
    // Déplacement du Z : enlever le Z d'origine, puis utiliser ses pixels.
    if(optionSelection!==0){
      ctx.fillStyle='#000';ctx.fillRect(46,136,103,72);
      replaceLabelTint(ctx,optionLabelBoxes[0],'red','white');
      replaceLabelTint(ctx,optionLabelBoxes[optionSelection],'white','red');
      if(!keySprites.cursor)keySprites.cursor=originalSprite([48,136,102,71],isWhite,[250,250,250]);
      if(keySprites.cursor)ctx.drawImage(keySprites.cursor,48,136+optionRows[optionSelection]-optionRows[0]);
    }
    // Étoiles complètes : source réelle aux colonnes 822, 876, 930, 985, 1039.
    if(settings.difficulty!==3){
      ctx.fillStyle='#000';ctx.fillRect(816,153,276,50);
      for(let n=0;n<5;n++){
        const srcX=n<settings.difficulty?821:984;
        ctx.drawImage(approvedOptions,srcX,155,50,46,821+n*54,155,50,46);
      }
    }
    if(settings.players===2)replaceLabelTint(ctx,[1002,294,310,55],'white','yellow');
    if(!settings.stereo){
      replaceLabelTint(ctx,[637,754,257,65],'yellow','white');
      replaceLabelTint(ctx,[984,754,364,67],'white','yellow');
    }
    if(!settings.timeLimit){
      const clear=maskedBackground([636,229,128,50],'yellow');
      if(clear)ctx.drawImage(clear,636,229);
      if(!keySprites.noN)keySprites.noN=originalSprite([1110,786,39,35],isWhite,[255,235,0]);
      if(!keySprites.noO)keySprites.noO=originalSprite([1071,786,34,35],isWhite,[255,235,0]);
      if(keySprites.noN&&keySprites.noO){
        ctx.drawImage(keySprites.noN,651,238);
        ctx.drawImage(keySprites.noO,698,238);
      }
    }
    // Les touches des deux colonnes sont nettoyées AVANT le remplacement :
    // plus aucun fantôme de la lettre précédente.
    if(settings.controlPreset!==0||(settings.controlPresetP2||0)!==0){
      const clear=getCleanKeys();
      for(let player=0;player<2;player++){
        const preset=player===0?settings.controlPreset:(settings.controlPresetP2||0);
        if(!preset)continue;
        const positions=player===0?keyOriginals:keySecond;
        for(let j=0;j<6;j++){
          const rect=positions[j],cleanRect=[rect[0]-2,rect[1]-2,rect[2]+4,rect[3]+4];
          if(clear)ctx.drawImage(clear,...cleanRect,...cleanRect);
          const next=keyNames[(j+preset*2)%6],sprite=getKeySprite(next);
          if(sprite)ctx.drawImage(sprite,rect[0]+Math.floor((rect[2]-sprite.width)/2),rect[1]);
        }
      }
    }
    // Chiffres 2 digits sans empilement ni débordement.
    if(settings.musicTest!==10){
      ctx.fillStyle='#000';ctx.fillRect(623,856,98,48);
      drawNumber(ctx,settings.musicTest,633,861);
    }
    if(settings.seTest!==0){
      ctx.fillStyle='#000';ctx.fillRect(619,928,99,48);
      drawNumber(ctx,settings.seTest,633,933);
    }
  }
  // Le son chargé par MUSIC TEST est celui du fichier correspondant au numéro.
  // En l'absence de pack, uniquement les deux sons déjà livrés restent disponibles.
  function playMusicTest(){
    if(musicTestAudio){musicTestAudio.pause();musicTestAudio.currentTime=0;musicTestAudio=null;}
    if(settings.musicTest===0){
      if(phase==='options')playTitleMusic();
      return;
    }
    const selected=userMusicFiles[settings.musicTest];
    if(!selected)return;
    const fallback=settings.musicTest===1?'./assets/zikacom-intro.mp3':
      settings.musicTest===2?'./assets/zika-title-theme.mp3':null;
    titleMusic.pause();
    const chosen=new Audio(testAsset(selected));
    chosen.preload='auto';
    chosen.volume=.70*Math.max(0,Math.min(10,settings.musicVolume))/10;
    musicTestAudio=chosen;
    let retried=false;
    const failed=()=>{
      if(musicTestAudio!==chosen||retried)return;
      retried=true;
      if(!fallback){
        console.warn('Zika Fighter : piste absente. Installez le pack assets/audio :',selected);
        musicTestAudio=null;
        if(phase==='options')playTitleMusic();
        return;
      }
      const other=new Audio(fallback);
      musicTestAudio=other;
      other.volume=chosen.volume;
      other.addEventListener('ended',()=>{
        if(musicTestAudio===other)musicTestAudio=null;
        if(phase==='options')playTitleMusic();
      },{once:true});
      void other.play().catch(err=>console.warn('Zika Fighter : MUSIC TEST secours',err));
    };
    chosen.addEventListener('error',failed,{once:true});
    chosen.addEventListener('ended',()=>{
      if(musicTestAudio===chosen)musicTestAudio=null;
      if(phase==='options')playTitleMusic();
    },{once:true});
    const p=chosen.play();
    if(p&&p.catch)p.catch(failed);
  }
  function playSfxTest(){
    const file=userEffectFiles[settings.seTest];
    if(!file)return;
    const fallback=()=>{
      console.warn('Zika Fighter : effet de test inaccessible :',file);
      const legacy=['move','confirm','punch','kick','hit','special','ko'][settings.seTest%7];
      if(legacy==='move'||legacy==='confirm')playMenuSfx(legacy);
      else window.ZikaArcadeAudio?.playEffect(legacy);
    };
    // Même normalisation et même volume S.E. que le reste du jeu.
    if(window.ZikaArcadeAudio?.playClip){
      window.ZikaArcadeAudio.playClip(testAsset(file),fallback);
      return;
    }
    // Compatibilité avec les navigateurs sans Web Audio.
    const effect=new Audio(testAsset(file));
    effect.volume=Math.max(0,Math.min(10,settings.fxVolume))/10;
    effect.addEventListener('error',fallback,{once:true});
    const result=effect.play();
    if(result?.catch)result.catch(fallback);
  }
  function adjustOption(direction){
    const previous=JSON.stringify(settings),d=direction<0?-1:1;
    switch(optionSelection){
      case 0:settings.difficulty=clamp(settings.difficulty+d,1,5);break;
      case 1:settings.timeLimit=!settings.timeLimit;break;
      case 2:settings.players=settings.players===1?2:1;break;
      case 3:if(d<0)settings.controlPreset=clampPreset(settings.controlPreset+1);
        else settings.controlPresetP2=clampPreset((settings.controlPresetP2||0)+1);break;
      case 4:settings.stereo=!settings.stereo;break;
      case 5:{let i=Math.max(0,musicChoices.indexOf(settings.musicTest));
        settings.musicTest=musicChoices[(i+d+musicChoices.length)%musicChoices.length];break;}
      case 6:settings.seTest=(settings.seTest+d+effectChoices.length)%effectChoices.length;break;
    }
    if(previous!==JSON.stringify(settings))cursorMove();
    persistSettings();renderOptions();
  }
  function openOptions(){
    if(phase!=='title'||window.ZikaFighterScreens?.busy)return;
    transitionTo(()=>{
      if(titleFrame)cancelAnimationFrame(titleFrame);
      phase='options';title.hidden=true;optionsScreen.hidden=false;
      optionSelection=0;optionsCanvas.focus({preventScroll:true});
      renderOptions();
    });
  }
  function closeOptions(){
    if(phase!=='options'||window.ZikaFighterScreens?.busy)return;
    if(musicTestAudio){musicTestAudio.pause();musicTestAudio=null;}
    if(seTestAudio){seTestAudio.pause();seTestAudio=null;}
    transitionTo(()=>{
      optionsScreen.hidden=true;title.hidden=false;phase='title';
      titleMenuOpen=true;battleSubmenuOpen=false;
      if(titleMusic.paused)playTitleMusic();
      titleVisualStartedAt=performance.now()-7000;
      titleFrame=requestAnimationFrame(drawTitleFrame);
      startButton.focus({preventScroll:true});
    });
  }
    function openTitleMenu(){
    if(phase!=='title'||closed||titleMenuOpen||window.ZikaFighterScreens?.busy)return false;
    cursorConfirm();
    return transitionTo(()=>{
      titleMenuOpen=true;battleSubmenuOpen=false;titleSelection=0;
    });
  }
  // La première pression passe ZIKAPCOM (ou les crédits) et démarre
  // l'animation du logo ZIKA FIGHTER, jamais directement PRESS START.
  function skipZikapcomToLogo(){
    if(closed||!['legal','splash'].includes(phase)||window.ZikaFighterScreens?.busy)return false;
    phase='transition';
    if(legalFrame)cancelAnimationFrame(legalFrame);
    if(raf)cancelAnimationFrame(raf);
    audio.pause();try{audio.currentTime=0;}catch(_){}
    status='skipped';
    return transitionTo(()=>{
      legal.hidden=true;splash.hidden=true;title.hidden=true;optionsScreen.hidden=true;
      cinematic.hidden=false;unblock.hidden=true;errorText.hidden=true;
      phase='cinematic';
      try{titleMusic.currentTime=TITLE_MUSIC_OFFSET;}catch(_){}
      playTitleMusic();
      renderCinematic(0);
      animateCinematic(performance.now());
    });
  }
  // La deuxième pression, pendant ZIKA FIGHTER, arrive sur PRESS START.
  function skipIntroToPressStart(){
    if(closed||phase!=='cinematic'||window.ZikaFighterScreens?.busy)return false;
    if(legalFrame)cancelAnimationFrame(legalFrame);
    if(raf)cancelAnimationFrame(raf);
    if(cinematicFrame!==null){cancelAnimationFrame(cinematicFrame);cinematicFrame=null;}
    audio.pause();try{audio.currentTime=0;}catch(_){}
    status='skipped';
    // Démarrer la musique au geste de l'utilisateur pour éviter l'autoplay bloqué.
    if(titleMusic.paused)playTitleMusic();
    phase='transition';
    return transitionTo(()=>{
      unblock.hidden=true;errorText.hidden=true;
      legal.hidden=true;splash.hidden=true;cinematic.hidden=true;
      optionsScreen.hidden=true;title.hidden=false;
      phase='title';titleMenuOpen=false;battleSubmenuOpen=false;titleSelection=0;
      titleVisualStartedAt=performance.now()-7000;
      if(titleFrame)cancelAnimationFrame(titleFrame);
      renderTitleFrame(7);
      titleFrame=requestAnimationFrame(drawTitleFrame);
      startButton.focus({preventScroll:true});
    });
  }
  function enterBattleSubmenu(){
    if(phase!=='title'||!titleMenuOpen||battleSubmenuOpen||window.ZikaFighterScreens?.busy)return;
    pendingGameMode=titleSelection===1?'normal':'turbo';
    battleSelection=0;
    cursorConfirm();
    transitionTo(()=>{battleSubmenuOpen=true;});
  }
  function returnToModeMenu(){
    if(phase!=='title'||!battleSubmenuOpen||window.ZikaFighterScreens?.busy)return;
    cursorMove();
    transitionTo(()=>{battleSubmenuOpen=false;});
  }
  function activateBattleSelection(){
    if(phase!=='title'||!battleSubmenuOpen||window.ZikaFighterScreens?.busy)return;
    settings.mode=pendingGameMode;
    if(pendingGameMode==='normal')settings.turbo=0;
    else settings.turbo=clamp(settings.turbo,0,4);
    settings.players=battleSelection===1?2:1;
    settings.matchType=battleSelection===1?'versus':'arcade';
    persistSettings();cursorConfirm();launch();
  }
    function activateTitleSelection(){
    if(phase!=='title')return;
    if(battleSubmenuOpen){activateBattleSelection();return;}
    if(titleSelection===2){cursorConfirm();openOptions();return;}
    enterBattleSubmenu();
  }
  // Séquence de titre quantifiée à 30 FPS : sprite Zika validé,
  // zoom par blocs puis rotation en mosaïque, fond noir constant.
  function renderCinematic(seconds){
    if(!mctx)return;
    const ctx=mctx,w=320,h=180;
    const t=Math.floor(Math.max(0,seconds)*30)/30;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle='#000';ctx.fillRect(0,0,640,480);
    ctx.setTransform(2,0,0,2,0,60);
    ctx.imageSmoothingEnabled=false;
    const sprite=titleSpritePixels||titleSpriteCanvas;
    if(!sprite)return;
    function paint(img,x,y,ww,hh,rot=0,sx=1){
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.translate(Math.round(x),Math.round(y));
      ctx.rotate(rot);ctx.scale(sx,1);
      ctx.drawImage(img,-Math.round(ww/2),-Math.round(hh/2),Math.round(ww),Math.round(hh));
      ctx.restore();
    }
    // Phase A : petit logo sur NOIR.
    if(t<1.20){paint(sprite,160,52,90,43);return;}
    // Grand ZIKA : défilement latéral continu, sans pause au centre.
    // 2,55 secondes de mouvement régulier, quantifié à 30 FPS SNES.
    if(t<3.75){
      const frame=Math.max(0,Math.floor((t-1.20)*30));
      const progress=Math.min(1,frame/76);
      const width=306;
      const x=Math.round(320+width/2-(320+width)*progress);
      if(giantLetters)paint(giantLetters,x,82,width,Math.round(width*.27));
      return;
    }
    // Phase C : dans la vidéo SNES, la rotation pixelisée se déroule
    // devant un BANDEAU BLEU HORIZONTAL local, pas un fond bleu plein écran.
    ctx.fillStyle='#2159a5';
    ctx.fillRect(24,43,272,92);
    const frame=Math.max(0,Math.floor((t-3.75)*30));
    const progress=Math.min(1,frame/42);
    const p=1-Math.pow(1-progress,3);
    const tier=progress<.15?0:progress<.29?1:progress<.43?2:
      progress<.57?3:progress<.70?4:progress<.81?5:progress<.93?6:7;
    const tile=coarseSprites[tier]||sprite;
    const angle=(1-p)*Math.PI*2;
    const squeeze=Math.cos(angle);
    const flip=Math.sign(squeeze||1)*Math.max(.25,Math.abs(squeeze));
    const ww=88+Math.round(148*p);
    paint(tile,160,64+Math.round(5*Math.sin(angle)*(1-p)),ww,
      Math.round(ww*.47),-.64*(1-p),flip);
    if(progress>=.97){
      ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
      paint(sprite,160,64,236,111);
      pixelSerif(ctx,'HYPER FIGHTING',160,127,132,13,17);
      ctx.font='6px "ZikaSFII"';ctx.fillStyle='#ca8655';ctx.textAlign='center';
      ctx.fillText('© ZIKAPCOM 2027',160,176);
    }
  }
  function animateCinematic(startedAt){
    const tick=now=>{
      if(phase!=='cinematic'||closed)return;
      // Le temps de lecture ne doit PAS être compressé par la position du MP3.
      // Le titre et la musique continuent indépendamment sans redémarrer le thème.
      const t=Math.max(0,(now-startedAt)/1000);
      renderCinematic(t);
      if(t>=CINEMATIC_LENGTH){finishCinematic();return;}
      cinematicFrame=requestAnimationFrame(tick);
    };
    cinematicFrame=requestAnimationFrame(tick);
  }
  function showTitle(){
    if(phase!=='splash'||closed||window.ZikaFighterScreens?.busy)return;
    phase='transition';cancelAnimationFrame(raf);
    unblock.hidden=true;audio.pause();
    transitionTo(()=>{
      splash.hidden=true;cinematic.hidden=false;phase='cinematic';
      titleMusic.currentTime=TITLE_MUSIC_OFFSET;
      titleVisualStartedAt=performance.now();
      playTitleMusic();
      animateCinematic(performance.now());
    });
  }
    function update(){
    if(phase!=='splash')return;
    // Le fondu n'avance que lorsque le MP3 avance réellement.
    if(status==='playing')fade(audio.currentTime);
    else fade(Math.min(3,(performance.now()-visualStartedAt)/1000));
    if(audio.ended){showTitle();return;}
    raf=requestAnimationFrame(update);
  }
  // La vidéo utilisateur commence par une page de crédits SANS musique.
  // Corrélation spectrale avec la vidéo de référence : début du MP3 à 5.20s.
  // Le MP3 commence par un court silence ; la première note est donc plus tardive.

  // Crédits reproduits en 371x189 pixels natifs, agrandis x2 comme sur SNES.
  // Les noms de l'éditeur et du festival remplacent les fausses licences.
  const creditGlyphs=new Map();
  document.fonts?.load?.('18px "ZikaCPS1"')?.then?.(()=>creditGlyphs.clear());
  function pixelSerif(ctx,text,x,y,w,h,size){
    const key=text+':'+size;
    let glyph=creditGlyphs.get(key);
    if(!glyph){
      const mask=document.createElement('canvas');
      const m=mask.getContext('2d');
      m.font=size+'px "ZikaCPS1"';
      mask.width=Math.ceil(m.measureText(text).width)+12;
      mask.height=size+10;
      m.font=size+'px "ZikaCPS1"';
      m.fillStyle='#fff';
      m.textBaseline='alphabetic';
      m.fillText(text,6,size+1);
      const dark=document.createElement('canvas');
      dark.width=mask.width;dark.height=mask.height;
      const dc=dark.getContext('2d');
      dc.fillStyle='#502531';dc.fillRect(0,0,dark.width,dark.height);
      dc.globalCompositeOperation='destination-in';dc.drawImage(mask,0,0);
      const colored=document.createElement('canvas');
      colored.width=mask.width;colored.height=mask.height;
      const c=colored.getContext('2d');
      const gr=c.createLinearGradient(0,0,0,colored.height);
      gr.addColorStop(0,'#ffe7a0');gr.addColorStop(.2,'#f0b36b');
      gr.addColorStop(.5,'#a8503a');gr.addColorStop(.7,'#eba15b');
      gr.addColorStop(1,'#602c3a');
      c.fillStyle=gr;c.fillRect(0,0,colored.width,colored.height);
      c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0);
      glyph={mask,colored,dark};creditGlyphs.set(key,glyph);
    }
    // Éviter d'étirer artificiellement les mentions plus courtes que CAPCOM :
    // préserver les proportions des empattements de la police 16 bits.
    const glyphWidth=Math.min(w,Math.round(glyph.mask.width*1.13));
    const left=Math.round(x-glyphWidth/2);
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.globalAlpha=.9;ctx.drawImage(glyph.dark,left+1,y+1,glyphWidth,h);
    ctx.globalAlpha=1;ctx.drawImage(glyph.colored,left,y,glyphWidth,h);
    ctx.restore();
  }
  // Crisp vector text at 1280x960, in the same 4:3 frame as the reference.
  // 4:3 SNES credits: rows and relative sizes measured against the reference.
  // Render the actual lettering sharply, never a tiny screenshot enlarged.
  // Crédits 16 bits : composition de la capture de référence au format 4:3.
  // Les cinq niveaux de texte occupent des hauteurs différentes ; le logo
  // magenta reste délibérément rogné dans l'angle inférieur droit.



  function drawLegalFrame(t){
    if(!legalCtx)return;
    const c=legalCtx;c.setTransform(1,0,0,1,0,0);
    // Aucun flash bleu avant la toute première image des crédits.
    c.fillStyle='#000';c.fillRect(0,0,1448,1086);
    if(t<.33||!approvedLegal.complete||!approvedLegal.naturalWidth)return;
    c.save();
    c.globalAlpha=Math.min(1,Math.max(0,(t-.33)/.22),Math.max(0,(5.2-t)/.18));
    c.imageSmoothingEnabled=false;
    c.drawImage(approvedLegal,0,0,1448,1086);
    c.restore();
  }
  function legalTick(now){
    if(phase!=='legal')return;
    const t=Math.max(0,(now-legalStartedAt)/1000);
    drawLegalFrame(t);
    if(t>=5.20){
      cancelAnimationFrame(legalFrame);
      phase='transition';
      transitionTo(()=>{
        legal.hidden=true;splash.hidden=false;phase='splash';
        visualStartedAt=performance.now();
        raf=requestAnimationFrame(update);
        attemptPlayback();
      });
      return;
    }
    legalFrame=requestAnimationFrame(legalTick);
  }
    function attemptPlayback(){
    if(phase!=='splash'||status==='playing')return;
    unblock.hidden=true;
    errorText.hidden=true;
    status='pending';
    // Lorsqu'il est autorisé, cette lecture commence automatiquement au démarrage.
    let promise;
    try{promise=audio.play();}
    catch(err){onFailure(err);return;}
    if(promise&&typeof promise.then==='function'){
      promise.then(()=>{
        if(phase!=='splash')return;
        status='playing';
        unblock.hidden=true;
      }).catch(onFailure);
    }else{
      status=audio.paused?'blocked':'playing';
      unblock.hidden=status==='playing';
    }
  }
  function onFailure(err){
    if(phase!=='splash')return;
    if(err?.name==='NotAllowedError'){
      // Un navigateur ordinaire impose une interaction. Un mode console/kiosque permissif ne l'affiche jamais.
      status='blocked';
      unblock.hidden=false;
      unblock.textContent='ACTIVER LE SON POUR LANCER LE JEU';
    }else{
      status='error';
      errorText.hidden=false;
      unblock.hidden=false;
      unblock.textContent='RÉESSAYER LE JINGLE';
    }
  }
  audio.addEventListener('ended',showTitle);
  audio.addEventListener('error',()=>onFailure(new Error('Jingle indisponible')));
  unblock.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();attemptPlayback();});
  // La commande START de l'introduction est capturée une seule fois, sur window.
  function launch(){
    if(phase!=='title'||closed||window.ZikaFighterScreens?.busy)return;
    closed=true;
    if(cinematicFrame!==null)cancelAnimationFrame(cinematicFrame);
    if(titleFrame)cancelAnimationFrame(titleFrame);
    titleMusic.pause();titleMusic.currentTime=0;
    // Un seul fond musical : arrêter aussi toute écoute MUSIC TEST
    // et tout reste sonore de l'introduction avant PLAYER SELECT.
    audio.pause();
    if(musicTestAudio){musicTestAudio.pause();musicTestAudio.currentTime=0;musicTestAudio=null;}
    // Préparer le MP3 de sélection sur le geste START, avant le fondu.
    window.ZikaFighterCharacterSelect?.prewarm?.();
    transitionTo(()=>{
      overlay.remove();
      window.ZikaArcadeAudio?.stop();
      window.ZikaFighterCharacterSelect?.open?.();
    },{out:210,hold:60,in:210});
  }
    // Clic/toucher : un appui ne passe qu'une seule séquence.
  // Ne pas bloquer le bouton de déblocage audio lorsqu'il est nécessaire.
  legal.addEventListener('click',()=>skipZikapcomToLogo());
  splash.addEventListener('click',event=>{
    if(event.target===unblock||unblock.contains(event.target))return;
    skipZikapcomToLogo();
  });
  cinematic.addEventListener('click',()=>skipIntroToPressStart());
  // Navigation arcade, utilisable au clavier, à la manette mappée en touches,
  // et au clic sur l'écran. Aucun passage automatique au combat.
  startButton.addEventListener('click',event=>{
    if(phase!=='title')return;
    if(!titleMenuOpen){openTitleMenu();return;}
    const rect=titleCanvas.getBoundingClientRect();
    const y=(event.clientY-rect.top)/Math.max(1,rect.height)*180;
    if(battleSubmenuOpen){
      if(y<122||y>172)return;
      const previous=battleSelection;
      battleSelection=Math.abs(battleRows[0]-y)<=Math.abs(battleRows[1]-y)?0:1;
      if(previous!==battleSelection)cursorMove();
      activateBattleSelection();
      return;
    }
    // Un clic sur le logo n'envoie pas directement au combat.
    if(y<126||y>175)return;
    if(y>=126&&y<=175){
      const rows=titleChoiceTop.map(v=>v+6);
      const beforeSelection=titleSelection;
      titleSelection=rows.reduce((best,v,i)=>Math.abs(v-y)<Math.abs(rows[best]-y)?i:best,0);
      if(beforeSelection!==titleSelection)cursorMove();
      if(titleSelection===0&&event.clientX>rect.left+rect.width*.63){
        const previous=settings.turbo;
        settings.turbo=clamp(settings.turbo+1,0,4);persistSettings();
        if(previous!==settings.turbo)cursorMove();
        return;
      }
    }
    activateTitleSelection();
  });

  optionsCanvas.addEventListener('click',event=>{
    if(phase!=='options')return;
    const rect=optionsCanvas.getBoundingClientRect();
    const x=(event.clientX-rect.left)/Math.max(1,rect.width)*1448;
    const y=(event.clientY-rect.top)/Math.max(1,rect.height)*1086;
    if(x<0||x>1448||y<0||y>1086)return;
    optionsCanvas.focus({preventScroll:true});
    const previous=optionSelection;
    optionSelection=y>=415&&y<740?3:optionRows.reduce((best,v,i)=>Math.abs(v-y)<Math.abs(optionRows[best]-y)?i:best,0);
    if(previous!==optionSelection)cursorMove();
    let changed=false;
    switch(optionSelection){
      case 0:if(x>=770&&x<=1080){let n=clamp(Math.floor((x-790)/54)+1,1,5);
        if(n!==settings.difficulty){settings.difficulty=n;changed=true;}}break;
      case 1:if(x>=575){let n=x<895;if(n!==settings.timeLimit){settings.timeLimit=n;changed=true;}}break;
      case 2:if(x>=570){let n=x<930?1:2;if(n!==settings.players){settings.players=n;changed=true;}}break;
      case 3:if(x>=580&&x<920){settings.controlPreset=clampPreset(settings.controlPreset+1);changed=true;}
        else if(x>=920){settings.controlPresetP2=clampPreset((settings.controlPresetP2||0)+1);changed=true;}break;
      case 4:if(x>=580){let n=x<940;if(n!==settings.stereo){settings.stereo=n;changed=true;}}break;
      case 5:
        if(x>=900){cursorConfirm();playMusicTest();return;}
        if(x>=500){adjustOption(1);playMusicTest();return;}break;
      case 6:
        if(x>=900){cursorConfirm();playSfxTest();return;}
        if(x>=500){adjustOption(1);playSfxTest();return;}break;
    }
    if(changed){cursorConfirm();persistSettings();}
    renderOptions();
  });
  // Un seul appui physique = une seule transition. Ecouter en phase capture
  // depuis window, avant les contrôles généraux et le bouton de déblocage audio.
  const heldTitleStarts=new Set();
  const isStartKey=code=>['Enter','Space','NumpadEnter'].includes(code);
  window.addEventListener('keydown',event=>{
    if(closed||!overlay.isConnected||!isStartKey(event.code)||window.ZikaFighterScreens?.busy)return;
    const relevant=['legal','splash','cinematic'].includes(phase)||(phase==='title'&&!titleMenuOpen);
    if(!relevant)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(event.repeat||heldTitleStarts.has(event.code))return;
    heldTitleStarts.add(event.code);
    if(['legal','splash'].includes(phase)){
      skipZikapcomToLogo();
    }else if(phase==='cinematic'){
      skipIntroToPressStart();
    }else if(phase==='title'&&!titleMenuOpen){
      openTitleMenu();
    }
  },true);
  window.addEventListener('keyup',event=>{
    if(isStartKey(event.code))heldTitleStarts.delete(event.code);
  },true);
  window.addEventListener('blur',()=>heldTitleStarts.clear());

  document.addEventListener('keydown',event=>{
    if(closed||!overlay.isConnected||window.ZikaFighterScreens?.busy)return;
    if(phase==='title'&&!titleMenuOpen)return;
    if(phase==='title'&&battleSubmenuOpen){
      const before=battleSelection;
      if(['ArrowUp','ArrowDown','KeyW','KeyZ','KeyS'].includes(event.code)){
        battleSelection=(battleSelection+1)%2;
        if(before!==battleSelection)cursorMove();
      }else if(['Enter','Space','NumpadEnter'].includes(event.code)){
        activateBattleSelection();
      }else if(['Escape','Backspace','KeyB'].includes(event.code)){
        returnToModeMenu();
      }else return;
      event.preventDefault();event.stopImmediatePropagation();
    }else if(phase==='title'){
      const oldSelection=titleSelection,oldTurbo=settings.turbo;
      if(['ArrowUp','KeyW','KeyZ'].includes(event.code)){
        titleSelection=(titleSelection+2)%3;
      }else if(['ArrowDown','KeyS'].includes(event.code)){
        titleSelection=(titleSelection+1)%3;
      }else if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(event.code)){
        if(titleSelection===0){
          settings.turbo=clamp(settings.turbo+(['ArrowLeft','KeyA'].includes(event.code)?-1:1),0,4);
          persistSettings();
        }
      }else if(['Enter','Space','NumpadEnter'].includes(event.code)){
        activateTitleSelection();
      }else return;
      if(oldSelection!==titleSelection||oldTurbo!==settings.turbo)cursorMove();
      event.preventDefault();event.stopImmediatePropagation();
    }else if(phase==='options'){
      const oldSelection=optionSelection;
      if(['Escape','Backspace','KeyB'].includes(event.code)){
        closeOptions();
      }else if(['ArrowUp','KeyW','KeyZ'].includes(event.code)){
        optionSelection=(optionSelection+6)%7;renderOptions();
      }else if(['ArrowDown','KeyS'].includes(event.code)){
        optionSelection=(optionSelection+1)%7;renderOptions();
      }else if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(event.code)){
        adjustOption(['ArrowLeft','KeyA'].includes(event.code)?-1:1);
      }else if(['Enter','Space','NumpadEnter'].includes(event.code)){
        if(optionSelection===6)playSfxTest();
        else {
          cursorConfirm();
          if(optionSelection===5)playMusicTest();
          else adjustOption(1);
        }
      }else return;
      if(oldSelection!==optionSelection)cursorMove();
      event.preventDefault();event.stopImmediatePropagation();
    }
  },true);
  // Réactivation du son sur geste explicite, en respectant les règles du navigateur.
  document.addEventListener('pointerdown',()=>{
    if(!closed&&overlay.isConnected&&(phase==='title'||phase==='options')){
      prepareMenuSfx();
      if(titleMusic.paused&&!musicTestAudio)playTitleMusic();
    }
  },{capture:true});
  // Prise en charge des manettes du navigateur : croix, sticks, A et B.
  // Le futur portage émulateur natif sera traité séparément.
  let padHeld='',padLastActionAt=0,padStartHeld=false;
  function pollArcadePad(now){
    if(closed||!overlay.isConnected)return;
    if(window.ZikaFighterScreens?.busy){padHeld='';padStartHeld=false;requestAnimationFrame(pollArcadePad);return;}
    let pads=[];
    try{pads=navigator.getGamepads?Array.from(navigator.getGamepads()):[];}catch(_){}
    const pad=pads.find(Boolean);
    let action='';
    if(pad&&['legal','splash','cinematic','title','options'].includes(phase)){
      const pressed=n=>Boolean(pad.buttons&&pad.buttons[n]&&pad.buttons[n].pressed);
      // SNES START / bouton validation : un nouveau front d'appui seulement.
      // En phase ZIKAPCOM cela saute TOUT le générique et le logo défilant.
      const startDown=pressed(9)||pressed(0);
      const startEdge=startDown&&!padStartHeld;
      padStartHeld=startDown;
      if(startEdge){
        if(['legal','splash'].includes(phase))skipZikapcomToLogo();
        else if(phase==='cinematic')skipIntroToPressStart();
        else if(phase==='title'&&!titleMenuOpen)openTitleMenu();
        else if(phase==='title')activateTitleSelection();
        else if(phase==='options'){
          if(optionSelection===6)playSfxTest();
          else{cursorConfirm();if(optionSelection===5)playMusicTest();else adjustOption(1);}
        }
      }
      const ax=pad.axes&&pad.axes[0]||0,ay=pad.axes&&pad.axes[1]||0;
      if(pressed(12)||ay<-.6)action='up';
      else if(pressed(13)||ay>.6)action='down';
      else if(pressed(14)||ax<-.6)action='left';
      else if(pressed(15)||ax>.6)action='right';
      else if(pressed(1)||pressed(8))action='back';
      // Le bouton START/A est déjà traité par startEdge ; jamais deux fois.
      const repeatDirection=['up','down','left','right'].includes(action);
      // START se déclenche sur un NOUVEL appui, jamais par maintien.
      if(action&&(action!==padHeld||(repeatDirection&&now-padLastActionAt>230))){
        padLastActionAt=now;
        if(['legal','splash'].includes(phase)){
          if(action==='select')skipZikapcomToLogo();
        }else if(phase==='cinematic'){
          if(action==='select')skipIntroToPressStart();
        }else if(phase==='title'&&!titleMenuOpen){
          if(action==='select')openTitleMenu();
        }else if(phase==='title'&&battleSubmenuOpen){
          if(action==='up'||action==='down'){
            battleSelection=(battleSelection+1)%2;cursorMove();
          }else if(action==='back')returnToModeMenu();
        }else if(phase==='title'){
          const priorSelection=titleSelection, priorTurbo=settings.turbo;
          if(action==='up')titleSelection=(titleSelection+2)%3;
          else if(action==='down')titleSelection=(titleSelection+1)%3;
          else if(action==='left'&&titleSelection===0){settings.turbo=clamp(settings.turbo-1,0,4);persistSettings();}
          else if(action==='right'&&titleSelection===0){settings.turbo=clamp(settings.turbo+1,0,4);persistSettings();}
          else if(action==='select')activateTitleSelection();
          if(priorSelection!==titleSelection||priorTurbo!==settings.turbo)cursorMove();
        }else if(phase==='options'){
          if(action==='up'){optionSelection=(optionSelection+6)%7;renderOptions();cursorMove();}
          else if(action==='down'){optionSelection=(optionSelection+1)%7;renderOptions();cursorMove();}
          else if(action==='left')adjustOption(-1);
          else if(action==='right')adjustOption(1);
          else if(action==='back')closeOptions();
          else if(action==='select'){if(optionSelection===6)playSfxTest();else{cursorConfirm();if(optionSelection===5)playMusicTest();else adjustOption(1);}}
        }
      }
    }else{
      padStartHeld=false;
    }
    padHeld=action;
    requestAnimationFrame(pollArcadePad);
  }
  requestAnimationFrame(pollArcadePad);
  fade(0);
  // Paramètres de prévisualisation destinés aux tests graphiques uniquement.
  // Sans paramètre, l'introduction complète démarre normalement.
  const previewScreen=new URLSearchParams(location.search).get('screen');
  if(previewScreen==='cinematic'){
    const t=Math.max(0,Math.min(CINEMATIC_LENGTH,Number(new URLSearchParams(location.search).get('t'))||0));
    legal.hidden=true;splash.hidden=true;title.hidden=true;cinematic.hidden=false;
    phase='cinematic-preview';
    if(titleSpriteCanvas)renderCinematic(t);
    else titleSprite.addEventListener('load',()=>renderCinematic(t),{once:true});
  }else if(previewScreen==='legal'){
    // Static inspection of the first 4:3 credits screen without timed transition.
    phase='legal-preview';
    drawLegalFrame(1.5);
  }else if(previewScreen==='options'){
    legal.hidden=true;optionsScreen.hidden=false;phase='options';
    renderOptions();optionsCanvas.focus({preventScroll:true});
  }else if(previewScreen==='title'||previewScreen==='press'){
    legal.hidden=true;title.hidden=false;phase='title';
    titleMenuOpen=previewScreen==='title';
    titleVisualStartedAt=performance.now()-7000;
    titleFrame=requestAnimationFrame(drawTitleFrame);
  }else{
    legalFrame=requestAnimationFrame(legalTick);
  }
  // Réessayer automatiquement au retour sur l'application (sans remplacer l'interaction exigée par certains navigateurs).
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden && phase==='splash' && status==='blocked')attemptPlayback();
  });
  window.addEventListener('pageshow',()=>{
    if(phase==='splash' && status==='blocked')attemptPlayback();
  });
  // Lancement du jingle déclenché à la fin de l'écran de crédits.
})();