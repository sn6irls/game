"use strict";
// The foil is stored flat. Each column bends differently as it peels off the note.
function makePaper(root){
  const foil=root.querySelector("#foil"), c=foil.getContext("2d");
  const back=root.querySelector(".paper"),lip=root.querySelector(".lip");
  const W=foil.width,H=foil.height,B=198;
  const sheet=document.createElement("canvas");
  sheet.width=W;sheet.height=B;
  const s=sheet.getContext("2d"),sin=Math.sin,pi=Math.PI;
  const clamp=x=>Math.max(0,Math.min(1,x));
  let seed=497;
  const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  function facets(ctx,w,h,depth){
    const nx=16,ny=Math.ceil(h/41);
    function tri(a,b,d){
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...d);ctx.closePath();
      ctx.fillStyle=(rand()>.52?"rgba(255,255,255,":"rgba(105,79,107,")+rand()*depth+")";
      ctx.fill();
    }
    const grid=Array.from({length:ny+1},(_,y)=>Array.from({length:nx+1},(_,x)=>[
      (x+(x===0||x===nx?0:.75*(rand()-.5)))*w/nx,
      (y+(y===0||y===ny?0:.95*(rand()-.5)))*h/ny
    ]));
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const a=grid[j][i],b=grid[j][i+1],d=grid[j+1][i],e=grid[j+1][i+1];
      if(rand()>.5){tri(a,b,d);tri(b,d,e)}else{tri(a,d,e);tri(a,b,e)}
    }
  }
  function gradient(ctx,x,y,X,Y,stops){
    const grad=ctx.createLinearGradient(x,y,X,Y);
    for(const [u,col] of stops)grad.addColorStop(u,col);return grad;
  }
  function texture(){
    s.fillStyle=gradient(s,0,0,W,B*2,[[0,"#b8b8c2"],[.09,"#fffcf9"],[.18,"#c9c6ce"],[.24,"#fff"],[.38,"#e7e4ec"],[.42,"#fff"],[.65,"#dedde5"],[.69,"#fff"],[.8,"#c4c2cb"],[.84,"#fff"],[1,"#cfd0d5"]]);
    s.fillRect(0,0,W,B);
    for(const x of [18,W-60]){
      s.fillStyle="#d98699";s.fillRect(x,0,42,B);
      s.fillStyle="#fff4ec";
      for(let y=-60;y<B;y+=48){s.beginPath();s.moveTo(x,y);s.lineTo(x+42,y+31);s.lineTo(x+42,y+54);s.lineTo(x,y+23);s.fill()}
    }
    for(let i=0;i<12;i++){
      const y=rand()*B;
      s.strokeStyle="rgba(255,255,255,.55)";s.lineWidth=1.3;
      s.beginPath();s.moveTo(rand()*W,y);s.lineTo(rand()*W,y+rand()*25);s.stroke();
    }
    s.textAlign="center";s.textBaseline="middle";
    s.font="italic bold 91px Georgia, serif";s.strokeStyle="#fffdfe";s.lineWidth=8;
    s.strokeText("Super Gum",480,100);s.fillStyle="#bf5f79";s.fillText("Super Gum",480,100);
    for(const x of [158,802]){
      s.save();s.translate(x,103);s.rotate(.6);
      for(let i=0;i<5;i++){
        s.rotate(pi*.4);s.beginPath();s.moveTo(0,0);s.quadraticCurveTo(-30,-25,-6,-46);
        s.lineTo(0,-38);s.lineTo(6,-46);s.quadraticCurveTo(30,-25,0,0);
        s.fillStyle="#eba0b2";s.fill();s.lineWidth=2;s.stroke();
      }
      s.beginPath();s.arc(0,0,8,0,pi*2);s.fillStyle="#fff1ca";s.fill();s.restore();
    }
    facets(s,W,B,.21);
    s.fillStyle=gradient(s,0,0,0,B,[[0,"#83768891"],[.03,"#ffffffcf"],[.095,"#998c9936"],[.21,"#fff0"],[.74,"#fff2"],[.84,"#97848a44"],[.90,"#ffffffae"],[.97,"#95849159"],[1,"#fcfcff"]]);
    s.fillRect(0,0,W,B);
    const p=root.querySelector("#creases").getContext("2d");
    facets(p,W,H,.11);
    for(const y of [96,194,281,384,467]){
      p.fillStyle=gradient(p,0,y-32,0,y+18,[[0,"#fff0"],[.61,"#73504e49"],[.66,"#944e4d59"],[.69,"#fff0"],[1,"#fff0"]]);
      p.fillRect(0,y-32,W,50);
    }
  }
  texture();
  function bend(p,x,grab){
    const dx=x-grab;
    const underFinger=Math.exp(-dx*dx*14);
    const ripple=sin(26*x+p*10)+sin(64*x-8*p)*.42+sin(106*x+p*9)*.27;
    const waves=sin(p*pi);
    const local=clamp(p+waves*((underFinger-.48)*.2+.018*ripple+.023*sin(p*6*pi+x*4)));
    const top=H*local+waves*4*sin(22*x+p*6);
    const end=top+B*(1-local)+waves*(11*sin(p*8*pi+x*5)+3*ripple);
    return {top,end};
  }
  // Advance only in response to drag displacement. Neither a click nor a release
  // starts a tween. Regrabbing the sheet keeps the last crease in place.
  function render(p,grab){
    c.clearRect(0,0,W,H);
    root.style.transform="translateY("+(14*(1-p))+"%)";
    if(p===1){
      back.style.clipPath="none";lip.hidden=true;root.style.clipPath="none";return;
    }
    const edges=[];
    for(let i=0;i<=64;i++){
      const {top}=bend(p,i/64,grab);
      edges.push((i*100/64)+"% "+(clamp((top+(p>0?2:0))/H)*100)+"%");
    }
    back.style.clipPath="polygon(0 0,100% 0,"+edges.reverse().join(",")+")";
    const wave=sin(p*pi),cols=240,step=W/cols;
    let lowest=0;
    for(let i=0;i<cols;i++){
      const x=(i+.5)/cols, a=bend(p,x,grab);
      const r=sin(p*13*pi+x*8)+sin(x*55-p*25)*.63;
      const zig=(i<4||i>=cols-4)?2:0;
      const y=Math.max(0,a.top+sin(i*.39)*1.45+zig);
      const bottom=Math.min(H,a.end+(i%4<2?2:-2)+2*sin(i*.67));
      const h=Math.max(1,bottom-y);
      const left=i*step;
      lowest=Math.max(lowest,bottom);
      const shadow=wave*16+4;
      if(p>0){
        c.fillStyle=gradient(c,0,y-shadow,0,y,[[0,"#72405100"],[1,"#69394966"]]);
        c.fillRect(left,y-shadow,step,shadow+1);
      }
      c.drawImage(sheet,left,0,step,B,left,y,step+.42,h);
      // Moving highlights and valleys of the compressed foil.
      const crease=.24+.075*r;
      c.fillStyle=gradient(c,0,y,0,y+h,[
        [0,"#774f6255"],[crease-.08,"#fff2"],[crease,"#fff9"],[crease+.055,"#63507455"],
        [.48,"#fff1"],[.60,"#fff2"],[.74-.04*r,"#7c667d40"],[.80-.04*r,"#fffc"],[1,"#a76c8320"]
      ]);
      c.globalAlpha=.35+.65*wave;c.fillRect(left,y,step,h);c.globalAlpha=1;
    }
    const tip=.5+(grab-.5)*wave;
    lip.hidden=false;lip.style.left=tip*100+"%";lip.style.top=bend(p,tip,grab).end/H*100+"%";
    lip.style.opacity=Math.min(1,(1-p)*7);
    root.style.clipPath="inset(-2% -3% "+(100-100*lowest/H-17)+"% -3%)";
  }
  return render;
}
