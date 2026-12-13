// Eye masks, lip shapes and effects use the original 1024 px illustration coordinates.
"use strict";
function createFace(canvas, portrait, cue, reduce) {
  const c = canvas.getContext("2d");
  const tau = Math.PI * 2;
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = t => 1 - Math.pow(1 - clamp(t), 3);
  const eyes = [
    {x:430,y:523, angle:-.14, side:-1,
     area:"M323 527 Q337 529 345 516L328 507L346 505L349 491L329 481L360 482L355 455L372 461 Q402 416 455 417 Q485 420 500 478L498 579L400 607L389 574L354 540L323 535Z",
     white:"M371 535 Q386 457 434 466 Q480 464 489 514 Q494 552 484 570L424 583Q391 578 371 535Z",
     iris:"M382 496C382 458 430 437 465 474C487 503 492 571 461 585C407 605 386 554 382 496Z"},
    {x:683,y:496, angle:-.08, side:1,
     area:"M604 462L616 416Q633 406 646 409L675 407L706 413L721 415L724 422L744 429L753 446L771 450L764 471L793 476L767 491L745 535L727 572L637 561Z",
     white:"M630 475Q651 436 683 442Q727 444 746 499Q735 537 703 553L652 552Q627 548 630 475Z",
     iris:"M638 478C641 432 677 417 717 449C744 481 728 550 698 560C654 574 637 549 638 478Z"}
  ];
  function path(d,fill,stroke,width=3) {
    const p=new Path2D(d);
    if(fill){ c.fillStyle=fill;c.fill(p); }
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin="round";c.lineCap="round";c.stroke(p)}
  }
  function oval(x,y,w,h,col,angle=0) {
    c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fillStyle=col;c.fill();
  }
  function glow(x,y,w,h,color) {
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(.64,color);g.addColorStop(1,color.slice(0,7)+"00");
    oval(0,0,1,1,g);c.restore();
  }
  function gaze(e,k) {
    c.save();c.clip(new Path2D(e.white));
    const g=c.createLinearGradient(0,e.y-54,0,e.y+52);
    g.addColorStop(0,"#a68983");g.addColorStop(.38,"#eee8f6");g.addColorStop(.75,"#fffdfb");
    c.fillStyle=g;c.fillRect(e.x-90,e.y-72,180,152);
    c.translate(k*26,-2+Math.abs(k)*4);c.clip(new Path2D(e.iris));
    c.drawImage(portrait,0,0);c.restore();
    // Keep the window reflection at the illuminated edge of each iris.
    if(k<-.18){
      c.save();c.clip(new Path2D(e.white));c.globalAlpha=clamp((-k-.18)*1.6);
      oval(e.x-27,e.y-19,10,14,"#fffaf2",.47);c.restore();
    }
  }
  function lid(e,style,t) {
    const g=c.createLinearGradient(e.x-15,e.y-98,e.x+15,e.y+80);
    g.addColorStop(0,"#fffbf1");g.addColorStop(.6,"#fffaf1");g.addColorStop(1,"#fff7ee");
    path(e.area,g);
    // Restore the fringe that normally sits under each outer lash.
    if(e.side<0){
      const blue=c.createLinearGradient(325,519,361,510);
      blue.addColorStop(0,"#e7ecfa");blue.addColorStop(.7,"#dfe5f4");blue.addColorStop(1,"#c6cee2");
      path("M322 525L339 513L329 507L340 503L331 477L342 476L356 542L322 535Z",blue);
      path("M338 462Q346 530 369 568",null,"#a59ba7",2.6);
      path("M358 453L366 478L357 493Z","#d5dbe9");
      path("M358 441Q359 476 357 491",null,"#bcabb2",2);
      path("M362 457Q380 477 390 488",null,"#fff9ee",4);
    }else{
      path("M765 466L790 475L766 499Z","#d1d7ea");
      path("M770 439Q767 497 752 527",null,"#bfadb6",2.4);
      path("M640 409Q678 395 768 447L766 472Q714 420 640 409Z","#cbd2e7");
      path("M641 411Q669 390 768 448",null,"#b0a3b0",2.3);
    }
    c.save();c.translate(e.x,e.y);c.rotate(e.angle);c.scale(-e.side,1);
    glow(-12,33,78,37,"#ffa08a33");
    if(style==="dizzy"){
      oval(0,0,72,69,"#fffaf0");
      c.beginPath();
      for(let a=.3;a<tau*2.28;a+=.08){
        const r=3+a*4.28;c.lineTo(r*Math.cos(a+t),r*Math.sin(a+t));
      }
      c.strokeStyle="#80565a";c.lineWidth=12;c.lineCap="round";c.stroke();
    } else if(style==="smile") {
      path("M-83 25 Q-14-79 59 19 Q-8-44-63 31Z","#825c5d");
      path("M-57 10Q-77 18-95 3 Q-84 27-62 28M-54 0L-80-6L-66 12","#825c5d");
      path("M-50-25Q-15-52 26-22Q-14-46-50-25","#ac5849");
    } else if(style==="wink") {
      path("M-67-37L42 6L-62 44L-13 6Z","#76585a");
      path("M-45-19L-81-4L-39 1M-50 30L-76 35L-38 13","#76585a");
    } else {
      path("M-70 8Q-10 46 59 9Q3 71-75 22L-91 6Z","#80585b");
      path("M-50 21L-84 32L-56 32L-67 45L-32 30","#855e60");
      path("M-63-3Q-2 25 44 0Q-6 19-63-3","#be715d");
    }
    c.restore();
  }
  function lips(type) {
    c.save();c.translate(580,642);c.rotate(-.116);
    glow(0,4,57,36,"#fffaf0");
    if(type==="tease"){
      path("M-53-16 Q-14 2 47-22 Q30 25-15 22 Q-32 20-53-16Z","#871b3f","#97535e",5);
      path("M-24-2 Q0-8 30-12 C50 45 21 67 -9 51 Q-28 39-24-2Z","#ff6682","#ad5f67",4);
      path("M3 0q6 9 5 24",null,"#d73e65",3);oval(-8,35,6,3,"#ffb6c4",.5);
    }else if(type==="shy"){
      path("M-25 7Q-14 1 -3 5Q11 9 23 3",null,"#be7769",4);
      oval(1,16,6,2,"#fff7e0");
    }else if(type==="bubble"){
      oval(0,-3,13,12,"#672238");
    }else if(type==="dizzy"){
      path("M-34-16L37-16L42 38L-40 40Z","#752c4f","#915860",5);
      path("M-36 35L-33 19Q1 4 36 21L38 35Z","#ff8292");
    }else{
      path("M-51-22Q-5-10 50-23Q36 40-1 46Q-38 42-51-22Z","#88324a","#995361",4);
      path("M-43-18Q-4-10 44-19L38-6Q-4 0-38-6Z","#fff");
      path("M-31 20Q0-3 31 18Q1 65-31 20Z","#ff93a0");
    }
    c.restore();
  }
  function blush(k){
    c.save();c.globalAlpha=k;
    for(const [x,y] of [[452,615],[691,591]]){
      glow(x,y,82,42,"#ff84954b");
      for(let i=-2;i<=2;i++){
        const a=x+12*i;
        path("M"+(a+6)+" "+(y-11)+"l-12 23",null,"#e48780a1",2.6);
      }
    }
    c.restore();
  }
  function bubble(t){
    const progress=clamp(t/1200),r=12+155*(.19*progress+.81*progress**1.6)+Math.sin(t/65)*2;
    c.save();c.translate(578,640+r*.14);
    const g=c.createRadialGradient(-.3*r,-.43*r,0,0,0,r);
    g.addColorStop(0,"#ffdfee");g.addColorStop(.58,"#ff92c6");g.addColorStop(.88,"#ea7199");g.addColorStop(1,"#ffb1d6");
    oval(0,0,r,r*.984,g);c.lineWidth=4;c.strokeStyle="#c15f81";c.stroke();
    oval(-.46*r,-.53*r,.235*r,.112*r,"#fff",-.6);
    oval(-.7*r,-.25*r,.065*r,.061*r,"#fff");
    oval(.53*r,.57*r,.165*r,.075*r,"#ffe9fcaa",-.67);
    c.restore();
  }
  function confetti(t,kind){
    const pop=kind==="pop", smoke=kind==="steam", life=smoke?1000:pop?490:1850;
    const k=clamp(t/life);if(k>=1)return;
    const n=smoke?15:pop?22:14;
    for(let i=0;i<n;i++){
      const a=i*tau/n+.21, d= i%3, spread=ease(k);
      const radius=smoke?185+spread*(160+d*54):pop?134+spread*(125+50*d):260+spread*(64+d*31);
      c.save();
      c.translate((pop?580:546)+Math.cos(a)*radius,(pop?645:519)+Math.sin(a)*radius*.59-(smoke?170:pop?0:256)*k+(pop?130*k*k:0));
      c.globalAlpha=1-clamp((k-.48)/.52);
      c.rotate(a+k*2);
      if(smoke){
        const r=(39+d*16)*(.6+spread);
        for(let j=0;j<4;j++){
          oval(Math.sin(j*1.6)*r*.57,Math.cos(j*1.6)*r*.52,r*.73,r*.68,"#ffe8f3");
          oval(Math.sin(j*1.6)*r*.57,Math.cos(j*1.6)*r*.52-5,r*.7,r*.64,"#fff");
        }
        oval(0,0,r*.7,r*.7,"#fff");
      }else if(pop){
        oval(0,0,13+d*8,7+d*2,"#ff6ba9");oval(0,-3,7,2.5,"#fff");
      }else{
        c.rotate(-a-2*k+Math.sin(i)*.5);
        path(i%2?"M0 25C-70-19-11-40 0-15C13-40 64-19 0 25Z":"M0-32L8-8 30 0 8 8 0 32-8 8-30 0-8-8Z",i%2?"#f68da4":"#ffdaa2","white",4);
      }
      c.restore();
    }
  }
  function paint(type,t=0,side=0) {
    if(type==="shy"||type==="dizzy")blush(.55+.45*clamp(t/2300));
    if(type==="shy") { if(side)eyes.forEach(e=>gaze(e,side)); }
    else if(type==="smile"||type==="dizzy"||type==="blink")eyes.forEach(e=>lid(e,type,t*.006));
    else if(type==="tease")lid(eyes[1],"wink");
    if(!["blink","idle"].includes(type))lips(type);
  }
  function thumbnails(){
    document.querySelectorAll(".choices i").forEach((el,i)=>{
      const thumb=document.createElement("canvas");thumb.width=160;thumb.height=160;
      const out=thumb.getContext("2d");
      out.fillStyle="#b4eaff";out.fillRect(0,0,160,160);
      out.drawImage(portrait,183,80,700,700,0,0,160,160);
      paint(["tease","shy","smile"][i],1400,-1);
      out.drawImage(canvas,183,80,700,700,0,0,160,160);
      c.clearRect(0,0,1024,890);thumb.style="width:100%;height:100%;border-radius:50%";el.append(thumb);
    });
  }
  let mode="idle",start=0,burst=false,frame=0,blinkId,blinkEnd;
  function clear(){c.clearRect(0,0,1024,890)}
  function animate(now){
    let t=Math.max(0,now-start);
    clear();
    if(mode==="tease"){
      if(t<1200){paint("bubble");bubble(t)}
      else {
        if(!burst){burst=true;cue("pop")}
        paint("tease");confetti(t-1200,"pop");
        if(t>=1710)return;
      }
    }else if(mode==="shy"){
      // First lingering side glance, look back, then two faster glances.
      if(t<3650){
        let k=ease(t/155)-ease((t-1960)/130)+ease((t-2680)/105)-ease((t-3020)/90)+ease((t-3290)/75)-ease((t-3470)/60);
        paint("shy",t,-k);
      }else{
        if(!burst){burst=true;cue("puff")}
        paint("dizzy",reduce?0:t-3650);confetti(t-3650,"steam");
        if(t>4650&&reduce)return;
        if(t>6900)return;
      }
    }else if(mode==="smile"){
      paint("smile");confetti(t,"hearts");if(t>1850)return;
    }else return;
    frame=requestAnimationFrame(animate);
  }
  function scheduleBlink(first=false) {
    blinkId=setTimeout(()=>{
      if(mode!=="idle")return;
      const twice=Math.random()<.33;
      const blink=()=>{
        if(mode!=="idle")return;
        paint("blink");
        blinkEnd=setTimeout(clear,98);
      };
      blink();
      if(twice)blinkId=setTimeout(()=>{blink();scheduleBlink()},195);
      else scheduleBlink();
    },first?1450:1750+Math.random()*2700);
  }
  function set(next){
    clearTimeout(blinkId);clearTimeout(blinkEnd);cancelAnimationFrame(frame);clear();
    mode=next;start=performance.now();burst=false;
    if(mode==="idle")scheduleBlink(true);
    else frame=requestAnimationFrame(animate);
  }
  if(portrait.complete&&portrait.naturalWidth)thumbnails();
  else portrait.addEventListener("load",thumbnails,{once:true});
  set("idle");
  return set;
}
