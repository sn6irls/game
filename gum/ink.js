"use strict";
// Use the same 512 by 288 drawing space on sender and receiver screens.
const Ink = (()=>{
  const oldPens=["#573842","#d5516f","#426da0","#36856f"];
  const clamp=(x,max)=>Math.max(0,Math.min(max,Math.round(x)));
  const distance=([x,y],[a,b],[c,d])=>{
    const dx=c-a,dy=d-b;
    const t=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
    return (x-a-t*dx)**2+(y-b-t*dy)**2;
  };
  function simplify(points,eps){
    if(points.length<3)return points;
    const end=points.length-1,keep=new Uint8Array(end+1),pairs=[0,end];
    keep[0]=keep[end]=1;
    while(pairs.length){
      const b=pairs.pop(),a=pairs.pop();
      let max=eps**2,index=-1;
      for(let i=a+1;i<b;i++){
        const d=distance(points[i],points[a],points[b]);
        if(d>max){max=d;index=i}
      }
      if(index>=0){keep[index]=1;pairs.push(a,index,index,b)}
    }
    return points.filter((_,i)=>keep[i]);
  }
  // Fixed paper grain keeps the same gaps in the lead on every repaint.
  let grain;
  function graphite(c){
    if(grain)return grain;
    const tile=document.createElement("canvas"),size=192;
    tile.width=tile.height=size;
    const ctx=tile.getContext("2d"),image=ctx.createImageData(size,size);
    let seed=43921;
    function noise(){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296;
    }
    const flecks=Float32Array.from({length:size*size/4},noise);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const ix=(y*size+x)*4;
      const tooth=flecks[(y>>1)*(size/2)+(x>>1)];
      const n=noise()*.58+tooth*.42;
      image.data[ix]=17;image.data[ix+1]=20;image.data[ix+2]=27;
      image.data[ix+3]=n<.115?48:Math.min(255,138+180*n);
    }
    ctx.putImageData(image,0,0);
    grain=c.createPattern(tile,"repeat");
    return grain;
  }
  function stroke(c,line){
    const p=line.points,path=new Path2D();
    const [x,y]=p[0];
    path.moveTo(x,y);
    for(let i=1;i<p.length-1;i++){
      const [a,b]=p[i],[u,v]=p[i+1];
      path.quadraticCurveTo(a,b,(a+u)/2,(b+v)/2);
    }
    if(p.length===1)path.lineTo(x+.01,y);
    else path.lineTo(...p[p.length-1]);
    c.save();
    c.lineJoin=c.lineCap="round";
    if(line.pen){
      // Preserve the four original ink colors for previously sent g2 links.
      c.strokeStyle=line.pen;c.lineWidth=5.1;c.stroke(path);
    }else{
      c.strokeStyle=graphite(c);
      // A broad, dry edge, a darker core, and fine broken tracks from the point.
      c.lineWidth=5.15;c.globalAlpha=.19;c.stroke(path);
      c.lineWidth=3.55+.22*Math.sin(x+.83*y);c.globalAlpha=.97;c.stroke(path);
      c.lineWidth=.54;c.globalAlpha=.38;
      c.setLineDash([5.2,1.3,1.3,2.1,7.6,.9,3,1.8]);
      c.lineDashOffset=(x+3*y)%19;
      c.translate(-1.6,-1.17);c.stroke(path);
      c.translate(2.9,2.51);c.lineDashOffset+=7;c.stroke(path);
    }
    c.restore();
  }
  function paint(canvas,lines){
    const c=canvas.getContext("2d");
    c.setTransform(canvas.width/512,0,0,canvas.height/288,0,0);
    c.clearRect(0,0,512,288);
    for(const line of lines)stroke(c,line);
  }
  // Short steps take one byte. Longer segments use absolute coordinates.
  // Only visible strokes are transmitted. No undo history, images or scripts.
  function pack(lines,moodIndex){
    let bytes;
    for(const eps of [.68,1.15,1.8,2.5]){
      bytes=[moodIndex];
      for(const line of lines){
        const simplified=simplify(line.points,eps);
        let px,py;
        for(const [x,y] of simplified){
          const dx=x-px,dy=y-py;
          if(Math.abs(dx)<=7&&Math.abs(dy)<=7)bytes.push((dy+7)*15+dx+7);
          else{
            const op=px===undefined?232:225;
            bytes.push(op+(x>>8)*2+(y>>8),x&255,y&255);
          }
          px=x;py=y;
        }
      }
      if(bytes.length<=1360)break;
    }
    if(bytes.length>6000)throw new Error("그림이 너무 길어요.");
    return Uint8Array.from(bytes);
  }
  function unpack(bytes,colored=false){
    if(!bytes.length||bytes.length>6000||bytes[0]>3)throw Error();
    if(bytes[0]===3){if(bytes.length!==1)throw Error();return []}
    const lines=[];
    let current,x,y;
    for(let i=1;i<bytes.length;){
      const op=bytes[i++];
      if(op<225){
        if(!current)throw Error();
        x+=op%15-7;y+=Math.floor(op/15)-7;
      }else{
        const start=op>=232,code=op-(start?232:225);
        if((start?code>15:code>3)||i+1>=bytes.length)throw Error();
        if(start){
          if(!colored&&code>3)throw Error();
          current={points:[]};
          if(colored)current.pen=oldPens[code>>2];
          lines.push(current);
        }
        if(!current)throw Error();
        x=((code&2)<<7)+bytes[i++];y=((code&1)<<8)+bytes[i++];
      }
      if(x<0||x>511||y<0||y>287)throw Error();
      current.points.push([x,y]);
    }
    if(!lines.length)throw Error();
    return lines;
  }
  // Split only the part under the rubber. Keep points in link coordinates,
  // including cuts through a long straight line with no sample near the hit.
  const radius=16;
  function cut(line,center){
    const pts=line.points,rr=radius*radius;
    if(!pts.some((p,i)=>distance(center,pts[i-1]||p,p)<rr))return [line];
    const parts=[];
    let run=[];
    function add(p){
      const last=run[run.length-1];
      if(!last||last[0]!==p[0]||last[1]!==p[1])run.push(p);
    }
    function flush(){
      if(run.length)parts.push({points:run});
      run=[];
    }
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i];
      if(distance(center,a,b)>=rr){add(a);add(b);continue}
      const dx=b[0]-a[0],dy=b[1]-a[1],len2=dx*dx+dy*dy;
      if(!len2)continue;
      const x=center[0]-a[0],y=center[1]-a[1];
      const mid=(x*dx+y*dy)/len2;
      const half=Math.sqrt(Math.max(0,(rr-(x-mid*dx)**2-(y-mid*dy)**2)/len2));
      const edge=t=>[Math.round(a[0]+dx*t),Math.round(a[1]+dy*t)];
      if(mid>half){add(a);add(edge(mid-half))}
      flush();
      if(mid+half<1){add(edge(mid+half));add(b)}
    }
    flush();
    return parts;
  }
  function editor(canvas,changed){
    const pencil=document.querySelector("#pencil"),undo=document.querySelector("#undo"),erase=document.querySelector("#erase");
    let lines=[],erasing=false,active=null,redraw=0;
    const history=[];
    const tip=document.getElementById("eraserTip");
    function hideTip(){tip.hidden=true}
    function moveTip(e){
      if(!erasing||canvas.hidden||!e.isPrimary||(active&&active.id!==e.pointerId))return;
      const r=active?.rect||canvas.getBoundingClientRect();
      const u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height;
      if(u<0||v<0||u>1||v>1)return hideTip();
      tip.style.left=canvas.offsetLeft+u*canvas.offsetWidth+"px";
      tip.style.top=canvas.offsetTop+v*canvas.offsetHeight+"px";
      tip.style.width=2*radius*canvas.offsetWidth/512+"px";
      tip.style.height=2*radius*canvas.offsetHeight/288+"px";
      tip.hidden=false;
    }
    canvas.onpointerenter=moveTip;
    canvas.onpointerleave=hideTip;
    window.addEventListener("blur",hideTip);
    canvas.closest("dialog").addEventListener("close",hideTip);
    // Keep previous marks on a separate layer while a new stroke is in progress.
    const previous=document.createElement("canvas");
    previous.width=canvas.width;previous.height=canvas.height;
    const ctx=canvas.getContext("2d");
    function choose(tool){
      if(active)return;
      hideTip();
      erasing=tool===erase;
      canvas.classList.toggle("erasing",erasing);
      erase.setAttribute("aria-pressed",erasing);
      pencil.setAttribute("aria-pressed",!erasing);
    }
    function render(){
      redraw=0;
      if(!active?.line){paint(canvas,lines);return}
      ctx.setTransform(canvas.width/512,0,0,canvas.height/288,0,0);
      ctx.clearRect(0,0,512,288);
      ctx.drawImage(previous,0,0,512,288);
      stroke(ctx,active.line);
    }
    function refresh(){
      cancelAnimationFrame(redraw);render();undo.disabled=!history.length;
      changed();
    }
    function schedule(){
      if(!redraw)redraw=requestAnimationFrame(render);
    }
    function point(ev){
      const rect=active.rect;
      const xy=[clamp((ev.clientX-rect.left)*512/rect.width,511),clamp((ev.clientY-rect.top)*288/rect.height,287)];
      if(active.line){
        const p=active.line.points,last=p[p.length-1];
        if(last&&Math.hypot(last[0]-xy[0],last[1]-xy[1])<1.2)return;
        if(p.length>=2400)active.line.points=simplify(p,.7);
        active.line.points.push(xy);
      }else{
        const from=active.last||xy;
        // Interpolate even a fast swipe between two distant pointer events.
        const dx=xy[0]-from[0],dy=xy[1]-from[1];
        if(active.last&&!dx&&!dy)return;
        const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(radius*.5)));
        for(let i=1;i<=steps&&lines.length;i++){
          const center=[from[0]+dx*i/steps,from[1]+dy*i/steps];
          lines=lines.flatMap(line=>cut(line,center));
        }
        active.last=xy;
      }
      schedule();
    }
    canvas.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary||active||canvas.hidden)return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      active={id:e.pointerId,rect:canvas.getBoundingClientRect(),before:lines.slice()};
      if(!erasing){
        const layer=previous.getContext("2d");
        layer.clearRect(0,0,previous.width,previous.height);
        layer.drawImage(canvas,0,0);
        active.line={points:[]};lines.push(active.line);
      }
      moveTip(e);point(e);
    };
    canvas.onpointermove=e=>{
      moveTip(e);
      if(!active||active.id!==e.pointerId)return;
      const events=e.getCoalescedEvents?.();
      if(events?.length)events.forEach(point);else point(e);
    };
    function finish(e){
      if(!active||active.id!==e.pointerId)return;
      if(e.type==="pointerup")point(e);
      if(e.pointerType!=="mouse"||e.type!=="pointerup")hideTip();
      else moveTip(e);
      if(active.line||active.before.length!==lines.length||active.before.some((line,i)=>line!==lines[i])){
        history.push(active.before);
        if(history.length>100)history.shift();
      }
      active=null;refresh();
    }
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=finish;
    canvas.oncontextmenu=e=>e.preventDefault();
    pencil.onclick=()=>choose(pencil);
    erase.onclick=()=>choose(erase);
    undo.onclick=()=>{if(!active&&history.length){lines=history.pop();refresh()}};
    choose(pencil);
    return {hasInk:()=>lines.length>0,bytes:index=>pack(index===3?[]:lines,index)};
  }
  return {paint,editor,pack,unpack};
})();
