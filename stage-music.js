/* Zika Fighter — musiques individuelles des arènes.
 * Les pistes doivent être placées sous assets/audio/stages/<id>.mp3.
 * Aucune musique d'un autre stage n'est utilisée en remplacement.
 */
(()=>{'use strict';
  if(window.ZikaFighterStageMusic)return;
  const stageIds=[
    'partenaires','ats','boulevard-tilleuls','cars-thorin-vriet',
    'credit-agricole','departement-charente','font-gardoire',
    'font-poisson','hotel-de-ville','indalo','maif','mediatheque',
    'office-tourisme','parc-floral','pont-mansle','rue-grande',
    'salle-gautier','square-verdun','super-u','ti-tout-ncf','royaume-zika'
  ];
  const tracks=Object.freeze(Object.fromEntries(stageIds.map(id=>[
    id,'./assets/audio/stages/'+id+'.mp3'
  ])));
  let active=null,session=0,activeKind=null,activeId=null;
  function level(){
    const s=window.ZikaFighterSettings||window.ZikaArcadeAudio?.getSettings?.()||{};
    let value=Number(s.musicVolume??7);
    if(!Number.isFinite(value))value=7;
    return Math.max(0,Math.min(1,value/10))*.85;
  }
  function stop(){
    session++;
    const old=active;
    active=null;activeKind=null;activeId=null;
    if(old){old.pause();old.removeAttribute('src');old.load();}
  }
  function syncVolume(){if(active)active.volume=level();}
  function playTrack(url,kind,id,onUnavailable){
    if(active&&activeKind===kind&&activeId===id)return true;
    stop();
    const token=session,audio=new Audio(url);
    active=audio;activeKind=kind;activeId=id;
    audio.loop=kind==='stage';
    audio.preload='auto';
    audio.volume=level();
    const current=()=>token===session&&active===audio;
    let handled=false;
    const unavailable=()=>{
      if(handled||!current())return;
      handled=true;stop();console.warn('Zika Fighter : piste indisponible',kind,id);
      onUnavailable?.();
    };
    audio.addEventListener('error',unavailable,{once:true});
    audio.addEventListener('ended',()=>{if(current()&&kind==='victory')stop()},{once:true});
    const play=()=>{
      if(!current())return;
      // Refuser une annonce de lieu trop courte à la place d'une musique.
      if(kind==='stage'&&Number.isFinite(audio.duration)&&audio.duration<5){unavailable();return;}
      try{const p=audio.play();if(p?.catch)p.catch(unavailable);}catch(_){unavailable();}
    };
    if(audio.readyState>=1)play();
    else audio.addEventListener('loadedmetadata',play,{once:true});
    return true;
  }
  function start(id,onUnavailable){
    if(!Object.hasOwn(tracks,id))return false;
    return playTrack(tracks[id],'stage',id,onUnavailable);
  }
  function victory(){return playTrack('./assets/audio/9-victory-screen.mp3','victory','victory');}
  window.addEventListener('zika:settings-changed',syncVolume);
  window.ZikaFighterStageMusic=Object.freeze({
    start,victory,stop,syncVolume,tracks,ids:()=>stageIds.slice(),
    activeStage:()=>activeKind==='stage'?activeId:null,
    getState:()=>({kind:activeKind,id:activeId,playing:!!active&&!active.paused})
  });
})();