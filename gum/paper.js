"use strict";
// A three-panel wrapper. As a panel unrolls, the fold travels one panel height
// and the free edge twice as far. The cut edges belong only to the flat paper.
function makePaper(root){
  const foil=root.querySelector("#foil"),c=foil.getContext("2d");
  const back=root.querySelector(".paper"),lip=root.querySelector(".lip");
  const W=foil.width,H=foil.height,B=H/3;
  let latest;
  const {outer,inner,ramp}=gumSurfaces(root,W,H,()=>{if(latest)render(...latest)});
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const curl=document.createElement("canvas");
  curl.width=W;curl.height=B;
  const g=curl.getContext("2d");

  // Pre-light a single continuous foil surface. Keep the narrow rolled highlight
  // at the hinge and a softer contact shadow under the free edge.
  function lightPanel(down,p,bend){
    const h=Math.max(1,Math.round(B*(1-p)));
    g.clearRect(0,0,W,B);
    g.drawImage(down?outer:inner,0,down?B-h:0,W,h,0,0,W,h);
    g.save();
    g.globalCompositeOperation="source-atop";
    const a=down?h:0,b=down?0:h;
    const radius=Math.min(h*.62,5+34*bend);
    g.fillStyle=ramp(g,0,a,0,a+Math.sign(b-a)*radius,[
      [0,"#37405191"],[.14,"#fefeffc4"],[.4,"#ffffff8c"],[.81,"#8192a12a"],[1,"#58657b00"]]);
    g.fillRect(0,0,W,h);
    const x=W*(.14+.72*p);
    g.fillStyle=ramp(g,x-192,0,x+192,h,[
      [0,"#fff0"],[.23,"#51556647"],[.55,"#ffffffde"],[.83,"#ffffff25"],[1,"#fff0"]]);
    g.globalAlpha=.7*bend;
    g.fillRect(0,0,W,h);
    g.restore();
    return h;
  }
  function render(stage,p,grab){
    latest=[stage,p,grab];
    const down=stage==="down",sign=down?1:-1;
    root.dataset.fold=stage;
    if(!down)root.style.setProperty("--reveal",smooth(p*3.2));
    if(p>0||!down)root.classList.remove("reflecting");
    c.clearRect(0,0,W,H);
    if(stage==="open"||(!down&&p>=1)){
      back.style.clipPath="none";lip.hidden=true;root.style.clipPath="none";
      return;
    }
    // A broad bend near the finger leads the sides. Both hinges sit exactly
    // on the original crease at rest, including after pausing and re-grabbing.
    const bend=Math.sin(p*Math.PI);
    const base=down?2*B:B;
    function shape(x){
      const dx=x-grab;
      const lead=.086*(Math.exp(-dx*dx*6)-.62)+.043*(grab-.5)*(x-.5);
      const u=clamp(p+bend*lead);
      const edge=base+sign*B*u;
      return {edge,free:edge-sign*B*(1-u)};
    }
    const boundary=[];
    for(let i=0;i<=48;i++)boundary.push(i*100/48+"% "+shape(i/48).edge*100/H+"%");
    back.style.clipPath=down?
      "polygon(0 33.334%,100% 33.334%,"+boundary.reverse().join(",")+")":
      "polygon("+boundary.join(",")+",100% 100%,0 100%)";
    // Let the lower flap uncover the still folded upper one.
    if(down)c.drawImage(inner,0,B);
    if(p<1){
      const h=lightPanel(down,p,bend),stride=4;
      const shadow=4+22*bend;
      const shade=ramp(c,0,-shadow,0,0,[[0,"#29223100"],[.65,"#302e411a"],[1,"#302d456f"]]);
      const opacity=smooth((1-p)/.11);
      c.globalAlpha=opacity;
      for(let x=0;x<W;x+=stride){
        const a=shape(x/W),b=shape((x+stride)/W);
        const dy=(b.free-a.free)/stride;
        const span=Math.abs(a.edge-a.free);
        c.setTransform(1,dy,0,sign,x,a.free);
        c.fillStyle=shade;c.fillRect(0,-shadow,stride,shadow);
        // Composite a single smooth edge. No additional sawteeth or repeating
        // bevels are stamped on the fold while the two sides overlap.
        const y=down?a.free:a.edge;
        c.setTransform(1,down?dy:dy*.5,0,1,x,y);
        c.drawImage(curl,x,0,stride,h,0,0,stride,span);
      }
      c.resetTransform();
      c.globalAlpha=1;
    }
    const center=shape(.5).edge/H*100;
    root.style.clipPath=down?"inset(23% -2% "+Math.max(-12,100-center-16)+"% -2%)":
      "inset("+Math.max(-12,center-16)+"% -2% -12% -2%)";
    lip.hidden=p===1;
    lip.style.top=center+"%";
    lip.style.opacity=clamp((1-p)*7);
  }
  return render;
}
