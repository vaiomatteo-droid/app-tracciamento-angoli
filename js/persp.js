// Finds the vertical edges of the room (doors, walls, racks) and works out from them how the phone was tilted.
// A vertical line that crosses mid-height at x leans by slope(x)=A+B*(x-centre). A is the roll, B the up/down tilt.
import {median,clamp} from './mathx.js';
export function verticals(gray,w,h,mask,mw,mh){
  const gx=new Float32Array(w*h),gy=new Float32Array(w*h),mags=[];
  const inBody=(x,y)=>{const X=x/w*mw,Y=y/h*mh,r=mw*.055;for(const [a,b] of [[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,r*.7],[r*.7,-r*.7],[-r*.7,-r*.7]]){const u=Math.round(X+a),v=Math.round(Y+b);if(u>=0&&v>=0&&u<mw&&v<mh&&mask[v*mw+u]>60)return true}return false};
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,a=gray[i-w-1],b=gray[i-w],c=gray[i-w+1],d=gray[i-1],e=gray[i+1],f=gray[i+w-1],g=gray[i+w],k=gray[i+w+1];
    gx[i]=c+2*e+k-a-2*d-f;gy[i]=f+2*g+k-a-2*b-c;if((x+y)%7===0)mags.push(Math.abs(gx[i]))}
  mags.sort((a,b)=>a-b);const thr=clamp(mags[Math.floor(mags.length*.9)]||0,22,90),pts=[];
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const i=y*w+x,m=Math.abs(gx[i]);if(m<thr||Math.abs(gy[i])>.3*m)continue;
    if(m<Math.abs(gx[i-1])||m<Math.abs(gx[i+1]))continue; // keep the crest of each edge
    if(mask&&inBody(x,y))continue;const l=gray[i-1]===undefined?0:Math.abs(gx[i-1]),r=Math.abs(gx[i+1]),q=l+r-2*m,sub=q?clamp((l-r)/(2*q),-.5,.5):0;
    pts.push([x+sub,y-h/2,-gy[i]/gx[i],Math.sign(gx[i])])}
  const MB=81,MS=.004,X0=Math.round(w*.2),XB=Math.round(w*1.4),lines=[];
  for(const pol of [1,-1]){const acc=new Uint16Array(MB*XB),P=pts.filter(p=>p[3]===pol);
    for(const [x,y,m] of P){const c=Math.round(m/MS)+40;for(let b=Math.max(0,c-9);b<=Math.min(MB-1,c+9);b++){const u=Math.round(x-(b-40)*MS*y)+X0;if(u>=0&&u<XB)acc[b*XB+u]++}}
    for(let n=0;n<10;n++){let best=0,at=-1;for(let i=0;i<acc.length;i++)if(acc[i]>best){best=acc[i];at=i}
      if(best<h*.14)break;const b=Math.floor(at/XB),u=at%XB;let m=(b-40)*MS,a=u-X0,S=[];
      for(let r=0;r<3;r++){S=P.filter(p=>Math.abs(p[0]-a-m*p[1])<(r?1.2:2));let n1=S.length,sy=0,sx=0,sxy=0,syy=0;for(const p of S){sy+=p[1];sx+=p[0];sxy+=p[0]*p[1];syy+=p[1]*p[1]}const D=n1*syy-sy*sy;if(D){m=(n1*sxy-sx*sy)/D;a=(sx-m*sy)/n1}}
      const rows=new Set(S.map(p=>p[1])).size;if(rows>h*.2)lines.push({x:a,m,rows,pol});
      for(let q=Math.max(0,b-12);q<=Math.min(MB-1,b+12);q++)for(let z=Math.max(0,u-7);z<=Math.min(XB-1,u+7);z++)acc[q*XB+z]=0}}
  let best=null;const c=w/2;
  const score=(A,B)=>{const I=lines.filter(l=>Math.abs(l.m-A-B*(l.x-c))<.007);return [I.reduce((s,l)=>s+l.rows,0),I]};
  const test=(A,B)=>{if(Math.abs(A)>.13||Math.abs(B*w)>.2)return;const [s,I]=score(A,B);if(!best||s-Math.abs(B*w)*h*.4>best.s){best={A,B,s:s-Math.abs(B*w)*h*.4,I}}};
  for(let i=0;i<lines.length;i++){test(lines[i].m,0);for(let j=i+1;j<lines.length;j++){const p=lines[i],q=lines[j];if(Math.abs(p.x-q.x)<w*.18)continue;const B=(q.m-p.m)/(q.x-p.x);test(p.m-B*(p.x-c),B)}}
  if(!best||best.I.length<2)return null;
  // least squares on the lines that agree
  let n=0,sx=0,sm=0,sxm=0,sxx=0;for(const l of best.I){const x=l.x-c;n+=l.rows;sx+=l.rows*x;sm+=l.rows*l.m;sxm+=l.rows*x*l.m;sxx+=l.rows*x*x}
  const D=n*sxx-sx*sx,xs=best.I.map(l=>l.x),spread=(Math.max(...xs)-Math.min(...xs))/w;
  const B=spread>.18&&D?(n*sxm-sx*sm)/D:0,A=(sm-B*sx)/n;
  if(n<h*.7||Math.abs(A)>.13||Math.abs(B*w)>.2)return null;
  return {A,B:B*w,n:best.I.length,spread} // B per image width, so it holds at any size
}
// Joins the samples taken along the clip: steady when they agree, dropped when they don't.
export function tiltTrack(samples,T){
  const ok=samples.filter(s=>s.v);if(ok.length<Math.max(2,samples.length*.35))return null;
  const a=median(ok.map(s=>s.v.A)),b=median(ok.map(s=>s.v.B)),g=ok.filter(s=>Math.abs(s.v.A-a)<.02&&Math.abs(s.v.B-b)<.035);
  if(g.length<Math.max(2,samples.length*.3))return null;
  const sm=g.map((s,i)=>{const n=g.slice(Math.max(0,i-1),i+2);return {t:s.t,A:median(n.map(q=>q.v.A)),B:median(n.map(q=>q.v.B))}});
  const at=T.map(t=>{let i=sm.findIndex(s=>s.t>=t);if(i<=0)return i?sm.at(-1):sm[0];const p=sm[i-1],q=sm[i],k=(t-p.t)/((q.t-p.t)||1);return {A:p.A+k*(q.A-p.A),B:p.B+k*(q.B-p.B)}});
  return {at,A:a,B:b,used:g.length,of:samples.length}
}
