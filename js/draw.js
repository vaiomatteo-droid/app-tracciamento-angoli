// Everything that is painted on the video: dimmed room, target outline, skeleton, numbered callouts, glass panel, closing card.
import {clamp,it,median} from './mathx.js';import {judge} from './moves.js';
export const W=1080,H=1920;
const COL={ok:'#2ee699',off:'#ff9e29',bad:'#ff3d8c',inc:'#bdc9e0',shown:'#bdc9e0',na:'#7f8aa3',none:'#f5f7ff'},DN='#9985ff',UP='#6bd1ff',GR='#b3bfd6',INK='#0d0f17';
const rgba=(h,a)=>`rgba(${parseInt(h.slice(1,3),16)},${parseInt(h.slice(3,5),16)},${parseInt(h.slice(5,7),16)},${a})`;
const ease=t=>1-(1-clamp(t,0,1))**3,col=s=>COL[s]||COL.none,scol=x=>x>=90?COL.ok:x>=70?COL.off:COL.bad;
const font=(c,w,s)=>{c.font=`${w} ${s}px "Saira Condensed","Arial Narrow",sans-serif`};
export const T=(c,s,x,y,size,color='#fff',w=600,al='left',a=1)=>{font(c,w,size);c.textAlign=al;c.textBaseline='alphabetic';c.fillStyle=color;const g=c.globalAlpha;c.globalAlpha=g*a;c.fillText(s,x,y);c.globalAlpha=g;return c.measureText(s).width};
const wid=(c,s,size,w)=>{font(c,w,size);return c.measureText(s).width};
const fit=(c,s,max,size,w)=>{while(size>18&&wid(c,s,size,w)>max)size-=2;return size};
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,Math.max(w,0),Math.max(h,0),Math.min(r,Math.max(w,0)/2,Math.max(h,0)/2))};
const dot=(c,x,y,r,f)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=f;c.fill()};
const seg=(c,a,b,color,w)=>{c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.stroke()};
const arc=(c,x,y,r,f,color,w)=>{c.beginPath();c.arc(x,y,r,.78*Math.PI,(.78+1.44*f)*Math.PI);c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.stroke()};
const cv=(w,h)=>{const k=document.createElement('canvas');k.width=w;k.height=h;return k};
const SEG=[['sh','ear'],['sh','el'],['el','wr'],['wr','ix'],['an','he'],['he','to'],['sh','hip'],['kn','an'],['hip','kn']];

export function icon(c,k,n,x,y,r,color){dot(c,x,y,r+4,'rgba(10,13,23,.9)');dot(c,x,y,r,color);c.fillStyle=INK;
  if(k==='lower'){c.beginPath();c.moveTo(x-r*.5,y-r*.1);c.lineTo(x+r*.5,y-r*.1);c.lineTo(x,y+r*.55);c.fill();c.fillRect(x-r*.16,y-r*.55,r*.32,r*.5)}
  else if(k==='hold'){c.fillRect(x-r*.42,y-r*.45,r*.28,r*.9);c.fillRect(x+r*.14,y-r*.45,r*.28,r*.9)}
  else T(c,String(n),x,y+r*.52,r*1.5,INK,800,'center')}

export class Painter{
  constructor(A,rec){ // rec: {W,H,masks,mw,mh}
    this.A=A;this.rec=rec;const {m,reps,checks}=A,N=m.N;this.k60=60/m.fps;
    // where the body goes on the canvas
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const ks=[0,7,8,11,12,...(A.E.front?[13,14,15,16,19,20,23,24,25,26,27,28,31,32]:[m.S.el,m.S.wr,m.S.ix,m.S.hip,m.S.kn,m.S.an,m.S.he,m.S.to])];
    const xs=[],ys=[];for(let i=0;i<N;i+=2)for(const k of ks)if(m.V[k][i]>.5){xs.push(m.P[k][0][i]);ys.push(m.P[k][1][i])}
    xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);const q=(a,f)=>a[Math.round(f*(a.length-1))],bodyH=q(ys,.998)-q(ys,.002),bodyW=q(xs,.998)-q(xs,.002);
    x0=q(xs,.002);x1=q(xs,.998);y0=q(ys,.002);y1=q(ys,.998);const px=Math.max(bodyH,bodyW)*.055;x0-=px;x1+=px;y0-=px*1.7;y1+=px*.7;
    this.side=!((x1-x0)/(y1-y0)>.72||A.ex==='bench'||A.ex==='pushup');
    const R=this.side?{x:22,y:196,w:694,h:1690,vw:736,vh:H}:{x:26,y:200,w:1028,h:706,vw:W,vh:930};this.R=R;
    const cover=Math.max(R.vh/rec.H,R.vw/rec.W),s=Math.min(R.w/(x1-x0),R.h/(y1-y0),cover*1.7);let ox=R.x+(R.w-(x1-x0)*s)/2-x0*s,oy=R.y+(R.h-(y1-y0)*s)/2-y0*s;
    if(rec.W*s>=R.vw)ox=clamp(ox,R.vw-rec.W*s,0);if(rec.H*s>=R.vh)oy=clamp(oy,R.vh-rec.H*s,0);this.v={s,ox,oy};
    this.card=this.side?{x:736,y:14,w:330,h:1892}:{x:14,y:944,w:1052,h:962};
    this.st=[];this.sc=new Float64Array(N);let cur=100;const f=1-(1-.16)**this.k60;
    for(let i=0;i<N;i++){let j=0;reps.forEach((r,n)=>{if(i>=r.s0)j=n});const r=reps[j],o={j,c:{}};let lost=0;
      for(const c of checks){const d=r.j[c.k];if(d.st==='na'){o.c[c.k]={v:null,st:'na',why:d.why};continue}
        if(i>=c.at(r)&&i>=r.s0){o.c[c.k]={v:d.v,st:d.st,done:true};if(!c.shown){const w=c.half?2:4;lost+=d.st==='off'?w:d.st==='bad'?(c.bad<0?w:2*w):0}}
        else{const v=c.live(m,i,r);o.c[c.k]={v,st:c.shown?'shown':c.early&&v!=null&&i>=r.s0?judge(c,v,c.unit==='cm'?2:5):null}}}
      o.score=r.max?Math.round(100*(1-lost/r.max)):100;this.st.push(o);cur=!i||this.st[i-1].j!==j?100:cur+(o.score-cur)*f;this.sc[i]=Math.abs(cur-o.score)<.5?o.score:cur}
    this.lo=Math.min(...m.s);this.hi=Math.max(...m.s);this.vm=Math.max(...Array.from(m.v,Math.abs))||1;
    this.pl=cv(W,H);this.sm=cv(46,82);this.gl=cv(24,136);if(rec.masks){this.mk=cv(rec.mw,rec.mh);this.mi=new ImageData(rec.mw,rec.mh)}
    this.pos={};this.msgs=this.messages()}
  to(p){return [p[0]*this.v.s+this.v.ox,p[1]*this.v.s+this.v.oy]}
  pt(j,i,O){const {m}=this.A,k=(O?m.O:m.S)[j];return this.to([m.P[k][0][i],m.P[k][1][i]])}
  messages(){const {reps,checks,E}=this.A,out=[];reps.forEach((r,n)=>{
      const ev=[...new Set([r.b,...checks.filter(c=>r.j[c.k].v!=null).map(c=>Math.min(Math.max(c.at(r),r.b),this.A.m.N-1))])].sort((a,b)=>a-b);
      for(const e of ev){const known=checks.filter(c=>!c.shown&&r.j[c.k].v!=null&&c.at(r)<=e&&c.cue),rank=c=>({bad:4,off:3,inc:1}[r.j[c.k].st]||0)*(c.half?.5:1),b=known.sort((x,y)=>rank(y)-rank(x))[0];
        const k=b&&rank(b)?[...b.cue(r.j[b.k].v,r.j[b.k].st,r.j[b.k].x),r.j[b.k].st]:known.length?['BUONA, COSÌ','Nessun errore finora in questa ripetizione','ok']:null;
        if(k&&(!out.length||out.at(-1).k[0]!==k[0]||out.at(-1).k[1]!==k[1]))out.push({at:e,k})}});
    const f=reps[0];out.unshift({at:-99,k:f.start==null?['PRIMA RIPETIZIONE','Inizio tagliato: quella fase non si misura','inc']:[E.name.toUpperCase(),'Guarda i numeri: si aggiornano mentre ti muovi','inc']});return out}
  scene(c,img){const {v,rec,R}=this;const s=this.sm.getContext('2d');s.imageSmoothingEnabled=true;s.drawImage(img,0,0,rec.W,rec.H,-6,-10,58,102);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.globalCompositeOperation='source-over';c.globalAlpha=1;c.fillStyle='#10131c';c.fillRect(0,0,W,H);c.drawImage(this.sm,0,0,W,R.vh);
    c.save();c.beginPath();c.rect(0,0,W,R.vh);c.clip();c.drawImage(img,v.ox,v.oy,rec.W*v.s,rec.H*v.s);
    if(this.mk){c.globalCompositeOperation='saturation';c.globalAlpha=.72;c.fillStyle='#808080';c.fillRect(0,0,W,R.vh);c.globalAlpha=1;c.globalCompositeOperation='multiply';c.fillStyle='#9aa6c4';c.fillRect(0,0,W,R.vh);
      const [cx,cy]=this.side?[380,1240]:[540,640],g=c.createRadialGradient(cx,cy,60,cx,cy,this.side?1050:760);g.addColorStop(0,'#f4f4f4');g.addColorStop(.45,'#b0b0b0');g.addColorStop(1,'#5c5c5c');c.fillStyle=g;c.fillRect(0,0,W,R.vh)}
    c.restore()}
  person(c,img,i){const {rec,v,R}=this;if(!this.mk)return;const n=rec.masks.length,a=rec.masks[Math.max(0,i-1)],b=rec.masks[i],d=rec.masks[Math.min(n-1,i+1)],o=this.mi.data;
    for(let k=0,q=3;k<b.length;k++,q+=4){const t=(a[k]+2*b[k]+d[k])/4;o[q]=t<70?0:t>190?255:(t-70)*2.125}
    this.mk.getContext('2d').putImageData(this.mi,0,0);const p=this.pl.getContext('2d');p.globalCompositeOperation='copy';p.imageSmoothingEnabled=true;p.imageSmoothingQuality='high';p.drawImage(this.mk,v.ox,v.oy,rec.W*v.s,rec.H*v.s);p.globalCompositeOperation='source-in';p.drawImage(img,v.ox,v.oy,rec.W*v.s,rec.H*v.s);
    c.save();c.beginPath();c.rect(0,0,W,R.vh);c.clip();c.drawImage(this.pl,0,0);c.restore()}
  boneCol(a,b,s,O){const B=O&&this.A.E.bonesO||this.A.E.bones,k=B[`${a}-${b}`]||B[`${b}-${a}`];return {k,color:k&&s.c[k]?(s.c[k].st==='na'?COL.inc:col(s.c[k].st)):COL.none,strong:k&&s.c[k]&&!['shown','na'].includes(s.c[k].st)}}
  glow(c,i,s){c.save();c.globalCompositeOperation='lighter';for(const O of this.A.E.front?[0,1]:[0])for(const [a,b] of SEG){const q=this.boneCol(a,b,s,O);if(!q.strong||q.color===COL.none||a==='he'||b==='he')continue;const A=this.pt(a,i,O),B=this.pt(b,i,O);for(let w=104;w>14;w-=9)seg(c,A,B,rgba(q.color,.028+.0022*(104-w)/9),w)}c.restore()}
  // the athlete's own outline, moved to the target depth
  outline(i){const {m,reps,E}=this.A,{rec}=this;if(!E.legs3d||!this.mk||m.cal.mode!=='stand')return null;const r=reps.reduce((a,r)=>Math.abs(r.b-i)<Math.abs(a.b-i)?r:a),e0=r.j.depth.v;if(e0==null)return null;
    const k=m.J.kn[i],h=m.J.hip[i],L=Math.hypot(h[0]-k[0],h[1]-k[1],h[2]-k[2]),e=m.elev(i),e2=e>=60?e:60*(e-e0)/(60-e0),hz=[h[0]-k[0],h[2]-k[2]],hn=Math.hypot(...hz)||1,er=e2/57.29578;
    const t=e>=60?h:[k[0]+L*Math.cos(er)*hz[0]/hn,k[1]+L*Math.sin(er),k[2]+L*Math.cos(er)*hz[1]/hn],pk=m.project(k,i),ph=m.project(h,i),p2=m.project(t,i),{mw,mh}=rec,sx=mw/rec.W,sy=mh/rec.H,M=rec.masks[i],S=m.S;
    const q=n=>[m.P[S[n]][0][i]*sx,m.P[S[n]][1][i]*sy],nose=[m.P[0][0][i]*sx,m.P[0][1][i]*sy],hip=q('hip'),sh=q('sh'),u=mw/270,cs=[[[hip[0]*.8+sh[0]*.2,hip[1]*.8+sh[1]*.2],sh,27],[sh,q('ear'),17],[q('ear'),nose,20],[sh,q('el'),13],[q('el'),q('wr'),12],[q('wr'),q('ix'),12],[hip,q('kn'),22],[q('kn'),q('an'),14],[q('he'),q('to'),11]].map(([a,b,r])=>({a,d:[b[0]-a[0],b[1]-a[1]],l:(b[0]-a[0])**2+(b[1]-a[1])**2+1e-6,r:r*u}));
    const O=new Float32Array(mw*mh),dl=[(p2[0]-ph[0])*sx,(p2[1]-ph[1])*sy],o=[(ph[0]-pk[0])*sx,(ph[1]-pk[1])*sy],g=[(p2[0]-pk[0])*sx,(p2[1]-pk[1])*sy],n2=o[0]**2+o[1]**2||1,zr=(g[0]*o[0]+g[1]*o[1])/n2,zi=(g[1]*o[0]-g[0]*o[1])/n2,K=[pk[0]*sx,pk[1]*sy];
    const put=(x,y)=>{const X=Math.round(x),Y=Math.round(y);if(X>0&&Y>0&&X<mw-1&&Y<mh-1){const c=Y*mw+X;O[c]=1;O[c+1]=1;O[c+mw]=1}};
    for(let y=0;y<mh;y++)for(let x=0;x<mw;x++){if(M[y*mw+x]<128)continue;let b=1e9,w=0;for(let n=0;n<9;n++){const c=cs[n],a=x-c.a[0],z=y-c.a[1],f=clamp((a*c.d[0]+z*c.d[1])/c.l,0,1),d=Math.hypot(a-f*c.d[0],z-f*c.d[1])/c.r;if(d<b){b=d;w=n}}
      if(w<6)put(x+dl[0],y+dl[1]);else if(w===6){const a=x-K[0],z=y-K[1];put(K[0]+zr*a-zi*z,K[1]+zi*a+zr*z)}else put(x,y)}
    const B=blur(blur(O,mw,mh,3),mw,mh,3),path=contour(B,mw,mh,.42);return {path:path.map(p=>this.to([(p[0]+.5)/sx,(p[1]+.5)/sy])),p2:this.to(p2),pk:this.to(pk)}}
  mid2(k,n){const {m}=this.A,[a,b]=k==='shM'?[11,12]:[23,24];return this.to([(m.P[a][0][n]+m.P[b][0][n])/2,(m.P[a][1][n]+m.P[b][1][n])/2])}
  spot(c,i){const E=this.A.E,s=c.spot,P=j=>this.pt(j,i),d=this.A.m.dir,mid=(...a)=>a.reduce((t,p)=>[t[0]+p[0]/a.length,t[1]+p[1]/a.length],[0,0]);let a,v;
    if(s==='hipM')return [this.mid2(s,i),[0,1],118];if(s==='shM')return [this.mid2(s,i),[0,-1],E.frontal?-86:98];if(c.side==='O')return [this.pt(s,i,1),[1,-.12],98];
    if(Array.isArray(s)){const [p,q]=s.map(P);a=[p[0]*.5+q[0]*.5,p[1]*.5+q[1]*.5];const n=Math.hypot(q[0]-p[0],q[1]-p[1])||1;v=[-(q[1]-p[1])/n,(q[0]-p[0])/n];const k=s.join('-'),Q=k==='sh-hip'?mid(P('wr'),P('kn')):k==='hip-kn'?mid(P('sh'),P('wr')):P('hip');if((a[0]-Q[0])*v[0]+(a[1]-Q[1])*v[1]<0)v=[-v[0],-v[1]];return [a,v,128]}
    a=P(s);const def={kn:[d,-.25],el:[-d,.2],he:[-d*.9,-.4],to:[d*.75,-.75],wr:[d*.9,-.3],hip:[-d,.1],sh:[-d*.75,-.65],ear:[-d*.85,-.5]}[s]||[d,0],nb={kn:['hip','an'],el:['sh','wr'],hip:['sh','kn']}[s];v=def;
    if(E.front)v={sh:[-1,.5],kn:[-1,-.12],el:[-1,.1],wr:[-1,-.2],hip:[-1,.1],ear:[-1,-.9]}[s]||v;
    else if(nb){const m=mid(...nb.map(P)),w=[a[0]-m[0],a[1]-m[1]],g=Math.hypot(...w),k=clamp((g-12)/40,0,1);v=[v[0]*(1-k)+w[0]/(g||1)*k,v[1]*(1-k)+w[1]/(g||1)*k]}
    const n=Math.hypot(...v)||1;return [a,[v[0]/n,v[1]/n],98]}
  body(c,i,s){const {m,E,checks,reps}=this.A,R=this.R,near=reps.reduce((a,r)=>Math.abs(r.b-i)<Math.abs(a.b-i)?r:a),sec=(i-near.b)/m.fps,al=clamp((.6-Math.abs(sec))/.2,0,1),main=checks.find(q=>q.k===E.main),ms=s.c[E.main],o=this.outline(i);
    c.lineJoin='round';
    if(o&&o.path.length>20){c.beginPath();o.path.forEach((p,n)=>n?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=`rgba(255,255,255,${.05+.05*al})`;c.fill();c.strokeStyle=`rgba(255,255,255,${.4+.42*al})`;c.lineWidth=3.5;c.stroke()}
    if(m.cal.mode==='stand'&&(this.A.ex==='deadlift'||this.A.ex==='press'||this.A.o.bar)){const x=m.mid(i),z=m.cal.zm[i],a=this.to(m.project([x,0,z],i)),b=this.to(m.project([x,2.15,z],i));c.setLineDash([3,15]);seg(c,a,b,'rgba(255,255,255,.75)',5);c.setLineDash([])}
    if(this.A.ex==='pushup'){c.setLineDash([14,12]);seg(c,this.pt('sh',i),this.pt('an',i),'rgba(255,255,255,.7)',4);c.setLineDash([])}
    const tj=E.trail,tr=n=>tj==='shM'||tj==='hipM'?this.mid2(tj,n):this.pt(tj,n),len=Math.round(.7*m.fps);for(let n=Math.max(1,i-len);n<=i;n++)seg(c,tr(n-1),tr(n),rgba(m.v[n]<0?DN:UP,.75*(1-(i-n)/len)**1.4),8);
    if(o&&al>0&&ms.v>.5){const h=this.pt('hip',i),d=[o.p2[0]-o.pk[0],o.p2[1]-o.pk[1]],n=Math.hypot(...d)||1;c.globalAlpha=al;c.beginPath();c.moveTo(...o.pk);c.lineTo(...h);c.lineTo(...o.p2);c.closePath();c.fillStyle=rgba(col(ms.st),.38);c.fill();c.setLineDash([14,10]);seg(c,[o.pk[0]-d[0]/n*60,o.pk[1]-d[1]/n*60],[o.p2[0]+d[0]/n*70,o.p2[1]+d[1]/n*70],'#fff',4);c.setLineDash([]);c.beginPath();c.arc(o.p2[0],o.p2[1],19,0,7);c.strokeStyle='#fff';c.lineWidth=5;c.stroke();c.globalAlpha=1}
    // seen from the front: where each knee should be, over the line of its foot, and the middle of the feet
    if(E.frontal&&m.F3){const g=.35+.6*al,mx=(m.F3.R[i].a[0]+m.F3.L[i].a[0])/2,a=this.to(m.project([mx,0,m.cal.zm[i]],i)),h=this.mid2('hipM',i);c.setLineDash([3,15]);seg(c,a,[a[0]+(this.to(m.project([mx,1,m.cal.zm[i]],i))[0]-a[0])*.9,h[1]+30],`rgba(255,255,255,${g})`,5);c.setLineDash([]);
      for(const [z,O] of [['R',0],['L',1]]){const q=m.F3[z][i],st=s.c['knee'+z],f=this.to(m.project([q.line,0,q.z],i)),k=this.to(m.project([q.line,q.k[1],q.z],i)),kn=this.pt('kn',i,O),an=this.pt('an',i,O);if(al>0&&st?.v>1){c.globalAlpha=al;c.beginPath();c.moveTo(...an);c.lineTo(...kn);c.lineTo(...k);c.closePath();c.fillStyle=rgba(col(st.st),.4);c.fill();c.globalAlpha=1}
        c.setLineDash([14,10]);seg(c,f,[k[0],k[1]-46],`rgba(255,255,255,${g})`,4);c.setLineDash([]);if(al>0){c.globalAlpha=al;c.beginPath();c.arc(k[0],k[1],19,0,7);c.strokeStyle='#fff';c.lineWidth=5;c.stroke();c.globalAlpha=1}}}
    // target forearm, for the lifts judged on the elbow
    if(main.spot==='el'&&al>0)for(const O of E.front?[0,1]:[0]){const S=this.pt('sh',i,O),L=this.pt('el',i,O),w=this.pt('wr',i,O),l=Math.hypot(w[0]-L[0],w[1]-L[1]),a0=Math.atan2(S[1]-L[1],S[0]-L[0]),a1=Math.atan2(w[1]-L[1],w[0]-L[0]);let d=a1-a0;d=Math.atan2(Math.sin(d),Math.cos(d));const t=a0+Math.sign(d||1)*main.good/57.29578;if(main.low?ms.v>main.good:ms.v<main.good){c.globalAlpha=al;c.beginPath();c.moveTo(...L);c.arc(L[0],L[1],l*.62,a1,t,Math.sign(d)*(Math.abs(d)-main.good/57.29578)>0);c.closePath();c.fillStyle=rgba(col(ms.st),.35);c.fill();c.setLineDash([14,10]);seg(c,L,[L[0]+l*Math.cos(t),L[1]+l*Math.sin(t)],'#fff',5);c.setLineDash([]);c.globalAlpha=1}}
    const sides=E.front?[0,1]:[0];for(const O of sides)for(const [a,b] of SEG)seg(c,this.pt(a,i,O),this.pt(b,i,O),'rgba(8,10,18,.55)',this.boneCol(a,b,s,O).strong?18:14);
    if(E.front){seg(c,this.pt('sh',i,0),this.pt('sh',i,1),COL.none,7);seg(c,this.pt('hip',i,0),this.pt('hip',i,1),COL.none,7)}
    for(const O of sides)for(const [a,b] of SEG){const q=this.boneCol(a,b,s,O);seg(c,this.pt(a,i,O),this.pt(b,i,O),q.color,q.strong?11.5:7)}
    for(const O of sides){for(const j of ['ear','ix','he','to']){const p=this.pt(j,i,O);dot(c,...p,9,'rgba(8,10,18,.7)');dot(c,...p,6,'#fff')}for(const j of ['sh','el','wr','hip','kn','an']){const p=this.pt(j,i,O);dot(c,...p,16,'rgba(8,10,18,.8)');dot(c,...p,12,'#fff');dot(c,...p,5,INK)}}
    // callouts
    const L=[];checks.forEach((k,n)=>{if(!k.spot)return;const [a,v,d]=this.spot(k,i),want=[a[0]+v[0]*d,a[1]+v[1]*d];let p=this.pos[k.k];if(!p||Math.hypot(p[0]-want[0],p[1]-want[1])>420)p=want;else{const f=1-(1-.22)**this.k60;p=[p[0]+(want[0]-p[0])*f,p[1]+(want[1]-p[1])*f]}L.push({k,n:n+1,a,p})});
    for(let t=0;t<8;t++)for(const a of L){for(const b of L){if(a===b)continue;const x=a.p[0]-b.p[0],y=a.p[1]-b.p[1],d=Math.hypot(x,y)||1;if(d<62){const f=(62-d)/2/d;a.p[0]+=x*f;a.p[1]+=y*f;b.p[0]-=x*f;b.p[1]-=y*f}}a.p[0]=clamp(a.p[0],34,R.vw-(this.side?42:34));a.p[1]=clamp(a.p[1],230,R.vh-40)}
    for(const q of L){this.pos[q.k.k]=q.p;const st=s.c[q.k.k],k=col(st.st);if(!(E.frontal&&q.k===main&&al>0))seg(c,q.a,q.p,k,3);if(q.k===main&&al>0&&st.v!=null&&main.pill)continue;icon(c,q.k.k,q.n,q.p[0],q.p[1],22,k)}
    const g=L.find(q=>q.k===main);if(g&&al>0&&ms.v!=null&&main.pill){const a=main.fmt(ms.v),b=main.pill(ms.v,!!ms.done),w1=wid(c,a,62,800),w2=b?wid(c,b,38,600)+12:0,w=w1+w2+100,F=E.frontal,x=clamp(F?g.a[0]+(main.side==='O'?20:-w-20):g.p[0]-w*.62,Math.min(this.minX||18,R.vw-w-22),R.vw-w-22),y=clamp(F?g.a[1]-105:g.p[1],250,R.vh-60),k=col(ms.st);c.globalAlpha=al;rr(c,x,y-40,w,80,40);c.fillStyle='rgba(10,13,23,.88)';c.fill();c.strokeStyle=k;c.lineWidth=2.5;c.stroke();T(c,a,x+76,y+21,62,k,800);T(c,b,x+88+w1,y+13,38);icon(c,main.k,g.n,x+38,y,22,k);c.globalAlpha=1}}
  banner(c,i){const x=22,w=this.side?692:1036,q=[...this.msgs].reverse().find(m=>i>=m.at),e=ease((i-q.at)/this.A.m.fps/.23),[a,b,st]=q.k,k=col(st);rr(c,x,30,w,150,28);c.fillStyle='rgba(13,15,26,.8)';c.fill();c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=2;c.stroke();rr(c,x+20,54,12,102,6);c.fillStyle=k;c.fill();T(c,a,x+54+(1-e)*50,106,fit(c,a,w-80,64,800),k,800,'left',e);T(c,b,x+54+(1-e)*80,154,fit(c,b,w-80,37,600),'#fff',600,'left',e)}
  glass(c){const {x,y,w,h}=this.card,g=this.gl.getContext('2d');g.imageSmoothingEnabled=true;g.drawImage(c.canvas,x,y,w,h,0,0,24,136);c.save();rr(c,x,y,w,h,34);c.clip();c.imageSmoothingQuality='high';c.drawImage(this.gl,0,0,24,136,x-12,y-12,w+24,h+24);c.fillStyle='rgba(24,30,46,.78)';c.fillRect(x,y,w,h);c.restore();rr(c,x+1,y+1,w-2,h-2,33);c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=2;c.stroke()}
  panel(c,i,s){const {m,E,reps,checks}=this.A,C=this.card,side=this.side,j=s.j,r=reps[j],x=C.x+(side?22:34),w=side?C.w-44:462,xr=x+w,N=m.N,Y=C.y-14;
    const nm=(E.short||E.name).toUpperCase(),sub=side?E.sub:E.sub;const z=fit(c,nm,w-(side?118:150),68,800);T(c,nm,x-2,Y+92,z,'#fff',800);if(wid(c,nm,z,800)<w-105)T(c,this.A.ex==='squat'?(this.A.o.bar?'bilanciere':'corpo libero'):sub.split(' o ')[0],xr,Y+62,27,GR,500,'right');T(c,`rip. ${j+1} di ${reps.length}`,xr,Y+94,30,'#fff',700,'right');
    const cx=x+w/2,cy=Y+232,val=this.sc[i],co=scol(val);arc(c,cx,cy,102,1,'rgba(255,255,255,.13)',17);arc(c,cx,cy,102,Math.max(val,1)/100,co,17);T(c,String(Math.round(val)),cx,cy+40,118,co,800,'center');T(c,'VOTO SU 100',cx,cy+88,25,GR,600,'center');
    const up=E.up,A=i<r.p1?0:i<r.e0?1:2,ph=E.phases,cs=up?[UP,DN,'#fff']:[DN,UP,'#fff'],t3=(w-12)/3,act=i<r.s0?2:A;ph.forEach((t,n)=>{rr(c,x+n*(t3+6),Y+352,t3,48,12);c.fillStyle=n===act?cs[n]:'rgba(255,255,255,.1)';c.fill();T(c,t,x+n*(t3+6)+t3/2,Y+386,fit(c,t,t3-10,28,700),n===act?INK:GR,700,'center')});
    const max=side?5:7,n0=clamp(j-Math.floor(max/2),0,Math.max(0,reps.length-max)),show=reps.slice(n0,n0+max),cn=Math.max(show.length,4),cw=(w-5*(cn-1))/cn;
    show.forEach((q,n)=>{const X=x+n*(cw+5),done=i>=q.e0-Math.round(.1*m.fps),cur=n+n0===j;rr(c,X,Y+416,cw,112,12);c.fillStyle=`rgba(255,255,255,${cur?.17:.07})`;c.fill();if(cur){c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=2.5;c.stroke()}T(c,String(q.n),X+cw/2,Y+444,25,GR,600,'center');T(c,done&&q.score!=null?String(q.score):'–',X+cw/2,Y+488,38,done?scol(q.score):'#8c97b0',800,'center');
      const ks=checks.filter(k=>!k.shown),d=Math.min(9,(cw-10)/ks.length-3),W_=ks.length*(d+3)-3;ks.forEach((k,u)=>{const st=q.j[k.k].st;c.fillStyle=done&&st!=='na'?col(st):'rgba(255,255,255,.2)';c.fillRect(X+cw/2-W_/2+u*(d+3),Y+503,d,9)})});
    T(c,{hip:'ALTEZZA SPALLE',hipM:'ALTEZZA SPALLE',sh:'ALTEZZA SPALLE',shM:'ALTEZZA SPALLE',wr:'ALTEZZA PESO'}[E.trail],x,Y+572,27,GR,600);const off=m.cal.mode==='stand'?0:this.lo;T(c,`${it((m.s[i]-off)*100)} cm`,xr,Y+574,36,'#fff',800,'right');
    const y0=Y+594,hh=138,nb=y0+hh+62,vh=52,fx=n=>x+w*n/(N-1),fy=n=>y0+hh*(1-(m.s[n]-this.lo)/((this.hi-this.lo)||1)),st=Math.max(1,Math.floor(N/220));reps.forEach((q,n)=>{rr(c,fx(q.s0),y0-8,fx(q.e0)-fx(q.s0),hh+72,6);c.fillStyle=`rgba(255,255,255,${n===j?.12:.05})`;c.fill()});
    const line=e=>{c.beginPath();for(let n=0;n<e;n+=st)n?c.lineTo(fx(n),fy(n)):c.moveTo(fx(0),fy(0));c.lineTo(fx(e),fy(e))};c.lineJoin='round';line(N-1);c.strokeStyle='rgba(255,255,255,.28)';c.lineWidth=3;c.stroke();line(i);c.strokeStyle='#fff';c.lineWidth=5;c.stroke();c.lineTo(fx(i),y0+hh);c.lineTo(x,y0+hh);c.closePath();c.fillStyle='rgba(255,255,255,.13)';c.fill();
    const bw=w*st/(N-1)+.6;for(let n=0;n<=i;n+=st){const a=vh*Math.abs(m.v[n])/this.vm;c.fillStyle=m.v[n]<0?DN:UP;c.fillRect(fx(n),nb-a,bw,a)}seg(c,[fx(i),y0-8],[fx(i),nb],'rgba(255,255,255,.9)',2.5);dot(c,fx(i),fy(i),10,INK);dot(c,fx(i),fy(i),7,'#fff');
    const v=m.v[i],still=Math.abs(v)<.05,k=still?'#fff':v<0?DN:UP,n=T(c,it(Math.abs(v),2),x-2,Y+892,92,'#fff',800),X=x+n+16;if(!still){const d=v<0?1:-1,yb=Y+838;c.beginPath();c.moveTo(X,yb-13*d);c.lineTo(X+34,yb-13*d);c.lineTo(X+17,yb+15*d);c.fillStyle=k;c.fill()}T(c,'m/s',X,Y+890,38,GR,600);T(c,still?'fermo':v<0?'scendi':'sali',still?X:X+44,Y+850,36,k,700);
    if(side){c.fillStyle='rgba(255,255,255,.16)';c.fillRect(x,Y+922,w,2)}else{c.fillStyle='rgba(255,255,255,.16)';c.fillRect(x+w+27,Y+60,2,C.h-90)}
    const X2=side?x:x+w+56,W2=side?w:C.x+C.w-34-X2,top=side?Y+992:Y+88,room=side?920:900,gap=Math.min(184,room/checks.length),tight=gap<150;
    checks.forEach((q,n)=>{const z=s.c[q.k],y=top+n*gap,k=col(z.st),val=z.st==='na'?(z.why==='cut'?'tagliata':'coperto'):z.v==null?'–':q.fmt(q.unit==='cm'?Math.max(0,z.v):z.v);icon(c,q.k,n+1,X2+21,y-12,19,k);const vs=fit(c,val,W2-60-Math.min(wid(c,q.name,30,700),W2*.6),z.st==='na'?42:tight?52:58,800),vw=wid(c,val,vs,800);T(c,val,X2+W2,y+3,vs,k,800,'right');T(c,q.name,X2+52,y,fit(c,q.name,W2-62-vw,35,700),'#fff',700);
      const [a,b]=q.range,f=z.v==null?0:clamp((z.v-a)/(b-a),.035,1),by=y+(tight?22:28);rr(c,X2,by,W2,10,5);c.fillStyle='rgba(255,255,255,.14)';c.fill();const g=clamp((q.good-a)/(b-a),0,1);if(z.v!=null){rr(c,X2,by,W2*f,10,5);c.fillStyle=k;c.fill()}if(g<.995&&g>.005){c.fillStyle='#fff';c.fillRect(X2+W2*g-1.5,by-5,3,20)}else{c.fillStyle=rgba(COL.ok,.5);c.fillRect(X2+W2*.94,by,W2*.06,10)}if(q.ideal){c.fillStyle='#fff';c.fillRect(X2+W2*clamp((q.ideal-a)/(b-a),0,1)-1.5,by-5,3,20)}
      T(c,q.goal,X2,by+(tight?40:50),fit(c,q.goal,W2,28,500),GR,500)})}
  frame(c,i,img){const s=this.st[i];this.scene(c,img);this.person(c,img,i);this.glow(c,i,s);if(!this.side){c.fillStyle='#141824';c.fillRect(0,930,W,H-930)}this.glass(c);c.save();c.beginPath();c.rect(0,0,this.side?730:W,this.side?H:932);c.clip();this.body(c,i,s);c.restore();this.banner(c,i);this.panel(c,i,s)}
  // one frame with body and callouts only, cropped around the athlete, for the report
  photo(i,img,box){const c=cv(W,H),x=c.getContext('2d'),s=this.st[i];this.scene(x,img);this.person(x,img,i);this.glow(x,i,s);x.save();x.beginPath();x.rect(0,0,this.R.vw,this.R.vh);x.clip();this.body(x,i,s);x.restore();const o=cv(box.w,box.h);o.getContext('2d').drawImage(c,box.x,box.y,box.w,box.h,0,0,box.w,box.h);return o.toDataURL('image/jpeg',.86)}
  crop(ids){const {m,E}=this.A;let y0=1e9,y1=-1e9;for(const i of ids)for(const k of [0,7,8,...(E.front?[15,16,19,20,31,32]:[m.S.wr,m.S.ix,m.S.hip,m.S.to,m.S.he])]){const y=this.to([0,m.P[k][1][i]])[1];y0=Math.min(y0,y);y1=Math.max(y1,y)}const w=Math.min(this.R.vw,this.side?724:W);y0=clamp(y0-120,0,this.R.vh-200);y1=clamp(y1+70,y0+200,this.R.vh);const h=Math.max(y1-y0,w*.62),y=clamp((y0+y1-h)/2,0,Math.max(0,this.R.vh-h));return {x:0,y,w,h:Math.min(h,this.R.vh-y)}}
  // closing card, t in seconds; 'last' is a copy of the last painted frame
  end(c,t,last,img){const {E,reps,checks,fixes,avg,o,ex}=this.A,e=ease(t/.45);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.drawImage(last,0,0);c.globalAlpha=e;const s=this.sm.getContext('2d');s.drawImage(img,0,0,46,82);c.imageSmoothingQuality='high';c.drawImage(this.sm,-60,-60,W+120,H+120);c.fillStyle='rgba(17,21,33,.86)';c.fillRect(0,0,W,H);
    const z=ease((t-.15)/.7),co=scol(avg??0),nm=E.name.toUpperCase();T(c,nm,80,210,fit(c,nm,600,150,800),'#fff',800);T(c,`${reps.length} ${reps.length===1?'ripetizione':'ripetizioni'}${ex==='squat'?(o.bar?', bilanciere':', corpo libero'):''}`,84,268,48,GR);arc(c,850,196,118,1,'rgba(255,255,255,.14)',20);arc(c,850,196,118,Math.max(.01,(avg??0)/100*z),co,20);T(c,avg==null?'–':String(Math.round(avg*z)),850,242,136,co,800,'center');T(c,'VOTO MEDIO',850,302,32,GR,600,'center');
    const f=fixes[0],q=checks.find(k=>k.k===(f?.k||E.main)),miss=r=>{const v=r.j[q.k].v;return v==null?null:q.miss?q.miss(v):Math.max(0,q.low?v-q.good:q.good-v)},ms=reps.map(miss),any=ms.some(v=>v>0),big=any?Math.max(...ms.map(v=>v||0)):100,show=reps.slice(-10),step=872/show.length,bw=Math.min(136,step*.78),base=1010;
    rr(c,60,400,960,800,40);c.fillStyle='rgba(255,255,255,.07)';c.fill();const tt=!any?'VOTO DI OGNI RIPETIZIONE':q.miss?'QUANTO MANCAVA AL PARALLELO':`${q.name.toUpperCase()}: ${q.goal.toUpperCase()}`;T(c,tt,104,476,fit(c,tt,872,46,700),'#fff',700);seg(c,[104,base],[976,base],COL.ok,5);
    show.forEach((r,n)=>{const X=104+step*(n+.5),g=ease((t-.35-n*.09)/.45),v=any?ms[reps.indexOf(r)]:r.score,k=any?col(r.j[q.k].st):scol(r.score),h=(v??0)/big*390*g+4,fs=Math.min(54,step*.4),lab=v==null?'n.d.':!any?'':step<125?it(q.miss?v:r.j[q.k].v,q.unit==='s'?1:0):q.miss?`${v} cm`:q.fmt(r.j[q.k].v);rr(c,X-bw/2,base-h,bw,h,14);c.fillStyle=k;c.fill();T(c,lab,X,base-h-20,fs,k,800,'center',g);T(c,show.length>6?String(r.n):`rip. ${r.n}`,X,base+54,38,GR,600,'center');T(c,show.length>6?String(r.score??'–'):`voto ${r.score??'–'}`,X,base+112,Math.min(46,step*.34),scol(r.score??0),800,'center')});
    if(any)T(c,q.miss?'La linea verde è la coscia parallela':'La linea verde è il limite buono',104,base+168,32,COL.ok);
    let g=ease((t-1)/.4);const dk='#12101a',good=!f||f.soft;rr(c,60,1240,960,300,40);c.globalAlpha=e*g;c.fillStyle=good?COL.ok:COL.off;c.fill();c.globalAlpha=e;T(c,good?(f?'PUOI MIGLIORARE':'NIENTE DA CORREGGERE'):'DA CORREGGERE PER PRIMA',104,1310,42,dk,700,'left',g);const F=f?f.text:['Continua così','Tutti i controlli sono in regola'];const h1=F[0].toUpperCase(),s1=fit(c,h1,872,112,800);if(s1>=80)T(c,h1,100,1420,s1,dk,800,'left',g);else{const ws=h1.split(' ');let b=1,bd=1e9;for(let n=1;n<ws.length;n++){const d=Math.max(wid(c,ws.slice(0,n).join(' '),70,800),wid(c,ws.slice(n).join(' '),70,800));if(d<bd){bd=d;b=n}}const l=[ws.slice(0,b).join(' '),ws.slice(b).join(' ')],s2=Math.min(...l.map(q=>fit(c,q,872,76,800)));T(c,l[0],100,1378,s2,dk,800,'left',g);T(c,l[1],100,1378+s2*.98,s2,dk,800,'left',g)}T(c,F[1],104,1506,fit(c,F[1],872,50,700),dk,700,'left',g);
    const f2=fixes[1];if(f2){g=ease((t-1.3)/.4);rr(c,60,1572,960,190,40);c.fillStyle=`rgba(255,255,255,${.1*g})`;c.fill();const h=`POI: ${f2.text[0].toUpperCase()}`;T(c,h,104,1646,fit(c,h,872,46,700),GR,700,'left',g);T(c,f2.text[1],102,1722,fit(c,f2.text[1],872,64,800),'#fff',800,'left',g)}
    T(c,'Stima da un solo telefono, non è un parere medico',540,1836,34,GR,500,'center');c.globalAlpha=1}
}
// small image helpers for the outline
function blur(a,w,h,r){const o=new Float32Array(w*h),b=new Float32Array(w*h),n=2*r+1;for(let y=0;y<h;y++){let s=0;for(let x=-r;x<w;x++){const q=x+r<w?a[y*w+x+r]:0;s+=q;if(x-r-1>=0)s-=a[y*w+x-r-1];if(x>=0)o[y*w+x]=s/n}}for(let x=0;x<w;x++){let s=0;for(let y=-r;y<h;y++){s+=y+r<h?o[(y+r)*w+x]:0;if(y-r-1>=0)s-=o[(y-r-1)*w+x];if(y>=0)b[y*w+x]=s/n}}return b}
function contour(a,w,h,t){const E=new Map(),k=(x,y,d)=>(y*w+x)*2+d,ip=(p,q)=>(t-p)/((q-p)||1e-9),pts=new Map();
  for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const A=a[y*w+x],B=a[y*w+x+1],C=a[(y+1)*w+x+1],D=a[(y+1)*w+x],s=(A>t)|(B>t)<<1|(C>t)<<2|(D>t)<<3;if(!s||s===15)continue;
    const top=k(x,y,0),rt=k(x+1,y,1),bt=k(x,y+1,0),lf=k(x,y,1);pts.set(top,[x+ip(A,B),y]);pts.set(rt,[x+1,y+ip(B,C)]);pts.set(bt,[x+ip(D,C),y+1]);pts.set(lf,[x,y+ip(A,D)]);
    const j=(p,q)=>{(E.get(p)||E.set(p,[]).get(p)).push(q);(E.get(q)||E.set(q,[]).get(q)).push(p)};({1:()=>j(lf,top),2:()=>j(top,rt),3:()=>j(lf,rt),4:()=>j(rt,bt),5:()=>{j(lf,top);j(rt,bt)},6:()=>j(top,bt),7:()=>j(lf,bt),8:()=>j(bt,lf),9:()=>j(bt,top),10:()=>{j(top,rt);j(bt,lf)},11:()=>j(bt,rt),12:()=>j(rt,lf),13:()=>j(rt,top),14:()=>j(top,lf)})[s]()}
  const seen=new Set();let best=[];for(const s of E.keys()){if(seen.has(s))continue;const p=[];let c=s,go=true;while(go){seen.add(c);p.push(pts.get(c));go=false;for(const n of E.get(c))if(!seen.has(n)){c=n;go=true;break}}if(p.length>best.length)best=p}
  const n=best.length,o=[];for(let i=0;i<n;i+=2){let x=0,y=0;for(let d=-4;d<=4;d++){const p=best[(i+d+n)%n];x+=p[0];y+=p[1]}o.push([x/9,y/9])}return o}
