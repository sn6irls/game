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
  function strokePath(line){
    const p=line.points,path=new Path2D();
    const [x,y]=p[0];
    path.moveTo(x,y);
    for(let i=1;i<p.length-1;i++){
      const [a,b]=p[i],[u,v]=p[i+1];
      path.quadraticCurveTo(a,b,(a+u)/2,(b+v)/2);
    }
    if(p.length===1)path.lineTo(x+.01,y);
    else path.lineTo(...p[p.length-1]);
    return path;
  }
  function stroke(c,line){
    const path=strokePath(line),[x,y]=line.points[0];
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
  // URL-safe six-bit digits. A plain g3 byte stream starts with A, so
  // compact drawings use the other three two-bit prefixes for their mood.
  const digits="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const bits=(value,width)=>value.toString(2).padStart(width,"0");
  const gamma=n=>"0".repeat(31-Math.clz32(n))+n.toString(2);
  function predict(points,i,axis,linear){
    const last=points[i-1][axis];
    return linear&&i>1?2*last-points[i-2][axis]:last;
  }
  // Pick the shortest representation of each axis separately. A stroke can
  // use absolute positions, successive steps or changes in those steps.
  function channel(points,axis){
    const rest=points.slice(1);
    if(rest.every(p=>p[axis]===points[0][axis]))return "1111";
    let best="0111"+rest.map(p=>bits(p[axis],9)).join("");
    for(const linear of [false,true]){
      const values=rest.map((p,i)=>{
        const delta=p[axis]-predict(points,i+1,axis,linear);
        return delta<0?-2*delta-1:2*delta;
      });
      // Order-k Exp-Golomb codes: a variable quotient and k low bits.
      for(let k=0;k<=6;k++){
        let size=4;
        for(const v of values){
          size+=k+1+2*(31-Math.clz32((v>>k)+1));
          if(size>=best.length)break;
        }
        if(size>=best.length)continue;
        best=bits((linear?8:0)+k,4);
        for(const v of values)best+=gamma((v>>k)+1)+(k?bits(v&((1<<k)-1),k):"");
      }
    }
    return best;
  }
  function compact(bytes){
    if(bytes[0]===3)return "b";
    const lines=unpack(bytes);
    let data=bits(bytes[0]+1,2)+gamma(lines.length);
    for(const {points} of lines){
      data+=gamma(points.length)+bits(points[0][0],9)+bits(points[0][1],9);
      if(points.length===2)data+=bits(points[1][0],9)+bits(points[1][1],9);
      if(points.length>2)data+=channel(points,0)+channel(points,1);
    }
    let text="";
    for(let i=0;i<data.length;i+=6)text+=digits[parseInt(data.slice(i,i+6).padEnd(6,"0"),2)];
    return text;
  }
  function expand(text){
    if(text==="b")return {id:3,strokes:[]};
    if(!/^[\w-]{4,8000}$/.test(text))throw Error();
    const data=Array.from(text,ch=>bits(digits.indexOf(ch),6)).join("");
    let pos=0;
    function take(n){
      if(pos+n>data.length)throw Error();
      const value=parseInt(data.slice(pos,pos+n),2);
      pos+=n;
      return value;
    }
    function number(){
      let zeros=0;
      while(!take(1))if(++zeros>12)throw Error();
      return (1<<zeros)+(zeros?take(zeros):0);
    }
    const id=take(2)-1,count=number(),strokes=[];
    if(id<0||count>1999)throw Error();
    let remaining=5999;
    for(let line=0;line<count;line++){
      const n=number();
      remaining-=n+2;
      if(remaining<0)throw Error();
      const points=Array.from({length:n},()=>[0,0]);
      points[0]=[take(9),take(9)];
      for(let axis=0;axis<2&&n>1;axis++){
        const mode=n===2?7:take(4),k=mode&7;
        for(let i=1;i<n;i++){
          if(mode===7)points[i][axis]=take(9);
          else if(mode===15)points[i][axis]=points[0][axis];
          else{
            const v=((number()-1)<<k)+(k?take(k):0);
            const delta=v%2?-(v+1)/2:v/2;
            points[i][axis]=predict(points,i,axis,mode>=8)+delta;
          }
        }
      }
      if(points.some(([x,y])=>x<0||x>511||y<0||y>287))throw Error();
      strokes.push({points});
    }
    if(data.length-pos>5||data.slice(pos).includes("1"))throw Error();
    return {id,strokes};
  }
  // Test the same rounded curves the pencil draws, in logical paper units.
  // Finished strokes are immutable, so undo can reuse both the path and points.
  const radius=16;
  const probe=document.createElement("canvas").getContext("2d");
  probe.lineCap=probe.lineJoin="round";
  probe.lineWidth=radius*2+3.55;
  const paths=new WeakMap();
  function touches(line,x,y){
    if(!paths.has(line))paths.set(line,strokePath(line));
    return probe.isPointInStroke(paths.get(line),x,y);
  }
  function editor(canvas,changed,mark){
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
        if(last)mark("pencil");
      }else{
        const from=active.last||xy,count=lines.length;
        // Interpolate even a fast swipe between two distant pointer events.
        const dx=xy[0]-from[0],dy=xy[1]-from[1];
        if(active.last&&!dx&&!dy)return;
        const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(radius*.5)));
        for(let i=1;i<=steps&&lines.length;i++){
          const x=from[0]+dx*i/steps,y=from[1]+dy*i/steps;
          lines=lines.filter(line=>!touches(line,x,y));
        }
        if(lines.length!==count)mark("erase");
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
      if(active.before.length!==lines.length){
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
  return {paint,editor,pack,unpack,compact,expand};
})();
