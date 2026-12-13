"use strict";
// Use the same 512 by 288 drawing space on sender and receiver screens.
const Ink = (()=>{
  const palette=["#573842","#d5516f","#426da0","#36856f"];
  const names=["밤색","장미색","파랑","초록"];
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
  function stroke(c,line){
    const p=line.points;
    c.strokeStyle=c.fillStyle=palette[line.color];
    c.lineWidth=5.1;c.lineJoin=c.lineCap="round";c.beginPath();
    const [x,y]=p[0];
    if(p.length===1){c.arc(x,y,2.55,0,Math.PI*2);c.fill();return}
    c.moveTo(x,y);
    for(let i=1;i<p.length-1;i++){
      const [a,b]=p[i],[u,v]=p[i+1];
      c.quadraticCurveTo(a,b,(a+u)/2,(b+v)/2);
    }
    c.lineTo(...p[p.length-1]);c.stroke();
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
            const op=px===undefined?232+line.color*4:225;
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
  function unpack(bytes){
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
        if(start){current={color:code>>2,points:[]};lines.push(current)}
        if(!current)throw Error();
        x=((code&2)<<7)+bytes[i++];y=((code&1)<<8)+bytes[i++];
      }
      if(x<0||x>511||y<0||y>287)throw Error();
      current.points.push([x,y]);
    }
    if(!lines.length)throw Error();
    return lines;
  }
  function editor(canvas,changed){
    const colors=document.querySelector("#colors"),undo=document.querySelector("#undo"),erase=document.querySelector("#erase");
    let lines=[],pen=0,active=null,redraw=0;
    const history=[];
    const swatches=palette.map((color,i)=>{
      const button=document.createElement("button");
      button.type="button";button.className="swatch";button.title=names[i];
      button.setAttribute("aria-label",names[i]);button.style.setProperty("--pen",color);
      button.onclick=()=>choose(i);colors.append(button);
      return button;
    });
    function choose(index){
      pen=index;
      canvas.classList.toggle("erasing",index===-1);
      erase.setAttribute("aria-pressed",index===-1);
      swatches.forEach((btn,i)=>btn.setAttribute("aria-pressed",i===index));
    }
    function refresh(){
      paint(canvas,lines);undo.disabled=!history.length;
      changed(!!lines.length);
    }
    function schedule(){
      if(!redraw)redraw=requestAnimationFrame(()=>{redraw=0;paint(canvas,lines)});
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
        lines=lines.filter(line=>!line.points.some((p,i,pts)=>
          distance(p,from,xy)<130||distance(xy,pts[Math.max(0,i-1)],p)<130));
        active.last=xy;
      }
      schedule();
    }
    canvas.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary||active||canvas.hidden)return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      active={id:e.pointerId,rect:canvas.getBoundingClientRect(),before:lines.slice()};
      if(pen>=0){active.line={color:pen,points:[]};lines.push(active.line)}
      point(e);
    };
    canvas.onpointermove=e=>{
      if(!active||active.id!==e.pointerId)return;
      const events=e.getCoalescedEvents?.();
      if(events?.length)events.forEach(point);else point(e);
    };
    function finish(e){
      if(!active||active.id!==e.pointerId)return;
      if(e.type==="pointerup")point(e);
      if(active.line||active.before.length!==lines.length){
        history.push(active.before);
        if(history.length>100)history.shift();
      }
      active=null;refresh();
    }
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=finish;
    canvas.oncontextmenu=e=>e.preventDefault();
    erase.onclick=()=>choose(pen<0?0:-1);
    undo.onclick=()=>{if(!active&&history.length){lines=history.pop();refresh()}};
    choose(0);
    return {hasInk:()=>lines.length>0,bytes:index=>pack(index===3?[]:lines,index)};
  }
  return {paint,editor,pack,unpack};
})();
