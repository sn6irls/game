"use strict";
// All part registration points are in the artist's 2800 × 4000 guide.
function createFace(canvas, parts, reduce) {
  const ctx=canvas.getContext("2d");
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>1-(1-clamp(x))**3;
  const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)};
  const TAU=2*Math.PI;
  const length={tease:2040,shy:7600,smile:1870};
  let previous=null;
  let mode="idle",start=0,onEnd,frame,blinkTimer,lid="open",speaking=false,loaded=false;
  const rest=()=>({eyes:"open",mouth:"quiet",dx:0,dy:0,tilt:0,lean:0,bob:0,wind:0,tip:0,blush:0});

  function pose(type,t){
    const p=rest();
    const step=(at,span)=>smooth((t-at)/span);
    // Each impulse comes to rest before the next pose. The ponytail follows a beat later.
    const spring=(at,span,cycles=1.6)=>{
      const u=clamp((t-at)/span);
      return Math.sin(TAU*cycles*u)*(1-u)**2;
    };
    if(type==="idle"){
      p.eyes=lid;
      if(speaking&&lid!=="shut")p.mouth="talk";
      return p;
    }
    if(type==="tease"){
      const pop=1300,inflate=clamp((t-90)/1190);
      p.eyes=t<pop?"half":lid;
      p.mouth=t<pop?"blow":"tongue";
      if(t<pop)p.bubble=1.78*inflate**1.28;
      else p.pop=(t-pop)/410;
      const push=step(80,1100)-step(pop,260);
      p.dy=8*push-24*spring(pop,630);
      p.dx=-10*push+18*spring(pop,740);
      p.tilt=-.031*push+.035*spring(pop,710);
      p.bob=6*push-11*spring(pop,680);
      p.wind=6*push-17*spring(pop+50,680);
      p.tip=9*push-29*spring(pop+95,640,1.3);
    }else if(type==="shy"){
      const pop=4940;
      // Front, long sideways glance, brief looks back, retreat, squeeze, pop.
      const side=(t>=340&&t<2770)||(t>=3050&&t<3710)||(t>=3920&&t<4320);
      const glance=step(260,200)-step(2700,150)+step(3000,125)-step(3650,115)+step(3870,110)-step(4260,120);
      const pull=step(3330,1100)-step(pop,300),squeeze=step(4280,500)-step(pop,115);
      p.blush=.28+.72*step(0,1550);
      p.eyes=t>=pop?"spiral":t>=4400?"shut":side?"side":"open";
      p.mouth=t>=pop?"shock":t>=3280?"tight":"shy";
      p.dx=-12*glance+10*pull+10*spring(pop,820);
      p.dy=8*glance+16*squeeze-29*spring(pop,670);
      p.tilt=-.027*glance+.033*pull-.035*spring(pop,820);
      p.lean=.047*pull-.014*spring(pop,770);
      p.bob=12*squeeze-17*spring(pop,700);
      p.wind=6*glance-8*pull+19*spring(pop+50,960);
      p.tip=9*glance-11*pull+33*spring(pop+110,1110);
      if(t>=pop){
        p.steam=(t-pop)/1110;
        p.spin=TAU*1.8*ease((t-pop)/2520);
      }
    }else{
      p.eyes="laugh";p.mouth=null;
      // A little anticipatory dip followed by two distinct shoulder lifts.
      const beat=(at,span)=>Math.sin(Math.PI*clamp((t-at)/span))**2;
      p.bob=8*beat(0,200)-31*beat(145,410)-20*beat(595,410)-6*beat(1050,480);
      p.dy=12*beat(0,240)-22*beat(210,415)-13*beat(653,445);
      p.tilt=-.039*beat(90,690)+.025*beat(776,760);
      p.dx=10*beat(110,680)-7*beat(800,760);
      p.wind=15*spring(245,830)-11*spring(710,810);
      p.tip=27*spring(280,900)-20*spring(745,1070);
    }
    if(reduce)Object.assign(p,{dx:0,dy:0,tilt:0,lean:0,bob:0,wind:0,tip:0,spin:0});
    return p;
  }

  function region(c,x,y,w,h,left,top){
    c.drawImage(parts,x*superScale,y*superScale,w*superScale,h*superScale,left,top,w,h);
  }
  function sprite(c,id){
    const [x,y,w,h,left,top]=superParts[id];
    region(c,x,y,w,h,left,top);
  }
  // Move only the distal ends. Paint integer rows on a local surface to keep
  // the fine transparent edges seamless when the whole head rotates.
  const locks={};
  function hair(c,id,pivot,end,sway){
    if(Math.abs(sway)<.35){sprite(c,id);return}
    const [x,y,w,h,left,top]=superParts[id],margin=38,split=pivot-top;
    if(!locks[id]){
      const sheet=document.createElement("canvas");
      sheet.width=w+margin*2;sheet.height=h;
      const brush=sheet.getContext("2d");
      region(brush,x,y,w,split,margin,0);
      locks[id]={sheet,brush};
    }
    const {sheet,brush}=locks[id];
    brush.clearRect(0,split,sheet.width,h-split);
    const offset=row=>sway*clamp((row-split)/(end-pivot))**2;
    for(let j=split;j<h;j+=32){
      const span=Math.min(h-j,32),a=offset(j),b=offset(j+span);
      brush.setTransform(1,0,(b-a)/span,1,margin+a,j);
      region(brush,x,y+j,w,span,0,0);
    }
    brush.resetTransform();
    c.drawImage(sheet,left-margin,top);
  }

  // Temporary spiral eyes and surprised mouth follow the fifth shy guide.
  function dizzy(c,angle){
    for(const [x,y,dir] of [[1200,1271,1],[1554,1216,-1]]){
      c.save();c.translate(x,y);c.rotate(-.18);c.scale(dir,1);
      c.rotate(angle);c.strokeStyle="#201716";c.lineCap="round";c.lineWidth=15;
      c.beginPath();
      for(let i=0;i<=100;i++){
        const a=i*.103-.6,r=9+79*i/100;
        c.lineTo(r*Math.cos(a),r*.9*Math.sin(a));
      }
      c.stroke();c.restore();
    }
    c.save();c.translate(1412,1452);c.rotate(-.14);
    c.fillStyle="#ae5b72";c.strokeStyle="#9d5b5d";c.lineWidth=5;
    const mouth=new Path2D("M-62 14Q-66-28-32-28L33-27Q71-26 60 15Q55 26 36 20Q0 10-41 23Q-59 28-62 14Z");
    c.fill(mouth);c.stroke(mouth);
    c.fillStyle="#ffdbbd";c.fill(new Path2D("M-48 16Q-53 4-39-2Q-46 5-44 14M46-5Q59 5 49 14Z"));
    c.fillStyle="#e5b67c";c.beginPath();c.ellipse(0,36,21,3,0,0,TAU);c.fill();
    c.restore();
  }
  function effects(c,p){
    if(p.bubble>0){
      c.save();c.translate(1376,1450);c.scale(p.bubble,p.bubble);
      c.translate(-1376,-1450);sprite(c,"bubble");c.restore();
    }
    if(p.pop>=0&&p.pop<1){
      const k=p.pop;
      c.save();c.translate(1366,1470);c.globalAlpha=(1-k)**1.5;
      for(let i=0;i<13;i++){
        const a=i*TAU/13,r=135+(78+29*(i%3))*ease(k);
        c.fillStyle=i%3?"#ff9dbe":"#fff2fb";c.beginPath();
        c.ellipse(Math.cos(a)*r,Math.sin(a)*r+60*k*k,(19-i%4*2)*(1-k),6,a,0,TAU);c.fill();
      }
      c.restore();
    }
    if(p.steam>=0&&p.steam<1){
      const k=p.steam,grow=.53+.47*ease(k*3.6)+k*.13;
      c.save();c.globalAlpha=1-smooth((k-.40)/.60);
      c.translate(1400,1160-205*k);c.scale(grow,grow);c.translate(-1400,-1160);
      sprite(c,"puff");c.restore();
    }
  }
  function puppet(c,p){
    // Neck hinge in the existing 1024-wide game rig. Forearm is foreshortened
    // independently, keeping the opening centered on the original pull target.
    c.save();
    c.translate(534,749+p.bob);
    c.scale(.658*(1-p.lean),.658*(1-p.lean));c.translate(-1390,-1570);
    sprite(c,"legs");
    const hinge=()=>{
      c.translate(1390+p.dx,1545+p.dy);
      c.rotate(p.tilt);c.translate(-1390,-1545);
    };
    c.save();hinge();hair(c,"back",1250,1550,-p.wind*.48);c.restore();
    sprite(c,"body");sprite(c,"neck");
    c.save();
    c.translate(1006,1750);c.rotate(-.53);c.scale(.97,.68);c.translate(-1006,-1750);
    sprite(c,"arm");c.restore();
    hinge();
    sprite(c,"face");hair(c,"tail",1730,2195,p.tip);
    sprite(c,"tie");hair(c,"fringe",1270,1690,p.wind);
    if(p.blush){c.globalAlpha=p.blush;sprite(c,"blush");c.globalAlpha=1}
    if(p.eyes==="spiral")dizzy(c,p.spin);
    else{
      sprite(c,p.eyes);
      if(p.mouth)sprite(c,p.mouth);
    }
    effects(c,p);
    c.restore();
    c.save();
    c.translate(506,1320+p.bob*.47);c.scale(.515,.515);c.translate(-1059,-2969);
    sprite(c,"box");sprite(c,"hand");
    c.restore();
  }
  function paint(t=0){
    if(!loaded)return;
    const p=pose(mode,t);
    // Hold a static glance without recompositing every sprite on every frame.
    if(previous&&Object.keys(p).length===Object.keys(previous).length&&
       Object.keys(p).every(key=>p[key]===previous[key]))return;
    previous=p;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();ctx.translate(64,96);puppet(ctx,p);ctx.restore();
    canvas.dataset.eyes=p.eyes;canvas.dataset.mouth=p.mouth||"laugh";
  }
  function icons(){
    document.querySelectorAll(".choices i").forEach((el,i)=>{
      const tile=document.createElement("canvas");
      tile.width=tile.height=160;
      const c=tile.getContext("2d");
      c.fillStyle="#fbe4de";c.fillRect(0,0,160,160);
      c.scale(.255,.255);c.translate(-220,-160);
      puppet(c,pose(["tease","shy","smile"][i],[2020,2400,1800][i]));
      tile.style="width:100%;height:100%;border-radius:50%";el.replaceChildren(tile);
    });
  }
  function scheduleBlink(first=false){
    const twice=Math.random()<.33;
    const frames=[["half",39],["shut",69],["half",38]];
    if(twice)frames.push(["open",81],["half",35],["shut",62],["half",38]);
    function next(){
      if(mode!=="idle"&&mode!=="tease")return;
      const f=frames.shift();
      lid=f?f[0]:"open";paint(length[mode]||0);
      if(f)blinkTimer=setTimeout(next,f[1]);else scheduleBlink();
    }
    blinkTimer=setTimeout(next,first?1410:1800+Math.random()*2540);
  }
  function animate(now){
    const duration=length[mode],elapsed=Math.max(0,now-start);
    const t=reduce?duration:Math.min(duration,elapsed);
    paint(t);
    if(t<duration){frame=requestAnimationFrame(animate);return}
    const done=onEnd;onEnd=null;
    if(mode==="tease")scheduleBlink(true);
    done?.();
  }
  function set(next,done=null){
    clearTimeout(blinkTimer);cancelAnimationFrame(frame);
    mode=next;lid="open";onEnd=done;
    canvas.dataset.mood=mode;
    if(!loaded)return;
    if(mode==="idle"){paint();scheduleBlink(true)}
    else{start=performance.now();frame=requestAnimationFrame(animate)}
  }
  set.speak=value=>{
    if(speaking===value)return;
    speaking=value;
    if(mode==="idle")paint();
  };
  set.ready=parts.decode().then(()=>{
    loaded=true;icons();set(mode,onEnd);
  });
  return set;
}
