"use strict";
// Sprite coordinates refer to the original handwriting sheets, in pixels.
const Letters=(()=>{
  const sheets=[
      "assets/moods.webp","assets/buttons.webp"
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

  // Fixed 1680 × 740 window from each 2700 × 4000 source, with the same
  // transparent margins on all nine sheets. Preserve the artist's line breaks.
  const catalog={
    tease:[
      ["속았징 메~롱","assets/tease-1.webp"],
      ["바보래요ㅋ","assets/tease-2.webp"],
      ["내가 다 먹었지롱","assets/tease-3.webp"]
    ],
    shy:[
      ["조아해","assets/shy-1.webp"],
      ["내일 집 같이 갈래?","assets/shy-2.webp"],
      ["너 옆자리 앉아도 돼?","assets/shy-3.webp"]
    ],
    smile:[
      ["나랑 친구해줘서 고마워","assets/smile-1.webp"],
      ["우리 평생 베프 하자","assets/smile-2.webp"],
      ["같이 매점 가자!","assets/smile-3.webp"]
    ]
  };
  const art=new Map(Object.values(catalog).flat());
  const messages=Object.fromEntries(Object.entries(catalog).map(([m,list])=>[m,list.map(([text])=>text)]));
  const images=new Map();
  async function load(src){
    if(!images.has(src)){
      const img=new Image();img.src=src;images.set(src,img);
    }
    const image=images.get(src);
    await image.decode();
    return image;
  }
  async function note(el,text){
    const label=el.firstElementChild;
    if(!art.has(text))return;
    let image;
    try{image=await load(art.get(text))}catch{return}
    if(label!==el.firstElementChild||el.textContent!==text)return;
    const c=board(1440,846),g=c.getContext("2d");
    g.imageSmoothingQuality="high";
    g.translate(c.width/2,c.height/2);
    // The provided handwriting already includes the tilt of the open paper.
    g.rotate(-3.1*Math.PI/180);
    g.scale(2/3,2/3);
    g.drawImage(image,-840,-370);
    mount(el,c);
  }

  // Reuse the supplied lettering in the two prank balloons. Positions refer
  // to the artist's source coordinates, before the common transparent crop.
  async function prankWords(){
    const [phrase,question]=await Promise.all([catalog.tease[0],catalog.shy[1]].map(item=>load(item[1])));
    function word(key,width,height,paint){
      const mask=board(width,height),g=mask.getContext("2d");
      g.imageSmoothingQuality="high";
      paint((src,x,y,w,h,left,top,dw=w,dh=h)=>g.drawImage(src,x-492,y-2158,w,h,left,top,dw,dh));
      const ink=outline(mask,2.6,"#fff");
      const art=outline(ink,6,"#23599a"),ctx=art.getContext("2d");
      ctx.drawImage(tint(ink,sunshine(ctx,16,height-16)),0,0);
      mount(document.querySelector("#quip [data-word="+key+"]"),art);
    }
    word("tongue",622,258,draw=>draw(phrase,1476,2449,605,236,9,10));
    word("fooled",708,246,draw=>{
      draw(phrase,637,2365,144,233,4,8);
      draw(phrase,850,2395,217,238,156,6);
      draw(phrase,1096,2426,185,148,385,25,194,175);
      draw(question,1948,2586,84,181,590,26,91,196);
    });
  }
  prankWords().catch(()=>{}); // Plain text remains if a sheet cannot be decoded.
  return {ready,messages,note};
})();
