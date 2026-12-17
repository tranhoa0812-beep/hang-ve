/* Đọc chữ ngay trong máy: tìm dòng chữ, xoay thẳng, nhận ký tự */
const OCR=(()=>{
  let det,rec,cls,chars,ids;
  async function get(u,on){const r=await fetch(u);if(!r.ok)throw new Error('HTTP '+r.status);if(!r.body)return new Uint8Array(await r.arrayBuffer());const rd=r.body.getReader(),a=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;a.push(value);n+=value.length;on(value.length)}const o=new Uint8Array(n);let k=0;for(const x of a){o.set(x,k);k+=x.length}return o}
  async function init(base,on=()=>{}){
    if(det)return;let got=0;const tot=25e6,p=n=>{got+=n;on(Math.min(.99,got/tot))};
    ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL(base,location.href).href;
    /* file lớn được chia nhỏ, tải về rồi ghép lại */
    const join=async(n,k)=>{const a=await Promise.all(Array.from({length:k},(_,i)=>get(base+n+'.'+i+'.bin',p))),o=new Uint8Array(a.reduce((t,x)=>t+x.length,0));let q=0;for(const x of a){o.set(x,q);q+=x.length}return o};
    const [w,d,r,c,j]=await Promise.all([join('ort.wasm',4),get(base+'det.onnx',p),join('rec.onnx',4),get(base+'cls.onnx',p),fetch(base+'chars.json').then(x=>x.json())]);
    ort.env.wasm.wasmBinary=w.buffer;chars=j;ids=Object.keys(j).map(Number);
    const o={executionProviders:['wasm']};const D=await ort.InferenceSession.create(d,o);rec=await ort.InferenceSession.create(r,o);cls=await ort.InferenceSession.create(c,o);det=D;on(1);
  }
  const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d',{willReadFrequently:true})]};
  function tensor(im,w,h,mean,std){const n=w*h,a=new Float32Array(3*n),d=im.data;for(let i=0,p=0;i<n;i++,p+=4){a[i]=(d[p+2]/255-mean[0])/std[0];a[n+i]=(d[p+1]/255-mean[1])/std[1];a[2*n+i]=(d[p]/255-mean[2])/std[2]}return new ort.Tensor('float32',a,[1,3,h,w])}
  function hull(P){P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),H=[];for(const s of [1,-1]){const st=H.length;for(const p of s>0?P:[...P].reverse()){while(H.length>=st+2&&cr(H[H.length-2],H[H.length-1],p)<=0)H.pop();H.push(p)}H.pop()}return H}
  function rect(H){let b=null;for(let i=0;i<H.length;i++){const p=H[i],q=H[(i+1)%H.length],t=Math.atan2(q[1]-p[1],q[0]-p[0]),c=Math.cos(t),s=Math.sin(t);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const [x,y] of H){const u=x*c+y*s,v=-x*s+y*c;x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}const A=(x1-x0)*(y1-y0);if(!b||A<b.A)b={A,w:x1-x0,h:y1-y0,cx:((x0+x1)*c-(y0+y1)*s)/2,cy:((x0+x1)*s+(y0+y1)*c)/2,t}}if(b&&b.h>b.w){[b.w,b.h]=[b.h,b.w];b.t+=Math.PI/2}return b}
  function boxes(pr,W,H,sx,sy){
    const m=new Uint8Array(W*H),out=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(pr[i]>.3){m[i]=1;if(x+1<W)m[i+1]=1;if(y+1<H){m[i+W]=1;if(x+1<W)m[i+W+1]=1}}}
    const st=new Int32Array(W*H);for(let i=0;i<m.length;i++){if(m[i]!==1)continue;let n=0,k=0,sum=0,cnt=0;st[n++]=i;m[i]=2;const row=new Map();
      while(k<n){const j=st[k++],x=j%W,y=j/W|0;if(pr[j]>.3){sum+=pr[j];cnt++}const r=row.get(y);if(!r)row.set(y,[x,x]);else{if(x<r[0])r[0]=x;if(x>r[1])r[1]=x}
        if(x&&m[j-1]===1){m[j-1]=2;st[n++]=j-1}if(x+1<W&&m[j+1]===1){m[j+1]=2;st[n++]=j+1}if(y&&m[j-W]===1){m[j-W]=2;st[n++]=j-W}if(y+1<H&&m[j+W]===1){m[j+W]=2;st[n++]=j+W}}
      if(n<30||sum/cnt<.5)continue;const P=[];for(const [y,[a,b]] of row){P.push([a,y]);if(b!==a)P.push([b,y])}if(P.length<3)continue;const b=rect(hull(P));if(!b||b.h<3)continue;
      const d=b.w*b.h*1.6/(2*(b.w+b.h));b.w+=2*d;b.h+=2*d;const c=Math.cos(b.t),s=Math.sin(b.t);out.push({cx:b.cx*sx,cy:b.cy*sy,w:b.w*Math.hypot(c*sx,s*sy),h:b.h*Math.hypot(s*sx,c*sy),t:b.t})}
    return out}
  function strip(src,b,H,Wm,flip){const r=H/b.h;let w=Math.max(16,Math.round(b.w*r));if(Wm)w=Math.min(w,Wm);const W=Wm||Math.ceil(w/32)*32,[c,x]=cv(W,H);x.fillStyle='#7f7f7f';x.fillRect(0,0,W,H);x.imageSmoothingQuality='high';x.beginPath();x.rect(0,0,w,H);x.clip();x.translate(w/2,H/2);x.scale(w/b.w,r);x.rotate(-(b.t+(flip?Math.PI:0)));x.translate(-b.cx,-b.cy);x.drawImage(src,0,0);return x.getImageData(0,0,W,H)}
  const h5=[.5,.5,.5];
  async function read(src,b){const im=strip(src,b,48,0,b.flip),o=await rec.run({[rec.inputNames[0]]:tensor(im,im.width,48,h5,h5)}),t=o[rec.outputNames[0]],[,T,C]=t.dims,d=t.data;let s='',last=0,sc=0,n=0;for(let i=0;i<T;i++){let bi=0,bv=d[i*C];for(const k of ids){const v=d[i*C+k];if(v>bv){bv=v;bi=k}}if(bi&&bi!==last){s+=chars[bi];sc+=bv;n++}last=bi}return {s:s.trim(),c:n?sc/n:0}}
  async function run(src,on=()=>{},max=1920){
    const w=src.width,h=src.height,k=Math.min(1,max/Math.max(w,h)),W=Math.max(32,Math.round(w*k/32)*32),H=Math.max(32,Math.round(h*k/32)*32),[,x]=cv(W,H);x.imageSmoothingQuality='high';x.drawImage(src,0,0,W,H);
    const o=await det.run({[det.inputNames[0]]:tensor(x.getImageData(0,0,W,H),W,H,[.485,.456,.406],[.229,.224,.225])});
    const B=boxes(o[det.outputNames[0]].data,W,H,w/W,h/H).filter(b=>b.h>8&&b.w>b.h*.8);on(.4);
    /* chiều chữ: từng dòng bỏ phiếu */
    let n=0;const rest=()=>new Promise(r=>setTimeout(r));for(const b of B){if(++n%12===0)await rest();const im=strip(src,b,48,192,false),r=(await cls.run({[cls.inputNames[0]]:tensor(im,192,48,h5,h5)}))[cls.outputNames[0]].data;b.p=r[1]}
    for(const b of B){let v=0;for(const q of B){if(q.w<q.h*2.5)continue;const dt=Math.cos(q.t-b.t),D=Math.hypot(q.cx-b.cx,q.cy-b.cy);if(Math.abs(dt)<.9)continue;v+=(q.p-.5)*Math.sign(dt)*Math.min(8,q.w/q.h)/(1+(D/(w*.12))**2)}b.flip=v>0}
    const L=[];for(const [i,b] of B.entries()){const r=await read(src,b);if(i%5===0)await rest();on(.4+.6*(i+1)/B.length);if(r.s&&r.c>.5)L.push({s:r.s,c:+r.c.toFixed(2),cx:b.cx,cy:b.cy,w:b.w,h:b.h,t:b.t+(b.flip?Math.PI:0)})}
    return L}
  return {init,run}
})();
