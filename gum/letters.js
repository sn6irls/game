"use strict";
// Sprite coordinates refer to the original handwriting sheets, in pixels.
const Letters=(()=>{
  const sheets=[
      "assets/moods.webp","assets/buttons.webp","assets/tease-a.webp","assets/tease-b.webp",
      "assets/tease-c.webp","assets/shy-ab.webp","assets/shy-c.webp","assets/smile-a.webp",
      "assets/smile-b.webp","assets/smile-c.webp"
  ].map(src=>{
    const img=new Image();img.src=src;
    return img;
  });
  const labels={
    make:[16,27,314,94], send:[368,20,570,100],
    copy:[12,201,280,115], share:[326,201,280,105],
    complete:[642,202,190,106], again:[12,385,308,106]
  };
  const faces={tease:[24,11,354,120],shy:[854,11,344,120],
    smile:[435,11,352,120],bug:[1253,11,450,120]};
  const board=(w,h)=>{
    const c=document.createElement("canvas");
    c.width=w;c.height=h;c.setAttribute("aria-hidden","true");
    return c;
  };
  function tint(mask,color){
    const c=board(mask.width,mask.height),g=c.getContext("2d");
    g.drawImage(mask,0,0);
    g.save();g.globalCompositeOperation="source-in";g.fillStyle=color;g.fillRect(0,0,c.width,c.height);g.restore();
    return c;
  }
  // Build the sticker once. Round strokes follow the handwritten silhouette.
  function outline(mask,r,color){
    const c=board(mask.width,mask.height),g=c.getContext("2d");
    const count=Math.ceil(Math.PI*r);
    g.drawImage(mask,0,0);
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count;
      g.drawImage(mask,r*Math.cos(a),r*Math.sin(a));
    }
    return tint(c,color);
  }
  function sunshine(ctx,top,bottom){
    const ink=ctx.createLinearGradient(0,top,0,bottom);
    for(const [stop,color] of [[0,"#fff9a6"],[.24,"#ffd62f"],[.44,"#ffef87"],
      [.57,"#bbf0ff"],[.75,"#58bfff"],[1,"#3681ed"]])ink.addColorStop(stop,color);
    return ink;
  }
  const cache=new Map();
  function sign(key){
    if(cache.has(key))return cache.get(key);
    const [x,y,w,h]=labels[key],mask=board(w+64,h+74),g=mask.getContext("2d");
    g.drawImage(sheets[1],x,y,w,h,27,24,w,h);
    const result=board(mask.width,mask.height),ctx=result.getContext("2d");
    const rim=outline(mask,6.5,"#23599a"),border=outline(rim,9,"#fffde6");
    const shadow=tint(border,"#3176ba"),depth=tint(border,"#69bde8");
    ctx.drawImage(shadow,6,15);
    for(let i=12;i>0;i-=2)ctx.drawImage(depth,i*.45,i);
    ctx.drawImage(border,0,0);ctx.drawImage(rim,0,1);
    ctx.drawImage(tint(mask,"#214881"),0,3);
    ctx.drawImage(tint(mask,"#fffde0"),0,-2);
    ctx.drawImage(tint(mask,sunshine(ctx,27,h+17)),0,0);
    cache.set(key,result);return result;
  }
  function mount(el,canvas){
    if(!el||!canvas)return;
    el.querySelector("canvas")?.remove();
    el.append(canvas);el.classList.add("lettered");
  }
  function stamp(el,key){
    const source=sign(key),c=board(source.width,source.height);
    c.getContext("2d").drawImage(source,0,0);mount(el,c);
  }
  function greeting(){
    const c=board(316,226),g=c.getContext("2d");
    g.drawImage(sheets[1],355,382,170,96,73,3,170,96);
    g.drawImage(sheets[1],554,381,294,125,11,99,294,125);
    const speech=outline(c,3.2,"#23599a"),ctx=speech.getContext("2d");
    for(const [top,bottom] of [[0,99],[99,226]]){
      const fill=tint(c,sunshine(ctx,top+7,bottom-10));
      ctx.drawImage(fill,0,top,c.width,bottom-top,0,top,c.width,bottom-top);
    }
    return speech;
  }
  function choice(key){
    const [x,y,w,h]=faces[key],c=board(w,h),g=c.getContext("2d");
    g.drawImage(sheets[0],x,y,w,h,0,0,w,h);
    return outline(c,1.7,"#244f79");
  }
  const ready=sheets[1].decode().then(()=>{
    mount(document.querySelector("#hello .hand"),greeting());
    for(const el of document.querySelectorAll("[data-sign]"))stamp(el,el.dataset.sign);
  }).catch(()=>{}); // Text remains usable if an asset cannot be decoded.
  sheets[0].decode().then(()=>{
    for(const el of document.querySelectorAll("[data-choice]"))mount(el,choice(el.dataset.choice));
  }).catch(()=>{});

  // Each line is centered by its ink bounds, not the PNG's transparent padding.
  // A piece is [sheet, x, y, width, height, horizontal offset, vertical offset].
  const byMood={
    tease:{
      "속았지 메롱!":[[.82,282,[2,55,63,340,185,0],[2,397,63,135,130,342],
      [2,664,63,143,185,552],[2,1032,63,96,185,716],[7,1178,73,39,148,845,20]]],
      "바보래요~":[[.98,282,[3,64,78,658,142,0],[2,836,124,135,77,690,32]]],
      "내가 다 먹었지롱":[[.78,203,[4,34,102,628,148,0]],[.78,361,[4,787,87,684,187,0]]],
    },shy:{
      "조아해":[[1.17,282,[5,17,58,423,127,0]]],
      "내일 집 같이 갈래?":[[.89,202,[5,523,48,495,153,0]],[.89,364,[5,1114,40,749,173,0]]],
      "너 옆자리 앉아도 돼?":[[.89,202,[6,36,57,662,164,0]],[.89,362,[6,813,64,777,145,0]]],
    },smile:{
      "같이 매점 가자!":[[.88,202,[7,76,72,686,170,0]],[.9,365,[7,839,72,378,155,0]]],
      "우리 평생 베프 하자":[[.92,201,[8,21,59,668,148,0]],[.92,365,[8,800,47,682,136,0]]],
      "나랑 친구해줘서 고마워":[[.83,132,[9,27,52,311,151,0]],[.83,281,[9,427,52,802,153,0]],[.83,432,[9,1360,62,443,141,0]]]
    }
  };
  const notes=Object.assign({},...Object.values(byMood));
  const messages=Object.fromEntries(Object.entries(byMood).map(([m,items])=>[m,Object.keys(items)]));

  async function note(el,text){
    if(!Object.hasOwn(notes,text))return;
    const rows=notes[text],label=el.firstElementChild;
    const glyphs=rows.flatMap(row=>row.slice(2));
    try{
      await Promise.all([...new Set(glyphs.map(g=>g[0]))].map(id=>sheets[id].decode()));
    }catch{return}
    if(label!==el.firstElementChild||el.textContent!==text)return;
    const c=board(960,564),g=c.getContext("2d");
    g.imageSmoothingQuality="high";
    for(const [size,cy,...pieces] of rows){
      const width=Math.max(...pieces.map(p=>p[5]+p[3]));
      const height=Math.max(...pieces.map(p=>(p[6]||0)+p[4]));
      for(const [id,x,y,w,h,dx,dy=0] of pieces){
        g.drawImage(sheets[id],x,y,w,h,480+(dx-width/2)*size,cy+(dy-height/2)*size,w*size,h*size);
      }
    }
    mount(el,c);
  }
  return {ready,messages,note};
})();
