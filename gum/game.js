"use strict";
(() => {
  const $=s=>document.querySelector(s);
  const game=$("#game"),editor=$("#editor"),pull=$("#pull"),
    prize=$("#prize"),wrapper=$("#wrapper"),message=$("#message"),again=$("#againRow"),
    hello=$("#hello"),drawing=$("#drawing"),link=$("#link");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const publicURL="https://sn6irls.github.io/game/gum/";
  const moods=["tease","shy","smile","bug"];
  const messages=Letters.messages;
  const results=[
    {mood:"bug",note:""},
    ...moods.slice(0,3).flatMap(mood=>messages[mood].map(note=>({mood,note})))
  ];
  const quip=$("#quip");
  const voiceLevel=.63; // About 4 dB below the original recordings in the mix.
  let lineTimer,nextQuip="tongue",nextLaugh="laugh1";
  let gift=null,current,drag=null,phase="ready";
  let invited=true,stage="down",noticeTimer,progress=0,waiting,raf;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const drawPaper=makePaper(wrapper);
  let grip=.5;
  const toast=$("#toast");
  function dismissNotice(){
    clearTimeout(noticeTimer);
    toast.hidden=true;
  }
  function notify(text,duration=2600){
    dismissNotice();
    // The modal is in the top layer. A sibling of the dialog would be behind it.
    (editor.open?editor:document.body).append(toast);
    toast.textContent=text;toast.hidden=false;
    noticeTimer=setTimeout(dismissNotice,duration);
  }
  editor.addEventListener("close",()=>{if(editor.contains(toast))dismissNotice()});
  const sound=createGumAudio($("#sound"));
  const face=createFace($("#chan"),$("#parts"),reduce);
  function closeGreeting(){hello.hidden=true;face.speak(false)}
  // g1 text, g2 colored pen, g3 pencil. Only the URL fragment carries the note.
  function encode(bytes){
    const plain=btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
    const small=Ink.compact(bytes);
    return "#"+(small.length<=plain.length?small:plain);
  }
  function decode(hash){
    if(!hash)return null;
    try{
      if(hash.length>8004)throw Error();
      // Keep previously shared g1, g2 and g3 links readable.
      const legacy=/^#g[123]\./.test(hash);
      const dataPart=hash.slice(legacy?4:1);
      if(!/^[\w-]{1,8000}$/.test(dataPart))throw Error();
      if(!legacy&&!dataPart.startsWith("A")){
        const {id,strokes}=Ink.expand(dataPart);
        return {mood:moods[id],strokes,note:""};
      }
      // Uncompressed pencil notes have at least a mood and one three-byte point.
      if(!legacy&&dataPart.length<6)throw Error();
      const bin=atob(dataPart.replaceAll("-","+").replaceAll("_","/"));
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
  // A gift replaces just the first draw. Random draws are independent, including the opener.
  gift=decode(location.hash);
  function draw(){
    const result=gift||results[Math.floor(Math.random()*results.length)];
    gift=null;
    return result;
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
    if(prize.hidden||!message.textContent||message.classList.contains("lettered"))return;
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
  // The stick is 520 units tall; 283 show at rest. Leave 29 units
  // behind the lip so even the sloped far end stays inside the box.
  const extraLength=208/4000;
  function pullTravel(){
    const handTravel=reduce?0:49/4000;
    return Math.max(36,game.clientHeight*(extraLength+handTravel));
  }
  function stretch(k){
    pull.setAttribute("aria-valuenow",Math.round(k*100));
    const travel=k*pullTravel();
    const follow=phase==="ready"?face.pull(k)*game.clientHeight:0;
    const extension=Math.min(travel-follow,k*game.clientHeight*extraLength);
    $("#tab").style.setProperty("--draw",extension+"px");
  }
  function tween(from,to,ms,fn,done){
    cancelAnimationFrame(raf);const start=performance.now();
    function step(time){
      const p=reduce?1:clamp((time-start)/ms);
      fn(from+(to-from)*p*p*(3-2*p));
      if(p<1)raf=requestAnimationFrame(step);else done?.();
    }
    raf=requestAnimationFrame(step);
  }
  function finishReaction(){
    change("done");
    if(game.classList.contains("keys"))$("#again").focus({preventScroll:true});
  }
  function clearQuip(){
    clearTimeout(lineTimer);
    quip.hidden=true;
    delete quip.dataset.line;
  }
  // Only a real bug pop advances the dialogue. Notes leave it untouched.
  function bugLine(){
    const word=nextQuip;
    nextQuip=word==="tongue"?"fooled":"tongue";
    quip.dataset.line=word;
    quip.hidden=false;
    $("#announcer").textContent=quip.querySelector('[data-word="'+word+'"] span').textContent;
    lineTimer=setTimeout(()=>{clearQuip();finishReaction()},920);
  }
  function react(){
    game.classList.add("learned");
    change("reacting");
    const {mood}=current,bug=mood==="bug";
    $("#announcer").textContent=bug?"벌레":current.strokes?"손그림 쪽지":current.note;
    if(bug||mood==="tease"){
      if(bug)sound.play("spring");
      face("tease",bug?null:finishReaction,()=>{
        // Reduced motion skips inflation. Avoid a burst directly on extraction.
        if(!reduce)sound.play("burst");
        sound.play("tease",1,voiceLevel,reduce&&bug ? .38 : .085);
        if(bug)bugLine();
      });
    }else if(mood==="shy"){
      // Reduced motion skips the flinch and goes straight to the puff.
      if(!reduce)sound.play("startle");
      face("shy",finishReaction,()=>{
        sound.play("pop",.83,.76);
        sound.play("shy",1,voiceLevel);
      });
    }else{
      face("smile",finishReaction);
      sound.play(nextLaugh,1,voiceLevel);
      nextLaugh=nextLaugh==="laugh1"?"laugh2":"laugh1";
    }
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
      Letters.note(message,current.note);
      document.fonts.load("22px Gaegu",current.note).then(fit).catch(()=>{});
    }
    prize.hidden=false;wrapper.classList.add("reflecting");fold(0);prize.classList.add("arrive");fit();
    waiting=setTimeout(()=>{
      prize.classList.remove("arrive");change("unfold");wrapper.focus({preventScroll:true});
      sound.play("glint");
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
    if(phase==="ready")tween(progress,0,295,update);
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
    if(!progress&&k>0){
      if(phase==="ready")sound.play("foil");
      else if(phase==="unfold")sound.play(stage);
    }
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
      else if(progress)tween(progress,0,295,update);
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
    cancelDrag();cancelAnimationFrame(raf);clearTimeout(waiting);clearQuip();
    invited=false;current=null;stage="down";progress=0;grip=.5;game.classList.remove("extracted");stretch(0);face("idle");
    prize.hidden=true;prize.classList.remove("arrive");$("#prank").hidden=true;
    prize.classList.remove("collect");$("#prank").classList.remove("collect");
    drawing.hidden=true;message.replaceChildren();message.classList.remove("lettered");change("ready");closeGreeting();
  }
  $("#again").onclick=()=>{
    if(phase!=="done")return;
    const bug=current.mood==="bug";
    change("collect");
    if(reduce)sound.stop();
    sound.play(bug?"button":"collect");
    (bug?$("#prank"):prize).classList.add("collect");
    waiting=setTimeout(()=>{
      reset();pull.focus({preventScroll:true});
    },reduce?10:bug?440:625);
  };
  // Some phones suppress the first synthetic click immediately after a swipe.
  for(const group of [again,editor])group.addEventListener("touchend",event=>{
    const button=event.target.closest("button,.choices label"),touch=event.changedTouches[0];
    if(!button||!event.cancelable||!touch||event.touches.length)return;
    if(button.matches("#copy,#share"))return;
    if(button.contains(document.elementFromPoint(touch.clientX,touch.clientY))){
      event.preventDefault();(button.querySelector("input")||button).click();
    }
  },{passive:false});
  window.addEventListener("hashchange",()=>{gift=decode(location.hash);nextQuip="tongue";editor.close();sound.stop();reset()});
  const mood=()=>$('#editor [name="mood"]:checked').value;
  const copy=$("#copy"),share=$("#share");
  const complete=$("#complete"),back=$("#back");
  let sendURL="";
  const ink=Ink.editor($("#pad"),refresh,sound.mark);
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
    dismissNotice();
    sendURL=url;
    const sending=!!url;
    link.hidden=true;link.value="";
    editor.classList.toggle("sending",sending);
    $("#compose").hidden=sending;
    back.hidden=$("#send").hidden=!sending;
    refresh();
    $("#finished").hidden=!sending||mood()==="bug";
    if(sending)$("#pad").hidden=true;
    editor.scrollTop=0;
  }
  function giftURL(){
    try{
      // Never forward the current URL, its query parameters or an incoming gift.
      return publicURL+encode(ink.bytes(moods.indexOf(mood())));
    }catch(e){status(e.message);return ""}
  }
  $("#make").onclick=()=>{
    if(phase!=="done")return;
    view();editor.showModal();$("#close").focus({preventScroll:true});
  };
  editor.onclick=e=>{if(e.target===editor)editor.close()};
  $("#close").onclick=()=>editor.close();
  editor.onchange=refresh;
  document.addEventListener("click",event=>{
    const target=event.target;
    if(target.closest("#make,#copy,#share"))sound.play("button");
    else if(target.closest("#pencil,#erase,.choices input"))sound.play("choice");
    else if(target.closest("#back,#close,#undo")||target===editor)sound.play("back");
  });
  complete.onclick=()=>{
    const url=giftURL();if(!url)return;
    // Use the compressed drawing here so the sender sees exactly what will arrive.
    const note=decode(new URL(url).hash);
    if(!note)return;
    Ink.paint($("#finished"),note.strokes);
    sound.play("done");view(url);copy.focus({preventScroll:true});
  };
  back.onclick=()=>{view();complete.focus({preventScroll:true})};
  link.onclick=()=>link.select();
  function selectURL(){
    link.value=sendURL;link.hidden=false;link.focus();link.select();
  }
  copy.onclick=async()=>{
    const url=sendURL;if(!url)return;
    dismissNotice();status("");let ok=false;
    try{await navigator.clipboard.writeText(url);ok=true}
    catch{
      if(url!==sendURL||!editor.open)return;
      selectURL();
      try{ok=document.execCommand("copy")}catch{}
    }
    if(url!==sendURL||!editor.open)return;
    if(ok){
      link.hidden=true;copy.focus({preventScroll:true});
      notify("복사완료!",1600);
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
    invited=false;face.speak(true);hello.hidden=false;sound.play("bubble");setTimeout(closeGreeting,1460);
  }
  const readyArt=face.ready.then(()=>{
    game.classList.add("loaded");
    // Arrive with a closed mouth. Only the first invitation starts this motion.
    if(!reduce)return new Promise(resolve=>setTimeout(resolve,490));
  });
  const readyType=Letters.ready;
  Promise.all([readyArt,Promise.race([readyType,new Promise(resolve=>setTimeout(resolve,1100))])]).then(()=>{
    requestAnimationFrame(()=>requestAnimationFrame(greet));
  }).catch(()=>notify("그림을 불러오지 못했어요. 새로고침해 주세요."));
})();
