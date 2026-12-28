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
  const stationery=document.querySelector("#stationery");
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
  const stick=document.getElementById("stickArt");
  // Reuse the front face of the photographed silver stick on both flaps.
  // Unskew the long axis, preserving the seams and soft folds at either end.
  function foilSurface(canvas,reverse){
    if(!stick.naturalWidth)return;
    const ctx=canvas.getContext("2d");
    ctx.save();
    if(reverse){ctx.translate(W,B);ctx.rotate(Math.PI)}
    ctx.beginPath();ctx.rect(5,3,W-10,B-6);ctx.clip();
    ctx.transform(0,B/142,W/410,.25*B/142,-24*W/410,-136*B/142);
    ctx.globalAlpha=.45;
    ctx.drawImage(stick,0,0);
    ctx.restore();
  }
  function loadFoil(){
    surface("foilDown",outer,silver,()=>foilSurface(outer,false));
    surface("foilUp",inner,silver,()=>foilSurface(inner,true));
  }
  loadFoil();
  if(!stick.complete)stick.addEventListener("load",()=>{loadFoil();onload()},{once:true});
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
