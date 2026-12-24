// Copy the displayed WebGL frame before any asynchronous image encoding.
// Save the scene shading, speech and statistics without game controls.
export async function captureGameFrame(canvas,overlays){
 const output=document.createElement('canvas');output.width=canvas.width;output.height=canvas.height;
 const ctx=output.getContext('2d');ctx.drawImage(canvas,0,0);
 const bounds=canvas.getBoundingClientRect(),wrapper=document.createElement('div');
 wrapper.setAttribute('xmlns','http://www.w3.org/1999/xhtml');
 wrapper.style.cssText=`position:relative;width:${bounds.width}px;height:${bounds.height}px;overflow:hidden;`;
 function copyStyles(source,target){
  const style=getComputedStyle(source);for(const key of style)target.style.setProperty(key,style.getPropertyValue(key));
  target.style.animation='none';target.style.transition='none';target.style.filter='none';
  [...source.children].forEach((child,i)=>copyStyles(child,target.children[i]));
 }
 // Freeze every layer before awaiting fonts or encoding. A replay or language
 // change during saving must not replace the current result's bubble.
 const background=wrapper.cloneNode(false);
 let speech=null;
 for(const element of overlays){
  if(!element)continue;
  const style=getComputedStyle(element);
  if(style.display==='none'||style.visibility==='hidden')continue;
  if(document.body.classList.contains('capsule-focus')&&element.matches('#speech,.counter'))continue;
  const clone=element.cloneNode(true);copyStyles(element,clone);
  const rect=element.getBoundingClientRect();
  const x=rect.left-bounds.left,y=rect.top-bounds.top;
  Object.assign(clone.style,{position:'absolute',left:x+'px',top:y+'px',right:'auto',bottom:'auto'});
  const art=element.querySelector('canvas.speech-art');
  if(art){
   // An SVG foreignObject neither copies canvas pixels nor reliably decodes
   // nested PNGs on mobile. Snapshot the visible artwork directly instead.
   const pixels=art.cloneNode(false);
   pixels.getContext('2d').drawImage(art,0,0);
   speech={pixels,x,y,width:rect.width,height:rect.height};
   clone.querySelector('.speech-art').remove();
   clone.style.opacity='1';
  }
  if(element.classList.contains('counter'))clone.style.opacity='1';
  (element.id==='scene-vignette'?background:wrapper).append(clone);
 }
 async function paintLayer(root){
  const markup=new XMLSerializer().serializeToString(root);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${bounds.width}" height="${bounds.height}" viewBox="0 0 ${bounds.width} ${bounds.height}"><foreignObject width="100%" height="100%">${markup}</foreignObject></svg>`;
  const layer=new Image();layer.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  await layer.decode();
  ctx.drawImage(layer,0,0,output.width,output.height);
 }
 if(background.childElementCount)await paintLayer(background);
 if(speech){
  ctx.save();
  ctx.scale(output.width/bounds.width,output.height/bounds.height);
  ctx.drawImage(speech.pixels,speech.x,speech.y,speech.width,speech.height);
  ctx.restore();
 }
 // Only the statistics atlas and fonts still need to be embedded.
 const embedded=new Map();
 async function dataURL(url){const resolved=new URL(url,document.baseURI).href;if(!embedded.has(resolved)){const blob=await (await fetch(resolved)).blob();embedded.set(resolved,await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);}));}return embedded.get(resolved);}
 for(const image of wrapper.querySelectorAll('img,image')){const attr=image.localName==='image'?'href':'src',url=image.getAttribute(attr);if(url&&!url.startsWith('data:'))image.setAttribute(attr,await dataURL(url));}
 const font=document.createElement('style');font.textContent=`@font-face{font-family:GachaPixel;src:url('${await dataURL('./asset/neodgm.woff2')}') format('woff2');font-weight:400}@font-face{font-family:GachaHand;src:url('${await dataURL('./asset/gacha-hand.woff2')}') format('woff2');font-weight:400}`;wrapper.prepend(font);
 await paintLayer(wrapper);
 return output;
}
