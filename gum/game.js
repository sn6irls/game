"use strict";
(() => {
  const $=s=>document.querySelector(s);
  const game=$("#game"),editor=$("#editor"),pull=$("#pull"),hint=$("#hint"),rig=$("#rig"),
    prize=$("#prize"),wrapper=$("#wrapper"),message=$("#message"),again=$("#againRow"),
    hello=$("#hello"),sound=$("#sound"),text=$("#text"),compose=$("#compose"),link=$("#link");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const publicURL="https://sn6irls.github.io/game/gum/";
  const moods=["tease","shy","smile","bug"];
  const messages={
    tease:["속았지롱~ 메롱!","이 껌은 사실… 종이야!","이걸 읽는 사람은 바보래요~","딸기 맛은 내가 먹었지롱!","너 지금 웃었지?"],
    shy:["좋아해 ♡","내일도 같이 집에 갈래?","사실 너 기다렸어.","오늘은 네 옆에 앉아도 돼?","너만 보면 자꾸 웃음이 나."],
    smile:["오늘도 네 편이야!","같이 매점 갈래?","우리 평생 짝꿍 하자!","너한테만 하나 더 줄게!","네가 웃으면 나도 좋아!","오늘도 만나서 반가워 ♡"]
  };
  const explanations={
    tease:"풍선껌이 펑! 터지면 메롱~",shy:"눈이 마주치면 부끄러워서 펑!",
    smile:"하트가 둥둥, 활짝 웃어 줄게!",bug:"벌레가 튀어나오면 자동으로 메롱!"
  };
  let bag=[],prior="",gift=null,previewGift=null,current,drag=null,phase="ready";
  let invited=true,soundOn=true,audio,noticeTimer,progress=0,waiting,raf;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const drawPaper=makePaper(wrapper);
  let grip=.5, lastRustle=0;
  function notify(s){
    const toast=$("#toast");toast.textContent=s;toast.hidden=false;
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>toast.hidden=true,2600);
  }
  try{soundOn=localStorage.getItem("gum.sound")!=="off"}catch{}
  const showSound=()=>{
    sound.setAttribute("aria-pressed",soundOn);
    document.querySelector("#i-sound .waves").style.display=soundOn?"":"none";
    document.querySelector("#i-sound .muted").style.display=soundOn?"none":"";
  };
  showSound();
  function unlock(){
    if(!soundOn)return;
    try{
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!audio&&AC) audio=new AC();
      if(audio?.state==="suspended")audio.resume().catch(()=>{});
    }catch{}
  }
  function tone(from,to,duration,delay=0,kind="sine",volume=.09){
    if(!audio||!soundOn)return;
    const time=audio.currentTime+delay,o=audio.createOscillator(),gain=audio.createGain();
    o.type=kind;o.frequency.value=from;o.frequency.exponentialRampToValueAtTime(to,time+duration);
    gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(volume,time+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
    o.connect(gain);gain.connect(audio.destination);o.start(time);o.stop(time+duration+.03);
  }
  function rustle(d,level,freq){
    if(!audio||!soundOn)return;
    const n=Math.round(audio.sampleRate*d),b=audio.createBuffer(1,n,audio.sampleRate),v=b.getChannelData(0);
    for(let i=0;i<n;i++)v[i]=(Math.random()*2-1)*level*(1-i/n)**2*(.65+.35*Math.cos(i/143));
    const source=audio.createBufferSource(),filter=audio.createBiquadFilter();
    source.buffer=b;filter.type="bandpass";filter.frequency.value=freq;source.connect(filter);filter.connect(audio.destination);source.start();
  }
  function cue(name){
    switch(name){
      case "pull":rustle(.25,.29,4500);tone(360,940,.22);break;
      case "wrap":rustle(.35,.32,3800);break;
      case "bug":tone(1050,93,.34,0,"triangle",.16);tone(180,65,.4,.1,"square",.035);break;
      case "inflate":tone(285,715,1.1,.1,"sine",.046);break;
      case "pop":rustle(.12,.45,3000);tone(885,98,.18,0,"triangle",.22);tone(960,760,.11,.14);break;
      case "puff":rustle(.42,.44,970);tone(248,99,.29,0,"triangle",.2);tone(870,1530,.29,.12);break;
      case "shy":tone(660,660,.25);tone(790,790,.35,.17);break;
      case "smile":[523,659,784,1046].forEach((f,i)=>tone(f,f,.41,.084*i));break;
      default:tone(588,892,.12);
    }
  }
  const face=createFace($("#expression"),$("#chan"),cue,reduce);
  sound.onclick=()=>{
    soundOn=!soundOn;
    try{localStorage.setItem("gum.sound",soundOn?"on":"off")}catch{}
    showSound();
    if(soundOn){unlock();cue("tap")}else audio?.suspend().catch(()=>{});
  };
  // Messages stay in the fragment. A shared round is consumed once per visit.
  function encode(g){
    const bytes=new TextEncoder().encode(JSON.stringify([moods.indexOf(g.mood),g.note]));
    return "#g1."+btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
  }
  function decode(hash){
    if(!hash)return null;
    try{
      if(!/^#g1\.[\w-]{1,1024}$/.test(hash))throw Error();
      const bin=atob(hash.slice(4).replaceAll("-","+").replaceAll("_","/"));
      const data=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(bin,c=>c.charCodeAt(0))));
      if(!Array.isArray(data)||data.length!==2)throw Error();
      const [id,note]=data;
      if(!Number.isInteger(id)||!moods[id]||typeof note!=="string"||note.length>60||(!note.trim()&&id!==3))throw Error();
      return {mood:moods[id],note:id===3?"":note.trim()};
    }catch{
      notify("링크가 잘못되어 랜덤 껌으로 시작할게요.");return null;
    }
  }
  gift=decode(location.hash);
  function draw(){
    if(gift){const once=gift;gift=null;prior=once.mood;return once}
    if(!bag.length)bag=["bug","bug","shy","shy","shy","smile","smile","smile","tease","tease"];
    let choices=bag.filter(m=>m!==prior);
    if(!choices.length)choices=bag;
    const mood=choices[Math.floor(Math.random()*choices.length)];
    bag.splice(bag.indexOf(mood),1);prior=mood;
    const list=messages[mood];
    return {mood,note:list?list[Math.floor(Math.random()*list.length)]:""};
  }
  function change(next) {
    phase=next;game.dataset.phase=next;
    const ready=next==="ready",unfold=next==="unfold";
    pull.hidden=!ready;
    hint.hidden=!ready&&!unfold;again.hidden=next!=="done";
    wrapper.tabIndex=unfold?0:-1;
    wrapper.setAttribute("aria-disabled",!unfold);
    $("#write").disabled=next==="taking";
    if(ready||unfold){
      $("#hintText").innerHTML=ready?"껌을 잡고 <b>아래로 당겨 봐.</b>":"껌종이를 잡고 <b>아래로 펼쳐 봐.</b>";
      $("#announcer").textContent=(ready?"껌을":"껌종이를")+" 잡고 아래로 끌어 봐. 키보드는 아래 방향키를 길게 눌러 줘.";
    }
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
    wrapper.setAttribute("aria-valuenow",Math.round(k*100));
    drawPaper(k,grip);
  }
  function pullTravel(){return Math.min(game.clientWidth*.18,game.clientHeight*.097)}
  function stretch(k){
    pull.setAttribute("aria-valuenow",Math.round(k*100));
    $("#tab").style.setProperty("--draw",k*pullTravel()+"px");
    rig.style.transform="translateY("+(-k*.55)+"%)";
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
    change("done");
    face(bug?"tease":current.mood);
    if(bug){
      cue("bug");
      $("#announcer").textContent="깜짝! 벌레가 튀어나왔어! 메롱~";
    }else{
      cue(current.mood==="tease"?"inflate":current.mood);
      $("#announcer").textContent="쪽지 내용, "+current.note;
    }
    if(!reduce&&navigator.vibrate&&bug)navigator.vibrate([35,35,50]);
    if(document.activeElement===document.body)$("#again").focus({preventScroll:true});
  }
  function take(){
    invited=false;change("taking");hello.hidden=true;current=draw();cue("pull");
    game.classList.add("extracted");stretch(0);progress=0;grip=.5;
    if(current.mood==="bug"){
      $("#prank").hidden=false;react();return;
    }
    const content=document.createElement("span");
    content.textContent=current.note;message.replaceChildren(content);
    prize.hidden=false;fold(0);prize.classList.add("arrive");fit();
    document.fonts.load("22px Gaegu",current.note).then(fit).catch(()=>{});
    waiting=setTimeout(()=>{
      prize.classList.remove("arrive");change("unfold");wrapper.focus({preventScroll:true});
    },reduce?30:475);
  }
  function openNote(){
    cue("wrap");react();
  }
  function release(){
    if(!drag)return;
    const el=drag.el,id=drag.id;
    drag=null;game.classList.remove("dragging");
    if(el.hasPointerCapture(id))el.releasePointerCapture(id);
  }
  function cancelDrag(){
    if(!drag)return;
    release();
    if(phase==="ready"){stretch(0);progress=0}
    else if(phase==="unfold"&&progress===1)openNote();
  }
  function controlEnabled(el){
    return (el===pull&&phase==="ready")||(el===wrapper&&phase==="unfold");
  }
  window.addEventListener("keydown",()=>game.classList.add("keys"));
  window.addEventListener("pointerdown",()=>game.classList.remove("keys"),true);
  function start(e){
    if(!e.isPrimary||e.button!==0||drag||!controlEnabled(e.currentTarget))return;
    e.preventDefault();unlock();cancelAnimationFrame(raf);
    const el=e.currentTarget,rect=el.getBoundingClientRect();
    const travel=el===pull?pullTravel():prize.clientHeight*.51;
    drag={y:e.clientY,x:e.clientX,id:e.pointerId,el,travel,origin:progress,grip,
      center:clamp((e.clientX-rect.left)/rect.width),moved:false};
    el.setPointerCapture(e.pointerId);
  }
  function update(k){
    const prev=progress;
    progress=k>.984?1:clamp(k);
    if(phase==="ready")stretch(progress);
    else fold(progress);
    if(phase==="unfold"&&Math.floor(prev*18)!==Math.floor(progress*18)){
      const now=performance.now();
      if(now-lastRustle>35){rustle(.055+Math.random()*.085,.18+Math.random()*.17,2100+Math.random()*3800);lastRustle=now}
    }
  }
  function move(e){
    if(!drag||e.pointerId!==drag.id)return;
    if(e.type==="pointermove"&&e.pointerType==="mouse"&&!(e.buttons&1)){cancelDrag();return}
    const dy=e.clientY-drag.y,dx=e.clientX-drag.x;
    if(!drag.moved){
      if(Math.abs(dy)<5||Math.abs(dy)<Math.abs(dx)*.48||(!drag.origin&&dy<0))return;
      drag.moved=true;invited=false;hello.hidden=true;game.classList.add("dragging");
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
    if(!moved)return;
    if(phase==="ready"){
      if(progress>=.94)take();
      else{tween(progress,0,175,stretch);progress=0}
    }else if(phase==="unfold"){
      if(progress===1)openNote();
      else $("#hintText").innerHTML=progress?"다시 잡고 <b>끝까지 당겨 봐.</b>":"껌종이를 잡고 <b>아래로 펼쳐 봐.</b>";
    }
  }
  function arrow(e){
    if(!controlEnabled(e.currentTarget)||drag||!["ArrowDown","ArrowUp"].includes(e.key))return;
    e.preventDefault();unlock();cancelAnimationFrame(raf);
    const k=Math.round(progress*12)+(e.key==="ArrowDown"?1:-1);
    update(k/12);
    if(progress===1){
      if(phase==="ready")take();else openNote();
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
    invited=false;current=null;progress=0;grip=.5;game.classList.remove("extracted");stretch(0);face("idle");
    prize.hidden=true;prize.classList.remove("arrive");$("#prank").hidden=true;
    message.replaceChildren();change("ready");hello.hidden=true;
    if(!reduce)rig.animate([{translate:"0 2%"},{translate:"0 0"}],{duration:240,easing:"ease-out"});
  }
  $("#again").onclick=()=>{unlock();cue("tap");reset();pull.focus({preventScroll:true})};
  // Some phones suppress the first synthetic click immediately after a swipe.
  again.addEventListener("touchend",event=>{
    const button=event.target.closest("button"),touch=event.changedTouches[0];
    if(!button||!event.cancelable||!touch||event.touches.length)return;
    if(button.contains(document.elementFromPoint(touch.clientX,touch.clientY))){
      event.preventDefault();button.click();
    }
  },{passive:false});
  window.addEventListener("hashchange",()=>{gift=decode(location.hash);editor.close();reset()});
  const mood=()=>compose.elements.mood.value;
  function refresh(){
    const bug=mood()==="bug";
    text.disabled=bug;$(".bugmsg").hidden=!bug;
    $("#count").textContent=text.value.length+" / 60";
    $("#desc").textContent=explanations[mood()];
  }
  function panel(share){
    compose.hidden=share;$("#sharePane").hidden=!share;
    $("#editorTitle span").textContent=share?"선물 준비 끝!":"쪽지 쓰기";
    editor.scrollTop=0;refresh();
    $("#shareStatus").textContent="링크를 아는 사람은 누구나 열 수 있어요.";
    $("#share").hidden=typeof navigator.share!=="function";
  }
  function create(){
    invited=false;unlock();cue("tap");cancelDrag();hello.hidden=true;
    panel(false);editor.showModal();$("#close").focus({preventScroll:true});
  }
  $("#write").onclick=$("#make").onclick=create;
  editor.onclick=e=>{if(e.target===editor)editor.close()};
  $("#close").onclick=()=>editor.close();
  text.oninput=refresh;
  compose.onchange=()=>{refresh();cue("tap")};
  compose.onsubmit=e=>{
    e.preventDefault();unlock();
    const m=mood(),note=m==="bug"?"":text.value.trim();
    if(note.split("\n").length>5){
      text.focus();$("#desc").textContent="읽기 좋게 다섯 줄 안에 적어 줘!";return;
    }
    if(!note&&m!=="bug"){
      text.focus();$("#desc").textContent="쪽지에 마음을 담아 한 글자만 적어 줘!";return;
    }
    previewGift={mood:m,note};
    const url=location.protocol==="file:"?publicURL:location.origin+location.pathname;
    link.value=url+encode(previewGift);
    cue("smile");panel(true);$("#copy").focus({preventScroll:true});
  };
  link.onclick=()=>link.select();
  $("#copy").onclick=async()=>{
    let ok=false;
    try{await navigator.clipboard.writeText(link.value);ok=true}
    catch{link.focus();link.select();try{ok=document.execCommand("copy")}catch{}}
    $("#shareStatus").textContent=ok?"복사했어! 친구에게 붙여 넣어 줘.":"주소를 길게 눌러 복사해 줘.";
    if(ok)cue("tap");
  };
  $("#share").onclick=async()=>{
    try{await navigator.share({title:"슈퍼짱의 깜짝껌!",text:"하나 먹을래?",url:link.value})}
    catch(e){if(e.name!=="AbortError")$("#shareStatus").textContent="링크 복사로 보내 줘!"}
  };
  $("#edit").onclick=()=>panel(false);
  $("#preview").onclick=()=>{
    gift=previewGift;editor.close();reset();notify("미리 보기 · 껌을 아래로 당겨 봐!");
  };
  change("ready");refresh();
  // Start the single greeting once the illustration and type are on screen.
  function greet(){
    if(!invited||phase!=="ready"||editor.open||drag)return;
    invited=false;hello.hidden=false;setTimeout(()=>hello.hidden=true,2960);
  }
  const readyArt=$("#chan").decode().catch(()=>{});
  const readyType=document.fonts.load("23px Gaegu","하나 먹을래?").catch(()=>{});
  Promise.all([readyArt,Promise.race([readyType,new Promise(resolve=>setTimeout(resolve,1100))])]).then(()=>{
    requestAnimationFrame(()=>requestAnimationFrame(greet));
  });
})();
