"use strict";
(() => {
  const canvas=document.getElementById("snow");
  const ctx=canvas.getContext("2d");
  if(!ctx)return;
  // The canvas begins at the top of the original photo inside the taller room.
  // Follow the glass, including the fan outline. Keep highlights and rails clear.
  const panes=new Path2D(`
    M0 116 L105 105 L117 454 L0 460 Z
    M192 100 L432 72 L441 438 L201 447 Z
    M482 67 L697 43 C659 88 679 184 731 240 L737 420 L488 433 Z
    M1044 14 L1080 9 V406 L1051 408 Z
    M0 531 L119 525 L132 876 L0 875 Z
    M193 524 L372 515 L384 875 L207 874 Z
    M408 515 L446 513 L456 876 L415 875 Z
    M480 514 L678 504 L692 878 L491 876 Z
    M714 501 L739 498 L753 881 L727 880 Z
    M1046 490 L1080 488 V884 L1054 882 Z`);
  const foreground=new Path2D(`
    M0 0 H1080 V896 H0 Z
    M0 662 L755 646 V664 L0 684 Z
    M0 796 L758 782 V804 L0 818 Z
    M1020 639 H1080 V660 H1020 Z
    M1020 786 H1080 V806 H1020 Z
    M455 167 L625 155 L625 164 L455 177 Z`);
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const spanX=canvas.width+128,spanY=canvas.height+36;
  const flakes=Array.from({length:445},()=>{
    const depth=Math.pow(Math.random(),1.65);
    return {
      x:Math.random()*spanX,y:Math.random()*spanY,
      radius:1.55+depth*6.2+depth*depth*2.3,speed:(35+depth*79)*(.83+Math.random()*.4),
      phase:Math.random()*Math.PI*2,rate:.62+Math.random()*.88,
      drift:2+Math.random()*7,alpha:.58+.32*depth+Math.random()*.1
    };
  });
  // Nearby flakes are larger and a little out of focus.
  function sprite(soft){
    const dot=document.createElement("canvas");
    dot.width=dot.height=32;
    const brush=dot.getContext("2d");
    const light=brush.createRadialGradient(16,16,0,16,16,16);
    light.addColorStop(0,"#fff");
    light.addColorStop(soft ? .42 : .54,"#ffffffea");
    light.addColorStop(1,"#ffffff00");
    brush.fillStyle=light;
    brush.fillRect(0,0,32,32);
    return dot;
  }
  const snow=sprite(false),near=sprite(true);
  let frame,previous=0,time=0;
  function paint(now){
    if(!reduce.matches)frame=requestAnimationFrame(paint);
    if(previous&&now-previous<30)return;
    if(previous)time+=Math.min(now-previous,90)/1000;
    previous=now;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();
    ctx.clip(panes);
    ctx.clip(foreground,"evenodd");
    const wind=12*Math.sin(time*.46)+4*Math.sin(time*.87);
    for(const f of flakes){
      const wave=time*f.rate+f.phase;
      const x=-64+(f.x+time*f.speed*.12)%spanX+wind+f.drift*Math.sin(wave);
      const y=-18+(f.y+time*f.speed)%spanY+2*Math.cos(wave*.66);
      const r=f.radius;
      ctx.globalAlpha=f.alpha*(.95+.05*Math.cos(wave));
      ctx.drawImage(r>4.7?near:snow,x-r,y-r*1.07,r*2,r*2.14);
    }
    ctx.restore();
  }
  function restart(){
    cancelAnimationFrame(frame);
    previous=0;
    paint(performance.now());
  }
  reduce.addEventListener("change",restart);
  restart();
})();
