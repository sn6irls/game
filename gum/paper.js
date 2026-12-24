"use strict";
// A sheet in thirds. The short edge under the finger moves one panel height,
// while the free cut edge travels twice that distance over the note.
function makePaper(root){
  const foil=root.querySelector("#foil"),c=foil.getContext("2d");
  const back=root.querySelector(".paper"),lip=root.querySelector(".lip");
  const W=foil.width,H=foil.height,B=H/3;
  let latest,closedInner;
  const {outer,inner,ramp}=gumSurfaces(root,W,H,()=>{
    closedInner=null;
    if(latest)render(...latest);
  });
  const clamp=x=>Math.max(0,Math.min(1,x));
  const sin=Math.sin,pi=Math.PI;
  function bend(p,x,grab,sign){
    const dx=x-grab,tension=sin(p*pi);
    const lead=Math.exp(-dx*dx*13)-.46;
    const crease=sin(29*x+9*p)+.41*sin(68*x-6*p)+.27*sin(133*x+13*p);
    const u=clamp(p+tension*(.18*lead+.026*crease+.023*sin(5*pi*p+x*5)));
    const tuck=(1-u)*(4+2.4*sin(13*x+sign)+1.6*sin(32*x-2*sign)+.55*sin(89*x));
    const edge=H/2+sign*(B*(.5+u)-tuck);
    return {edge,fold:edge-sign*B*(1-u),crease};
  }
  // Crop the foil at its rolling hinge. The surface texture stays at its original scale.
  function flap(down,p,grab){
    const surface=down?outer:inner,sign=down?1:-1,wave=sin(p*pi);
    const count=320,step=W/count;
    let far=0;
    for(let j=0;j<count;j++){
      const x=(j+.5)/count,a=bend(p,x,grab,sign),left=j*step;
      const h=Math.max(0,Math.abs(a.edge-a.fold));
      far=Math.max(far,sign*(a.edge-H/2));
      if(h<.1)continue;
      const tooth=(1-Math.abs((j%8+.5)/4-1))*13;
      const cut=Math.min(h,1+tooth+(down?6:0));
      const free=a.fold+sign*cut;
      const width=step+.24,span=h-cut;
      const shadow=4+wave*18;
      c.fillStyle=ramp(c,0,free-sign*shadow,0,free,[[0,"#28243500"],[1,"#2824357a"]]);
      c.fillRect(left,free,width,-sign*shadow);
      if(span<=0)continue;
      const top=down?free:a.edge;
      c.drawImage(surface,left,down?cut:B-h,step,span,left,top,width,span);
      const light=sin(x*12-p*13)+wave*(.6*sin(x*57-p*20)+.3*a.crease);
      const v=.27+.085*light;
      c.fillStyle=ramp(c,0,free,0,a.edge,[
        [0,"#ffffffcc"],[.035,"#363d4d6b"],[v-.08,"#65768c33"],[v,"#fff"],
        [v+.06,"#43415c66"],[.58,"#fff2"],[.80-.05*light,"#343c5466"],
        [.93,"#ffffffed"],[1,"#34374799"]]);
      c.globalAlpha=.13+.85*wave;c.fillRect(left,top,width,span);c.globalAlpha=1;
      c.fillStyle="#ffffffc9";c.fillRect(left,free,width,sign*1.8);
      if(p>0){
        const t=Math.max(0,1-Math.abs(x-(.07+.9*p+.026*a.crease))/.118);
        c.fillStyle="rgba(255,255,255,"+(t*t*wave*.78)+")";c.fillRect(left,top,width,span);
      }
    }
    return far;
  }
  // Neither the grip nor the moving bottom flap changes the folded top edge.
  const top=Array.from({length:65},(_,j)=>{
    const {edge}=bend(0,j/64,.5,-1);
    return (j*100/64)+"% "+(edge/H*100)+"%";
  });
  function render(stage,p,grab){
    latest=[stage,p,grab];
    const down=stage==="down",sign=down?1:-1;
    root.dataset.fold=stage;
    if(stage==="up")root.style.setProperty("--reveal",clamp(p*4.5));
    root.classList.toggle("reflecting",p===0&&stage!=="open");
    c.clearRect(0,0,W,H);
    if(stage==="open"||(!down&&p===1)){
      back.style.clipPath="none";lip.hidden=true;root.style.clipPath="none";
      return;
    }
    if(down){
      if(!closedInner){
        flap(false,0,.5);
        closedInner=document.createElement("canvas");
        closedInner.width=W;closedInner.height=H;
        closedInner.getContext("2d").drawImage(foil,0,0);
      }else c.drawImage(closedInner,0,0);
    }
    const boundary=[];
    for(let j=0;j<=64;j++){
      const {edge}=bend(p,j/64,grab,sign);
      boundary.push((j*100/64)+"% "+(edge/H*100)+"%");
    }
    back.style.clipPath=down?
      "polygon("+top.concat(boundary.reverse()).join(",")+")":
      "polygon("+boundary.join(",")+",100% 100%,0 100%)";
    const far=flap(down,p,grab);
    const crop=Math.max(0,50-100*far/H-18);
    root.style.clipPath=down?"inset(23% -2% "+(p===1?0:crop)+"% -2%)":"inset("+crop+"% -2% -2% -2%)";
    const tip=.5+(grab-.5)*sin(p*pi);
    lip.hidden=p===1;lip.style.left=tip*100+"%";
    lip.style.top=bend(p,tip,grab,sign).edge/H*100+"%";
    lip.style.opacity=clamp((1-p)*7);
  }
  return render;
}
