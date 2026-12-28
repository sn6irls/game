"use strict";
(() => {
  const $=s=>document.querySelector(s);
  const game=$("#game"),editor=$("#editor"),pull=$("#pull"),
    prize=$("#prize"),wrapper=$("#wrapper"),message=$("#message"),again=$("#againRow"),
    hello=$("#hello"),drawing=$("#drawing"),link=$("#link");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const publicURL="https://sn6irls.github.io/game/gum/";
  const moods=["tease","shy","smile","bug"];
  const messages={
    tease:["속았지롱~ 메롱!","이 껌은 사실… 종이야!","이걸 읽는 사람은 바보래요~","딸기 맛은 내가 먹었지롱!","너 지금 웃었지?"],
    shy:["좋아해 ♡","내일도 같이 집에 갈래?","사실 너 기다렸어.","오늘은 네 옆에 앉아도 돼?","너만 보면 자꾸 웃음이 나."],
    smile:["오늘도 네 편이야!","같이 매점 갈래?","우리 평생 짝꿍 하자!","너한테만 하나 더 줄게!","네가 웃으면 나도 좋아!","오늘도 만나서 반가워 ♡"]
  };
  const testOrder=["tease","shy","smile"];
  let drawIndex=0,gift=null,current,drag=null,phase="ready";
  let invited=true,stage="down",noticeTimer,progress=0,waiting,raf;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const drawPaper=makePaper(wrapper);
  let grip=.5;
  function notify(s){
    const toast=$("#toast");toast.textContent=s;toast.hidden=false;
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>toast.hidden=true,2600);
  }
  const face=createFace($("#chan"),$("#parts"),reduce);
  function closeGreeting(){hello.hidden=true;face.speak(false)}
  // g1 text, g2 colored pen, g3 pencil. Only the URL fragment carries the note.
  function encode(bytes){
    return "#g3."+btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
  }
  function decode(hash){
    if(!hash)return null;
    try{
      if(!/^#g[123]\.[\w-]{1,8000}$/.test(hash))throw Error();
      const bin=atob(hash.slice(4).replaceAll("-","+").replaceAll("_","/"));
      const bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));
      if(!hash.startsWith("#g1.")){
        const strokes=Ink.unpack(bytes,hash.startsWith("#g2."));
        return {mood:moods[bytes[0]],strokes,note:""};
      }
      const data=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
      if(!Array.isArray(data)||data.length!==2)throw Error();
      const [id,note]=data;
      if(!Number.isInteger(id)||!moods[id]||typeof note!=="string"||note.length>60||(!note.trim()&&id!==3))throw Error();
      return {mood:moods[id],note:id===3?"":note.trim()};
    }catch{
      notify("잘못된 링크예요.");return null;
    }
  }
  gift=decode(location.hash);
  function draw(){
    if(gift){const once=gift;gift=null;return once}
    const mood=testOrder[drawIndex++%testOrder.length];
    const list=messages[mood];
    return {mood,note:list?list[Math.floor(Math.random()*list.length)]:""};
  }
  function change(next) {
    phase=next;game.dataset.phase=next;
    const ready=next==="ready",unfold=next==="unfold";
    pull.hidden=!ready;
    again.hidden=next!=="done";
    wrapper.tabIndex=unfold?0:-1;
    wrapper.setAttribute("aria-disabled",!unfold);
    if(ready)$("#announcer").textContent="껌";
    if(unfold)$("#announcer").textContent=stage==="down"?"아랫면":"윗면";
  }
  function fit(){
    if(prize.hidden||!message.textContent)return;
    let font=Math.min(prize.clientHeight*.34,game.clientWidth*.122);
    message.style.fontSize=font+"px";
    const body=message.firstElementChild;
    for(let i=0;i<36&&body&&(body.offsetHeight>message.clientHeight||body.scrollWidth>message.clientWidth);i++){
      font*=.92;message.style.fontSize=font+"px";
    }
  }
  new ResizeObserver(fit).observe(game);
  document.fonts.ready.then(fit);
  function fold(k){
    wrapper.setAttribute("aria-valuenow",Math.round((stage==="down"?k:1+k)*50));
    wrapper.setAttribute("aria-label",stage==="down"?"아랫면 아래로 펼치기":"윗면 위로 펼치기");
    drawPaper(stage,k,grip);
  }
  function pullTravel(){return Math.min(game.clientWidth*.18,game.clientHeight*.097)}
  function stretch(k){
    pull.setAttribute("aria-valuenow",Math.round(k*100));
    const travel=k*pullTravel();
    const follow=phase==="ready"?face.pull(k)*game.clientHeight:0;
    $("#tab").style.setProperty("--draw",(travel-follow)+"px");
  }
  function tween(from,to,ms,fn,done){
    cancelAnimationFrame(raf);const start=performance.now();
    function step(time){
      const p=reduce?1:clamp((time-start)/ms);
      fn(from+(to-from)*(1-(1-p)**3));
      if(p<1)raf=requestAnimationFrame(step);else done?.();
    }
    raf=requestAnimationFrame(step);
  }
  function react(){
    const bug=current.mood==="bug";
    change("reacting");
    $("#announcer").textContent=bug?"벌레":current.strokes?"손그림 쪽지":current.note;
    face(bug?"tease":current.mood,()=>{
      change("done");
      if(game.classList.contains("keys"))$("#again").focus({preventScroll:true});
    });
  }
  function take(){
    invited=false;change("taking");closeGreeting();face.settle();current=draw();stage="down";
    game.classList.add("extracted");stretch(0);progress=0;grip=.5;
    if(current.mood==="bug"){
      $("#prank").hidden=false;react();return;
    }
    drawing.hidden=!current.strokes;message.hidden=!!current.strokes;
    if(current.strokes){
      Ink.paint(drawing,current.strokes);
    }else{
      const content=document.createElement("span");
      content.textContent=current.note;message.replaceChildren(content);
      document.fonts.load("22px Gaegu",current.note).then(fit).catch(()=>{});
    }
    prize.hidden=false;wrapper.classList.add("reflecting");fold(0);prize.classList.add("arrive");fit();
    waiting=setTimeout(()=>{
      prize.classList.remove("arrive");change("unfold");wrapper.focus({preventScroll:true});
    },reduce?30:475);
  }
  function finishFold(){
    if(stage==="down"){
      stage="up";progress=0;grip=.5;fold(0);
      $("#announcer").textContent="윗면";
    }else{
      stage="open";drawPaper(stage,1,grip);
      react();
    }
  }
  function release(){
    if(!drag)return;
    const el=drag.el,id=drag.id;
    if(el===pull)face.hold(false);
    drag=null;game.classList.remove("dragging");
    if(el.hasPointerCapture(id))el.releasePointerCapture(id);
  }
  function cancelDrag(){
    if(!drag)return;
    release();
    if(phase==="ready")tween(progress,0,185,update);
    else if(phase==="unfold"&&progress===1)finishFold();
  }
  function controlEnabled(el){
    return (el===pull&&phase==="ready"&&game.classList.contains("loaded"))||(el===wrapper&&phase==="unfold");
  }
  window.addEventListener("keydown",()=>game.classList.add("keys"));
  window.addEventListener("pointerdown",()=>game.classList.remove("keys"),true);
  function start(e){
    if(!e.isPrimary||e.button!==0||drag||!controlEnabled(e.currentTarget))return;
    e.preventDefault();cancelAnimationFrame(raf);
    const el=e.currentTarget,rect=el.getBoundingClientRect();
    const travel=el===pull?pullTravel():prize.clientHeight/3;
    drag={y:e.clientY,x:e.clientX,id:e.pointerId,el,travel,origin:progress,grip,
      center:clamp((e.clientX-rect.left)/rect.width),moved:false};
    if(el===pull)face.hold(true);
    el.setPointerCapture(e.pointerId);
  }
  function update(k){

    progress=k>.984?1:clamp(k);
    if(phase==="ready")stretch(progress);
    else fold(progress);
  }
  function move(e){
    if(!drag||e.pointerId!==drag.id)return;
    if(e.type==="pointermove"&&e.pointerType==="mouse"&&!(e.buttons&1)){cancelDrag();return}
    const dy=(e.clientY-drag.y)*(phase==="unfold"&&stage==="up"?-1:1),dx=e.clientX-drag.x;
    if(!drag.moved){
      if(Math.abs(dy)<5||Math.abs(dy)<Math.abs(dx)*.48||(!drag.origin&&dy<0))return;
      drag.moved=true;invited=false;closeGreeting();game.classList.add("dragging");
    }
    if(phase==="unfold"){
      const aim=clamp(drag.center+dx/prize.clientWidth*.52);
      grip=drag.origin?drag.grip+(aim-drag.grip)*clamp(Math.abs(dy)/36):aim;
    }
    update(drag.origin+dy/drag.travel);
  }
  function end(e){
    if(!drag||e.pointerId!==drag.id)return;
    move(e);if(!drag)return;
    const moved=drag.moved;release();
    if(phase==="ready"){
      if(moved&&progress>=.94)take();
      else if(progress)tween(progress,0,185,update);
    }else if(moved&&phase==="unfold"){
      if(progress===1)finishFold();
    }
  }
  function arrow(e){
    if(!controlEnabled(e.currentTarget)||drag||!["ArrowDown","ArrowUp"].includes(e.key))return;
    e.preventDefault();cancelAnimationFrame(raf);
    const forward=phase==="unfold"&&stage==="up"?"ArrowUp":"ArrowDown";
    const k=Math.round(progress*12)+(e.key===forward?1:-1);
    update(k/12);
    if(phase==="ready")face.hold(progress>0);
    if(progress===1){
      if(phase==="ready")take();else finishFold();
    }
  }
  for(const control of [pull,wrapper]){
    control.addEventListener("pointerdown",start);
    control.addEventListener("pointermove",move);
    control.addEventListener("pointerup",end);
    control.addEventListener("pointercancel",cancelDrag);
    control.addEventListener("lostpointercapture",cancelDrag);
    control.addEventListener("keydown",arrow);
    control.addEventListener("contextmenu",e=>e.preventDefault());
  }
  window.addEventListener("blur",cancelDrag);
  function reset(){
    cancelDrag();cancelAnimationFrame(raf);clearTimeout(waiting);
    invited=false;current=null;stage="down";progress=0;grip=.5;game.classList.remove("extracted");stretch(0);face("idle");
    prize.hidden=true;prize.classList.remove("arrive");$("#prank").hidden=true;
    prize.classList.remove("collect");$("#prank").classList.remove("collect");
    drawing.hidden=true;message.replaceChildren();change("ready");closeGreeting();
  }
  $("#again").onclick=()=>{
    if(phase!=="done")return;
    const bug=current.mood==="bug";
    change("collect");
    (bug?$("#prank"):prize).classList.add("collect");
    waiting=setTimeout(()=>{
      reset();pull.focus({preventScroll:true});
    },reduce?10:bug?440:625);
  };
  // Some phones suppress the first synthetic click immediately after a swipe.
  again.addEventListener("touchend",event=>{
    const button=event.target.closest("button"),touch=event.changedTouches[0];
    if(!button||!event.cancelable||!touch||event.touches.length)return;
    if(button.contains(document.elementFromPoint(touch.clientX,touch.clientY))){
      event.preventDefault();button.click();
    }
  },{passive:false});
  window.addEventListener("hashchange",()=>{gift=decode(location.hash);editor.close();reset()});
  const mood=()=>$('#editor [name="mood"]:checked').value;
  const copy=$("#copy"),share=$("#share");
  const complete=$("#complete"),back=$("#back");
  let labelTimer,sendURL="";
  const ink=Ink.editor($("#pad"),refresh);
  function status(s){
    const el=$("#shareStatus");el.textContent=s;el.hidden=!s;
  }
  function refresh(){
    const bug=mood()==="bug";
    $("#pad").hidden=bug;$(".bugmsg").hidden=!bug;$(".pens").hidden=bug;
    complete.disabled=!bug&&!ink.hasInk();
    status("");
  }
  function view(url=""){
    sendURL=url;
    const sending=!!url;
    clearTimeout(labelTimer);$("#copy span").textContent="링크 복사";
    link.hidden=true;link.value="";
    editor.classList.toggle("sending",sending);
    $("#editorTitle").textContent=sending?"친구한테 보내기":"쪽지쓰기";
    $("#compose").hidden=sending;
    back.hidden=$("#send").hidden=!sending;
    refresh();
    $("#finished").hidden=!sending||mood()==="bug";
    if(sending)$("#pad").hidden=true;
    editor.scrollTop=0;
  }
  function giftURL(){
    try{
      const base=location.protocol==="file:"?publicURL:location.origin+location.pathname;
      return base+encode(ink.bytes(moods.indexOf(mood())));
    }catch(e){status(e.message);return ""}
  }
  $("#make").onclick=()=>{
    if(phase!=="done")return;
    view();editor.showModal();$("#close").focus({preventScroll:true});
  };
  editor.onclick=e=>{if(e.target===editor)editor.close()};
  $("#close").onclick=()=>editor.close();
  editor.onchange=refresh;
  complete.onclick=()=>{
    const url=giftURL();if(!url)return;
    // Use the compressed drawing here so the sender sees exactly what will arrive.
    const note=decode(new URL(url).hash);
    if(!note)return;
    Ink.paint($("#finished"),note.strokes);
    view(url);copy.focus({preventScroll:true});
  };
  back.onclick=()=>{view();complete.focus({preventScroll:true})};
  link.onclick=()=>link.select();
  function selectURL(){
    link.value=sendURL;link.hidden=false;link.focus();link.select();
  }
  copy.onclick=async()=>{
    const url=sendURL;if(!url)return;
    status("");let ok=false;
    try{await navigator.clipboard.writeText(url);ok=true}
    catch{
      if(url!==sendURL||!editor.open)return;
      selectURL();
      try{ok=document.execCommand("copy")}catch{}
    }
    if(url!==sendURL||!editor.open)return;
    if(ok){
      link.hidden=true;copy.focus({preventScroll:true});
      clearTimeout(labelTimer);$("#copy span").textContent="복사 완료";
      labelTimer=setTimeout(()=>$("#copy span").textContent="링크 복사",1550);
    }else status("주소를 복사해 주세요.");
  };
  share.onclick=async()=>{
    const url=sendURL;if(!url)return;
    link.hidden=true;status("");
    try{await navigator.share({title:"하나 먹을래?",url})}
    catch(e){
      if(url!==sendURL||!editor.open||e.name==="AbortError")return;
      selectURL();status("링크를 복사해 보내 주세요.");
    }
  };
  change("ready");refresh();
  // Start the single greeting once the illustration and type are on screen.
  function greet(){
    if(!invited||phase!=="ready"||editor.open||drag)return;
    invited=false;face.speak(true);hello.hidden=false;setTimeout(closeGreeting,2960);
  }
  const readyArt=face.ready.then(()=>{
    game.classList.add("loaded");
    // Arrive with a closed mouth. Only the first invitation starts this motion.
    if(!reduce)return new Promise(resolve=>setTimeout(resolve,490));
  });
  const readyType=document.fonts.load("23px Gaegu","하나 먹을래?").catch(()=>{});
  Promise.all([readyArt,Promise.race([readyType,new Promise(resolve=>setTimeout(resolve,1100))])]).then(()=>{
    requestAnimationFrame(()=>requestAnimationFrame(greet));
  }).catch(()=>notify("그림을 불러오지 못했어요. 새로고침해 주세요."));
})();
