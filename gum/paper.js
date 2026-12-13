"use strict";
// The foil is stored flat. Each column bends differently as it peels off the note.
function makePaper(root){
  const foil=root.querySelector("#foil"), c=foil.getContext("2d");
  const back=root.querySelector(".paper"),lip=root.querySelector(".lip");
  const W=foil.width,H=foil.height,B=H/3;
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
    // The second flap is the unprinted inside of the foil.
    second.drawImage(sheet,0,0);
    facets(second,W,B,.22);
    second.fillStyle=gradient(second,0,0,0,B,[[0,"#74637869"],[.06,"#fff9"],[.18,"#ebe0e64d"],[.52,"#fff2"],[.74,"#7c6b7836"],[.98,"#fff9"],[1,"#7953604d"]]);
    second.fillRect(0,0,W,B);
    second.save();
    second.translate(W/2,B/2);
    for(let j=-1;j<=1;j++){
      second.save();second.translate(j*108,0);second.scale(j===0?1:.55,j===0?1:.55);
      for(let i=0;i<5;i++){
        second.rotate(pi*.4);second.beginPath();second.moveTo(0,0);second.quadraticCurveTo(-30,-25,-6,-43);
        second.lineTo(0,-35);second.lineTo(6,-43);second.quadraticCurveTo(30,-25,0,0);
        second.fillStyle="#cd7f95ba";second.fill();second.lineWidth=2;second.strokeStyle="#fff9";second.stroke();
      }
      second.beginPath();second.arc(0,0,8,0,pi*2);second.fillStyle="#fff0c8";second.fill();second.restore();
    }
    second.restore();
    s.textAlign="center";s.textBaseline="middle";
    s.font="italic bold 87px Georgia, serif";s.strokeStyle="#fffdfe";s.lineWidth=8;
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
    for(const y of [B,B*2]){
      p.fillStyle=gradient(p,0,y-32,0,y+18,[[0,"#fff0"],[.575,"#9671593a"],[.63,"#875d4c7a"],[.66,"#ffffff"],[.76,"#bea4a327"],[1,"#fff0"]]);
      p.fillRect(0,y-32,W,50);
    }
  }
  const lining=document.createElement("canvas");
  lining.width=W;lining.height=sheet.height;
  const second=lining.getContext("2d");
  texture();

  // The middle third stays still. Pull the outer fold down and the inner fold up.
  // Distances are signed with respect to the center. Reflection gives the other edge.
  function bend(p,x,grab,sign){
    const dx=x-grab, tension=sin(p*pi);
    const lead=Math.exp(-dx*dx*13)-.46;
    const crease=sin(29*x+9*p)+.41*sin(68*x-6*p)+.27*sin(133*x+13*p);
    const u=clamp(p+tension*(.18*lead+.026*crease+.023*sin(5*pi*p+x*5)));
    const edge=H/2+sign*B*(.5+u);
    const fold=edge-sign*B*(1-u);
    return {edge,fold,crease};
  }
  function render(stage,p,grab){
    const down=stage==="down",sign=down?1:-1;
    const wave=sin(p*pi);
    root.dataset.fold=stage;c.clearRect(0,0,W,H);
    if(stage==="open"||(!down&&p===1)){
      back.style.clipPath="none";lip.hidden=true;root.style.clipPath="none";
      return;
    }
    // The inner flap protects the handwriting until the second drag.
    if(down)c.drawImage(lining,0,B,W,B);
    const boundary=[];
    for(let j=0;j<=64;j++){
      const {edge}=bend(p,j/64,grab,sign);
      boundary.push((j*100/64)+"% "+(edge/H*100)+"%");
    }
    back.style.clipPath=down?
      "polygon(0 33.333%,100% 33.333%,"+boundary.reverse().join(",")+")":
      "polygon("+boundary.join(",")+",100% 100%,0 100%)";
    const mat=down?sheet:lining;
    const cols=240,step=W/cols;
    let far=0;
    if(p<1)for(let j=0;j<cols;j++){
      const x=(j+.5)/cols,a=bend(p,x,grab,sign);
      const fringe=(j%4<2?1:-1)+wave*a.crease*2;
      const y=Math.min(a.edge,a.fold)-1+fringe;
      const h=Math.max(1,Math.abs(a.edge-a.fold)+2);
      const left=j*step;
      far=Math.max(far,sign*(a.edge-H/2));
      if(p>0){
        const shadow=wave*16+3;
        const from=down?y:y+h;
        c.fillStyle=gradient(c,0,from-sign*shadow,0,from,[[0,"#70495800"],[1,"#62394b6b"]]);
        c.fillRect(left,from,step,-sign*shadow);
      }
      c.drawImage(mat,left,0,step,mat.height,left,y,step+.48,h);
      const wobble=sin(p*13*pi+x*8)+sin(x*55-p*25)*.6,crease=.24+.08*wobble;
      c.fillStyle=gradient(c,0,y,0,y+h,[
        [0,"#774f6255"],[crease-.08,"#fff2"],[crease,"#fff9"],[crease+.055,"#63507455"],
        [.48,"#fff1"],[.60,"#fff2"],[.74-.04*wobble,"#7c667d40"],[.80-.04*wobble,"#fffc"],[1,"#a76c8320"]
      ]);
      c.globalAlpha=.29+.7*wave;c.fillRect(left,y,step,h);c.globalAlpha=1;
    }
    // Keep a large hit area around the thin flap, even at the screen edges.
    const crop=Math.max(0,50-100*far/H-18);
    root.style.clipPath=down?"inset(24% -2% "+(p===1?0:crop)+"% -2%)":"inset("+crop+"% -2% -2% -2%)";
    const tip=.5+(grab-.5)*wave;
    lip.hidden=p===1;lip.style.left=tip*100+"%";
    lip.style.top=bend(p,tip,grab,sign).edge/H*100+"%";
    lip.style.opacity=clamp((1-p)*7);
  }
  return render;
}
