"use strict";
// The two 960 x 188 foil flaps and the 960 x 564 paper are independently editable PNGs.
// Only the changing bends and reflections need to be rendered on each drag.
function gumSurfaces(root,W,H,onload){
  const B=H/3;
  function layer(){
    const canvas=document.createElement("canvas");canvas.width=W;canvas.height=B;
    return canvas;
  }
  function ramp(c,x,y,x2,y2,stops){
    const gradient=c.createLinearGradient(x,y,x2,y2);
    for(const [k,color] of stops)gradient.addColorStop(k,color);
    return gradient;
  }
  const outer=layer(),inner=layer();
  const paper=root.querySelector("#creases");
  const tab=document.querySelector("#tab canvas"),stationery=document.querySelector("#stationery");
  // Paint each placeholder immediately, then refresh only the layer that loaded.
  function surface(id,canvas,colors,update){
    const image=document.getElementById(id);
    const {width:w,height:h}=canvas,c=canvas.getContext("2d");
    function paint(){
      c.clearRect(0,0,w,h);
      if(image.naturalWidth){
        c.drawImage(image,0,0,w,h);
      }else{
        c.fillStyle=ramp(c,0,0,w,h,colors.map((v,i)=>[i/(colors.length-1),v]));
        c.fillRect(0,0,w,h);
      }
      if(update)update();
    }
    if(!image.complete)image.addEventListener("load",()=>{paint();onload()},{once:true});
    paint();
  }
  const silver=["#898d97","#fff","#aab0be","#edeef1","#fff","#8a8e95"];
  surface("foilDown",outer,silver);
  surface("foilUp",inner,silver,()=>{
    const t=tab.getContext("2d");
    t.clearRect(0,0,tab.width,tab.height);
    t.save();t.translate(0,tab.height);t.rotate(-Math.PI/2);
    t.drawImage(inner,0,0,tab.height,tab.width);
    t.fillStyle=ramp(t,0,0,20,0,[[0,"#3e404c"],[.13,"#f5f5f9"],[.27,"#83848d"],[.6,"#ffffff94"],[1,"#ccccd000"]]);
    t.fillRect(0,0,20,tab.width);t.restore();
  });
  surface("paperSheet",paper,["#eeeff0","#fffefa","#edecef"],()=>{
    const pad=stationery.getContext("2d");
    pad.clearRect(0,0,W,H);pad.drawImage(paper,0,0);
  });

  // A small repeating tile gives the random handwritten lines a graphite grain.
  const grain=document.createElement("canvas");grain.width=grain.height=64;
  const c=grain.getContext("2d"),tile=c.createImageData(64,64);
  let seed=17952;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<tile.data.length;i+=4){
    const x=20+random()**2*104;
    tile.data[i]=x;tile.data[i+1]=x-1;tile.data[i+2]=x+4;
    tile.data[i+3]=random()<.064?63:240;
  }
  c.putImageData(tile,0,0);
  root.querySelector("#message").style.setProperty("--pencil-grain",'url("'+grain.toDataURL()+'") 0 0 / 48px 48px repeat');
  return {outer,inner,ramp};
}
