const $=s=>document.querySelector(s);
export const BUBBLES={
 thought:{file:'말풍선0.png',aspect:1063/1421,body:{x:12,y:16,width:76,height:40},bodyY:.36,width:.58},
 speaking:{file:'말풍선2.png',aspect:890/1504,body:{x:12,y:18,width:74,height:44},bodyY:.40,width:.61},
 emphasis:{file:'말풍선1.png',aspect:845/1523,body:{x:14,y:21,width:73,height:56},bodyY:.49,width:.61}
};
// Keep a readable outline even before the PNG arrives or if the request fails.
// Coordinates use the same body and tail regions as the original drawings.
const outlines={
 thought:'M4 37 Q3 6 46 3 Q91 1 97 39 Q98 65 70 69 L29 68 Q2 66 4 37 Z M77 84 a3.2 4 0 1 0 6.4 0 a3.2 4 0 1 0 -6.4 0 M73 95 a2 2.6 0 1 0 4 0 a2 2.6 0 1 0 -4 0',
 speaking:'M3 36 Q1 15 15 14 Q23 -1 36 10 Q46 -4 61 10 Q92 4 92 34 L98 53 Q97 61 84 68 L74 97 L76 79 L56 82 L48 73 Q5 83 3 36 Z',
 emphasis:'M10 12 L28 12 L33 3 L37 13 L60 11 L65 4 L72 12 L90 13 L91 36 L97 45 L94 53 L98 88 L84 85 L76 96 L70 84 L56 85 L51 92 L43 83 L25 86 L16 97 L11 87 L5 90 L7 53 L2 46 L9 37 Z'
};
const bubbleImages=new Map();
function paintBubble(kind){
 const art=$('.speech-art'),image=bubbleImages.get(kind);
 art.width=800;art.height=Math.round(art.width*BUBBLES[kind].aspect);
 const c=art.getContext('2d');
 if(image?.naturalWidth){
  c.drawImage(image,0,0,art.width,art.height);
 }else{
  const shape=new Path2D(outlines[kind]);
  c.scale(art.width/100,art.height/100);
  c.fillStyle='rgba(255,255,255,.85)';c.fill(shape);
  c.lineJoin='round';c.strokeStyle='#111';c.lineWidth=2.4;c.stroke(shape);
  c.strokeStyle='#fff';c.lineWidth=.85;c.stroke(shape);
 }
}
const sprite=(box,extra='')=>`<svg class="ink-art ${extra}" viewBox="${box}" aria-hidden="true"><image href="./asset/ui.png" x="0" y="0" width="2560" height="4240"/></svg>`;
export function installDrawnUI(){
 const filters=document.createElementNS('http://www.w3.org/2000/svg','svg');filters.setAttribute('width','0');filters.setAttribute('height','0');filters.setAttribute('aria-hidden','true');filters.style.position='absolute';
 filters.innerHTML='<defs>'+[3,11,17,23].map((seed,i)=>`<filter id="gacha-ink-${i}" x="-6%" y="-7%" width="112%" height="114%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".025 .045" numOctaves="1" seed="${seed}" result="inkNoise"/><feDisplacementMap in="SourceGraphic" in2="inkNoise" scale="1.3" xChannelSelector="R" yChannelSelector="G"/></filter>`).join('')+'</defs>';
 document.body.prepend(filters);
 $('.counter').innerHTML=`<div class="drawn-count">${sprite('112 152 520 270','count-label')}<span class="count-label-en ink-art" hidden>PULLS</span><span class="drawn-number ink-art"><b id="count">0</b><small class="count-unit">번</small></span></div><div class="spending ink-art"><strong id="spent">-0원</strong></div>`;
 $('#ssr-settings').innerHTML=sprite('2080 3000 270 260');
 $('#settings').innerHTML=sprite('2085 3380 280 320');
 $('#language').innerHTML=sprite('2085 3800 270 205','lang-en')+'<span class="lang-ko ink-art" hidden>한</span>';
 const bubble=$('#speech');
 bubble.innerHTML='<canvas class="speech-art ink-art" aria-hidden="true"></canvas><div class="speech-body"><span id="speech-text"></span></div>';
 bubble.querySelector('canvas').addEventListener('contextrestored',()=>paintBubble(bubble.dataset.kind||'thought'));
 for(const [kind,{file}] of Object.entries(BUBBLES)){
  const image=new Image();
  image.onload=()=>{
   bubbleImages.set(kind,image);
   // A previous result may finish loading after a new one is already visible.
   if(bubble.dataset.kind===kind)paintBubble(kind);
  };
  image.src='./asset/'+file;
 }
 document.body.classList.add('drawn-ui');
}
export function syncDrawnUI(lang,kind='thought'){
 for(const [id,ko,en] of [['ssr-settings','가챠 교체','Swap prize'],['settings','경품 리스트','Prizes'],['language','English','한국어']]){const button=$('#'+id);button.setAttribute('aria-label',lang==='ko'?ko:en);button.title=lang==='ko'?ko:en;}
 $('.lang-en').toggleAttribute('hidden',lang!=='ko');$('.lang-ko').hidden=lang==='ko';
 $('.count-label').toggleAttribute('hidden',lang!=='ko');$('.count-label-en').hidden=lang==='ko';$('.count-unit').textContent=lang==='ko'?'번':'';
 const bubble=$('#speech'),style=BUBBLES[kind];
 if(bubble.dataset.kind!==kind){
  bubble.dataset.kind=kind;paintBubble(kind);
 }
 bubble.classList.toggle('excited',kind==='emphasis');
 for(const [key,value] of Object.entries(style.body))bubble.style.setProperty('--body-'+key,value+'%');
}
// A fixed body area, excluding the tail, keeps every line count on the same center.
// Measure only when text/size/font changes, not while the camera follows the pointer.
let speechFitKey='';
document.fonts?.ready.then(()=>{speechFitKey='';});
export function fitSpeechText(bubble,width,height){
 const text=$('#speech-text'),body=bubble.querySelector('.speech-body');
 const key=[bubble.dataset.kind,width,height,innerWidth,text.textContent].join('|');
 if(key===speechFitKey)return;speechFitKey=key;
 bubble.style.removeProperty('--speech-fit-font');
 let size=parseFloat(getComputedStyle(text).fontSize);
 while(size>10&&(text.scrollHeight>body.clientHeight+1||text.scrollWidth>body.clientWidth+1)){
  size=Math.max(10,size-.5);bubble.style.setProperty('--speech-fit-font',size+'px');
 }
}
