// Reads the video frame by frame, tracks the 33 points, and writes the finished MP4. Everything stays on the device.
import * as MB from '../vendor/mediabunny.min.js';
import {FilesetResolver,PoseLandmarker} from '../vendor/vision_bundle.js';
import {verticals,tiltTrack} from './persp.js';
const DIR=new URL('../vendor/',import.meta.url).href,SIZE={heavy:27704534,full:6438490,det:2958866};
// Errors written for the person: the page shows these as they are, and a generic line for all others.
export const avviso=t=>Object.assign(new Error(t),{name:'Avviso'});
const stop=s=>{if(s?.aborted)throw new DOMException('stop','AbortError')},tick=()=>new Promise(r=>setTimeout(r)),even=x=>Math.round(x/2)*2;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
async function bytes(name,add,signal){const r=await fetch(DIR+name,{signal}).catch(e=>{throw e.name==='AbortError'?e:avviso('Per la prima analisi serve la rete: devo scaricare il modello di tracciamento.')});if(!r.ok)throw avviso('Non riesco a scaricare il modello di tracciamento. Controlla la connessione e riprova.');if(!r.body){const b=new Uint8Array(await r.arrayBuffer());add(b.length);return b}
  const rd=r.body.getReader(),p=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;p.push(value);n+=value.length;add(value.length)}const o=new Uint8Array(n);let k=0;for(const v of p){o.set(v,k);k+=v.length}return o}
// The tracker wants detector + landmark model in one uncompressed zip, each part aligned.
function bundle(files){const enc=new TextEncoder(),tab=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0}),crc=b=>{let c=~0;for(let i=0;i<b.length;i++)c=tab[(c^b[i])&255]^(c>>>8);return ~c>>>0},parts=[],dir=[];let at=0;
  const push=b=>{parts.push(b);at+=b.length};
  for(const [name,data] of files){const n=enc.encode(name),c=crc(data),off=at,pad=(64-(at+30+n.length)%64)%64,x=pad&&pad<4?pad+64:pad,h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint32(14,c,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,n.length,true);h.setUint16(28,x,true);
    push(new Uint8Array(h.buffer));push(n);const e=new Uint8Array(x);if(x){const d=new DataView(e.buffer);d.setUint16(0,0xd935,true);d.setUint16(2,x-4,true)}push(e);push(data);dir.push([n,c,data.length,off])}
  const start=at;for(const [n,c,len,off] of dir){const h=new DataView(new ArrayBuffer(46));h.setUint32(0,0x02014b50,true);h.setUint16(4,20,true);h.setUint16(6,20,true);h.setUint32(16,c,true);h.setUint32(20,len,true);h.setUint32(24,len,true);h.setUint16(28,n.length,true);h.setUint32(42,off,true);push(new Uint8Array(h.buffer));push(n)}
  const size=at-start,h=new DataView(new ArrayBuffer(22));h.setUint32(0,0x06054b50,true);h.setUint16(8,dir.length,true);h.setUint16(10,dir.length,true);h.setUint32(12,size,true);h.setUint32(16,start,true);push(new Uint8Array(h.buffer));
  const o=new Uint8Array(at);let k=0;for(const p of parts){o.set(p,k);k+=p.length}return o}
const tasks={};
async function model(q,onProgress,signal){let task=tasks[q];if(!task){const total=SIZE[q]+SIZE.det;let got=0;const add=n=>{got+=n;onProgress(Math.min(1,got/total),got,total)};const [d,l]=await Promise.all([bytes('pose_detection.tflite',add,signal),bytes(`pose_landmark_${q}.tflite`,add,signal)]);task=tasks[q]=bundle([['pose_detector.tflite',d],['pose_landmarks_detector.tflite',l]])}
  const files={wasmLoaderPath:DIR+'vision_wasm_internal.js',wasmBinaryPath:DIR+'vision_wasm_internal.wasm'},make=del=>PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetBuffer:task.slice(),delegate:del},runningMode:'VIDEO',numPoses:1,outputSegmentationMasks:true,minPoseDetectionConfidence:.5,minTrackingConfidence:.5});
  const cpu=new URLSearchParams(location.search).get('cpu');if(!cpu)try{return await make('GPU')}catch(e){console.warn('GPU non disponibile, uso la CPU',e)}return make('CPU')}

export async function open(file){
  let input=null,vt=null,at=null,dur=0,fps=30,w,h,dec=false;
  try{input=new MB.Input({formats:MB.ALL_FORMATS,source:new MB.BlobSource(file)});vt=new URLSearchParams(location.search).get('seek')?null:await input.getPrimaryVideoTrack();at=await input.getPrimaryAudioTrack();if(vt){dur=await vt.computeDuration();fps=(await vt.computePacketStats(120)).averagePacketRate||30;w=await vt.getDisplayWidth();h=await vt.getDisplayHeight();dec=typeof VideoDecoder!=='undefined'&&await vt.canDecode()}}catch(e){console.warn('lettura diretta non riuscita',e)}
  let el=null;if(!dec){el=document.createElement('video');el.muted=true;el.playsInline=true;el.preload='auto';el.src=URL.createObjectURL(file);await new Promise((ok,no)=>{el.onloadeddata=ok;el.onerror=()=>no(avviso('Il telefono non riesce ad aprire questo video. Prova a registrarlo in formato “più compatibile” (H.264).'));setTimeout(()=>no(avviso('Il video non si apre. Prova con un altro file.')),20000)});w=el.videoWidth;h=el.videoHeight;dur=el.duration;fps=Math.min(fps,30)}
  if(!w||!dur)throw avviso('In questo file non trovo un video.');const k=Math.min(1,1920/Math.max(w,h));return {file,input,vt,at,dur,fps,W:even(w*k),H:even(h*k),el}}
async function* frames(v,stride,limit,signal){
  if(!v.el){const sink=new MB.CanvasSink(v.vt,{width:v.W,height:v.H,fit:'fill',poolSize:3});let n=0;for await(const f of sink.canvases()){stop(signal);if(f.timestamp>limit)break;if(f.timestamp>=-1e-3&&n++%stride===0)yield {img:f.canvas,t:Math.max(0,f.timestamp)}}return}
  const c=cv(v.W,v.H),x=c.getContext('2d'),st=stride/v.fps;for(let t=0;t<Math.min(limit,v.dur-.01);t+=st){stop(signal);await new Promise(r=>{const d=()=>{v.el.onseeked=null;r()};v.el.onseeked=d;v.el.currentTime=t+st*.3;setTimeout(d,3000)});x.drawImage(v.el,0,0,v.W,v.H);yield {img:c,t}}}

export async function track(v,{quality,onLoad,onFrame,signal}){
  const L=await model(quality,onLoad,signal);stop(signal);const limit=60.5,dur=Math.min(v.dur,60);let stride=Math.max(1,Math.round(v.fps/(quality==='heavy'?60:30)));while(dur*v.fps/stride>1500)stride++;
  const N=Math.ceil(dur*v.fps/stride),long=Math.max(v.W,v.H),k=640/long,dw=Math.round(v.W*k),dh=Math.round(v.H*k),D=cv(dw,dh),dx=D.getContext('2d',{willReadFrequently:false}),mw=dw>>1,mh=dh>>1,gk=720/long,G=cv(Math.round(v.W*gk),Math.round(v.H*gk)),gx=G.getContext('2d',{willReadFrequently:true});
  const T=[],P=[],masks=[],tl=[],every=Math.max(1,Math.floor(N/14));let i=0,lost=0,last=null,ms=-1;const t0=performance.now();
  try{for await(const f of frames(v,stride,limit,signal)){dx.drawImage(f.img,0,0,dw,dh);ms=Math.max(ms+1,Math.round(f.t*1000));let pt=null,mk=null;
    L.detectForVideo(D,ms,r=>{const l=r.landmarks?.[0];if(l){pt=new Float32Array(99);l.forEach((p,n)=>{pt[n*3]=p.x*v.W;pt[n*3+1]=p.y*v.H;pt[n*3+2]=p.visibility??1})}const s=r.segmentationMasks?.[0];if(s){const a=s.getAsFloat32Array(),sw=s.width,sh=s.height;mk=new Uint8Array(mw*mh);const fx=sw/mw,fy=sh/mh;for(let y=0;y<mh;y++){const yy=Math.min(sh-1,(y+.5)*fy|0)*sw;for(let x=0;x<mw;x++)mk[y*mw+x]=a[yy+Math.min(sw-1,(x+.5)*fx|0)]*255}}});
    if(!pt){lost++;pt=last?last.slice():null;if(pt)for(let n=2;n<99;n+=3)pt[n]*=.6}T.push(f.t);P.push(pt);masks.push(mk||masks.at(-1)||new Uint8Array(mw*mh));if(pt)last=pt;
    if(i%every===Math.floor(every/2)&&mk){gx.drawImage(f.img,0,0,G.width,G.height);const d=gx.getImageData(0,0,G.width,G.height).data,g=new Uint8Array(G.width*G.height);for(let q=0,z=0;q<g.length;q++,z+=4)g[q]=(d[z]*77+d[z+1]*150+d[z+2]*29)>>8;tl.push({t:f.t,v:verticals(g,G.width,G.height,mk,mw,mh)})}
    i++;const el=(performance.now()-t0)/1000;onFrame?.({i,N,img:f.img,pts:pt,left:i>8?el/i*Math.max(0,N-i):null});await tick()}}finally{L.close()}
  if(i<12)throw avviso('Il video è troppo corto: servono almeno un paio di secondi.');if(lost>i*.5)throw avviso('Non trovo una persona intera nel video. Inquadrati dalla testa ai piedi, con buona luce.');
  const first=P.find(p=>p),pts=new Float32Array(i*99);let pv=first;P.forEach((p,n)=>{pts.set(p||pv,n*99);if(p)pv=p});return {W:v.W,H:v.H,T,pts,masks,mw,mh,stride,limit,tilt:tiltTrack(tl,T),lost,cutAt60:v.dur>60.5}}

export async function render(v,rec,painter,{onProgress,signal,canvas}){
  if(typeof VideoEncoder==='undefined')return null;const W=canvas.width,H=canvas.height,opt={width:W,height:H,bitrate:1e7},codec=await MB.getFirstEncodableVideoCodec(['avc','hevc','vp9','av1'],opt);if(!codec)return null;
  const out=new MB.Output({format:new MB.Mp4OutputFormat({fastStart:'in-memory'}),target:new MB.BufferTarget()}),src=new MB.CanvasSource(canvas,{codec,bitrate:1e7,keyFrameInterval:2}),x=canvas.getContext('2d'),N=rec.T.length;out.addVideoTrack(src);
  let as=null,ac=null;if(v.at)try{ac=v.at.codec??await v.at.getCodec?.();if(['aac','mp3','opus'].includes(ac)){as=new MB.EncodedAudioPacketSource(ac);out.addAudioTrack(as)}}catch(e){as=null}
  await out.start();try{const audio=as?(async()=>{const s=new MB.EncodedPacketSink(v.at),meta={decoderConfig:await v.at.getDecoderConfig()};let n=0;for await(const p of s.packets()){stop(signal);if(p.timestamp<0)continue;if(p.timestamp>rec.T[N-1])break;await as.add(p,n++?undefined:meta)}as.close()})():Promise.resolve();audio.catch(()=>{});
    let i=0,img=null;const keep=cv(v.W,v.H),kx=keep.getContext('2d'),dt=(rec.T[N-1]-rec.T[0])/(N-1),END=5,E=Math.round(END*30),tot=N+E;
    for await(const f of frames(v,rec.stride,rec.limit,signal)){if(i>=N)break;painter.frame(x,i,f.img);if(i===N-1)kx.drawImage(f.img,0,0);await src.add(rec.T[i],(i<N-1?rec.T[i+1]-rec.T[i]:dt));i++;onProgress(i/tot);if(i%4===0)await tick()}
    const last=cv(W,H);last.getContext('2d').drawImage(canvas,0,0);const t1=rec.T[i-1]+dt;for(let e=0;e<E;e++){stop(signal);painter.end(x,e/30,last,keep);await src.add(t1+e/30,1/30);onProgress((N+e+1)/tot);if(e%4===0)await tick()}
    await audio;await out.finalize()}catch(e){await out.cancel().catch(()=>{});throw e}
  return new Blob([out.target.buffer],{type:'video/mp4'})}
