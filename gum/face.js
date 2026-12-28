"use strict";
// All part registration points are in the artist's 2800 × 4000 guide.
function createFace(canvas, parts, reduce) {
  const ctx=canvas.getContext("2d");
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>1-(1-clamp(x))**3;
  const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)};
  const TAU=2*Math.PI;
  const length={tease:2190,shy:7160,smile:1280};
  let previous=null;
  let mode="idle",start=0,onEnd,frame,blinkTimer,lid="open",speaking=false,loaded=false;
  const rest=()=>({eyes:"open",mouth:"quiet",dx:0,dy:0,tilt:0,lean:0,bob:0,wind:0,tail:0,blush:0});

  function pose(type,t){
    const p=rest();
    const step=(at,span)=>smooth((t-at)/span);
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
      p.tail=t<pop ? t/1250 : -(t-pop)/875;
    }else if(type==="shy"){
      // The two eye drawings share the lash line. Keep the entire rig still
      // during the glances, including the hair, then pull back on the squeeze.
      const side=(t>=300&&t<2200)||(t>=2470&&t<3060)||(t>=3260&&t<3620);
      const pop=4560,pull=step(3710,570)-step(pop,280);
      const squeeze=step(3900,490)-step(pop,115);
      p.blush=.32+.68*step(0,280);
      p.eyes=t>=pop?"spiral":t>=4030?"shut":side?"side":"open";
      p.mouth=t>=pop?"shock":t>=3740?"tight":"shy";
      p.dx=10*pull+10*spring(pop,820);
      p.dy=16*squeeze-29*spring(pop,670);
      p.tilt=.023*pull-.035*spring(pop,820);
      p.lean=.033*pull-.009*spring(pop,770);
      p.bob=12*squeeze-17*spring(pop,700);
      p.wind=-8*pull+19*spring(pop+50,960);
      p.tail=t<pop ? -clamp((t-3710)/850) : clamp((t-pop)/1430);
      if(t>=pop){
        p.steam=(t-pop)/1110;
        p.spin=TAU*1.8*ease((t-pop)/2520);
      }
    }else{
      // One small nod, with a slower return. No vertical body bounce.
      p.eyes="laugh";p.mouth=null;
      const nod=step(0,240)-step(240,520);
      p.dy=31*nod;p.dx=-7*nod;p.tilt=-.048*nod;
      p.wind=10*spring(125,820);
      p.tail=clamp(t/1220);
    }
    if(reduce)Object.assign(p,{dx:0,dy:0,tilt:0,lean:0,bob:0,wind:0,tail:0,spin:0});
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
  // Each list runs through the transparent gap between the ponytail and
  // a loose lock, sampled every 10 guide pixels. Both ends stay attached.
  const looseLocks=[
    {y:1720,right:true, gap:[259,268,278,287,295,301,304,306,305,304,304,304]},
    {y:1850,right:false,gap:[64,60,57,54,53,54,56,62,72,84,96,108,120]},
    {y:2050,right:true, gap:[254,251,249,245,241,236,229,222,213,201]}
  ];
  function ponytail(c,phase){
    if(!phase||Math.abs(phase)>=1){sprite(c,"tail");return}
    const [x,y,w,h,left,top]=superParts.tail;
    const margin=84;
    if(!locks.tail){
      const sheet=document.createElement("canvas");
      sheet.width=w+margin*2;sheet.height=h;
      locks.tail={sheet,brush:sheet.getContext("2d")};
    }
    const {sheet,brush}=locks.tail;
    brush.clearRect(0,0,sheet.width,h);
    const time=Math.abs(phase),direction=Math.sign(phase);
    const wave=(u,delay=0)=>{
      // A travelling bend rather than a rotation around the elastic.
      const progress=clamp((time-.23*u-delay)/.7);
      return direction*Math.sin(TAU*(1.46*progress-.06*progress**2))*
        (1-progress)**1.55*(1-Math.exp(-progress*21));
    };
    const bend=row=>{
      const u=clamp((row+top-1635)/560);
      return 76*u**1.34*wave(u)+13*u*wave(u,.06);
    };
    function strip(row,span,a,b,from,to){
      brush.setTransform(1,0,(b-a)/span,1,margin+a+from,row);
      region(brush,x+from,y+row,to-from,span,0,0);
    }
    for(let row=0;row<h;){
      const height=top+row;
      const span=Math.min(h-row,5-height%5);
      const lock=looseLocks.find(v=>height>=v.y&&height<v.y+10*(v.gap.length-1));
      const a=bend(row),b=bend(row+span);
      if(!lock)strip(row,span,a,b,0,w);
      else{
        const mid=(height+.5*span-lock.y)/10,index=Math.floor(mid);
        const cut=Math.round(1600-left+lock.gap[index]+(mid-index)*(lock.gap[index+1]-lock.gap[index]));
        const flutter=r=>{
          const u=(r+top-lock.y)/(10*(lock.gap.length-1));
          const dir=lock.right?1:-1;
          return dir*16*Math.sin(Math.PI*u)**2*wave(.35+u*.48,.05);
        };
        const v=a+flutter(row),z=b+flutter(row+span);
        if(lock.right){
          strip(row,span,a,b,0,cut);strip(row,span,v,z,cut,w);
        }else{
          strip(row,span,v,z,0,cut);strip(row,span,a,b,cut,w);
        }
      }
      row+=span;
    }
    brush.resetTransform();
    c.drawImage(sheet,left-margin,top);
  }

  function puppet(c,p){
    // Preserve the registered pose. Legs stay planted and torso motion
    // pivots at the hoodie hem, so the bottom of the guide never lifts.
    sprite(c,"legs");
    c.save();
    c.translate(1390,3200+p.bob);
    c.scale(1-p.lean,1-p.lean);
    c.translate(-1390,-3200);
    const hinge=()=>{
      c.translate(1390+p.dx,1545+p.dy);
      c.rotate(p.tilt);c.translate(-1390,-1545);
    };
    c.save();hinge();hair(c,"back",1250,1550,-p.wind*.48);c.restore();
    sprite(c,"body");sprite(c,"neck");sprite(c,"arm");
    c.save();hinge();
    sprite(c,"face");ponytail(c,p.tail);
    sprite(c,"tie");hair(c,"fringe",1270,1690,p.wind);
    if(p.blush){c.globalAlpha=p.blush;sprite(c,"blush");c.globalAlpha=1}
    if(p.eyes==="spiral")dizzy(c,p.spin);
    else{
      sprite(c,p.eyes);
      if(p.mouth)sprite(c,p.mouth);
    }
    effects(c,p);
    c.restore();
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
    ctx.save();ctx.scale(canvas.width/2800,canvas.height/4000);puppet(ctx,p);ctx.restore();
    canvas.dataset.eyes=p.eyes;canvas.dataset.mouth=p.mouth||"laugh";
  }
  function icons(){
    document.querySelectorAll(".choices i").forEach((el,i)=>{
      const tile=document.createElement("canvas");
      tile.width=tile.height=160;
      const c=tile.getContext("2d");
      c.fillStyle="#fbe4de";c.fillRect(0,0,160,160);
      c.scale(.15,.15);c.translate(-854,-581);
      puppet(c,pose(["tease","shy","smile"][i],[2190,1700,1280][i]));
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
