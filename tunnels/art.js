'use strict';
const existingMedia={"01_tjay_live360.mp4": "spheres/01_tjay_live360.mp4", "02_untitled_live360.mp4": "spheres/02_untitled_live360.mp4", "03_qori_boyfriend.mp3": "audio/03_qori_boyfriend.mp3", "03_qori_surge_live360.mp4": "spheres/03_qori_surge_live360.mp4", "04_vampvxy_bad_bitches_pt2.mp3": "audio/04_vampvxy_bad_bitches_pt2.mp3", "04_vampvxy_live360.mp4": "spheres/04_vampvxy_live360.mp4", "05_mawrprexy_live360.mp4": "spheres/05_mawrprexy_live360.mp4", "05_mawrprexy_solo_run.mp3": "audio/05_mawrprexy_solo_run.mp3", "06_caticvnt_finale.mp3": "audio/06_caticvnt_finale.mp3", "06_caticvnt_live360.mp4": "spheres/06_caticvnt_live360.mp4", "flyer_noaboa_torn.webp": "real/flyer_noaboa_torn.webp", "flyer_vroom_torn.webp": "real/flyer_vroom_torn.webp", "gloria-hallelujah-400.woff2": "../assets/fonts/gloria-hallelujah-400.woff2", "jetbrains-mono-500.woff2": "../assets/fonts/jetbrains-mono-500.woff2", "middle-arch-surge.webp": "stills/middle-arch-surge.webp", "saira-condensed-900.woff2": "../assets/fonts/saira-condensed-900.woff2", "tunnel_concrete_wall.webp": "real/tunnel_concrete_wall.webp"};
const $=id=>document.getElementById(id),media=name=>existingMedia[name]||'media/'+name;
function gpu(el,vert,frag){
 const g=el.getContext('webgl',{alpha:el.id==='case',antialias:el.id==='case',premultipliedAlpha:false});
 if(!g)return null;
 const p=g.createProgram();
 for(const [type,src] of [[g.VERTEX_SHADER,vert],[g.FRAGMENT_SHADER,frag]]){
 const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);
 if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(p,s)}
 g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);
 g.attr=(name,n,stride,offset)=>{let k=g.getAttribLocation(p,name);g.enableVertexAttribArray(k);g.vertexAttribPointer(k,n,g.FLOAT,false,stride,offset)};
 g.u=(name,...args)=>g['uniform'+args.length+'f'](g.getUniformLocation(p,name),...args);
 g.tex=image=>{let t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);for(let a of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,a,g.CLAMP_TO_EDGE);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);if(image){g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)}return t};
 g.fit=(w=el.clientWidth,h=el.clientHeight)=>{let d=Math.min(devicePixelRatio,2,1800/Math.max(1,w,h));w=Math.max(1,Math.round(w*d));h=Math.max(1,Math.round(h*d));if(el.width!==w||el.height!==h){el.width=w;el.height=h;g.viewport(0,0,w,h)}g.u('aspect',w/h)};
 return g
}
const caseKeys=['front','back',...worlds.flatMap(set=>['inside'+set.key,'label'+set.key])];
const caseVersions={front:'jacket3',back:'pit2',inside:'qori4',inside05:'frontrow1'};
const caseURL=key=>media(key+'.webp')+(caseVersions[key]?'?v='+caseVersions[key]:'');
const sheet=new Image();
sheet.fetchPriority='high';
sheet.src=media('case-sheet.webp');
function previewCase(){
 const box=$('caseStill');
 if(box.hidden)return;
 const open=scene==='open';
 box.classList.toggle('spread',open);
 function face(el,key){
  const i=caseKeys.indexOf(key);
  if(sheet.complete&&!sheet.naturalWidth){
   el.style.background='center / cover url("'+caseURL(key)+'")';
  }else el.style.backgroundPosition=(i%4)*100/3+'% '+Math.floor(i/4)*100/3+'%';
 }
 face(box.firstElementChild,open?'inside'+world.key:flipCase?'back':'front');
 if(open)face(box.lastElementChild,'label'+world.key);
}
async function geometry(){
 if(typeof DecompressionStream==='function'){
  try{
   const packed=await fetch(media('case-gzip.bin'),{priority:'high'});
   if(packed.ok){
    const raw=await new Response(packed.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    if(raw.byteLength===parts.clearLid.reduce((a,b)=>a+b)*24)return raw
   }
  }catch{/* Older browsers can still read the uncompressed model. */}
 }
 const raw=await fetch(media('jewel.bin'));
 if(!raw.ok)throw Error('Case geometry unavailable');
 return raw.arrayBuffer()
}
let flipCase=false, tiltX=0,tiltY=0, spinAt=-5000;
async function buildCase(){
 const el=$('case'),v=[
 'attribute vec3 pos,nor;uniform float aspect,lid,move,turn,spin;uniform vec2 tilt;varying vec3 n,q,u;',
 'mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}',
 'void main(){vec3 p=pos;u=p;n=nor;float a=move*lid*3.064;',
 'p.x+=.487;p.z-=.034;p.xz=rot(a)*p.xz;n.xz=rot(a)*n.xz;p.z+=.034;p.x-=.487*(1.-move);',
 'float r=(1.-move)*.149+.021+tilt.x*.08;p.xy=rot(r)*p.xy;n.xy=rot(r)*n.xy;',
 'r=turn*3.14159+.13+tilt.x*.26;p.xz=rot(r)*p.xz;n.xz=rot(r)*n.xz;',
 'r=-.21+move*.16+tilt.y*.21;p.yz=rot(r)*p.yz;n.yz=rot(r)*n.yz;q=p;',
 'float s=mix(1.20*min(aspect,1.),min(.829*aspect,1.36),move);float z=1.-p.z*.31;',
 'gl_Position=vec4(p.x*s/aspect,p.y*s,-p.z*.46,z);}'].join('\n');
 const f=[
 'precision highp float;varying vec3 n,q,u;uniform float id,spin;uniform sampler2D tex;',
 'void main(){vec3 N=normalize(n);vec3 eye=normalize(vec3(0.,0.,3.2)-q);vec3 R=reflect(-eye,N);',
 'vec2 uv=vec2((u.x-.038)/1.011,-u.y/.955);if(id==2.)uv.x=-uv.x;if(id==3.)uv=vec2(-u.x/1.11,-u.y);',
 'vec2 d=u.xy-vec2(.04,0.);float r=length(d);float a=atan(d.y,d.x);',
 'if(id==4.)uv=vec2(cos(a+spin),-sin(a+spin))*r/.93;',
 'float bar=R.x+.52*R.y;float shine=pow(max(0.,1.-abs(bar+.27)),9.)+.66*pow(max(0.,1.-abs(bar-.35)),26.);',
 'float edge=pow(1.-abs(dot(N,eye)),3.);vec3 col=vec3(.025,.024,.027);float alpha=1.;',
 'if(id>0.&&id<5.)col=texture2D(tex,uv+.5).rgb*.98+shine*.065;',
 'if(id==5.){col=vec3(.43)+.143*cos(vec3(0.,2.1,4.2)+a*5.+R.x*13.+r*80.)+.19*sin(9.*a+R.y*6.)+.065*sin(3200.*r);if(r>.5||r<.06)col=vec3(.4);col+=shine*.45;}',
 'if(id==6.){col=vec3(.11)+.32*abs(N.x)+.13*shine;}',
 'if(id>=7.){float l=abs(dot(N,eye));float scratch=fract(sin(dot(floor(u.xy*vec2(70.,2500.)),vec2(12.9898,78.233)))*43758.54);',
 'col=vec3(.78,.83,.88);alpha=(id==7.?.017:.22)+.19*shine+edge*.7+.1*step(.997,scratch);}',
 'if(id==0.)col+=.09*shine;gl_FragColor=vec4(col,alpha);}'].join('\n');
 const g=gpu(el,v,f);
 if(!g)return null;
 const [buf]=await Promise.all([geometry(),sheet.decode()]);
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,buf,g.STATIC_DRAW);g.attr('pos',3,24,0);g.attr('nor',3,24,12);
 // The small sheet makes every side of every disc usable on the first draw.
 // Upgrade only the visible faces, without holding up animation or other discs.
 const textures=new Map(),requested=new Set();
 const tile=document.createElement('canvas');tile.width=tile.height=sheet.width/4;
 const ctx=tile.getContext('2d');
 let revision=0;
 function texture(key){
  if(key==='inside'||key==='label')key+=world.key;
  let i=caseKeys.indexOf(key);
  if(i<0){key='front';i=0}
  if(!textures.has(key)){
   const n=tile.width;
   ctx.drawImage(sheet,(i%4)*n,Math.floor(i/4)*n,n,n,0,0,n,n);
   textures.set(key,g.tex(tile))
  }
  return textures.get(key)
 }
 function sharpen(key){
  if(requested.has(key))return;
  requested.add(key);
  const image=new Image();image.fetchPriority='low';image.src=caseURL(key);
  image.decode().then(()=>{
   const old=textures.get(key);
   textures.set(key,g.tex(image));if(old)g.deleteTexture(old);
   revision++
  }).catch(()=>{/* Keep this face's preview if the large file is unavailable. */})
 }
 g.enable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA);
 let t=0,m=0,x=0,y=0,prev=0,last='';
 return now=>{const dt=Math.min(300,now-prev);prev=now;
 if(scene==='open'){sharpen('inside'+world.key);sharpen('label'+world.key)}
 else sharpen(flipCase?'back':'front');
 const approach=(a,b,ms)=>a+Math.sign(b-a)*Math.min(Math.abs(a-b),dt/ms);
 t=approach(t,+flipCase,reduce?1:640);m=approach(m,scene==='open'&&t===0?1:0,reduce?1:830);
 const ease=k=>.5-.5*Math.cos(Math.PI*k);
 x+=(tiltX-x)*.12;y+=(tiltY-y)*.12;const sig=[revision,world.key,x.toFixed(3),y.toFixed(3),m,t,el.clientWidth,el.clientHeight,now-spinAt<950?now:0].join('/');
 if(sig===last)return;last=sig;g.fit();g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 g.u('tilt',x,y);g.u('turn',ease(t));g.u('move',ease(m));g.u('spin',reduce?0:Math.max(0,1-(now-spinAt)/880)**2*12.566);
 for(const [id,tag] of ['tray','front','inside','back','label','silver','ridge','clearLid','edge','clear'].entries()){
 g.u('id',id);g.u('lid',+['front','inside','clearLid','edge'].includes(tag));g.bindTexture(g.TEXTURE_2D,texture(tag));g.depthMask(id<7);g.drawArrays(g.TRIANGLES,...parts[tag])}g.depthMask(true)}
}
