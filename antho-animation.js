/* Anthony V6: animation atlas, a single scale for every pose. */
(()=>{'use strict';
const atlas=window.ZikaAnthoAtlas||{},images={},poses=new WeakMap();
const scale=324/344;
const hitboxes={
 charge:{3:[420,225,142,160],4:[420,260,150,145],5:[410,255,140,145]},
 strap:{3:[450,175,94,105]},spirit:{},
 airLP:{3:[457,206,70,65],4:[457,206,70,65]},airMP:{3:[477,188,77,65],4:[477,188,77,65]},airHP:{3:[457,266,93,69],4:[457,266,93,69]},
 airLK:{3:[431,542,124,77],4:[431,542,124,77]},airMK:{3:[477,426,153,77],4:[477,426,153,77]},airHK:{3:[467,503,163,78],4:[467,503,163,78]},
 crouchMP:{2:[454,363,90,75],3:[454,363,90,75],4:[454,363,90,75]},crouchHP:{2:[413,223,70,85],3:[413,223,70,85],4:[413,223,70,85]},
 crouchLK:{2:[354,564,70,76],3:[354,564,70,76],4:[354,564,70,76]},crouchMK:{2:[468,568,70,76],3:[468,568,70,76],4:[468,568,70,76]},
 crouchHK:{4:[518,641,109,71],5:[518,641,109,71]},crouchJab:{3:[462,384,70,76],4:[462,384,70,76]},
 kickH:{3:[415,182,74,112],4:[425,117,80,102]},kickM:{3:[408,448,130,77],4:[485,418,140,84]},
 direct:{3:[514,184,54,70],4:[514,184,54,70]},crochet:{3:[420,188,58,72],4:[454,178,52,75],5:[425,185,58,74]},
 uppercut:{3:[390,174,72,84],4:[380,65,68,85],5:[374,70,70,90]},kick:{3:[400,510,105,70],4:[455,550,87,90]}
};
const offsets={charge:[0,-3,0,0,0,-3,-3,0],strap:[0,-4,-4,-6,-6,-6,-6,0],spirit:[0,-5,-5,-5,-5,-5,-5,0],Intro:[0,0,0,3,0,0,0,0,0,0]};
const specials=['charge','strap','spirit'];
function grade(k){return /(?:HP|HK|uppercut|kickH|charge|spirit)/.test(k)?2:/(?:MP|MK|crochet|kickM|strap)/.test(k)?1:0}
function isLow(k){return ['crouchLK','crouchMK','crouchHK'].includes(k)}
function attackFor(k,crouch,air){
 if(specials.includes(k))return k;
 const j=['punch','punchM','punchH','kick','kickM','kickH'].indexOf(k);
 if(j<0)return null;
 return (air?['airLP','airMP','airHP','airLK','airMK','airHK']:crouch?['crouchJab','crouchMP','crouchHP','crouchLK','crouchMK','crouchHK']:['direct','crochet','uppercut','kick','kickM','kickH'])[j];
}
const ready=Promise.all(Object.entries(atlas).map(([k,d])=>new Promise(resolve=>{let im=new Image();im.onload=()=>resolve(true);im.onerror=()=>resolve(false);images[k]=im;im.src='data:image/webp;base64,'+d.b64}))).then(a=>a.length===46&&a.every(Boolean));
function duration(k,speed=1){const a=atlas[k];return a?1000*a.n/a.fps/speed:300}
function frame(k,elapsed,speed=1){const a=atlas[k];if(!a)return 0;const i=Math.max(0,Math.floor(elapsed*a.fps*speed/1000));return a.loop?i%a.n:Math.min(a.n-1,i)}
function select(f,now,status){
 if(f.grabbedBy)return 'victimFall';
 if(f.health<=0)return 'KO';
 if(status==='ready')return 'Intro';
 if(status==='between'||status==='done')return f.roundResult==='win'?'Victoire':f.roundResult==='lose'?'Defaite':'idle';
 if(f.anthoFallUntil>now)return 'victimFall';
 if(f.anthoDizzyUntil>now)return 'Dizzy';
 if(f.anthoReactUntil>now)return f.anthoReact||'HitMP';
 if(f.anthoAttack&&now<f.actionUntil)return f.anthoAttack;
 if(f.y<754)return ({saut_neutre:'jumpV',saut_avant:'jumpF',saut_arriere:'jumpB'})[f.jumpPose]||'jumpV';
 if(f.guard)return f.crouch?'guardLow':'guardHigh';
 if(f.crouchTransition&&now<f.crouchTransitionUntil)return f.crouchTransition;
 if(f.crouch)return 'crouchIdle';
 if(Math.abs(f.vx)>1)return f.vx*f.dir>0?'walkF':'walkB';
 return 'idle';
}
function draw(ctx,f,now,status,speed=1){
 const k=select(f,now,status),a=atlas[k],im=images[k];if(!a||!im?.complete||!im.naturalWidth)return false;
 let previous=poses.get(f);
 if(!previous||previous.k!==k){previous={k,t:now};poses.set(f,previous)}
 const t=f.anthoAttack===k&&now<f.actionUntil?f.anthoAttackAt:previous.t;
 let i=frame(k,now-t,speed);if(a.reverse)i=a.n-1-i;
 if(f.grabbedBy)i=f.grabFrame||0;
 else if(k==='victimFall'&&f.anthoFallAt){const dt=now-f.anthoFallAt;i=dt<170?2:dt<350?3:dt<650?4:dt<760?5:dt<860?6:7;}
 const w=a.w/2,h=a.h/2,sw=im.naturalWidth/a.n,sh=im.naturalHeight;
 const end=['Dizzy','KO','Intro','Victoire','Defaite'].includes(k),center=end||/^(Hit|Block|victimFall)/.test(k)?200:136;
 let y=end?424:364;
 if(k==='victimFall'||k==='KO'){/* Keep the fallen frame on the ground using the common baseline. */}
 ctx.drawImage(im,i*sw,0,sw,sh,-center*scale,(-y+(offsets[k]?.[i]||0))*scale,w*2*scale,h*2*scale);
 // Etoiles pixel-art, indépendantes de la planche Dizzy.
 if(k==='Dizzy'){
  const t=(now-previous.t)/1000*5.8;
  const star=['0001000','0001000','0011100','1111111','0111110','0010100','0100010'];
  const orbit=[0,2*Math.PI/3,4*Math.PI/3].map(phase=>({x:Math.cos(t+phase)*44,y:-354+Math.sin(t+phase)*12,z:Math.sin(t+phase)})).sort((a,b)=>a.z-b.z);
  ctx.save();ctx.imageSmoothingEnabled=false;
  for(const p of orbit){
   const unit=p.z<0?2:3,x=Math.round(p.x-3.5*unit),y=Math.round(p.y-3.5*unit);
   ctx.fillStyle='#9b551b';
   for(let row=0;row<star.length;row++)for(let col=0;col<7;col++)if(star[row][col]==='1')ctx.fillRect(x+col*unit-1,y+row*unit-1,unit+2,unit+2);
   for(let row=0;row<star.length;row++)for(let col=0;col<7;col++)if(star[row][col]==='1'){ctx.fillStyle=row<3?'#fffbd0':'#ffce42';ctx.fillRect(x+col*unit,y+row*unit,unit,unit);}
  }
  ctx.restore();
 }
 return true;
}
function attackBox(f,now,speed=1){
 const k=f.anthoAttack,i=frame(k,now-f.anthoAttackAt,speed),b=hitboxes[k]?.[i];
 if(!b)return null;
 const m=scale*1.08/2,[x,y,w,h]=b;
 return {x:f.x+(f.dir===1?x-272:272-x-w)*m,y:f.y+(y-728+2*(offsets[k]?.[i]||0))*m,w:w*m,h:h*m};
}
function hits(box,b){return !!box&&box.x<b.x+b.w&&box.x+box.w>b.x&&box.y<b.y+b.h&&box.y+box.h>b.y}
function hurtboxes(f){
 const m=scale*1.08/2;
 const parts=f.crouch?[[100,270,290,410],[60,650,425,75]]:[[250,45,120,125],[150,155,205,235],[310,190,112,110],[135,350,205,150],[90,450,125,205],[310,420,125,210],[60,650,110,75],[340,645,145,80]];
 return parts.map(([x,y,w,h])=>({x:f.x+(f.dir===1?x-272:272-x-w)*m,y:f.y+(y-728)*m,w:w*m,h:h*m}));
}
function projectile(ctx,fx){const im=images.projectile;if(!im?.complete||!im.naturalWidth)return false;ctx.save();ctx.translate(fx.x,fx.y);ctx.scale(fx.vx>=0?1:-1,1);ctx.drawImage(im,-52,-36,104,72);ctx.restore();return true}
function grip(attacker,victim,fi){
 const g=fi<=2?{hand:[226,96],frame:0,grab:[193,100]}:{hand:[244,88],frame:1,grab:[190,133]};
 const m=scale*1.08;
 const hx=attacker.x+attacker.dir*(g.hand[0]-136)*m,hy=attacker.y+(g.hand[1]-364+(offsets.strap?.[fi]||0))*m;
 victim.dir=-attacker.dir;victim.x=hx-victim.dir*(g.grab[0]-200)*m;victim.y=hy-(g.grab[1]-364)*m;victim.grabFrame=g.frame;
}
window.ZikaAnthoAnimation={ready,draw,attackFor,attackBox,hurtboxes,hits,grade,isLow,duration,frame,projectile,specials,grip};
})();