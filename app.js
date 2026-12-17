{
const $=i=>document.getElementById(i),ic=n=>`<svg><use href="#${n}"/></svg>`,esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),p2=n=>String(n).padStart(2,'0');
const iso=t=>{const d=new Date(t);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())},dm=d=>d.slice(8,10)+'/'+d.slice(5,7);
const plain=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D');
const bold=t=>[...plain(t).toUpperCase()].map(c=>c>='A'&&c<='Z'?String.fromCodePoint(0x1D5D4+c.charCodeAt(0)-65):c>='0'&&c<='9'?String.fromCodePoint(0x1D7EC+ +c):c).join('');
const NO='KHÔNG THẤY RÕ';
let lots=[],pics=new Map(),id='',busy=null,err='',note='',nosave=false,dl=null,urls=[];
if(window.claude)claude.use('downloads').then(d=>dl=d).catch(()=>{});

/* lưu trong máy này */
const dbp=new Promise(ok=>{try{const r=indexedDB.open('hangve',1);r.onupgradeneeded=()=>{r.result.createObjectStore('lots',{keyPath:'id'});r.result.createObjectStore('pics',{keyPath:'id'}).createIndex('lot','lot')};r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=()=>ok(null)}catch(_){ok(null)}});
const q=(st,mode,f)=>dbp.then(d=>d?new Promise((ok,no)=>{const t=d.transaction(st,mode),r=f(t.objectStore(st));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)}):null);
const put=(st,v)=>dbp.then(d=>d?q(st,'readwrite',s=>s.put(v)):Promise.reject()).catch(()=>{nosave=true;draw()});
const save=l=>put('lots',l);
const loadPics=async l=>{if(pics.has(l.id))return;const a=await q('pics','readonly',s=>s.index('lot').getAll(l.id)).catch(()=>null);pics.set(l.id,(a||[]).sort((x,y)=>x.at-y.at||x.n-y.n).map(p=>({...p,blob:new Blob([p.buf],{type:'image/jpeg'}),buf:null})));draw()};
const own=()=>{try{return JSON.parse(localStorage.getItem('hv-own'))||{send:[],attn:[]}}catch(_){return{send:[],attn:[]}}};
const learn=o=>{const w=own();if(o.from&&!w.send.includes(o.from))w.send.push(o.from);if(o.attn&&!w.attn.includes(o.attn))w.attn.push(o.attn);try{localStorage.setItem('hv-own',JSON.stringify(w))}catch(_){}};
const L=()=>lots.find(l=>l.id===id);
const order=()=>lots.sort((a,b)=>b.date<a.date?-1:b.date>a.date?1:b.at-a.at);
/* tên ảnh: ngày nhận + số thứ tự trong ngày */
const names=l=>{let n=0;for(const x of [...lots].filter(x=>x.date===l.date).sort((a,b)=>a.at-b.at)){if(x.id===l.id)break;n+=x.np}return i=>`${l.date}_${p2(n+i+1)}.jpg`};

const groups=l=>{const m=new Map();l.items.forEach((o,i)=>{const k=(o.from||'Không rõ người gửi').toUpperCase();if(!m.has(k))m.set(k,[]);m.get(k).push({o,i})});const me=plain(own().me||'').toLowerCase(),g=x=>me&&x[1].some(y=>plain(y.o.attn).toLowerCase()===me)?0:1;return[...m].sort((a,b)=>g(a)-g(b))};
const line2=o=>[o.item,o.check?o.note:'',o.check?'cần kiểm tra':''].filter(Boolean).join(', ').replace(/^./,c=>c.toUpperCase());
function message(l){let k=0;return`HÀNG VỀ ${dm(l.date)} – ${l.items.length} kiện\n`+groups(l).map(([f,g])=>`\n${bold(f)} (${g.length})\n`+g.map(({o})=>{const t=line2(o);return`${++k}. ${o.code||NO}${o.attn?' – '+o.attn:''}`+(t?`\n    ${t}`:'')}).join('\n')+'\n').join('').trimEnd()}
const same=(a,b)=>a.code===b.code&&a.from===b.from&&a.item.toLowerCase()===b.item.toLowerCase()&&!/XXXX|KHÔNG/.test(a.code);
function dup(l,i){const o=l.items[i];if(l.items.some((x,j)=>j<i&&same(x,o)))return'Giống một kiện ở trên, kiểm tra có bị tính 2 lần không';const p=lots.find(x=>x.id!==l.id&&x.items.some(y=>same(y,o)));return p?`Giống một kiện ngày ${dm(p.date)}, kiểm tra có bị trùng không`:''}

/* chụp và đọc */
const open=f=>new Promise((ok,no)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=()=>{URL.revokeObjectURL(u);no()};i.src=u});
const fit=(im,m)=>{const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,k=Math.min(1,m/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);return c};
const jpg=(c,q)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));
async function shot(f){try{const m=/(20\d\d):([01]\d):([0-3]\d) [0-2]\d:[0-5]\d:[0-5]\d/.exec(new TextDecoder('latin1').decode(await f.slice(0,262144).arrayBuffer()));return m?`${m[1]}-${m[2]}-${m[3]}`:''}catch(_){return''}}
const prog=(t,p)=>{busy={t,p};const b=$('bar');if(b&&$('bt')){$('bt').textContent=t;b.style.width=Math.round(p*100)+'%'}else draw()};
async function take(files,live){
  if(busy||!files.length)return;err='';let l=L();
  try{
    prog('Đang mở ảnh…',0);draw();const C=[];for(const f of files){try{C.push(fit(await open(f),2560))}catch(_){throw'Không mở được ảnh này. Bạn chọn ảnh khác.'}}
    const days=live?[iso(Date.now())]:[...new Set((await Promise.all(files.map(shot))).filter(Boolean))].sort();
    /* giữ ảnh trước, đọc sau: đọc lỗi vẫn không mất ảnh */
    if(!l){l={id:'l'+Date.now(),date:days[0]||iso(Date.now()),at:Date.now(),sent:false,np:0,skip:0,thumb:'',items:[]};lots.push(l);pics.set(l.id,[]);note=!days.length?'Ảnh không còn ngày chụp, app đang để ngày hôm nay. Bạn kiểm tra lại ngày nhận.':days.length>1?'Các ảnh chụp khác ngày nhau, app đang lấy ngày sớm nhất.':''}
    else await loadPics(l);
    if(!l.thumb)l.thumb=fit(C[0],200).toDataURL('image/jpeg',.6);
    for(const c of C){const b=await jpg(c,.9),p={id:l.id+'-'+l.np,lot:l.id,at:Date.now(),n:l.np};l.np++;pics.get(l.id).push({...p,blob:b});put('pics',{...p,buf:await b.arrayBuffer()})}
    l.sent=false;id=l.id;save(l);order();draw();scrollTo(0,0);
    prog('Đang mở bộ đọc chữ…',0);
    try{await OCR.init('./',p=>prog('Đang tải bộ đọc chữ, chỉ lần đầu (khoảng 25 MB)…',p))}catch(e){console.error(e);throw'Chưa tải được bộ đọc chữ. Ảnh đã giữ trong app. Kiểm tra mạng rồi bấm Đọc lại nhãn.'}
    await read(l,C);
  }catch(e){err=typeof e==='string'?e:'Đọc nhãn bị lỗi. Ảnh vẫn giữ trong app, bạn bấm Đọc lại nhãn hoặc thêm tay.';if(typeof e!=='string')console.error(e)}
  busy=null;draw();
}
async function read(l,C){
  let n=0;for(const [i,c] of C.entries()){const t=`Đang đọc nhãn${C.length>1?` ảnh ${i+1}/${C.length}`:''}…`;prog(t,i/C.length);await new Promise(r=>setTimeout(r,30));
    const R=await LABEL.scan(c,own(),p=>prog(t,(i+p)/C.length));n+=R.length;l.items.push(...R.map(o=>({from:o.from,attn:o.attn,code:o.code,item:o.item,check:o.check,note:o.note})));save(l)}
  if(!n)throw'Không thấy nhãn kiện nào. Bạn chụp gần và rõ hơn, hoặc thêm kiện bằng tay.'}
async function again(){const l=L();if(busy)return;err='';prog('Đang mở ảnh…',0);try{await loadPics(l);const C=[];for(const p of pics.get(l.id))C.push(fit(await open(p.blob),2560));l.items=[];await OCR.init('./',p=>prog('Đang tải bộ đọc chữ, chỉ lần đầu (khoảng 25 MB)…',p));await read(l,C)}catch(e){err=typeof e==='string'?e:'Chưa đọc được. Kiểm tra mạng rồi thử lại.'}busy=null;draw()}

/* chia sẻ: copy chữ rồi mở khung chia sẻ của iPhone */
async function share(){
  const l=L(),nm=names(l),F=(pics.get(l.id)||[]).map((p,i)=>new File([p.blob],nm(i),{type:'image/jpeg'})),t=message(l);
  const cp=navigator.clipboard?navigator.clipboard.writeText(t).then(()=>true,()=>false):Promise.resolve(false);
  let how='';
  if(F.length&&navigator.canShare&&navigator.canShare({files:F})){try{await navigator.share({files:F});how='ok'}catch(e){if(e&&e.name==='AbortError')how='stop'}}
  if(!how&&dl){how='ok';for(const f of F){try{await dl.save({filename:f.name,data:f})}catch(_){how='stop';break}}}
  const c=await cp;
  ask(`<h3>${c?'Tin nhắn đã copy':'Copy tin nhắn'}</h3><p>${how==='ok'?'Ảnh đã chuyển sang khung chia sẻ.':how==='stop'?'Bạn đã đóng khung chia sẻ.':'Chỗ đang mở app không có khung chia sẻ ảnh.'} ${c?'Trong Zalo, giữ vào ô chat rồi chọn Dán.':'Giữ vào ô dưới, chọn tất cả rồi bấm Sao chép.'}</p>${c?'':'<textarea readonly aria-label="Tin nhắn"></textarea>'}<button class="b g" data-ok>Đánh dấu đã gửi</button><button class="b" data-x>Đóng</button>`);
  if(!c)$('dg').querySelector('textarea').value=t;$('dg').querySelector('[data-ok]').onclick=()=>{$('dg').close();l.sent=true;save(l);draw()};
}
function ask(h){const d=$('dg');d.innerHTML=h;if(!d.open)d.showModal();const x=d.querySelector('[data-x]');if(x)x.onclick=()=>d.close()}
$('dg').onclick=e=>{if(e.target===$('dg')&&e.clientY<$('dg').getBoundingClientRect().top)$('dg').close()};
function edit(i){
  const l=L(),o=i<0?{code:'',item:'',from:'',attn:'',check:false,note:''}:l.items[i],f=(n,t,v)=>`<label for="${n}">${t}</label><input id="${n}" value="${esc(v)}" maxlength="120" autocomplete="off">`;
  ask(`<form><h3>${i<0?'Thêm kiện':'Sửa kiện'}</h3>${f('e1','Mã hàng',o.code===NO?'':o.code)}${f('e2','Hàng gì',o.item)}${f('e3','Người gửi',o.from)}${f('e4','Người nhận',o.attn)}<label class="ck"><input type="checkbox" id="e5" ${o.check?'checked':''}>Cần kiểm tra</label><button class="b g">Lưu</button><button type="button" class="b" data-x>Hủy</button>${i<0?'':'<button type="button" class="b r" id="e6">Xóa kiện này</button>'}</form>`);
  $('e1').oninput=$('e3').oninput=()=>{$('e5').checked=false};
  $('dg').querySelector('form').onsubmit=e=>{e.preventDefault();const g=n=>$(n).value.replace(/\s+/g,' ').trim(),n={code:g('e1').toUpperCase()||NO,item:g('e2'),from:g('e3').toUpperCase(),attn:g('e4'),check:$('e5').checked,note:$('e5').checked?o.note:''};i<0?l.items.push(n):l.items[i]=n;learn(n);l.sent=false;save(l);$('dg').close();draw()};
  if(i>=0)$('e6').onclick=()=>{l.items.splice(i,1);save(l);$('dg').close();draw()};
}
function who(){
  const w=own(),f=(n,t,v)=>`<label for="${n}">${t}</label><input id="${n}" value="${esc(v)}" autocomplete="off">`;
  ask(`<form><h3>Tên người</h3><p>Cách nhau bằng dấu phẩy. Chỉ lưu trong máy này.</p>${f('w1','Người gửi từ HQ',w.send.join(', '))}${f('w2','Người nhận',w.attn.join(', '))}${f('w3','Tên của tôi (kiện của tôi lên đầu)',w.me||'')}<button class="b g">Lưu</button><button type="button" class="b" data-x>Hủy</button></form>`);
  $('dg').querySelector('form').onsubmit=e=>{e.preventDefault();const l=(n,u)=>[...new Set($(n).value.split(/[,;\n]+/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).map(x=>u?x.toUpperCase():x))];try{localStorage.setItem('hv-own',JSON.stringify({send:l('w1',1),attn:l('w2'),me:$('w3').value.trim()}))}catch(_){}$('dg').close();draw()};
}
function draw(){
  const l=L();urls.forEach(URL.revokeObjectURL);urls=[];
  $('top').innerHTML=l?`<button class="ib" data-a="back" aria-label="Quay lại">${ic('back')}</button><h1>${dm(l.date)}, ${l.items.length} kiện</h1><i class="lf${l.sent?' y':''}" role="img" aria-label="${l.sent?'Đã gửi':'Chưa gửi'}"></i>`:'<h1>Hàng về</h1>';
  $('st').innerHTML=(busy?`<div role="status" id="bt" style="font-weight:600">${esc(busy.t)}</div><div class="bar"><i id="bar" style="width:${busy.p*100}%"></i></div>`:'')+(err?`<div class="w" role="alert">${esc(err)}</div>`:'')+(nosave?'<div class="w">Máy này không cho app lưu lại. Bạn gửi xong rồi hãy đóng trang.</div>':'');
  const names0=own().send.length===0;const B=(n)=>busy?'':`<button class="b g" data-a="cam">${ic('cam')}${n?'Chụp thêm':'Chụp hàng về'}</button><button class="b" data-a="lib">${ic('pic')}${n?'Thêm ảnh có sẵn':'Chọn ảnh có sẵn'}</button>`;
  if(!l){$('app').innerHTML=B(0)+`<button class="b" data-a="who">Tên người</button>${names0?'<p class="m">Nhập tên người gửi và người nhận một lần để app đọc chính xác hơn.</p>':''}`+(lots.length?'<h2>Đã nhận</h2>'+lots.map(x=>{const c=x.items.filter(o=>o.check).length;return`<button class="lot${x.sent?' on':''}" data-o="${esc(x.id)}"><img src="${esc(x.thumb)}" alt=""><span><b>${dm(x.date)}, ${x.items.length} kiện</b><small>${esc(groups(x).map(g=>g[0]).join(', '))}</small><small>${x.sent?'Đã gửi':'Chưa gửi'}${c?`, ${c} kiện cần kiểm tra`:''}</small></span><i class="lf"></i></button>`}).join(''):busy?'':'<div class="em"><i class="lf y"></i><p class="m">Chụp các kiện, app đọc nhãn ngay trong máy.<br>Một ảnh chụp được nhiều kiện, đừng để kiện đè lên nhãn nhau.</p></div>');return}
  if(!pics.has(l.id))loadPics(l);const P=pics.get(l.id)||[],nm=names(l);let k=0;
  $('app').innerHTML=`<div class="ph">${P.map((p,i)=>{const u=URL.createObjectURL(p.blob);urls.push(u);return`<figure><button data-p="${i}" aria-label="Phóng to ảnh ${i+1}"><img src="${u}" alt="Ảnh hàng về ${i+1}"></button><figcaption>${nm(i)}</figcaption></figure>`}).join('')}</div><label class="day">Ngày nhận<input type="date" id="day" value="${l.date}"></label>${note?`<div class="w">${esc(note)}</div>`:''}`
  +(busy?'':groups(l).map(([f,g])=>`<h2>${esc(f)} (${g.length})</h2>`+g.map(({o,i})=>{const d=dup(l,i);return`<button class="it${o.check||d?' c':''}" data-i="${i}"><span>${++k}.</span><span><b>${esc(o.code)}${o.attn?' – '+esc(o.attn):''}</b>${line2(o)?`<small>${esc(line2(o))}</small>`:''}${d?`<small>${d}</small>`:''}</span>${ic('pen')}</button>`}).join('')).join('')
  +`<button class="b" data-a="add">Thêm kiện bằng tay</button><h2>Tin nhắn Zalo</h2><pre>${esc(message(l))}</pre><button class="b g" data-a="share">${ic('send')}Share ảnh, copy tin nhắn</button><button class="b" data-a="copy">Chỉ copy tin nhắn</button><button class="b" data-a="sent" aria-pressed="${l.sent}">${l.sent?'Đã gửi. Bấm để bỏ đánh dấu':'Đánh dấu đã gửi'}</button><h2>Lô này</h2>${B(1)}<button class="b" data-a="again">Đọc lại nhãn</button><button class="b r" data-a="del">Xóa lô này</button>`);
}
$('fcam').onchange=$('flib').onchange=e=>{const f=[...e.target.files];e.target.value='';take(f,e.target.id==='fcam')};
document.addEventListener('change',e=>{if(e.target.id==='day'&&e.target.value){const l=L();l.date=e.target.value;note='';save(l);order();draw()}});
document.addEventListener('click',async e=>{
  const h=s=>e.target.closest(`[data-${s}]`),a=h('a')&&h('a').dataset.a,l=L();
  if(h('o')){id=h('o').dataset.o;note='';err='';draw();scrollTo(0,0)}
  else if(h('i'))edit(+h('i').dataset.i);
  else if(h('p')){const u=URL.createObjectURL(pics.get(l.id)[h('p').dataset.p].blob);urls.push(u);ask(`<h3>${names(l)(+h('p').dataset.p)}</h3><div style="overflow:auto;max-height:68dvh"><img src="${u}" alt="Ảnh phóng to" style="width:230%;display:block"></div><button class="b" data-x>Đóng</button>`)}
  else if(a==='cam')$('fcam').click();else if(a==='lib')$('flib').click();
  else if(a==='back'){id='';note='';if(!busy)err='';draw();scrollTo(0,0)}
  else if(a==='who')who();else if(a==='add')edit(-1);else if(a==='share')share();
  else if(a==='copy'){const t=message(l);try{await navigator.clipboard.writeText(t);ask('<h3>Đã copy tin nhắn</h3><p>Mở Zalo, giữ vào ô chat rồi chọn Dán.</p><button class="b g" data-x>Đóng</button>')}catch(_){ask('<h3>Copy tin nhắn</h3><p>Giữ vào ô dưới, chọn tất cả rồi bấm Sao chép.</p><textarea readonly aria-label="Tin nhắn"></textarea><button class="b" data-x>Đóng</button>');$('dg').querySelector('textarea').value=t}}
  else if(a==='sent'){l.sent=!l.sent;save(l);draw()}
  else if(a==='again'){ask('<h3>Đọc lại nhãn?</h3><p>Danh sách hiện tại, gồm cả phần bạn đã sửa, sẽ bị thay.</p><button class="b g" data-ok>Đọc lại</button><button class="b" data-x>Giữ lại</button>');$('dg').querySelector('[data-ok]').onclick=()=>{$('dg').close();again()}}
  else if(a==='del'){ask(`<h3>Xóa lô ${dm(l.date)}?</h3><p>${l.items.length} kiện và ${l.np} ảnh trong app sẽ mất.</p><button class="b r" data-ok>Xóa</button><button class="b" data-x>Giữ lại</button>`);$('dg').querySelector('[data-ok]').onclick=()=>{$('dg').close();for(let i=0;i<l.np;i++)q('pics','readwrite',s=>s.delete(l.id+'-'+i)).catch(()=>{});q('lots','readwrite',s=>s.delete(l.id)).catch(()=>{});lots=lots.filter(x=>x!==l);pics.delete(l.id);id='';draw()}}
});
draw();q('lots','readonly',s=>s.getAll()).then(a=>{if(a){const h=new Set(lots.map(l=>l.id));lots.push(...a.filter(l=>!h.has(l.id)));order();draw()}else if(a===null){nosave=true;draw()}}).catch(()=>{});
if(!window.claude&&'serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
