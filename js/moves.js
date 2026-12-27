// Measures: from tracked points to reps, times, checks and scores. No drawing and no page code here.
import {DEG,clamp,median,quant,mean,dot,norm,unit,cross,angle,gauss,savgol,it} from './mathx.js';
const R={sh:12,el:14,wr:16,ix:20,hip:24,kn:26,an:28,he:30,to:32,ear:8,eye:5};
const L=Object.fromEntries(Object.entries(R).map(([k,v])=>[k,k==='eye'?2:v-1]));
export const SIDES={R,L};
export const judge=(c,q,mg)=>{const g=c.low?1:-1,e=1e-6;return g*q<=g*c.good+e?'ok':g*q<=g*c.good+mg+e?'inc':g*q>g*c.bad+mg+e?'bad':'off'};
const deg=v=>it(v)+'°',cm=v=>it(v,v>=9.95?0:1)+' cm',sec=v=>it(v,2)+' s';
const FMT={deg,cm,s:sec,x:v=>it(v,2)};
// One check: good / bad limits as in the rubric. low=true means "or less". half: worth half. shown: never scored.
const C=(k,name,unit,good,bad,low,o)=>({k,name,unit,good,bad,low,fmt:FMT[unit],...o});
const lower=(good,bad,ideal,o={})=>C('lower','Discesa','s',good,bad,false,{half:true,ideal,range:[0,ideal*1.4],goal:`minimo ${it(good,good%1?1:0)} s, ideale ${it(ideal,ideal%1?1:0)}`,
  value:(m,r)=>r.lower,live:(m,i,r)=>r.lowT(i),at:r=>r.lowEnd,cue:v=>['SCENDI PIÙ LENTO',`Discesa in ${it(v,2)} s, obiettivo ${it(ideal,ideal%1?1:0)} s`],
  fix:v=>['Rallenta la discesa',`Da ${it(v,1)} a ${it(ideal,1)} secondi`],...o});
const hold=(good,bad)=>C('hold','Pausa','s',good,bad,false,{range:[0,good*2.5],goal:`in alto almeno ${it(good,good*10%1?2:1)} s`,value:(m,r)=>r.pause,live:()=>null,at:r=>r.p1,
  cue:v=>['FERMATI IN ALTO',`Pausa di ${it(v,2)} s, obiettivo ${it(good,2)} s`],fix:v=>['Fermati in alto',`Da ${it(v,2)} a ${it(good,2)} secondi di pausa`]});
const near=(m,i,s=.15)=>[Math.max(0,i-Math.round(s*m.fps)),Math.min(m.N-1,i+Math.round(s*m.fps))];
const mx=(f,a,b)=>{let v=-Infinity;for(let i=a;i<=b;i++)v=Math.max(v,f(i));return v},mn=(f,a,b)=>-mx(i=>-f(i),a,b);
const ends=(m,r,f)=>{const o=[];if(r.start!=null)o.push(mx(f,...near(m,r.start,.3)));if(r.end!=null)o.push(mx(f,...near(m,r.end,.3)));return o.length?Math.min(...o):null};
const S0=r=>r.start??r.s0;
// the value reached for at least a seventh of the working part of the rep: one noisy frame doesn't count
const top=(f,[a,b])=>{const v=[];for(let i=a;i<=b;i++)v.push(f(i));return quant(v,.85)},argtop=(f,[a,b])=>{const t=top(f,[a,b]);let k=a,d=1e9;for(let i=a;i<=b;i++){const e=Math.abs(f(i)-t);if(e<d){d=e;k=i}}return k};
const straight=(name,j,good,bad,goal,cue,fix,o={})=>C('lock',name,'deg',good,bad,false,{range:[60,180],goal,value:(m,r)=>ends(m,r,m[j]),live:(m,i)=>m[j](i),at:r=>r.end??r.e0,cue,fix,...o});

export const EX={
squat:{name:'Squat',sub:'di lato',up:false,stand:true,trail:'hip',sig:'shY',legs3d:true,main:'depth',min:.18,
  how:'Di lato, telefono fermo a 3-4 metri, all’altezza del bacino.',phases:['GIÙ','SU','IN PIEDI'],
  bones:{'hip-kn':'depth','sh-hip':'lean','kn-an':'lock','an-he':'heel','he-to':'heel'},
  checks:o=>[
   C('depth','Profondità','deg',0,10,true,{range:[60,0],goal:'obiettivo 0°, coscia parallela',spot:['hip','kn'],need:['hip','kn','an'],value:(m,r)=>Math.max(0,mn(m.elev,...near(m,r.b))),live:(m,i)=>Math.max(0,m.elev(i)),at:r=>r.b,
     miss:v=>Math.round(.245*o.height*Math.sin(v/DEG)),pill:(v,done)=>done?(v<.5?'parallela':`mancano ${Math.round(.245*o.height*Math.sin(v/DEG))} cm`):'dal parallelo',
     cueE:(v,u)=>u==='inc'?['QUASI AL PARALLELO','Ci sei quasi, ancora un po’']:['SCENDI DI PIÙ',`Mancavano ${Math.round(.245*o.height*Math.sin(v/DEG))} cm al parallelo`],
     cue:(v,u)=>[u==='inc'?'QUASI AL PARALLELO':`SCENDI DI PIÙ, ${Math.round(.245*o.height*Math.sin(v/DEG))} CM`,`Coscia ${it(v)}° sopra il parallelo, obiettivo 0°`],
     fix:v=>['Scendi di più',`Mancano ${Math.round(.245*o.height*Math.sin(v/DEG))} cm per arrivare al parallelo`]}),
   C('lean','Busto','deg',45,55,true,{range:[0,65],goal:'massimo 45°',spot:['sh','hip'],need:['sh','hip'],value:(m,r)=>mx(m.lean,r.s0,r.e0),live:(m,i)=>m.lean(i),at:r=>r.end??r.e0,early:true,
     cue:v=>['PETTO PIÙ ALTO',`Busto inclinato di ${it(v)}°, massimo 45°`],fix:v=>['Tieni il petto più alto',`Busto a ${it(v)}°, il massimo è 45°`]}),
   straight('Ginocchio','knee',165,155,'in piedi almeno 165°',v=>['ESTENDI LE GINOCCHIA',`In piedi arrivi a ${it(v)}°, servono 165°`],v=>['Estendi del tutto le ginocchia',`In piedi arrivi a ${it(v)}°, servono 165°`],{spot:'kn',need:['hip','kn','an']}),
   ...(o.bar?[C('bar','Bilanciere','cm',8,14,true,{range:[0,18],goal:'entro 8 cm da metà piede',spot:'wr',need:['wr','to'],value:(m,r)=>mx(i=>Math.abs(m.x('wr',i)-m.mid(i))*100,r.s0,r.e0),live:(m,i)=>Math.abs(m.x('wr',i)-m.mid(i))*100,at:r=>r.end??r.e0,early:true,
     cue:v=>['BILANCIERE SU METÀ PIEDE',`Si sposta di ${it(v)} cm, massimo 8`],fix:v=>['Tieni il bilanciere sopra metà piede',`Si sposta di ${it(v)} cm, il massimo è 8`]})]:[]),
   ...(o.fast?[]:[C('heel','Talloni','cm',1.5,3,true,{shown:true,word:true,fmt:v=>v<=1.5?'a terra':v>3.5?'si alzano':'incerto',range:[0,4],goal:'non dà voto',spot:'he',need:['he','to'],value:(m,r)=>Math.max(0,mx(m.heel,r.s0,r.e0)),live:(m,i)=>Math.max(0,m.heel(i)),at:r=>r.end??r.e0})]),
   lower(1,.6,1.5)],
  note:'Di lato il ginocchio che cede verso l’interno non si vede: per controllarlo registra la serie anche di fronte.'},
// Seen from the front. Knee limits follow the step-down test: inside the second toe is one fault, inside the inner edge of the foot (about 4 cm) is two.
squatF:{name:'Squat di fronte',short:'Squat',sub:'di fronte',up:false,stand:true,front:true,frontal:true,trail:'hipM',sig:'shY',main:'kneeR',min:.18,how:'Di fronte, telefono fermo a 3-4 metri, all’altezza del bacino, piedi sempre visibili.',phases:['GIÙ','SU','IN PIEDI'],
  bones:{'hip-kn':'kneeR','kn-an':'kneeR','an-he':'kneeR','he-to':'kneeR','sh-hip':'side'},bonesO:{'hip-kn':'kneeL','kn-an':'kneeL','an-he':'kneeL','he-to':'kneeL','sh-hip':'side'},
  checks:o=>[
   ...[['R','S','destro','dx'],['L','O','sinistro','sx']].map(([z,side,nm,ab])=>C('knee'+z,'Ginocchio '+ab,'cm',1,4,true,{range:[0,8],goal:'in linea col piede, entro 1 cm',spot:'kn',side,need:['hip','kn','an','to'],value:(m,r)=>Math.max(0,top(m.kneeIn[z],m.act(r))),live:(m,i)=>Math.max(0,m.kneeIn[z](i)),at:r=>r.b,early:true,peak:(m,r)=>argtop(m.kneeIn[z],m.act(r)),pill:()=>'',
     cue:v=>[`GINOCCHIO ${nm.toUpperCase()} IN FUORI`,`Rientra di ${it(v,1)} cm rispetto al piede`],fix:v=>[`Spingi in fuori il ginocchio ${nm}`,`Rientra di ${it(v,1)} cm rispetto alla linea del piede`]})),
   C('shift','Bacino','cm',3,6,true,{range:[0,10],goal:'si sposta al massimo 3 cm',spot:'hipM',need:['hip','an'],value:(m,r)=>top(i=>Math.abs(m.shift(i)-m.shift(S0(r))),m.act(r)),live:(m,i,r)=>Math.abs(m.shift(i)-m.shift(S0(r))),at:r=>r.b,early:true,peak:(m,r)=>argtop(i=>Math.abs(m.shift(i)-m.shift(S0(r))),m.act(r)),dir:(m,r)=>{const i=argtop(k=>Math.abs(m.shift(k)-m.shift(S0(r))),m.act(r));return m.shift(i)>m.shift(S0(r))?'destra':'sinistra'},
     cue:(v,u,d)=>['BACINO AL CENTRO',`Si sposta di ${it(v,1)} cm verso ${d}, massimo 3`],fix:(v,d)=>['Tieni il bacino al centro',`Si sposta di ${it(v,1)} cm verso ${d}, il massimo è 3`]}),
   C('side','Busto','deg',5,10,true,{range:[0,16],goal:'inclinato di lato al massimo 5°',spot:'shM',need:['sh','hip'],value:(m,r)=>top(i=>Math.abs(m.side(i)),m.act(r)),live:(m,i)=>Math.abs(m.side(i)),at:r=>r.b,early:true,peak:(m,r)=>argtop(k=>Math.abs(m.side(k)),m.act(r)),dir:(m,r)=>m.side(argtop(k=>Math.abs(m.side(k)),m.act(r)))>0?'destra':'sinistra',
     cue:(v,u,d)=>['BUSTO DRITTO',`Pende di ${it(v)}° verso ${d}, massimo 5°`],fix:(v,d)=>['Tieni il busto dritto',`Pende di ${it(v)}° verso ${d}, il massimo è 5°`]}),
   C('ratio','Ginocchia/piedi','x',1,.8,false,{shown:true,range:[.5,1.6],goal:'indicativo: sotto 1 cedono',spot:null,need:['kn','an'],value:(m,r)=>mn(m.ratio,...near(m,r.b)),live:(m,i)=>m.ratio(i),at:r=>r.b}),
   C('depth','Profondità','deg',0,10,true,{shown:true,range:[60,0],goal:'indicativa, si misura di lato',spot:null,need:['hip','kn','an'],value:(m,r)=>Math.max(0,mn(m.elevF,...near(m,r.b))),live:(m,i)=>Math.max(0,m.elevF(i)),at:r=>r.b}),
   lower(1,.6,1.5)],
  note:'Di fronte la profondità è solo indicativa: per misurarla registra la serie anche di lato.'},
deadlift:{name:'Stacco',sub:'di lato',up:true,stand:true,trail:'wr',sig:'wrY',main:'lock',min:.18,how:'Di lato, telefono fermo a 3-4 metri, all’altezza del bacino.',phases:['SU','GIÙ','A TERRA'],
  bones:{'sh-hip':'back','hip-kn':'lock','kn-an':'lock','sh-el':'close','el-wr':'close'},
  checks:()=>[
   C('start','Partenza','cm',5,9,true,{range:[0,14],goal:'entro 5 cm da metà piede',spot:'to',need:['wr','to'],value:(m,r)=>r.start==null?null:Math.abs(m.x('wr',r.start)-m.mid(r.start))*100,live:()=>null,at:r=>r.p0-Math.round((r.p0-S0(r))*.8),cue:v=>['PARTI SU METÀ PIEDE',`Bilanciere a ${it(v)} cm da metà piede, massimo 5`],fix:v=>['Parti con il bilanciere su metà piede',`Ora è a ${it(v)} cm, il massimo è 5`]}),
   C('close','Vicinanza','cm',5,9,true,{range:[0,14],goal:'si sposta al massimo 5 cm',spot:'wr',need:['wr'],value:(m,r)=>mx(i=>Math.abs(m.x('wr',i)-m.x('wr',S0(r)))*100,S0(r),r.p1),live:(m,i,r)=>Math.abs(m.x('wr',i)-m.x('wr',S0(r)))*100,at:r=>r.p1,early:true,cue:v=>['BILANCIERE PIÙ VICINO',`Si allontana di ${it(v)} cm, massimo 5`],fix:v=>['Tieni il bilanciere attaccato alle gambe',`Si allontana di ${it(v)} cm, il massimo è 5`]}),
   C('back','Schiena','deg',6,12,true,{range:[0,20],goal:'si abbassa al massimo di 6°',spot:['sh','hip'],need:['sh','hip'],value:(m,r)=>r.start==null?null:Math.max(0,mx(i=>m.lean(i)-m.lean(r.start),r.start,Math.round(r.start+(r.p0-r.start)*.6))),live:()=>null,at:r=>Math.round(S0(r)+(r.p0-S0(r))*.6),cue:v=>['ANCHE E PETTO INSIEME',`La schiena si abbassa di ${it(v)}° in partenza, massimo 6°`],fix:v=>['Alza anche e petto insieme',`In partenza la schiena si abbassa di ${it(v)}°, il massimo è 6°`]}),
   C('lock','Chiusura','deg',170,160,false,{range:[60,180],goal:'anche e ginocchia a 170°',spot:'hip',need:['sh','hip','kn','an'],value:(m,r)=>mx(i=>Math.min(m.knee(i),m.hipA(i)),...near(m,r.b,.25)),live:(m,i)=>Math.min(m.knee(i),m.hipA(i)),at:r=>r.b,cue:v=>['CHIUDI IN ALTO',`Arrivi a ${it(v)}°, servono 170°`],fix:v=>['Chiudi del tutto in alto',`Arrivi a ${it(v)}°, servono 170°`]}),
   C('over','Indietro','deg',8,15,true,{range:[0,20],goal:'in alto massimo 8°',spot:'sh',need:['sh','hip'],value:(m,r)=>Math.max(0,mx(i=>-m.lean(i),...near(m,r.b,.3))),live:(m,i)=>Math.max(0,-m.lean(i)),at:r=>r.b,cue:v=>['NON INARCARTI INDIETRO',`In alto vai indietro di ${it(v)}°, massimo 8°`],fix:v=>['Non inarcarti indietro in alto',`Vai indietro di ${it(v)}°, il massimo è 8°`]}),
   lower(.8,-9,1)],note:'La curvatura della schiena non si misura con questi punti: guardala nel video.'},
bench:{name:'Panca piana',short:'Panca',sub:'di lato',up:false,stand:false,trail:'wr',sig:'wrY',main:'depth',min:.12,how:'Di lato, telefono all’altezza della panca, tutto il corpo dentro.',phases:['GIÙ','SU','BRACCIA TESE'],
  bones:{'sh-el':'depth','el-wr':'fore','sh-hip':'hips'},
  checks:()=>[
   C('depth','Profondità','deg',90,105,true,{range:[180,60],goal:'gomito a 90° o meno',spot:'el',need:['sh','el','wr'],value:(m,r)=>mn(m.elbow,...near(m,r.b)),live:(m,i)=>m.elbow(i),at:r=>r.b,pill:()=>'gomito',cue:v=>['SCENDI DI PIÙ',`Gomito a ${it(v)}°, obiettivo 90°`],fix:v=>['Porta il bilanciere più giù',`Gomito a ${it(v)}°, obiettivo 90°`]}),
   straight('Braccia tese','elbow',160,150,'in alto almeno 160°',v=>['ESTENDI LE BRACCIA',`In alto arrivi a ${it(v)}°, servono 160°`],v=>['Estendi del tutto le braccia',`In alto arrivi a ${it(v)}°, servono 160°`],{spot:'sh',need:['sh','el','wr']}),
   C('fore','Avambraccio','deg',15,25,true,{range:[0,35],goal:'in basso verticale, max 15°',spot:'wr',need:['el','wr'],value:(m,r)=>Math.abs(m.fore(r.b)),live:(m,i)=>Math.abs(m.fore(i)),at:r=>r.b,cue:v=>['AVAMBRACCI VERTICALI',`Inclinati di ${it(v)}°, massimo 15°`],fix:v=>['Tieni gli avambracci verticali',`In basso sono inclinati di ${it(v)}°, il massimo è 15°`]}),
   C('hips','Bacino','cm',2,4,true,{shown:true,range:[0,6],goal:'indicativo, non dà voto',spot:'hip',need:['hip'],value:(m,r)=>Math.max(0,mx(i=>(m.y('hip',i)-m.y('hip',S0(r)))*100,r.s0,r.e0)),live:(m,i,r)=>Math.max(0,(m.y('hip',i)-m.y('hip',S0(r)))*100),at:r=>r.end??r.e0}),
   lower(1,.6,1.5)]},
press:{name:'Military press',short:'Military press',sub:'di lato',up:true,stand:true,trail:'wr',sig:'wrY',main:'lock',min:.18,how:'Di lato, telefono fermo a 3-4 metri: lascia spazio sopra la testa.',phases:['SU','GIÙ','IN BASSO'],
  bones:{'sh-el':'lock','el-wr':'lock','sh-hip':'over'},
  checks:()=>[
   C('lock','Braccia tese','deg',165,155,false,{range:[40,180],goal:'in alto almeno 165°',spot:'el',need:['sh','el','wr'],value:(m,r)=>mx(m.elbow,...near(m,r.b,.2)),live:(m,i)=>m.elbow(i),at:r=>r.b,pill:()=>'gomito',cue:v=>['ESTENDI LE BRACCIA',`In alto arrivi a ${it(v)}°, servono 165°`],fix:v=>['Estendi del tutto le braccia',`In alto arrivi a ${it(v)}°, servono 165°`]}),
   C('foot','Piede','cm',5,9,true,{range:[0,14],goal:'in alto entro 5 cm dal centro',spot:'to',need:['wr','to'],value:(m,r)=>Math.abs(m.x('wr',r.b)-m.mid(r.b))*100,live:()=>null,at:r=>r.b,cue:v=>['BILANCIERE SU METÀ PIEDE',`In alto è a ${it(v)} cm, massimo 5`],fix:v=>['Porta il bilanciere sopra metà piede',`In alto è a ${it(v)} cm, il massimo è 5`]}),
   C('stack','Spalla','cm',5,10,true,{range:[0,14],goal:'in alto entro 5 cm',spot:'wr',need:['wr','sh'],value:(m,r)=>Math.abs(m.x('wr',r.b)-m.x('sh',r.b))*100,live:()=>null,at:r=>r.b,cue:v=>['BILANCIERE SOPRA LA SPALLA',`In alto è a ${it(v)} cm, massimo 5`],fix:v=>['Porta il bilanciere sopra la spalla',`In alto è a ${it(v)} cm, il massimo è 5`]}),
   C('over','Indietro','deg',8,15,true,{range:[0,20],goal:'massimo 8°',spot:['sh','hip'],need:['sh','hip'],value:(m,r)=>Math.max(0,mx(i=>-m.lean(i),r.s0,r.e0)),live:(m,i)=>Math.max(0,-m.lean(i)),at:r=>r.end??r.e0,early:true,cue:v=>['NON INARCARTI INDIETRO',`Vai indietro di ${it(v)}°, massimo 8°`],fix:v=>['Non inarcarti indietro',`Vai indietro di ${it(v)}°, il massimo è 8°`]}),
   lower(1,.6,1.5)]},
pullup:{name:'Trazioni',sub:'di fronte o di schiena',up:true,stand:false,front:true,trail:'shM',sig:'pullY',main:'top',min:.12,how:'Di fronte o di schiena, telefono fermo, dalla sbarra ai piedi.',phases:['SU','GIÙ','APPESO'],
  bones:{'sh-el':'top','el-wr':'top','sh-hip':'swing'},
  checks:()=>[
   C('lock','Appeso','deg',160,150,false,{range:[40,180],goal:'in basso almeno 160°',spot:'sh',need:['sh','el','wr'],value:(m,r)=>ends(m,r,m.elbow2),live:(m,i)=>m.elbow2(i),at:r=>Math.min(m_end(r),r.e0),cue:v=>['BRACCIA TESE IN BASSO',`Arrivi a ${it(v)}°, servono 160°`],fix:v=>['Distendi del tutto le braccia in basso',`Arrivi a ${it(v)}°, servono 160°`]}),
   C('top','Gomiti','deg',65,80,true,{range:[180,40],goal:'in alto 65° o meno',spot:'el',need:['sh','el','wr'],value:(m,r)=>mn(m.elbow2,...near(m,r.b)),live:(m,i)=>m.elbow2(i),at:r=>r.b,pill:()=>'gomiti',cue:v=>['SALI DI PIÙ',`Gomiti a ${it(v)}°, obiettivo 65°`],fix:v=>['Sali di più',`Gomiti a ${it(v)}°, obiettivo 65°`]}),
   C('same','Altezza','cm',3,6,true,{range:[0,10],goal:'come la prima, entro 3 cm',spot:'ear',need:['sh','wr'],value:(m,r)=>Math.max(0,(m.first-m.pullY(r.b))*100),live:()=>null,at:r=>r.b,cue:v=>['STAI PERDENDO ALTEZZA',`${it(v)} cm più in basso della prima`],fix:v=>['Mantieni l’altezza della prima',`Finisci ${it(v)} cm più in basso, il massimo è 3`]}),
   C('swing','Dondolio','cm',6,10,true,{range:[0,14],goal:'massimo 6 cm',spot:'hip',need:['hip'],value:(m,r)=>(mx(m.hipX,r.s0,r.e0)-mn(m.hipX,r.s0,r.e0))*100,live:(m,i,r)=>(mx(m.hipX,r.s0,i)-mn(m.hipX,r.s0,i))*100,at:r=>r.end??r.e0,early:true,cue:v=>['NON DONDOLARE',`Ti sposti di ${it(v)} cm, massimo 6`],fix:v=>['Non dondolare',`Il bacino si sposta di ${it(v)} cm, il massimo è 6`]}),
   hold(.25,.1),lower(1.5,1,2)]},
pushup:{name:'Piegamenti',sub:'di lato',up:false,stand:false,trail:'sh',sig:'shY',main:'depth',min:.1,how:'Di lato, telefono basso, dalla testa ai piedi.',phases:['GIÙ','SU','BRACCIA TESE'],
  bones:{'sh-el':'depth','el-wr':'depth','sh-hip':'body','hip-kn':'body','kn-an':'body','sh-ear':'head'},
  checks:()=>[
   C('depth','Profondità','deg',90,105,true,{range:[180,60],goal:'gomito a 90° o meno',spot:'el',need:['sh','el','wr'],value:(m,r)=>mn(m.elbow,...near(m,r.b)),live:(m,i)=>m.elbow(i),at:r=>r.b,pill:()=>'gomito',cue:v=>['SCENDI DI PIÙ',`Gomito a ${it(v)}°, obiettivo 90°`],fix:v=>['Scendi di più',`Gomito a ${it(v)}°, obiettivo 90°`]}),
   straight('Braccia tese','elbow',160,150,'in alto almeno 160°',v=>['ESTENDI LE BRACCIA',`In alto arrivi a ${it(v)}°, servono 160°`],v=>['Estendi del tutto le braccia',`In alto arrivi a ${it(v)}°, servono 160°`],{spot:'sh',need:['sh','el','wr']}),
   C('body','Corpo dritto','deg',165,155,false,{range:[130,180],goal:'almeno 165°',spot:'hip',need:['sh','hip','an'],value:(m,r)=>mn(m.body,r.s0,r.e0),live:(m,i)=>m.body(i),at:r=>r.end??r.e0,early:true,cue:v=>['CORPO IN LINEA',`Spalla, anca e caviglia a ${it(v)}°, servono 165°`],fix:v=>['Tieni il corpo in linea',`Spalla, anca e caviglia fanno ${it(v)}°, servono 165°`]}),
   C('line','Anche','cm',4,8,true,{range:[0,12],goal:'in linea entro 4 cm',spot:['hip','kn'],need:['sh','hip','an'],value:(m,r)=>mx(m.sag,r.s0,r.e0),live:(m,i)=>m.sag(i),at:r=>r.end??r.e0,early:true,cue:v=>['ANCHE IN LINEA',`Fuori linea di ${it(v)} cm, massimo 4`],fix:v=>['Riporta le anche in linea',`Sono fuori linea di ${it(v)} cm, il massimo è 4`]}),
   C('head','Testa','deg',150,140,false,{range:[110,180],goal:'in linea, almeno 150°',spot:'ear',need:['ear','sh','hip'],value:(m,r)=>mn(m.headA,r.s0,r.e0),live:(m,i)=>m.headA(i),at:r=>r.end??r.e0,early:true,cue:v=>['TESTA IN LINEA',`Collo a ${it(v)}°, servono 150°`],fix:v=>['Tieni la testa in linea',`Collo a ${it(v)}°, servono 150°`]}),
   lower(1,.6,1.5)]},
curl:{name:'Curl',sub:'di lato',up:true,stand:true,trail:'wr',sig:'wrY',main:'top',min:.12,how:'Di lato, braccio che lavora verso il telefono, corpo intero.',phases:['SU','GIÙ','IN BASSO'],
  bones:{'sh-el':'pin','el-wr':'top','sh-hip':'swing'},
  checks:()=>[
   straight('Braccio teso','elbow',150,140,'in basso almeno 150°',v=>['BRACCIO TESO IN BASSO',`Arrivi a ${it(v)}°, servono 150°`],v=>['Distendi il braccio in basso',`Arrivi a ${it(v)}°, servono 150°`],{spot:'wr',need:['sh','el','wr']}),
   C('top','Flessione','deg',55,70,true,{range:[180,30],goal:'in alto 55° o meno',spot:'el',need:['sh','el','wr'],value:(m,r)=>mn(m.elbow,...near(m,r.b)),live:(m,i)=>m.elbow(i),at:r=>r.b,pill:()=>'gomito',cue:v=>['CHIUDI DI PIÙ',`Gomito a ${it(v)}°, obiettivo 55°`],fix:v=>['Completa la flessione',`Gomito a ${it(v)}°, obiettivo 55°`]}),
   C('pin','Gomito fermo','deg',15,25,true,{range:[0,35],goal:'si sposta al massimo di 15°',spot:['sh','el'],need:['sh','el'],value:(m,r)=>mx(i=>Math.abs(m.upper(i)-m.upper(S0(r))),r.s0,r.e0),live:(m,i,r)=>Math.abs(m.upper(i)-m.upper(S0(r))),at:r=>r.end??r.e0,early:true,cue:v=>['GOMITO FERMO',`Il braccio si sposta di ${it(v)}°, massimo 15°`],fix:v=>['Tieni il gomito fermo',`Il braccio si sposta di ${it(v)}°, il massimo è 15°`]}),
   C('swing','Busto fermo','deg',5,10,true,{range:[0,16],goal:'massimo 5°',spot:['sh','hip'],need:['sh','hip'],value:(m,r)=>mx(i=>Math.abs(m.lean(i)-m.lean(S0(r))),r.s0,r.e0),live:(m,i,r)=>Math.abs(m.lean(i)-m.lean(S0(r))),at:r=>r.end??r.e0,early:true,cue:v=>['NON DONDOLARE',`Il busto si muove di ${it(v)}°, massimo 5°`],fix:v=>['Tieni fermo il busto',`Si muove di ${it(v)}°, il massimo è 5°`]}),
   C('rise','Spalla','cm',2.5,4,true,{shown:true,range:[0,6],goal:'indicativo, non dà voto',spot:'sh',need:['sh'],value:(m,r)=>Math.max(0,mx(i=>(m.y('sh',i)-m.y('sh',S0(r)))*100,r.s0,r.e0)),live:(m,i,r)=>Math.max(0,(m.y('sh',i)-m.y('sh',S0(r)))*100),at:r=>r.end??r.e0}),
   hold(.3,.15),lower(1.5,1,2)]},
row:{name:'Rematore',sub:'di lato',up:true,stand:true,trail:'wr',sig:'wrY',main:'top',min:.12,how:'Di lato, braccio che lavora verso il telefono, corpo intero.',phases:['SU','GIÙ','IN BASSO'],
  bones:{'sh-el':'top','el-wr':'top','sh-hip':'torso'},
  checks:()=>[
   straight('Allungo','elbow',155,140,'in basso almeno 155°',v=>['ALLUNGA IN BASSO',`Arrivi a ${it(v)}°, servono 155°`],v=>['Allunga di più in basso',`Il gomito arriva a ${it(v)}°, servono 155°`],{spot:'sh',need:['sh','el','wr']}),
   C('top','Gomito','deg',90,105,true,{range:[180,60],goal:'in alto 90° o meno',spot:'el',need:['sh','el','wr'],value:(m,r)=>mn(m.elbow,...near(m,r.b)),live:(m,i)=>m.elbow(i),at:r=>r.b,pill:()=>'gomito',cue:v=>['TIRA PIÙ IN ALTO',`Gomito a ${it(v)}°, obiettivo 90°`],fix:v=>['Tira più in alto',`Gomito a ${it(v)}°, obiettivo 90°`]}),
   C('reach','Fianco','cm',4,10,true,{range:[0,16],goal:'entro 4 cm sotto l’anca',spot:'wr',need:['wr','hip'],value:(m,r)=>Math.max(0,(m.y('hip',r.b)-m.y('wr',r.b))*100),live:()=>null,at:r=>r.b,cue:v=>['PORTA IL PESO AL FIANCO',`Si ferma ${it(v)} cm sotto l’anca`],fix:v=>['Porta il peso fino al fianco',`Si ferma ${it(v)} cm sotto l’anca, il massimo è 4`]}),
   C('torso','Busto fermo','deg',10,18,true,{range:[0,26],goal:'si alza al massimo di 10°',spot:['sh','hip'],need:['sh','hip'],value:(m,r)=>Math.max(0,mx(i=>m.lean(S0(r))-m.lean(i),r.s0,r.e0)),live:(m,i,r)=>Math.max(0,m.lean(S0(r))-m.lean(i)),at:r=>r.end??r.e0,early:true,cue:v=>['BUSTO FERMO',`Si alza di ${it(v)}°, massimo 10°`],fix:v=>['Tieni fermo il busto',`Si alza di ${it(v)}°, il massimo è 10°`]}),
   C('hips','Anche ferme','cm',6,9,true,{range:[0,14],goal:'massimo 6 cm',spot:'hip',need:['hip'],value:(m,r)=>mx(i=>Math.hypot(m.x('hip',i)-m.x('hip',S0(r)),m.y('hip',i)-m.y('hip',S0(r)))*100,r.s0,r.e0),live:(m,i,r)=>Math.hypot(m.x('hip',i)-m.x('hip',S0(r)),m.y('hip',i)-m.y('hip',S0(r)))*100,at:r=>r.end??r.e0,early:true,cue:v=>['ANCHE FERME',`Si spostano di ${it(v)} cm, massimo 6`],fix:v=>['Tieni ferme le anche',`Si spostano di ${it(v)} cm, il massimo è 6`]}),
   hold(.4,.2),lower(1.5,1,2)]}
};
function m_end(r){return r.end??r.e0}
// The frame that shows a check best: the turning point, or the worst instant for faults that can happen all along the rep.
export function moment(c,m,r){let i=c.at(r);if(c.peak)i=c.peak(m,r);else if(c.early){let w=-Infinity;i=r.b;for(let k=r.s0;k<=r.e0;k++){const v=c.live(m,k,r),x=v==null?NaN:c.low?v:-v;if(x>w+1e-9){w=x;i=k}}}return clamp(Math.round(isFinite(i)?i:r.b),0,m.N-1)}

// ---- from pixels to centimetres ----
export function analyze(raw){
  const {T,W,H:VH,ex}=raw,N=T.length,E=EX[ex],o={height:raw.height,bar:!!raw.bar,fast:!!raw.fast},dts=[];for(let i=1;i<N;i++)dts.push(T[i]-T[i-1]);
  const dt=median(dts),fps=1/dt,H=raw.height/100,F=.78125*Math.max(W,VH),cx=W/2,cy=VH/2,win=(Math.round(.2*fps)|1),P=[],V=[];
  for(let k=0;k<33;k++){const x=new Float64Array(N),y=new Float64Array(N),v=new Float64Array(N);for(let i=0;i<N;i++){x[i]=raw.pts[i*99+k*3];y[i]=raw.pts[i*99+k*3+1];v[i]=raw.pts[i*99+k*3+2]}P.push([savgol(x,win),savgol(y,win)]);V.push(gauss(v,3))}
  const vis=(k)=>mean(Array.from(V[k])),sum=s=>[s.sh,s.el,s.wr,s.hip,s.kn,s.an].reduce((a,k)=>a+vis(k),0),S=E.frontal||sum(R)>=sum(L)?R:L,O=S===R?L:R;
  // gravity and axes for every frame
  const tilt=raw.tilt?.at,D=[],RT=[],FW=[];let gA=new Float64Array(N),gB=new Float64Array(N);if(tilt)for(let i=0;i<N;i++){gA[i]=tilt[i].A;gB[i]=tilt[i].B}
  if(tilt&&raw.tilt.used>2){gA=gauss(gA,.3*fps);gB=gauss(gB,.3*fps)}
  for(let i=0;i<N;i++){const d=unit([gA[i],1,-gB[i]/W*F]),fw=unit([-d[2]*d[0],-d[2]*d[1],1-d[2]*d[2]]);let rt=unit(cross(d,fw));if(rt[0]<0)rt=rt.map(v=>-v);D.push(d);FW.push(fw);RT.push(rt)}
  const ray=(k,i)=>[(P[k][0][i]-cx)/F,(P[k][1][i]-cy)/F,1],rayM=(a,b,i)=>[((P[a][0][i]+P[b][0][i])/2-cx)/F,((P[a][1][i]+P[b][1][i])/2-cy)/F,1];
  const atZ=(r,i,z)=>{const s=z/dot(r,FW[i]);return [r[0]*s,r[1]*s,r[2]*s]},floorZ=(r,i,hc,h)=>{const q=dot(r,D[i]);return q>.02?dot(r,FW[i])*(hc-h)/q:NaN};
  const a2=(a,b,c,i)=>angle([P[a][0][i],P[a][1][i]],[P[b][0][i],P[b][1][i]],[P[c][0][i],P[c][1][i]]);
  // --- scale: standing frame if there is one, otherwise body proportions
  let cal=null;
  if(E.stand){const ok=[];for(let i=0;i<N;i++){const lx=(P[S.sh][0][i]-P[S.hip][0][i]),ly=(P[S.hip][1][i]-P[S.sh][1][i]);if(V[S.eye][i]>.5&&V[S.to][i]>.5&&V[S.an][i]>.5&&a2(S.hip,S.kn,S.an,i)>160&&Math.abs(Math.atan2(lx,ly)*DEG)<15)ok.push([i,P[S.to][1][i]-(P[2][1][i]+P[5][1][i])/2])}
    if(ok.length>=Math.max(3,.1*fps)){ok.sort((a,b)=>b[1]-a[1]);const U=ok.slice(0,Math.max(3,Math.ceil(ok.length*.35))),hc=[],gp=[];
      for(const [i] of U.filter((u,n)=>n%Math.ceil(U.length/40)===0)){const za=floorZ(ray(S.to,i),i,1,.015);if(!(za>0))continue;let zb=V[O.to][i]>.35?floorZ(ray(O.to,i),i,1,.015):NaN;if(!(zb>za*1.005&&zb<za*1.6))zb=NaN;
        let h=1.3;for(let n=0;n<4;n++){const zm=isNaN(zb)?za+.14/h:(za+zb)/2;h=.936*H/(1-dot(atZ(rayM(2,5,i),i,zm),D[i]))}hc.push(h);if(!isNaN(zb))gp.push((zb-za)*h)}
      const h=median(hc);if(h>.15&&h<2.4){const gap=gp.length>hc.length*.3?clamp(median(gp),.1,.7):.28,z=(k,x)=>gauss(Array.from({length:N},(_,i)=>floorZ(ray(k,i),i,h,x)),.25*fps),zn=z(S.to,.02),za=z(S.an,.08);
        if(zn.every(v=>v>.6&&v<14))cal={mode:'stand',hc:h,gap,zn,za,zm:zn.map(v=>v+gap/2),dist:median(Array.from(zn))}}}}
  // seen from the front: both feet at the same distance, camera height from the eyes of the standing person
  if(E.frontal&&cal){const ok=[];for(let i=0;i<N;i++)if([S.an,O.an,S.eye].every(k=>V[k][i]>.5)&&a2(S.hip,S.kn,S.an,i)>165&&a2(O.hip,O.kn,O.an,i)>165)ok.push([i,(P[S.an][1][i]+P[O.an][1][i])/2-(P[2][1][i]+P[5][1][i])/2]);ok.sort((a,b)=>b[1]-a[1]);const U=ok.slice(0,Math.max(3,Math.ceil(ok.length*.35))).map(o=>o[0]);
    if(U.length>=3){const z1=(i,hc)=>(floorZ(ray(S.an,i),i,hc,.08)+floorZ(ray(O.an,i),i,hc,.08))/2,hc=median(U.map(i=>{let h=1.1;for(let n=0;n<6;n++)h=.936*H/(1-dot(atZ(rayM(2,5,i),i,z1(i,h)/h),D[i]));return h})),z=gauss(Array.from({length:N},(_,i)=>z1(i,hc)),.4*fps);if(hc>.15&&hc<2.4&&z.every(v=>v>.6&&v<14))cal={mode:'stand',hc,gap:0,zn:z,za:z,zm:z,dist:median(Array.from(z))};else cal=null}else cal=null}
  if(!cal){const len=[];for(let i=0;i<N;i++){const p=(E.front?[[12,11],[24,23],[26,25],[28,27]]:[[S.sh],[S.hip],[S.kn],[S.an]]).map(k=>k.length>1?rayM(k[0],k[1],i):ray(k[0],i)).map(r=>{const q=atZ(r,i,1);return [dot(q,RT[i]),-dot(q,D[i])]});len.push(p.slice(1).reduce((s,q,n)=>s+Math.hypot(q[0]-p[n][0],q[1]-p[n][1]),0))}
    const z=.779*H/quant(len,.9);cal={mode:'body',hc:0,gap:0,zn:new Float64Array(N).fill(z),za:new Float64Array(N).fill(z),zm:new Float64Array(N).fill(z),dist:z}}
  const st=cal.mode==='stand',off=E.frontal?{}:{sh:st?-.17:0,el:st?-.19:0,wr:st?-.17:0,ix:st?-.17:0,hip:st?-.09:0,kn:st?-.1:0,ear:st?-.07:0};
  const Z=(j,i)=>j==='an'?cal.za[i]:j==='he'||j==='to'?cal.zn[i]:cal.zm[i]+(off[j]||0);
  const w3=(r,i,z)=>{const q=atZ(r,i,z);return [dot(q,RT[i]),cal.hc-dot(q,D[i]),dot(q,FW[i])]};
  const J={};for(const j of Object.keys(R))if(j!=='eye')J[j]=Array.from({length:N},(_,i)=>w3(ray(S[j],i),i,Z(j,i)));
  J.shM=Array.from({length:N},(_,i)=>w3(rayM(11,12,i),i,cal.zm[i]));J.hipM=Array.from({length:N},(_,i)=>w3(rayM(23,24,i),i,cal.zm[i]));J.wrM=Array.from({length:N},(_,i)=>w3(rayM(15,16,i),i,cal.zm[i]));
  const feet=median(J.to.map((p,i)=>p[0]-J.he[i][0])),look=median(J.shM.map((p,i)=>w3(ray(0,i),i,cal.zm[i])[0]-J.ear[i][0])),dir=(E.stand?(Math.abs(feet)>.05?feet:look):median(J.shM.map((p,i)=>p[0]-J.hipM[i][0])))<0?-1:1;
  // --- legs in 3D (squat): the near knee comes towards the lens, so its depth is solved from the segment lengths
  let elev,kneeS;
  if(E.legs3d&&st){const id=[];for(let i=0;i<N;i++)if(a2(S.hip,S.kn,S.an,i)>165)id.push(i);const U=id.length>4?id:[J.shM.map((p,i)=>[p[1],i]).sort((a,b)=>b[0]-a[0])[0][1]];
    const mid=i=>w3(ray(S.kn,i),i,cal.za[i]+(cal.zm[i]-.09-cal.za[i])*.53),d3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),SL=median(U.map(i=>d3(mid(i),J.an[i]))),TL=median(U.map(i=>d3(mid(i),J.hip[i])));
    const K=[[],[],[]];for(let i=0;i<N;i++){const a=J.an[i],h=J.hip[i],m=mid(i),r=ray(S.kn,i);let best=Infinity,ks=m;for(let z=-.3;z<=.3;z+=.004){const k=w3(r,i,cal.za[i]+z),e=(d3(k,a)-SL)**2+(d3(k,h)-TL)**2;if(e<best){best=e;ks=k}}
      let b=clamp((180-angle(a,m,h)-25)/30,0,1);b=b*b*(3-2*b);const k=w3(r,i,(1-b)*m[2]+b*ks[2]);for(let c=0;c<3;c++)K[c].push(k[c])}
    J.kn=K[0].map((_,i)=>[K[0][i],K[1][i],K[2][i]]);cal.thigh=TL}
  // --- both legs in 3D from the front: knees come towards the lens and hips go away from it, so each depth is solved from the segment lengths
  const F3={R:[],L:[]};if(E.frontal){const back=median(Array.from({length:N},(_,i)=>P[S.hip][0][i]-P[O.hip][0][i]))>0?-1:1,d3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),I=J.shM.map((p,i)=>[p[1],i]).sort((a,b)=>b[0]-a[0]).slice(0,Math.max(3,Math.round(N*.06))).map(q=>q[1]);
    for(const [z,Q] of [['R',S],['L',O]]){const A0=i=>w3(ray(Q.an,i),i,cal.zm[i]),SL=Math.max(.2*H,median(I.map(i=>d3(w3(ray(Q.kn,i),i,cal.zm[i]),A0(i))))),TL=Math.max(.2*H,median(I.map(i=>d3(w3(ray(Q.hip,i),i,cal.zm[i]),w3(ray(Q.kn,i),i,cal.zm[i]))))),kz=[],hz=[],near3=(r,i,c,l,from,to)=>{let b=1e9,o=from;for(let u=0;u<=60;u++){const q=from+(to-from)*u/60,e=Math.abs(d3(w3(r,i,q),c)-l);if(e<b-1e-4){b=e;o=q}}return o};
      for(let i=0;i<N;i++){const a=A0(i);kz.push(near3(ray(Q.kn,i),i,a,SL,cal.zm[i],cal.zm[i]-back*.42)-cal.zm[i])}const ks=gauss(kz,.05*fps);for(let i=0;i<N;i++)hz.push(near3(ray(Q.hip,i),i,w3(ray(Q.kn,i),i,cal.zm[i]+ks[i]),TL,cal.zm[i]+ks[i],cal.zm[i]+ks[i]+back*.5)-cal.zm[i]);const hs=gauss(hz,.05*fps);
      // line of the foot on the floor, from the frames where he stands still
      const ft=median(I.map(i=>{const t=w3(ray(Q.to,i),i,cal.zm[i]-back*.17),h=w3(ray(Q.an,i),i,cal.zm[i]);return (t[0]-h[0])/.17})),w=z==='R'?-back:back;
      for(let i=0;i<N;i++){const a=A0(i),k=w3(ray(Q.kn,i),i,cal.zm[i]+ks[i]),h=w3(ray(Q.hip,i),i,cal.zm[i]+hs[i]),f=clamp(Math.abs(ks[i]),0,.45),line=a[0]+ft*f;F3[z].push({a,k,h,line,z:cal.zm[i]+ks[i],into:w*(line-k[0])/Math.hypot(1,ft)*100})}}
    // shoulders: a forward lean brings them towards the lens, and off-centre that would look like a sideways lean
    const hm=i=>[0,1,2].map(c=>(F3.R[i].h[c]+F3.L[i].h[c])/2),TR=median(I.map(i=>d3(w3(rayM(11,12,i),i,cal.zm[i]),w3(rayM(23,24,i),i,cal.zm[i])))),sz=[];for(let i=0;i<N;i++){const h=hm(i),r=rayM(11,12,i);let b=1e9,o=h[2];for(let u=0;u<=60;u++){const q=h[2]-back*.45*u/60,e=Math.abs(d3(w3(r,i,q),h)-TR);if(e<b-1e-4){b=e;o=q}}sz.push(o)}
    const zs=gauss(sz,.08*fps);F3.trunk=Array.from({length:N},(_,i)=>{const h=hm(i),s=w3(rayM(11,12,i),i,zs[i]);return Math.atan2(s[0]-h[0],Math.hypot(s[1]-h[1],s[2]-h[2]))*DEG});F3.w=-back}
  const sm=f=>{const a=gauss(Array.from({length:N},(_,i)=>f(i)),Math.max(.6,fps*.033));return i=>a[clamp(i,0,N-1)]},two=p=>[p[0],p[1]];
  const m={N,fps,dt,T,P,V,S,O,J,D,RT,FW,F,cx,cy,cal,dir,ex,E,o,W,H:VH,first:0,project:(p,i)=>{const q=[0,1,2].map(c=>p[0]*RT[i][c]+(cal.hc-p[1])*D[i][c]+p[2]*FW[i][c]);return [cx+F*q[0]/q[2],cy+F*q[1]/q[2]]},
    x:(j,i)=>J[j][clamp(i,0,N-1)][0],y:(j,i)=>J[j][clamp(i,0,N-1)][1],mid:i=>(J.he[clamp(i,0,N-1)][0]+J.to[clamp(i,0,N-1)][0])/2,
    lean:sm(i=>Math.atan2((J.shM[i][0]-J.hipM[i][0])*dir,J.shM[i][1]-J.hipM[i][1])*DEG),elbow:sm(i=>angle(two(J.sh[i]),two(J.el[i]),two(J.wr[i]))),
    elbow2:sm(i=>(a2(12,14,16,i)+a2(11,13,15,i))/2),knee:sm(i=>E.legs3d&&st?angle(J.an[i],J.kn[i],J.hip[i]):angle(two(J.an[i]),two(J.kn[i]),two(J.hip[i]))),hipA:sm(i=>angle(two(J.shM[i]),two(J.hipM[i]),two(J.kn[i]))),
    elev:sm(i=>{const h=J.hip[i],k=J.kn[i];return Math.asin(clamp((h[1]-k[1])/Math.hypot(h[0]-k[0],h[1]-k[1],h[2]-k[2]),-1,1))*DEG}),
    fore:sm(i=>Math.atan2(J.wr[i][0]-J.el[i][0],J.wr[i][1]-J.el[i][1])*DEG),upper:sm(i=>Math.atan2((J.el[i][0]-J.sh[i][0])*dir,J.sh[i][1]-J.el[i][1])*DEG),
    body:sm(i=>angle(two(J.sh[i]),two(J.hip[i]),two(J.an[i]))),headA:sm(i=>angle(two(J.ear[i]),two(J.sh[i]),two(J.hip[i]))),
    sag:sm(i=>{const a=J.sh[i],b=J.an[i],h=J.hip[i],L_=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return Math.abs((b[0]-a[0])*(a[1]-h[1])-(a[0]-h[0])*(b[1]-a[1]))/L_*100}),
    hipX:sm(i=>J.hipM[i][0]),pullY:sm(i=>J.shM[i][1]-J.wrM[i][1]),shY:sm(i=>J.shM[i][1]),wrY:sm(i=>J.wr[i][1]),armY:sm(i=>J.wr[i][1]-J.sh[i][1])};
  if(E.frontal){const avg=(k,i)=>(F3.R[i][k][0]+F3.L[i][k][0])/2,slow=f=>{const a=gauss(Array.from({length:N},(_,i)=>f(i)),.1*fps);return i=>a[clamp(i,0,N-1)]},flat=(k)=>slow(i=>F3.w*(avg('h',i)-avg('a',i))*100);m.F3=F3;m.kneeIn={R:slow(i=>F3.R[i].into),L:slow(i=>F3.L[i].into)};m.shift=flat();m.ratio=sm(i=>Math.abs(F3.R[i].k[0]-F3.L[i].k[0])/(Math.abs(F3.R[i].a[0]-F3.L[i].a[0])||1));
    m.side=slow(i=>F3.w*F3.trunk[i]);m.elevF=sm(i=>['R','L'].reduce((t,z)=>{const {k,h}=F3[z][i];return t+Math.asin(clamp((h[1]-k[1])/Math.hypot(h[0]-k[0],h[1]-k[1],h[2]-k[2]),-1,1))*DEG/2},0))}
  // the working part of a rep: from a quarter of the way down to a quarter of the way up
  m.act=r=>{const b=m.s[r.b],a=Math.max(m.s[r.s0],m.s[r.e0]),l=b+(a-b)*.75;let i=r.b,j=r.b;while(i>r.s0&&m.s[i-1]<l)i--;while(j<r.e0&&m.s[j+1]<l)j++;return [i,j]};
  const hl=sm(i=>(J.he[i][1]-J.to[i][1])*100);m.heel=i=>hl(i)-(m.heel0?.(i)??0);
  // --- reps
  const s=gauss(Array.from({length:N},(_,i)=>m[E.sig](i)),Math.max(.6,fps*.033)),v=(()=>{const g=new Float64Array(N);for(let i=0;i<N;i++){const a=Math.max(0,i-1),b=Math.min(N-1,i+1);g[i]=(s[b]-s[a])/((T[b]-T[a])||dt)}return gauss(g,Math.max(.6,fps*.033))})();
  m.s=s;m.v=v;const reps=findReps(s,v,T,E.up,E.min,fps);
  if(reps.length){m.first=m.pullY(reps[0].b);const refs=reps.map(r=>[r.b,median(Array.from({length:Math.round(.3*fps)+1},(_,k)=>hl((r.end??r.e0)-Math.round(.08*fps)+k)))]);m.heel0=i=>refs.reduce((a,r)=>Math.abs(r[0]-i)<Math.abs(a[0]-i)?r:a)[1]}
  const checks=E.checks(o),mDeg=(raw.shake||0)>5?raw.shake:5,flat=!raw.tilt&&E.legs3d&&cal.dist<2.6;
  for(const r of reps){r.j={};let lost=0,max=0;
    for(const c of checks){const a=r.s0,b=r.e0,seen=(c.need||[]).every(j=>{const k=[S[j]].concat(E.front?[O[j]]:[]);return k.every(q=>{let t=0,n=0;for(let i=a;i<=b;i++){t+=V[q][i];n++}return t/n>.5})});
      let val=seen?c.value(m,r):null;if(val==null||!isFinite(val)){r.j[c.k]={v:null,st:'na',why:seen?'cut':'hid'};continue}
      const mg=c.unit==='x'?.05:c.unit==='deg'?(c.k==='depth'&&flat?10:mDeg):c.unit==='cm'?2:2*dt,q=c.unit==='deg'?Math.round(val):c.unit==='cm'?Math.round(val*10)/10:Math.round(val*100)/100;
      let t=judge(c,q,mg);
      if(c.shown)t='shown';else{const w=c.half?4:8,cap=c.k==='lower'&&c.bad<0?w/2:w;max+=cap;lost+={ok:0,inc:0,off:w/2,bad:cap}[t]}
      r.j[c.k]={v:val,st:t,x:c.dir?.(m,r)}}
    r.lost=lost;r.max=max;r.score=max?Math.round(100*(1-lost/max)):null}
  // --- what to fix
  const w={bad:8,off:4},tot=checks.filter(c=>!c.shown).map(c=>{const js=reps.map(r=>r.j[c.k]).filter(j=>j.v!=null),lost=js.reduce((a,j)=>a+(w[j.st]||0)*(c.half?.5:1),0),far=js.length?js.reduce((a,j)=>(c.low?j.v>a.v:j.v<a.v)?j:a):null;return {c,lost,far,bad:js.some(j=>j.st==='bad'),inc:js.filter(j=>j.st==='inc').length,js}}).filter(t=>t.far);
  let order=tot.filter(t=>t.lost>0).sort((a,b)=>b.lost-a.lost);if(order[0]?.c.k==='lower'&&order.some(t=>t.bad&&t.c.k!=='lower'))order=[...order.filter(t=>t.c.k!=='lower'),order.find(t=>t.c.k==='lower')];
  const fixes=order.map(t=>({k:t.c.k,v:t.far.v,text:t.c.fix(t.far.v,t.far.x)}));const lw=tot.find(t=>t.c.k==='lower');
  if(lw&&!fixes.some(f=>f.k==='lower')){const md=median(lw.js.map(j=>j.v));if(md<lw.c.ideal*.87)fixes.push({k:'lower',v:md,soft:true,text:lw.c.fix(md)})}
  if(!fixes.length||fixes[0].soft){const n=tot.filter(t=>t.inc).sort((a,b)=>b.inc-a.inc)[0];if(n&&!fixes.some(f=>f.k===n.c.k))fixes.unshift({k:n.c.k,v:n.far.v,soft:true,text:n.c.fix(n.far.v,n.far.x)})}
  // from the front the callout goes on the knee that moves more
  let M=E;if(E.frontal){const w=z=>reps.reduce((a,r)=>a+(r.j['knee'+z].v||0),0);M={...E,main:w('L')>w('R')+.5?'kneeL':'kneeR'}}
  const sc=reps.filter(r=>r.score!=null).map(r=>r.score);
  // key = the one check the short version talks about; pic = the one worth a photo (a time can't be photographed)
  const f0=fixes[0],key=f0&&!(f0.soft&&f0.k==='lower')?f0.k:M.main,pic=['lower','hold'].includes(key)?M.main:key,load=['deadlift','bench','press','curl','row'].includes(ex)||o.bar;
  return {m,E:M,ex,key,pic,load,o,checks,reps,fixes:fixes.slice(0,3),avg:sc.length?Math.round(mean(sc)):null,tilt:raw.tilt,cal,hidden:[...new Set(checks.flatMap(c=>(c.need||[]).filter(j=>V[S[j]].reduce((a,b)=>a+b,0)/N<.5)))]}
}
// Every rep: working point b, start/end of movement, pause. Null start/end = cut off by the clip.
export function findReps(s,v,T,up,minAmp,fps){
  const N=s.length,q=up?1:-1,g=Array.from(s,x=>x*q),lo=quant(g,.04),hi=quant(g,.96),range=hi-lo;if(range<minAmp)return [];
  const d=Math.max(.38*range,minAmp*.7),X=[];let mode=0,a=0,b=0;
  for(let i=1;i<N;i++){if(g[i]>g[a])a=i;if(g[i]<g[b])b=i;
    if(mode>=0&&g[a]-g[i]>d){X.push([a,1]);mode=-1;b=i}else if(mode<=0&&g[i]-g[b]>d){X.push([b,-1]);mode=1;a=i}}
  if(mode===1)X.push([a,1]);else if(mode===-1)X.push([b,-1]);
  const rest=X.filter(e=>e[1]<0&&e[0]>2&&e[0]<N-3).map(e=>g[e[0]]),RL=rest.length?median(rest):lo,TH=clamp(.045*quant(Array.from(v,Math.abs),.97),.025,.05),out=[];
  X.forEach(([p,t],n)=>{if(t<0||p<3||p>N-4)return;let A=n?X[n-1][0]:0,B=n<X.length-1?X[n+1][0]:N-1;
    const cutA=A<=2&&g[A]-RL>.12*range,cutB=B>=N-3&&g[B]-RL>.12*range,tol=.015*range;
    let st=A;for(let i=A;i<p;i++)if(g[i]-g[A]<tol)st=i;while(st>A&&q*v[st]>=TH)st--;
    let en=B;for(let i=B;i>p;i--)if(g[i]-g[B]<tol)en=i;while(en<B&&-q*v[en]>=TH)en++;
    // stretches of real movement on each side; the biggest one is the phase, close neighbours that add to it belong too
    const runs=(a,b,d)=>{const o=[];let s0=-1;for(let i=a;i<=b;i++){const on=d*q*v[i]>=TH;if(on&&s0<0)s0=i;if(s0>=0&&(!on||i===b)){o.push([s0,i,Math.abs(g[i]-g[s0])]);s0=-1}}return o},amp=Math.max(g[p]-g[A],g[p]-g[B]),big=R=>R.reduce((m,r,i)=>r[2]>R[m][2]?i:m,0);
    const D1=runs(A,p,1),D2=runs(p,B,-1);if(D1.length){let i=big(D1);st=D1[i][0];while(i>0&&T[st]-T[D1[i-1][1]]<.35&&D1[i-1][2]>.06*amp)st=D1[--i][0]}
    if(D2.length){let i=big(D2);en=D2[i][1];while(i<D2.length-1&&T[D2[i+1][0]]-T[en]<.35&&D2[i+1][2]>.06*amp)en=D2[++i][1]}
    let p0=p;for(let i=p;i>=A;i--)if(q*v[i]>=TH){p0=i+1;break}let p1=p;for(let i=p;i<=B;i++)if(-q*v[i]>=TH){p1=i;break}p0=Math.min(p0,p);p1=Math.max(p1,p);
    const r={n:out.length+1,b:p,p0,p1,start:cutA?null:st,end:cutB?null:en,s0:cutA?A:st,e0:cutB?B:en,pause:T[p1]-T[p0]};
    r.first=cutA?null:T[p0]-T[st];r.second=cutB?null:T[en]-T[p1];r.lift=up?r.first:r.second;r.lower=up?r.second:r.first;
    r.lowEnd=up?r.e0:p0;r.lowT=i=>up?(i<p1?null:T[Math.min(i,r.e0)]-T[p1]):(cutA?null:T[Math.min(i,p0)]-T[st]);out.push(r)});
  return out}
