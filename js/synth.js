// A jointed mannequin that performs each exercise: it is the picture on the home screen and the known-answer test for the measures.
import {clamp} from './mathx.js';
const RAD=Math.PI/180,H=1.86,SH=.246*H,TH=.245*H,TR=.288*H,UA=.186*H,FA=.146*H,HA=.05*H;
const add=(p,l,a)=>[p[0]+l*Math.sin(a*RAD),p[1]+l*Math.cos(a*RAD)]; // a = degrees from vertical, + forward
const ik=(s,w,side)=>{const dx=w[0]-s[0],dy=w[1]-s[1],d=clamp(Math.hypot(dx,dy),.05,UA+FA-.0005),b=Math.acos(clamp((UA*UA+d*d-FA*FA)/(2*UA*d),-1,1)),a=Math.atan2(dy,dx)+side*b,k=Math.atan2(dy,dx);return {el:[s[0]+UA*Math.cos(a),s[1]+UA*Math.sin(a)],wr:[s[0]+d*Math.cos(k),s[1]+d*Math.sin(k)]}};
const mix=(a,b,p)=>a+(b-a)*p;
const stand=(q={})=>{const an=[0,.039*H],kn=add(an,SH,q.shin??0),hip=add(kn,TH,q.thigh??0),sh=add(hip,TR,q.lean??3);return {an,kn,hip,sh,he:[-.05,.02],to:[.17,.02],ear:add(sh,.112*H,(q.lean??3)*.6),nose:add(add(sh,.105*H,(q.lean??3)*.6),.1,90)}};
const hand=(p,a=0)=>add(p,HA,a);
export const POSE={
 squat:(p,k)=>{const el=mix(90,k.depth??4,p),b=stand({shin:mix(0,33,p),thigh:-(90-el),lean:mix(4,k.lean??36,p)});const w=[b.sh[0]+.30,b.sh[1]-.03],a=ik(b.sh,w,-1);return {...b,...a,ix:hand(a.wr,20)}},
 // seen from the front, in 3D: z grows away from the lens. inR/inL = cm each knee caves in, shift and tilt towards the person's right
 squatF:(p,k)=>{const o={front:true,R:{},L:{}},cave=smooth(p/.8),toe=(k.toe??18)*RAD,el=mix(89.5,k.depth??4,p)*RAD,phi=mix(0,34,p)*RAD,sx=(k.shift??0)/100*cave,tl=(k.tilt??0)*RAD*cave;let hy=0,hz=0;
  for(const [z,w,c] of [['R',-1,k.inR??0],['L',1,k.inL??0]]){const a=[w*.17,.039*H,0],q=o[z],f=SH*Math.sin(phi),m=c/100*cave;q.an=a;q.kn=[a[0]+w*(f*Math.sin(toe)-m*Math.cos(toe)),a[1]+SH*Math.cos(phi),-f*Math.cos(toe)-m*Math.sin(toe)];q.to=[a[0]+w*.17*Math.tan(toe),.02,-.17];q.he=[a[0]-w*.05*Math.tan(toe),.03,.05];const hx=w*.09-sx,dx=hx-q.kn[0],l=Math.sqrt(Math.max(0,(TH*Math.cos(el))**2-dx*dx));q.hip=[hx,q.kn[1]+Math.sqrt(Math.max(0,TH*TH-dx*dx-l*l)),q.kn[2]+l];hy+=q.hip[1]/2;hz+=q.hip[2]/2}
  const ln=mix(3,k.lean??36,p)*RAD,sy=hy+TR*Math.cos(ln)*Math.cos(tl),sz=hz-TR*Math.sin(ln),cx=-sx-TR*Math.cos(ln)*Math.sin(tl);
  for(const [z,w] of [['R',-1],['L',1]]){const q=o[z];q.hip[1]=hy;q.sh=[cx+w*.18*Math.cos(tl),sy+w*.18*Math.sin(tl),sz];q.el=[cx+w*.235,sy-.2,sz-.2];q.wr=[cx+w*.07,sy-.06,sz-.34];q.ix=[cx+w*.035,sy-.02,sz-.36];q.ear=[cx+w*.075,sy+.2,sz-.04]}
  o.nose=[cx,sy+.19,sz-.14];o.eyeY=sy+(.936*H-(.039*H+SH+TH+TR*Math.cos(3*RAD)));return o},
 deadlift:(p,k)=>{const b=stand({shin:mix(14,0,p),thigh:-mix(52,0,p),lean:mix(52,k.end??0,k.drop?smooth((p-.3)/.7):p)+(k.drop??0)*Math.sin(Math.PI*clamp(p*1.8,0,1))});const y0=stand({shin:14,thigh:-52,lean:52}).sh[1],y1=stand({shin:0,thigh:0,lean:0}).sh[1],w=[mix(.06,.07,p)+(k.drift??0)*Math.sin(Math.PI*p),mix(y0,y1,p)-(UA+FA)*.985],a=ik(b.sh,w,1);return {...b,...a,ix:hand(a.wr,180)}},
 press:(p,k)=>{const b=stand({lean:-(k.back??3)*p+1}),w=[mix(.17,b.sh[0]+(k.off??.02),p),mix(b.sh[1]+.02,b.sh[1]+(UA+FA)*(k.reach??.995),p)],a=ik(b.sh,w,-1);return {...b,...a,ix:hand(a.wr,0)}},
 curl:(p,k)=>{const b=stand({lean:3-(k.swing??2)*p}),u=mix(180-2,180-2-(k.drift??8),p),el=add(b.sh,UA,u),wr=add(el,FA,u-mix(8,180-(k.top??45),p));return {...b,el,wr,ix:hand(wr,u-mix(8,150,p))}},
 row:(p,k)=>{const b=stand({shin:10,thigh:-28,lean:62-(k.rise??3)*p}),d=[b.sh[0]+.02,b.sh[1]-(UA+FA)*.992],h=[b.hip[0]+.16,b.hip[1]-(k.low??.02)],w=[mix(d[0],h[0],p),mix(d[1],h[1],p)],a=ik(b.sh,w,-1);return {...b,...a,ix:hand(a.wr,170)}},
 pushup:(p,k)=>{const an=[-1.36,.09],y=mix(.09+(UA+FA)*.985,.09+(k.down??.23),p),L=SH+TH+TR,r=Math.asin(clamp((y-.09)/L,-1,1)),d=[Math.cos(r),Math.sin(r)],sag=k.sag??0,sh=[an[0]+L*d[0],an[1]+L*d[1]],hip=[an[0]+(SH+TH)*d[0],an[1]+(SH+TH)*d[1]-sag],kn=[an[0]+SH*d[0],an[1]+SH*d[1]-sag*.5],a=ik(sh,[-1.36+L*.985,.07],1);return {an,kn,hip,sh,...a,ix:[a.wr[0]+.08,.03],he:[-1.44,.14],to:[-1.36,.02],ear:[sh[0]+.2,sh[1]+.05],nose:[sh[0]+.27,sh[1]-.01]}},
 bench:(p,k)=>{const y=.52,sh=[.42,y],hip=[-.11,y-.02],kn=[-.5,y+.02],an=[-.42,.08],w=[mix(.42,.20,p),mix(y+(UA+FA)*.995,y+(k.down??.24),p)],a={wr:w,el:[w[0]+(k.tip??0)*p,w[1]-FA]};return {an,kn,hip,sh,...a,ix:hand(a.wr,0),he:[-.36,.02],to:[-.58,.02],ear:[.62,y+.03],nose:[.64,y+.12]}},
 pullup:(p,k)=>{const top=2.55,s=mix(top-(UA+FA)*.985,top-(k.up??.22),p);return {front:true,sh:[.19,s],hip:[.09,s-TR],kn:[.1,s-TR-TH],an:[.1,s-TR-TH-SH],he:[.1,s-TR-TH-SH-.05],to:[.13,s-TR-TH-SH-.1],wr:[.34,top],el:(()=>{const f=UA/(UA+FA),e=smooth(p);return [mix(.19+.15*f,.37,e),mix(s+(top-s)*f,top-FA*.985,e)]})(),ix:[.34,top+.06],ear:[.07,s+.2],nose:[0,s+.2]}}
};
const smooth=t=>t<=0?0:t>=1?1:t*t*t*(t*(t*6-15)+10);
export const TIMES={squat:[1.6,.1,1.1,.5],squatF:[1.6,.1,1.1,.5],deadlift:[1.1,.3,1.4,.5],press:[1,.2,1.5,.4],curl:[1,.4,2,.4],row:[.9,.45,1.7,.4],pushup:[1.5,.1,.9,.4],bench:[1.6,.15,1,.5],pullup:[1.1,.3,1.8,.6]};
export const amount=(t,[a,h,b,r])=>{t%=(a+h+b+r);return t<a?smooth(t/a):t<a+h?1:t<a+h+b?1-smooth((t-a-h)/b):0};
// 33 points in pixels, seen by a level camera 'dist' metres away.
export function landmarks(ex,p,k={},cam={}){
  const q=POSE[ex](p,k),F=cam.F??1500,d=cam.dist??3.6,hc=cam.h??1,cx=cam.cx??540,cy=cam.cy??960,o=new Float32Array(99),px=(pt,z=0)=>[cx+F*(pt[0]-(cam.x0??0))/(d+z),cy-F*(pt[1]-hc)/(d+z)];
  const set=(i,pt,z,v)=>{const u=px(pt,z);o[i*3]=u[0];o[i*3+1]=u[1];o[i*3+2]=v};
  if(q.R){for(const [z,b] of [['R',1],['L',0]])for(const [r,j] of [[12,'sh'],[14,'el'],[16,'wr'],[20,'ix'],[24,'hip'],[26,'kn'],[28,'an'],[30,'he'],[32,'to'],[8,'ear']])set(r-1+b,q[z][j],q[z][j][2],1);set(0,q.nose,q.nose[2],1);set(2,[q.nose[0]+.03,q.eyeY],0,1);set(5,[q.nose[0]-.03,q.eyeY],0,1)}
  else if(q.front){for(const [r,l,j] of [[12,11,'sh'],[14,13,'el'],[16,15,'wr'],[20,19,'ix'],[24,23,'hip'],[26,25,'kn'],[28,27,'an'],[30,29,'he'],[32,31,'to'],[8,7,'ear']]){set(r,[-q[j][0],q[j][1]],0,1);set(l,q[j],0,1)}set(0,q.nose,0,1);set(2,[.03,q.nose[1]+.03],0,1);set(5,[-.03,q.nose[1]+.03],0,1)}
  else{const g={sh:.17,el:.19,wr:.17,ix:.17,hip:.09,kn:.1,an:.15,he:.15,to:.15,ear:.07};for(const [r,l,j] of [[12,11,'sh'],[14,13,'el'],[16,15,'wr'],[20,19,'ix'],[24,23,'hip'],[26,25,'kn'],[28,27,'an'],[30,29,'he'],[32,31,'to'],[8,7,'ear']]){set(r,q[j],-g[j],1);set(l,q[j],g[j],.4)}
    const e=[q.nose[0]-.02,(ex==='pushup'||ex==='bench')?q.nose[1]:.936*H-(q.hidden||0)+(q.sh[1]-stand().sh[1])];set(0,q.nose,0,1);set(2,e,.03,1);set(5,e,-.03,1)}
  return {pts:o,joints:q}}
