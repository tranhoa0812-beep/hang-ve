/* Từ các dòng chữ rời: gom về từng nhãn, rồi tách người gửi, người nhận, mã, hàng gì */
const LABEL=(()=>{
  const NONE='KHÔNG THẤY RÕ';
  /* tên người không để trong code: nhập ở mục Tên người, lưu trong máy */
  const BUY=['MANGO','ZARA','DUB','BERSHKA','SFERA','LEFTIES','PULL & BEAR','GLORIA JEANS','EASY WEAR','GREEN COAST','COCONUT'];
  const WORD=['DEVELOPMENT','MATERIALS','MATERIAL','SAMPLE','ORIGINAL','FABRIC','BUTTON','FITTING','ADDITIONAL','RETURN','OPTION','ZIPPER','PULLER','BABY','GIRL','TEEN','SIZE-SET','BULK'];
  const ed=(a,b)=>{const m=a.length,n=b.length;if(Math.abs(m-n)>3)return 9;let p=Array.from({length:n+1},(_,i)=>i);for(let i=1;i<=m;i++){const q=[i];for(let j=1;j<=n;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[n]};
  const near=(t,L)=>{const u=t.toUpperCase().replace(/ /g,'');let b=null,d=9;for(const x of L){const e=ed(u,x.toUpperCase().replace(/ /g,''));if(e<d){d=e;b=x}}return b&&d<=(b.length<3?0:b.length>=8||/ /.test(b)?2:1)?b:null};
  const NOISE=/(FUSION|COURIER|EXPRESS|WWW\.|GLOBAL|MASTER|DOCUMENT|SMALL PAC|SEOUL|PUSAN|HANOI|HO ?CHI|SHANG|JAKART|COLOMBO|GUANGZ|QING|TEL ?[:(8]|FAX|CO\.,|LTD|INDUSTR|RIVER|HAMLET|PROVINCE|KOREA|HANOL|^DEST|^TO$|^[\d\s.,]+$|SHIPPER|\d{1,4}-\d{3,4}-\d{4})/i;
  function key(s){
    const t=s.trim();let m=/^[^A-Za-z0-9]{0,2}([A-Za-z]{2,8})\s*[.:;]+\s*(.*)$/.exec(t);
    if(m){const k=m[1].toUpperCase(),v=m[2];for(const [K,n,d] of [['FACTORY','F',2],['ATTN','A',1],['FROM','R',1],['ITEM','I',1],['DATE','D',1]])if(ed(k,K)<=d||K.endsWith(k)&&k.length>=(K==='FACTORY'?3:2))return[n,v];if(/^[A-Z]{0,2}[EI][EI]?M$/.test(k))return['I',v];if(k==='TO'||k==='FTY'||k==='TY')return['F',v]}
    if(m=/^(ATTN|FROM|ITEM|DATE|FACTORY)\b\s*(.*)$/i.exec(t))return[{ATTN:'A',FROM:'R',ITEM:'I',DATE:'D',FACTORY:'F'}[m[1].toUpperCase()],m[2]];
    if(m=/^[A-Z]{0,3}[O0]?M?\s*[.:]?\s*(GGS?S?|CGS|G6S)\s*[/.]\s*(\S.*)$/i.exec(t))return['R',m[2]];
    if(m=/^S\s*\/?\s*(?:[#$]\s*:|:(?=\s*[A-Z]{2}))\s*(.*)$/i.exec(t))return['S',m[1]];
    if(/VI?ETNA?M|HOABINH|^GGS V/i.test(t))return['F',t];
    if(/^(\S{1,4}\s*[:.]\s*)?(MS|MR)[.,\s]+[A-Za-z]{2,}/i.test(t)||/\.\s*MD$/i.test(t))return['A',t.replace(/^\S{1,4}\s*:\s*/,'')];
    if(/(NOV|DEC|OCT|SEP|AUG|JUL|JUN|MAY|APR|MAR|FEB|JAN)[A-Z]*\.?\s*,?\s*\d*\s*\d?,?\s*20\d\d$/i.test(t)||/^20\d\d-\d\d-\d\d$/.test(t)||/[,.\d\s]20?2\d$/.test(t)&&!/[#]/.test(t)&&/^.{0,12}\d/.test(t))return['D',t];
    return['',t]}
  const RK={F:0,A:1,R:2,I:3,S:4,D:6};
  function group(L){
    const N=L.filter(l=>!NOISE.test(l.s)&&/[A-Za-z0-9]{2}/.test(l.s)).map(l=>{const [k,v]=key(l.s),u=[Math.cos(l.t),Math.sin(l.t)];return{...l,k,v,u,x0:l.cx-u[0]*l.w/2,y0:l.cy-u[1]*l.w/2}});
    const par=N.map((_,i)=>i),f=i=>par[i]===i?i:par[i]=f(par[i]);
    for(const [i,a] of N.entries()){let best=null;for(const [j,b] of N.entries()){if(i===j)continue;const c=a.u[0]*b.u[0]+a.u[1]*b.u[1];if(c<.94)continue;
        const dx=b.x0-a.x0,dy=b.y0-a.y0,du=dx*a.u[0]+dy*a.u[1],h=(a.h+b.h)/2,ex=b.cx-a.x0,ey=b.cy-a.y0,dvm=-ex*a.u[1]+ey*a.u[0],dv=-dx*a.u[1]+dy*a.u[0];
        const v=Math.abs(du)<h*4?dv:dvm;if(v<h*.35||v>h*4.2)continue;if(du>Math.max(a.w,h*5)||du+b.w<-h*2||du<-h*6)continue;
        if(a.k&&b.k&&RK[b.k]<RK[a.k]-0&&!(a.k==='I'&&b.k==='R'))continue;if(a.k==='D')continue;
        const s=v+Math.abs(du)*.35;if(!best||s<best.s)best={j,s}}
      if(best)par[f(i)]=f(best.j)}
    const m=new Map();N.forEach((l,i)=>{const r=f(i);if(!m.has(r))m.set(r,[]);m.get(r).push(l)});
    const out=[];for(const g of m.values()){const r=g.reduce((a,b)=>b.w>a.w?b:a),u=r.u;for(const l of g){l.V=-l.cx*u[1]+l.cy*u[0];l.U=l.x0*u[0]+l.y0*u[1]}
      g.sort((a,b)=>a.V-b.V);let cur=[],hi=-1,fr=0;const flush=()=>{if(cur.length)out.push(cur);cur=[];hi=-1;fr=0};
      for(const l of g){if(l.k&&cur.length&&(RK[l.k]<=1&&(hi>=3||fr)||l.k==='R'&&fr&&hi>=2))flush();cur.push(l);if(l.k){hi=Math.max(hi,RK[l.k]);if(l.k==='R')fr=1}}flush()}
    return out}
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1).toLowerCase();
  function tidy(s){let t=' '+s.toUpperCase().replace(/[A-Z]{0,3}(?:E?LOPMENT|ELOPNENT)/g,' DEVELOPMENT ').replace(/BOW[O0]{2}/g,'BOW00').replace(/[“”]/g,'"')+' ';
    t=t.replace(/(BOY|GIRL)'?S(?=DEV|\s)/g,'$1S ').replace(/DEV\s*(?=S\s*\/\s*#)/g,' DEV ').replace(/GLOR\w?A\s*JEANS/g,'GLORIA JEANS').replace(/MAN[CG][OD0Q?]/g,'MANGO');for(const b of BUY)t=t.replace(new RegExp(b.replace(/ & /,'\\s*&\\s*').replace(/ /,'\\s*'),'g'),' '+b+' ');
    t=t.replace(/\b((?:FW|SS|AW)\d\d)(?=\S)/g,'$1 ');for(const w of WORD)if(w!=='MATERIAL'&&w!=='MATERIALS')t=t.replace(new RegExp(w,'g'),' '+w+' ');t=t.replace(/MATERIALS?/g,x=>' '+x+' ');
    return t.replace(/[A-Z]{4,}/g,(w,at)=>!/[#$]\s?$|\d$/.test(t.slice(Math.max(0,at-2),at))&&!/^\s?-?\d/.test(t.slice(at+w.length))&&!BUY.includes(w)&&!WORD.includes(w)?(near(w,[...BUY.filter(b=>!b.includes(' ')&&b.length>3),'GIRL','BABY','DEVELOPMENT','MATERIAL','MATERIALS','SAMPLE','ORIGINAL','FABRIC','ZIPPER','PULLER','BUTTON','FITTING','OPTION','TRIMMING','ADDITIONAL'])||w):w).replace(/\s+/g,' ').trim().replace(/^\w{0,2}2[5-9Z] (?=\S)/,'').replace(/^(?=\w*2)\w{1,4} (?=MANGO)/,'').replace(/\bNOV[A-Z]* ?\d.*20\d\d$/,'').trim()}
  function fields(g,own){
    const S=own?.send||[],A=own?.attn||[];let from='',attn='',sh='',body=[],seen=false,low=false,fromRaw=false;
    const has=k=>g.some(l=>l.k===k);let past=false;
    for(const l of g){const v=l.v.trim();
      if(l.k==='R'){past=true;let t=v.toUpperCase().replace(/^[:;.\s]*(G?GS?S?|CGS|G6S|GS|GES|G5)\s*[/.(]\s*/,'').replace(/^[:;.\s]+/,'').split(',')[0].trim();t=t.replace(/[^A-Z0-9 ]+$/,'').trim();if(t){const n=near(t,S);from=n||t;fromRaw=!n&&(S.length>0||l.c<.85)}}
      else if(l.k==='A'){let t=v.replace(/^[:;.\s]+/,'');if(/GGS|FACTORY/i.test(t))continue;t=t.replace(/\s*\.?\s*MD\b.*$/i,'').replace(/^(MS|MR|M)[.,:\s]+/i,'').replace(/[^A-Za-z ]/g,'').trim();if(t.length>2){const n=near(t,A);attn=n||cap(t)}}
      else if(l.k==='I'){past=true;seen=true;if(v&&v!==':'){body.push(v);if(l.c<.8)low=true}}
      else if(l.k==='S'){sh=v;if(l.c<.8)low=true}
      else if(!l.k&&(past||!has('R')&&!has('I'))){if(/^(MS|MR)\.?$/i.test(v)||v.length<3)continue;const q=v.replace(/^[:\s]+/,'');const n=near(q.replace(/[^A-Za-z]/g,''),A);if(n&&!attn){attn=n;continue}body.push(q);if(l.c<.8)low=true}
      else if(!l.k&&!attn){const q=/\bMS[.,]*\s*([A-Z]+)/i.exec(v);if(q&&near(q[1],A)){attn=near(q[1],A);continue}const n=near(v.replace(/^MS\.?/i,'').replace(/[^A-Za-z]/g,''),A);if(n)attn=n}}
    let T=tidy(body.join(' ')),code='',item='',bad=false;const buyer=s=>BUY.find(b=>(' '+s+' ').includes(' '+b+' '))||'';
    if(sh){const t=tidy(sh),b=buyer(t)||buyer(T);let c=t.replace(b,' ').replace(/[#$]/g,' ').replace(/\s+/g,' ').trim();c=c.replace(/\s*-\s*/g,'-');code=(b+' '+c).trim();if(!/\d/.test(c)&&!b||!c)bad=true;item=T.replace(b&&buyer(T)?b:'',' ')}
    else{const b=buyer(T);let m,c=[];
      if(m=/\b([A-Z]{0,2}\d\d\s?-?\s?[A-Z]\s?-\s?\d{3}\s?-?\s?[A-Z])(?=\b|\d(?:ST|ND|RD|TH))/.exec(T)){let z=m[1].replace(/\s/g,'');if(!/^[WS]\d\d-[A-Z]-\d{3}-[A-Z]$/.test(z))bad=true;const x=/\b(BOYS|GIRLS?|BABY|KIDS?)\b/.exec(T);c=[(x?x[1]+' ':'')+z];item=T.replace(m[0],' ');if(x)item=item.replace(x[1],' ')}
      else{const re=/(?:\bS\s*\/?\s*)?[#$]+\s*([A-Z][A-Z0-9]*(?:\s(?:BONE))?(?:\s*-\s*\d+)?|[0-9][A-Z0-9-]*)/g;item=T;while(m=re.exec(T)){c.push(m[1].replace(/\s*-\s*/g,'-'));item=item.replace(m[0],'\u0001')}
        if(!c.length&&(m=/\b(?:BOY|GIRL)\s*S[HPB$\/]?\s*([A-Z]{2,}(?:\s*-\s*\d+)?)/.exec(T))){c.push(m[1]);item=T.replace(m[0],'\u0001');bad=true}
        item=item.replace(/\u0001(\s*[&,]?\s*\u0001)*/g,' ')}
      if(c.length){code=((b?b+' ':'')+c.join(' + ')).trim();if(!b)bad=true}else if(T){const w=T.replace(/\b(FW|SS|AW)\d\d\b/g,'').trim();const ls=body.map(tidy);code=b&&ls.length>1?ls[0].replace(/\b(FW|SS|AW)\d\d\b/g,'').trim():w;item=b&&ls.length>1?ls.slice(1).join(' '):'';bad=bad||!b}
      if(b)item=item.replace(b,' ')}
    /* chỉ có tên buyer, không có mã: phải kiểm tra */
    if(code&&!sh){const rest=BUY.reduce((t,b)=>t.replace(b,' '),' '+code+' ').replace(/\b(BOYS?|GIRLS?|BABY|TEEN|KIDS?|DEV|DEVELOPMENT|SAMPLE|MATERIALS?|ORIGINAL)\b/g,' ').replace(/[^A-Z0-9]/g,'');if(rest.length<3||/\d\d-?[A-Z]-?\d{3}/.test(item.toUpperCase()))bad=true}
    if(/-$/.test(code)){code+='XXXX';bad=true}
    item=item.replace(/\b(FW|SS|AW)\d\d\b/g,' ').replace(/\b(BABY|BOYS?|GIRLS?|TEEN|BOY'S|GIRL'S|KIDS?)\b('S)?/g,' ').replace(/[:;#$()]+/g,' ').replace(/\s+([,+&])/g,' $1').replace(/\s+/g,' ').replace(/^[\s,+&/-]+|[\s,/-]+$/g,'').trim().toLowerCase();item=item.charAt(0).toUpperCase()+item.slice(1);
    const why=[];if(!code)why.push('chưa đọc được mã');else if(/XXXX$/.test(code))why.push('số bị che');else if(bad)why.push('mã chưa chắc');else if(low)why.push('chữ mờ');if(!from)why.push('chưa rõ người gửi');else if(fromRaw)why.push('người gửi chưa chắc');
    return{from,attn,code:code||'KHÔNG THẤY RÕ',item,check:why.length>0,note:why.join(', ')}}
  function parse(L,own){const H=[...L].map(l=>l.h).sort((a,b)=>a-b),mh=H[H.length>>1]||20;
    return group(L).filter(g=>{const k=new Set(g.map(l=>l.k).filter(Boolean));return k.has('R')||k.has('I')&&g.length>1||k.size>=2&&(k.has('A')||k.has('S'))}).map(g=>({...fields(g,own),_g:g.map(l=>l.k+'|'+l.s),box:area(g)}))}
  /* vùng nhãn trong ảnh, để phóng to đọc lại */
  function area(g){const r=g.reduce((a,b)=>b.w>a.w?b:a),u=r.u,v=[-u[1],u[0]],h=g.map(l=>l.h).sort((a,b)=>a-b)[g.length>>1];const K=g.filter(l=>l.k&&l.k!=='F'||l.w>h*6),G=K.length?K:g;
    const P=f=>G.map(f),U0=Math.min(...P(l=>l.x0*u[0]+l.y0*u[1]))-h*2,U1=Math.max(...P(l=>l.x0*u[0]+l.y0*u[1]+l.w),U0+h*20)+h*2,V0=Math.min(...P(l=>l.cx*v[0]+l.cy*v[1]))-h*2.5,V1=Math.max(...P(l=>l.cx*v[0]+l.cy*v[1]))+h*(g.some(l=>l.k==='D')?1.5:10);
    const U=(U0+U1)/2,V=(V0+V1)/2;return{cx:U*u[0]+V*v[0],cy:U*u[1]+V*v[1],w:U1-U0,h:V1-V0,t:Math.atan2(u[1],u[0]),lh:h}}
  /* đọc lượt 1 cả ảnh, lượt 2 phóng to từng nhãn chưa chắc */
  async function scan(src,own,on=()=>{}){
    const A=parse(await OCR.run(src,p=>on(p*.6)),own),todo=A.filter(o=>o.check||!o.attn).slice(0,10);let k=0;
    for(const o of todo){const b=o.box,z=Math.min(3,Math.max(1,44/b.lh),1500/Math.max(b.w,b.h)),c=document.createElement('canvas');c.width=Math.round(b.w*z);c.height=Math.round(b.h*z);const x=c.getContext('2d');x.fillStyle='#888';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.translate(c.width/2,c.height/2);x.scale(z,z);x.rotate(-b.t);x.translate(-b.cx,-b.cy);x.drawImage(src,0,0);
      const R=parse(await OCR.run(c,()=>{},1280),own).map(q=>({q,d:Math.hypot(q.box.cx-c.width/2,q.box.cy-c.height/2)})).filter(x=>x.d<Math.max(c.width,c.height)*.28).sort((a,b)=>a.d-b.d).map(x=>x.q)[0];if(R){o._2=R._g;if(/người gửi chưa/.test(o.note)&&R.from&&!/người gửi chưa/.test(R.note)){o.from=R.from;o.note=o.note.replace(/(, )?người gửi chưa chắc/,'')}const clash=R.from&&o.from&&!/người gửi chưa/.test(o.note+R.note)&&R.from!==o.from;if(!clash&&score(R,o)>=score(o,o)&&R.code!==NONE&&!(/XXXX$/.test(o.code)&&R.code.length<o.code.length-3)){for(const f of ['code','item','check','note'])o[f]=R[f];if(R.from&&(!o.from||!/chưa chắc/.test(R.note)))o.from=R.from}if(!o.attn)o.attn=R.attn;if(!o.from&&R.from)o.from=R.from;
        o.note=o.note.split(', ').filter(n=>n&&!(o.from&&n==='chưa rõ người gửi')).join(', ');o.check=!!o.note}on(.6+.4*++k/todo.length)}
    const out=[];for(const o of A){const i=out.findIndex(q=>(q.from===o.from||!q.from||!o.from)&&(q.check||o.check)&&Math.hypot(q.box.cx-o.box.cx,q.box.cy-o.box.cy)<Math.min(o.box.h,q.box.h)*.75);if(i<0)out.push(o);else if(score(o,o)>score(out[i],out[i]))out[i]=o}
    return out}
  const score=(o,p)=>(o.code==='KHÔNG THẤY RÕ'?0:4)-(/mã chưa chắc/.test(o.note)?2:0)-(/mờ/.test(o.note)?1:0)-(/che/.test(o.note)?1.5:0)+(o.from?1:0)+(p.from&&o.from&&p.from!==o.from?-1:0)
  return{parse,near,scan}
})();
if(typeof module!=='undefined')module.exports=LABEL;
