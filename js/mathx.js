// Small numeric helpers shared by the whole app.
export const DEG=180/Math.PI;
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const median=a=>{const b=[...a].sort((x,y)=>x-y),n=b.length;return n?(n%2?b[n>>1]:(b[n/2-1]+b[n/2])/2):NaN};
export const quant=(a,q)=>{const b=[...a].sort((x,y)=>x-y);return b[clamp(Math.round(q*(b.length-1)),0,b.length-1)]};
export const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const norm=a=>Math.hypot(...a);
export const unit=a=>{const n=norm(a)||1;return a.map(v=>v/n)};
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const angle=(a,b,c)=>{const u=a.map((v,i)=>v-b[i]),w=c.map((v,i)=>v-b[i]);let s=0;u.forEach((v,i)=>s+=v*w[i]);return Math.acos(clamp(s/((norm(u)*norm(w))||1),-1,1))*DEG};
// Gaussian smoothing, edges repeated.
export function gauss(a,s){
  const r=Math.max(1,Math.ceil(s*3.5)),k=[];let t=0;for(let i=-r;i<=r;i++){const v=Math.exp(-(i*i)/(2*s*s));k.push(v);t+=v}
  const n=a.length,o=new Float64Array(n);
  for(let i=0;i<n;i++){let v=0;for(let j=-r;j<=r;j++)v+=k[j+r]*a[clamp(i+j,0,n-1)];o[i]=v/t}
  return o}
// Savitzky-Golay, cubic: takes the shake out without flattening quick movement.
export function savgol(a,win){
  const n=a.length,h=Math.min(win>>1,(n-1)>>1),o=new Float64Array(n);if(h<2)return Float64Array.from(a);
  const fit=(c,at)=>{const A=Array.from({length:4},()=>new Float64Array(5));
    for(let i=c-h;i<=c+h;i++){const x=(i-c)/h,p=[1,x,x*x,x*x*x];for(let r=0;r<4;r++){for(let q=0;q<4;q++)A[r][q]+=p[r]*p[q];A[r][4]+=p[r]*a[i]}}
    for(let r=0;r<4;r++){let m=r;for(let q=r+1;q<4;q++)if(Math.abs(A[q][r])>Math.abs(A[m][r]))m=q;[A[r],A[m]]=[A[m],A[r]];for(let q=0;q<4;q++)if(q!==r){const f=A[q][r]/A[r][r];for(let z=r;z<5;z++)A[q][z]-=f*A[r][z]}}
    const x=(at-c)/h;return A[0][4]/A[0][0]+x*A[1][4]/A[1][1]+x*x*A[2][4]/A[2][2]+x*x*x*A[3][4]/A[3][3]};
  for(let i=0;i<n;i++)o[i]=fit(clamp(i,h,n-1-h),i);
  return o}
export const it=(x,n=0)=>{const s=Math.abs(x).toFixed(n).replace('.',',');return (x<0&&+Math.abs(x).toFixed(n)!==0?'−':'')+s};
