const S=['Hadir','Izin','SDC','Sakit','Alfa'];
const COL={Hadir:'#10b981',Izin:'#3b82f6',SDC:'#8b5cf6',Sakit:'#f59e0b',Alfa:'#f43f5e'};
const st={classes:[],students:[],rec:{},tm:{},users:[]};let cloud=null;
let dls={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}};const subs={},byM={};
const $=id=>document.getElementById(id);
const uid=()=>Math.random().toString(36).slice(2,10);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const pc=(n,t)=>t?Math.round(n/t*1000)/10:0;
$('aTgl').value=$('rTgl').value=$('rTgl2').value=fmt(new Date());

function badge(t,bg){const b=$('badge');b.textContent=t;b.style.background=bg||'rgba(255,255,255,.2)'}
function flash(t,bad){const m=$('toast');m.textContent=t;m.style.background=bad?'#e11d48':'#059669';m.hidden=false;clearTimeout(flash.t);flash.t=setTimeout(()=>m.hidden=true,3800)}
async function safe(p){try{await p;return true}catch(e){flash(e&&e.code==='not_granted'?'Akses Anda tidak mengizinkan perubahan ini. Hubungi pemilik atau Editor.':'Gagal menyimpan: '+((e&&e.message)||'coba lagi'),true);return false}}
function saveLocal(){try{localStorage.setItem('ckm2',JSON.stringify(st))}catch(e){}}

/* ---------- penyimpanan (cloud atau lokal) ---------- */
function putItem(k,o){
  if(cloud)return safe(cloud.collection(k).doc(o.id).set(o));
  const i=st[k].findIndex(x=>x.id===o.id);i<0?st[k].push(o):st[k][i]=o;saveLocal();renderAll();return true;
}
function rmItem(k,id){
  if(cloud)return safe(cloud.collection(k).doc(id).delete());
  st[k]=st[k].filter(x=>x.id!==id);saveLocal();renderAll();return true;
}
function putAtt(d,s,v,o,fix){
  const id=d+'_'+s.id,tm=((st.tm||{})[d]||{})[s.id]||{},n=new Date(),hm=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');
  const t=fix?(fix.t||''):(v==='Hadir'?(tm.t||hm):''),p=fix?(fix.o||''):(v==='Hadir'?(o==='out'?hm:(tm.o||'')):'');
  if(cloud){const r=cloud.collection('att').doc(id);return safe(v?r.set({d,m:d.slice(0,7),sid:s.id,cid:s.classId,s:v,t,o:p}):r.delete())}
  st.rec[d]=st.rec[d]||{};st.tm=st.tm||{};st.tm[d]=st.tm[d]||{};
  if(v){st.rec[d][s.id]=v;st.tm[d][s.id]={t,o:p}}else{delete st.rec[d][s.id];delete st.tm[d][s.id]}
  if(!quiet){saveLocal();renderAbs();renderLap()}return true;
}
async function purge(f,v){
  if(!cloud){Object.values(st.rec).forEach(r=>{if(f==='sid')delete r[v]});return}
  const q=await cloud.collection('att').where(f,'==',v).get();
  await safe(Promise.all(q.docs.map(d=>cloud.collection('att').doc(d.id).delete())));
}
const tmx=(d,i)=>{const x=((st.tm||{})[d]||{})[i];return x&&x.t?'· masuk '+x.t+(x.o?' · pulang '+x.o:''):''};
function rebuild(){st.rec={};st.tm={};Object.values(byM).forEach(a=>a.forEach(r=>{(st.rec[r.d]=st.rec[r.d]||{})[r.sid]=r.s;(st.tm[r.d]=st.tm[r.d]||{})[r.sid]={t:r.t||'',o:r.o||''}}))}
function need(){
  if(!cloud)return;
  const ms=new Set();
  [$('aTgl').value,$('rTgl').value].forEach(v=>{if(v)ms.add(v.slice(0,7))});
  if($('rTgl').value){const[a,b]=range();for(let x=new Date(a.getFullYear(),a.getMonth(),1);x<=b;x.setMonth(x.getMonth()+1))ms.add(fmt(x).slice(0,7))}
  ms.forEach(m=>{if(subs[m])return;subs[m]=1;
    cloud.collection('att').where('m','==',m).onSnapshot(s=>{byM[m]=s.docs.map(x=>x.data());rebuild();renderAbs();renderLap()},e=>flash('Gagal memuat data: '+((e&&e.message)||''),true));
  });
}

/* ---------- navigasi ---------- */
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x===b));
  document.querySelectorAll('.sec').forEach(s=>s.classList.toggle('on',s.id===b.dataset.t));
  if(b.dataset.t!=='abs')stopCam();renderAll();
});
function fillSelects(){
  ['mKelas','lKelas','iKelas'].forEach(id=>{
    const el=$(id),cur=el.value;
    el.innerHTML=st.classes.length?st.classes.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join(''):'<option value="">(belum ada kelas)</option>';
    if(st.classes.some(c=>c.id===cur))el.value=cur;
  });
}
const inClass=id=>st.students.filter(s=>s.classId===id).sort((a,b)=>a.name.localeCompare(b.name));
function chips(tot){const T=S.reduce((p,x)=>p+tot[x],0);return T?S.map(x=>`<span class="chip" style="--c:${COL[x]}"><b>${x}</b> ${tot[x]} · ${pc(tot[x],T)}%</span>`).join('')+`<span class="chip" style="--c:#4f46e5"><b>Kehadiran</b> ${tot.Hadir+tot.SDC} · ${pc(tot.Hadir+tot.SDC,T)}%</span>`:'<span class="mu">Belum ada data tercatat.</span>'}

/* ---------- Absensi ---------- */
function renderAbs(){
  const tgl=$('aTgl').value,list=absList(),r=st.rec[tgl]||{};
  const tot={Hadir:0,Izin:0,SDC:0,Sakit:0,Alfa:0};list.forEach(s=>{if(r[s.id])tot[r[s.id]]++});
  $('aInfo').textContent=list.length?`Daftar murid (${list.filter(s=>r[s.id]).length}/${list.length} tercatat)`:'Daftar murid';
  $('aSum').innerHTML=chips(tot);
  $('aList').innerHTML=list.length?list.map(s=>`<div class="st"><div><b>${esc(s.name)}</b> <span class="mu">${esc(s.nis)}</span> <span class="mu">${tmx(tgl,s.id)}</span>${aSel.size>1?` <span class="mu">· ${esc(cn(s.classId))}</span>`:''}</div><div class="sc">${S.map(x=>`<button style="--c:${COL[x]}" class="${r[s.id]===x?'on':''}" data-s="${esc(s.id)}" data-v="${x}">${x}</button>`).join('')}</div></div>`).join(''):'<div class="mu">Belum ada murid di kelas ini. Tambahkan di tab Kelas &amp; Murid.</div>';
}
$('aList').onclick=e=>{
  const b=e.target.closest('button[data-s]');if(!b)return;
  const s=st.students.find(x=>x.id===b.dataset.s),t=$('aTgl').value,cur=(st.rec[t]||{})[s.id];
  putAtt(t,s,cur===b.dataset.v?null:b.dataset.v);
};
$('alfaRest').onclick=async()=>{
  const t=$('aTgl').value,r=st.rec[t]||{};
  await Promise.all(absList().filter(s=>!r[s.id]).map(s=>putAtt(t,s,'Alfa')));
};
const aSel=new Set();let aInit=false;
const cn=id=>(st.classes.find(c=>c.id===id)||{}).name||'-';
const absList=()=>st.students.filter(s=>aSel.has(s.classId)).sort((x,y)=>cn(x.classId).localeCompare(cn(y.classId))||x.name.localeCompare(y.name));
function renderAChips(){
  const ids=st.classes.map(c=>c.id);
  [...aSel].forEach(i=>{if(!ids.includes(i))aSel.delete(i)});
  if(!aInit&&ids.length){aSel.add(sortedCl()[0].id);aInit=true}
  const all=ids.length>0&&ids.every(i=>aSel.has(i));
  $('aKelasBox').innerHTML=ids.length?`<button class="kc${all?' on':''}" data-all="1">Semua kelas</button>`+sortedCl().map(c=>`<button class="kc${aSel.has(c.id)?' on':''}" data-k="${esc(c.id)}">${esc(c.name)}</button>`).join(''):'<span class="mu">Belum ada kelas. Tambahkan di tab Kelas &amp; Murid.</span>';
}
$('aKelasBox').onclick=e=>{$('delBox').hidden=true;
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.all){const all=st.classes.every(c=>aSel.has(c.id));st.classes.forEach(c=>all?aSel.delete(c.id):aSel.add(c.id))}
  else if(b.dataset.k){const k=b.dataset.k;aSel.has(k)?aSel.delete(k):aSel.add(k)}
  renderAChips();renderAbs();
};
async function inChunks(arr,fn){for(let i=0;i<arr.length;i+=20)await Promise.all(arr.slice(i,i+20).map(fn))}
$('bulkGo').onclick=async()=>{
  const b=$('bulkGo'),t=$('aTgl').value,r=st.rec[t]||{},list=absList(),v=$('bulkSt').value,empty=$('bulkScope').value==='empty';
  if(!list.length){flash('Pilih kelas yang ada muridnya dulu.',true);return}
  const target=empty?list.filter(s=>!r[s.id]):list;
  if(!target.length){flash('Semua murid sudah tercatat.');return}
  const over=target.filter(s=>r[s.id]&&r[s.id]!==v).length;
  if(over&&!b.dataset.c){b.dataset.c=1;b.textContent='Timpa '+over+' data? Klik lagi';setTimeout(()=>{delete b.dataset.c;b.textContent='Tandai semua'},4000);return}
  delete b.dataset.c;b.textContent='Tandai semua';b.disabled=true;
  await inChunks(target,s=>putAtt(t,s,v));
  b.disabled=false;flash(target.length+' murid ditandai '+v+'.');
};
$('delAbs').onclick=()=>{
  const t=$('aTgl').value,r=st.rec[t]||{},list=absList(),n=list.filter(s=>r[s.id]).length;
  if(!list.length){flash('Pilih kelas yang ada muridnya dulu.',true);return}
  if(!n){flash('Tidak ada hasil absensi pada tanggal ini untuk kelas terpilih.');return}
  const tgl=new Date(t+'T00:00').toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  $('delMsg').innerHTML='Hapus hasil absensi <b>'+n+' murid</b> (kelas '+esc([...aSel].map(cn).join(', '))+') pada <b>'+esc(tgl)+'</b>?<br><span class="mu">Tindakan ini tidak bisa dibatalkan.</span>';
  $('delBox').hidden=false;
};
$('delNo').onclick=()=>{$('delBox').hidden=true};
$('delYes').onclick=async()=>{
  const t=$('aTgl').value,r=st.rec[t]||{},ts=absList().filter(s=>r[s.id]);
  $('delYes').disabled=true;
  await inChunks(ts,s=>putAtt(t,s,null));
  $('delYes').disabled=false;$('delBox').hidden=true;flash('Hasil absensi '+ts.length+' murid dihapus.');
};
$('aTgl').onchange=()=>{$('delBox').hidden=true;need();renderAbs()};

let scanLast='',lastAt=0,actx=null;
function beep(ok){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=ok?880:220;g.gain.value=.1;o.connect(g);g.connect(actx.destination);o.start();o.stop(actx.currentTime+.12)}catch(e){}}
function handleCode(code){
  code=String(code).trim();if(!code)return;
  const now=Date.now();if(code===scanLast&&now-lastAt<2500)return;scanLast=code;lastAt=now;
  const ms=st.students.filter(x=>x.nis===code),m=$('msg');
  const inSel=ms.filter(x=>aSel.has(x.classId));let s=inSel.length===1?inSel[0]:(!inSel.length&&ms.length===1?ms[0]:null);
  if(!s&&ms.length>1){m.style.color='#e11d48';m.textContent='NIS '+code+' dipakai di '+(inSel.length||ms.length)+' kelas. Pilih satu kelas saja dulu.';beep(false);return}
  if(!s){m.style.color='#e11d48';m.textContent='Kode '+code+' tidak terdaftar';beep(false);return}
  const c=st.classes.find(x=>x.id===s.classId);
  const out=$('scanMode').value==='out',t0=$('aTgl').value;
  if(out&&((st.rec[t0]||{})[s.id]!=='Hadir')){m.style.color='#e11d48';m.textContent=s.name+' belum tercatat masuk';beep(false);return}
  putAtt(t0,s,'Hadir',out?'out':'');
  m.style.color='#059669';m.textContent='✓ '+s.name+' ('+(c?c.name:'-')+') '+(out?'pulang':'hadir');beep(true);
  if(!aSel.has(s.classId)){aSel.add(s.classId);renderAChips();renderAbs()}
}
$('scanIn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();handleCode(e.target.value);e.target.value=''}};
let wl=null,wasCam=false;
const fineP=()=>window.matchMedia&&matchMedia('(pointer:fine)').matches;
const canFocus=()=>fineP()&&!camOn&&!document.hidden&&$('login').hidden&&$('abs').classList.contains('on');
async function lockScreen(){
  const info=$('wlInfo');
  if(!$('keepAwake').checked||document.hidden)return;
  if(!('wakeLock' in navigator)){info.textContent='Browser ini tidak mendukung penahan layar. Atur waktu layar mati di pengaturan perangkat.';return}
  try{if(!wl){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>{wl=null})}info.textContent='Layar tetap menyala selama halaman ini terbuka dan terlihat.'}
  catch(e){info.textContent='Penahan layar tidak diizinkan di halaman ini. Atur waktu layar mati di pengaturan perangkat.'}
}
function unlockScreen(){if(wl){wl.release().catch(()=>{});wl=null}$('wlInfo').textContent=''}
try{if(localStorage.getItem('ckm2_awake')==='0')$('keepAwake').checked=false}catch(e){}
$('keepAwake').onchange=()=>{try{localStorage.setItem('ckm2_awake',$('keepAwake').checked?'1':'0')}catch(e){}$('keepAwake').checked?lockScreen():unlockScreen()};
document.addEventListener('visibilitychange',async()=>{
  if(document.hidden){wasCam=camOn;return}
  lockScreen();
  if(wasCam){wasCam=false;await stopCam();await startCam();if(camOn){$('msg').style.color='#059669';$('msg').textContent='Kamera dilanjutkan otomatis.'}}
  else if(canFocus())$('scanIn').focus();
});
window.addEventListener('focus',()=>{if(canFocus())$('scanIn').focus()});
lockScreen();
let qr=null,camOn=false;
async function startCam(){
  if(typeof Html5Qrcode==='undefined'){$('msg').style.color='#e11d48';$('msg').textContent='Library kamera gagal dimuat';return}
  try{qr=new Html5Qrcode('reader');await qr.start({facingMode:$('camSel').value},{fps:10,qrbox:{width:260,height:160}},t=>handleCode(t),()=>{});camOn=true;$('camBtn').textContent='Tutup kamera'}
  catch(err){$('msg').style.color='#e11d48';$('msg').textContent='Kamera tidak bisa dibuka. Izinkan akses kamera di browser.';qr=null}
}
async function stopCam(){if(qr&&camOn){try{await qr.stop();qr.clear()}catch(e){}}qr=null;camOn=false;$('camBtn').textContent='Buka kamera HP'}
$('camBtn').onclick=()=>camOn?stopCam():startCam();
$('camSel').onchange=async()=>{if(camOn){await stopCam();startCam()}};

/* ---------- Kelas & Murid ---------- */
$('kAdd').onclick=async()=>{const n=$('kNama').value.trim();if(!n)return;if(await putItem('classes',{id:uid(),name:n}))$('kNama').value=''};
$('kDel').onclick=async()=>{
  const id=$('lKelas').value,b=$('kDel');if(!id)return;
  if(!b.dataset.c){b.dataset.c=1;b.textContent='Klik lagi untuk konfirmasi';setTimeout(()=>{delete b.dataset.c;b.textContent='Hapus kelas ini'},3000);return}
  delete b.dataset.c;b.textContent='Hapus kelas ini';
  const ids=inClass(id).map(s=>s.id);
  if(!(await rmItem('classes',id)))return;
  for(const i of ids)await rmItem('students',i);
  if(cloud)await purge('cid',id);else{ids.forEach(i=>purge('sid',i));saveLocal()}
};
$('mAdd').onclick=async()=>{
  const k=$('mKelas').value,n=$('mNama').value.trim(),c=$('mNis').value.trim(),e=$('mErr');
  if(!k){e.textContent='Tambahkan kelas dulu.';return}
  if(!n||!c){e.textContent='Nama dan NIS/kode wajib diisi.';return}
  if(st.students.some(s=>s.nis===c&&s.classId===k)){e.textContent='NIS/kode itu sudah dipakai di kelas ini.';return}
  e.textContent='';
  if(await putItem('students',{id:uid(),name:n,nis:c,classId:k})){$('mNama').value='';$('mNis').value='';$('mNama').focus()}
};
let editId=null;
function renderMur(){
  const l=inClass($('lKelas').value);
  $('mList').innerHTML=l.length?l.map((s,i)=>`<div class="st" style="flex-direction:row;justify-content:space-between;align-items:center">${editId===s.id?`<span style="display:flex;gap:6px;flex-wrap:wrap;flex:1"><input data-e="n" value="${esc(s.name)}" style="flex:2 1 140px"><input data-e="i" value="${esc(s.nis)}" style="flex:1 1 100px"></span><span style="display:flex;gap:6px"><button class="pr" data-sv="${esc(s.id)}">Simpan</button><button data-cx="1">Batal</button></span>`:`<span>${i+1}. <b>${esc(s.name)}</b> <span class="mu">${esc(s.nis)}</span></span><span style="display:flex;gap:6px"><button data-ed="${esc(s.id)}">Edit</button><button class="dg" data-d="${esc(s.id)}">Hapus</button></span>`}</div>`).join(''):'<div class="mu">Belum ada murid.</div>';
}
$('mList').onclick=async e=>{
  const b=e.target.closest('button[data-d]');if(!b)return;
  const id=b.dataset.d;
  if(!(await rmItem('students',id)))return;
  if(cloud)await purge('sid',id);else{purge('sid',id);saveLocal()}
};
function parseCsv(t){
  const lines=t.replace(/\r/g,'').split('\n').map(l=>l.trim()).filter(Boolean);
  if(!lines.length)return[];
  const d=[';','\t',','].find(c=>lines[0].includes(c))||',';
  return lines.map(l=>{const o=[];let cur='',q=false;for(const ch of l){if(ch==='"')q=!q;else if(ch===d&&!q){o.push(cur.trim());cur=''}else cur+=ch}o.push(cur.trim());return o});
}
let pend=null;
$('iFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{$('iText').value=String(r.result).replace(/^\uFEFF/,'');previewImport()};r.onerror=()=>flash('File tidak bisa dibaca',true);r.readAsText(f);e.target.value=''};
$('iPrev').onclick=previewImport;
function previewImport(){
  const rows=parseCsv($('iText').value),o=$('iOut');pend=null;
  if(!rows.length){o.textContent='Belum ada data. Pilih file CSV atau tempel daftar murid.';return}
  let iN=0,iM=1,iK=2;
  const h=rows[0].map(c=>c.toLowerCase());
  const fN=h.findIndex(c=>/^(nis|nisn|no\.? ?induk|kode|barcode)/.test(c)),fM=h.findIndex(c=>/^nama/.test(c)),hasH=fN>=0&&fM>=0;
  if(hasH){iN=fN;iM=fM;iK=h.findIndex(c=>/^kelas/.test(c))}
  const tgt=$('iKelas').value,seen=new Set(st.students.map(s=>s.classId+'|'+s.nis)),ok=[],skip=[],newC=new Map(),off=hasH?2:1;
  rows.slice(hasH?1:0).slice(0,1000).forEach((r,i)=>{
    const nis=(r[iN]||'').trim(),nama=(r[iM]||'').trim(),kn=iK>=0?(r[iK]||'').trim():'';
    if(!nis||!nama){skip.push('Baris '+(i+off)+': NIS atau nama kosong');return}
    
    let cid=null;
    if(kn){const c=st.classes.find(x=>x.name.toLowerCase()===kn.toLowerCase());if(c)cid=c.id;else if(!newC.has(kn.toLowerCase()))newC.set(kn.toLowerCase(),kn)}
    else{if(!tgt){skip.push(nis+' '+nama+': belum ada kelas dipilih');return}cid=tgt}
    const key=(cid||'new:'+kn.toLowerCase())+'|'+nis;if(seen.has(key)){skip.push(nis+' '+nama+': NIS sudah ada di kelas ini');return}seen.add(key);ok.push({nis,nama,cid,kn});
  });
  pend={ok,newC:[...newC.values()]};
  o.innerHTML=`<b>${ok.length}</b> murid siap diimpor`+(pend.newC.length?`, kelas baru: ${esc(pend.newC.join(', '))}`:'')+`. Dilewati: ${skip.length}.`
   +(skip.length?`<div>${skip.slice(0,5).map(esc).join('<br>')}${skip.length>5?'<br>…':''}</div>`:'')
   +(ok.length?`<div style="margin-top:6px">Contoh: ${ok.slice(0,3).map(x=>esc(x.nis+' '+x.nama)).join('; ')}</div><button id="iGo" class="pr" style="margin-top:8px">Impor ${ok.length} murid</button>`:'');
  const g=$('iGo');if(g)g.onclick=doImport;
}
async function doImport(){
  if(!pend)return;const o=$('iOut'),{ok,newC}=pend;pend=null;const g=$('iGo');if(g)g.disabled=true;
  const cmap={};st.classes.forEach(c=>cmap[c.name.toLowerCase()]=c.id);
  for(const n of newC){const id=uid();if(!(await putItem('classes',{id,name:n}))){o.textContent='Gagal membuat kelas '+n+'. Hanya Editor yang bisa membuat kelas.';return}cmap[n.toLowerCase()]=id}
  let n=0;
  for(let i=0;i<ok.length;i+=20){
    const res=await Promise.all(ok.slice(i,i+20).map(x=>putItem('students',{id:uid(),name:x.nama,nis:x.nis,classId:x.cid||cmap[x.kn.toLowerCase()]})));
    n+=res.filter(Boolean).length;o.textContent='Mengimpor… '+n+'/'+ok.length;
    if(res.some(r=>!r)){o.textContent='Berhenti: '+n+' murid berhasil, sebagian gagal disimpan (hanya Editor yang bisa menambah murid).';return}
  }
  o.textContent='Selesai: '+n+' murid berhasil diimpor.';$('iText').value='';
}
$('mList').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ed){editId=b.dataset.ed;renderMur();return}
  if(b.dataset.cx){editId=null;renderMur();return}
  if(b.dataset.sv){
    const row=b.closest('.st'),s=st.students.find(x=>x.id===b.dataset.sv);if(!s)return;
    const n=row.querySelector('[data-e="n"]').value.trim(),c=row.querySelector('[data-e="i"]').value.trim();
    if(!n||!c){flash('Nama dan NIS wajib diisi.',true);return}
    if(st.students.some(x=>x.id!==s.id&&x.classId===s.classId&&x.nis===c)){flash('NIS itu sudah dipakai murid lain di kelas ini.',true);return}
    if(await putItem('students',{...s,name:n,nis:c})){editId=null;renderMur();flash('Data murid diperbarui')}
  }
});
$('lKelas').onchange=renderMur;

/* ---------- Laporan ---------- */
function range(){
  const t=$('rTipe').value,d=new Date($('rTgl').value+'T00:00');let a=new Date(d),b=new Date(d);
  if(t==='mingguan'){a.setDate(d.getDate()-((d.getDay()+6)%7));b=new Date(a);b.setDate(a.getDate()+6)}
  if(t==='bulanan'){a=new Date(d.getFullYear(),d.getMonth(),1);b=new Date(d.getFullYear(),d.getMonth()+1,0)}
  if(t==='rentang'){a=new Date($('rTgl').value+'T00:00');b=new Date(($('rTgl2').value||$('rTgl').value)+'T00:00');if(b<a){const z=a;a=b;b=z}}
  return[a,b];
}
const rSel=new Set();let rInit=false;
const sortedCl=()=>st.classes.slice().sort((a,b)=>a.name.localeCompare(b.name));
function renderKChips(){
  const ids=st.classes.map(c=>c.id);
  [...rSel].forEach(i=>{if(!ids.includes(i))rSel.delete(i)});
  if(!rInit&&ids.length){rSel.add(sortedCl()[0].id);rInit=true}
  const all=ids.length>0&&ids.every(i=>rSel.has(i));
  $('rKelasBox').innerHTML=ids.length?`<button class="kc${all?' on':''}" data-all="1">Semua kelas</button>`+sortedCl().map(c=>`<button class="kc${rSel.has(c.id)?' on':''}" data-k="${esc(c.id)}">${esc(c.name)}</button>`).join(''):'<span class="mu">Belum ada kelas.</span>';
}
$('rKelasBox').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.all){const all=st.classes.every(c=>rSel.has(c.id));st.classes.forEach(c=>all?rSel.delete(c.id):rSel.add(c.id))}
  else if(b.dataset.k){const k=b.dataset.k;rSel.has(k)?rSel.delete(k):rSel.add(k)}
  renderKChips();renderLap();
};
function calc(){
  const ids=[...rSel].filter(id=>st.classes.some(c=>c.id===id)),[a,b]=range();
  const cname=id=>(st.classes.find(c=>c.id===id)||{}).name||'-';
  const list=st.students.filter(s=>ids.includes(s.classId)).sort((x,y)=>cname(x.classId).localeCompare(cname(y.classId))||x.name.localeCompare(y.name));
  const L=d=>d.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
  const cnt={},tot={Hadir:0,Izin:0,SDC:0,Sakit:0,Alfa:0};list.forEach(s=>cnt[s.id]={Hadir:0,Izin:0,SDC:0,Sakit:0,Alfa:0});
  for(let x=new Date(a);x<=b;x.setDate(x.getDate()+1)){const r=st.rec[fmt(x)];if(!r)continue;list.forEach(s=>{if(r[s.id])cnt[s.id][r[s.id]]++})}
  list.forEach(s=>S.forEach(x=>tot[x]+=cnt[s.id][x]));
  const tipe=$('rTipe').value;
  return{list,cnt,tot,a,kelas:ids.map(cname).join(', ')||'-',multi:ids.length>1,cname,tipe,per:tipe==='harian'?L(a):L(a)+' – '+L(b)};
}
const LBL={Hadir:'HADIR',Izin:'IZIN',SDC:'SDC',Sakit:'SAKIT',Alfa:'ALPHA'};
const COL2={Hadir:'#2e7d32',Izin:'#f57c00',SDC:'#7b1fa2',Sakit:'#c28a00',Alfa:'#d32f2f'};
const RGB={Hadir:[46,125,50],Izin:[245,124,0],SDC:[123,31,162],Sakit:[194,138,0],Alfa:[211,47,47]};
const sesi=()=>($('rSesi').value.trim()||'KELOMPOK');
const bulan=d=>d.toLocaleDateString('id-ID',{month:'long',year:'numeric'});
function hdr(R){return `Kelas: ${esc(R.kelas)}<br>Sesi: ${esc(sesi())}<br>Semester: ${esc(bulan(R.a))}<br>Tanggal: ${esc(R.per)}`}
function dailyHtml(R){
  const d=fmt(R.a);let h='<tr><th>No</th><th>NIS</th><th>Nama Siswa</th>'+(R.multi?'<th>Kelas</th>':'')+'<th>Sesi</th><th>Masuk</th><th>Pulang</th><th>Status</th></tr>';
  R.list.forEach((s,i)=>{const v=(st.rec[d]||{})[s.id],x=((st.tm||{})[d]||{})[s.id]||{};
    h+=`<tr><td>${i+1}</td><td>${esc(s.nis)}</td><td>${esc(s.name)}</td>${R.multi?`<td>${esc(R.cname(s.classId))}</td>`:''}<td>${esc(sesi())}</td><td>${esc(x.t||'-')}</td><td>${esc(x.o||'-')}</td><td style="color:${v?COL2[v]:'inherit'}"><b>${v?LBL[v]:'-'}</b></td></tr>`});
  return R.list.length?h:'<tr><td>Belum ada murid.</td></tr>';
}
function waMsg(R){
  const d=fmt(R.a),r=st.rec[d]||{};
  const tgl=R.a.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const g={Hadir:[],SDC:[],Izin:[],Sakit:[],Alfa:[],Belum:[]};
  R.list.forEach(s=>{g[r[s.id]||'Belum'].push(s.name)});
  const L=$('rLembaga').value.trim(),line='═══════════════';
  let t='📅 *LAPORAN KEHADIRAN HARIAN*\n'+(L?'🏫 '+L+'\n':'')+'🗓️ Tanggal: '+tgl+'\n\n'+line+'\n📚 *Kelas: '+R.kelas+'*\n🕐 *'+sesi()+'*\n'+line+'\n';
  [['Hadir','✅ HADIR'],['SDC','📝 SDC'],['Izin','✉️ IZIN'],['Sakit','🤒 SAKIT'],['Alfa','🚫 ALFA'],['Belum','❌ BELUM HADIR']].forEach(([k,h])=>{
    if(g[k].length)t+='\n'+h+' ('+g[k].length+'):\n'+g[k].map((n,i)=>(i+1)+'. '+n).join('\n')+'\n';
  });
  const n=R.list.length,p=g.Hadir.length+g.SDC.length;
  return t+'\n📊 Kehadiran (Hadir + SDC): '+p+' dari '+n+' murid ('+pc(p,n)+'%)';
}
function buildWa(R){
  if(!R.list.length){$('waCard').hidden=true;return}
  const t=waMsg(R);$('waCard').hidden=false;$('waText').value=t;$('waLink').href='https://wa.me/?text='+encodeURIComponent(t);
}
function renderLap(){
  if(!$('rTgl').value)return;
  const R=calc();$('rSum').innerHTML=chips(R.tot);
  if(R.tipe==='harian'){$('rJudul').textContent='LAPORAN REKAPITULASI PRESENSI';$('rHead').innerHTML=hdr(R);$('rTbl').className='rk';$('rTbl').innerHTML=dailyHtml(R);buildWa(R);return}
  $('rHead').innerHTML='';$('rTbl').className='';$('waCard').hidden=true;$('rJudul').textContent=`Laporan ${R.tipe} ${R.kelas} · ${R.per}`;
  const row=(n,c,cls)=>{const t=S.reduce((p,x)=>p+c[x],0);
    return `<tr class="${cls||''}"><td>${n}</td>${S.map(x=>`<td style="color:${COL[x]}"><b>${c[x]}</b></td>`).join('')}<td>${t}</td></tr>`};
  let h=`<tr><th>Nama</th>${S.map(x=>`<th style="color:${COL[x]}">${x}</th>`).join('')}<th>Total</th></tr>`;
  R.list.forEach(s=>h+=row(esc(s.name)+(R.multi?` <small>(${esc(R.cname(s.classId))})</small>`:''),R.cnt[s.id]));
  if(R.list.length)h+=row('Seluruh kelas',R.tot,'tot');
  $('rTbl').innerHTML=R.list.length?h:'<tr><td>Belum ada murid.</td></tr>';
}

try{$('rSesi').value=localStorage.getItem('ckm2_sesi')||'KELOMPOK'}catch(e){}
$('rSesi').oninput=()=>{try{localStorage.setItem('ckm2_sesi',$('rSesi').value)}catch(e){}renderLap()};try{const v=localStorage.getItem('ckm2_lembaga');$('rLembaga').value=v===null?'CKM 2':v}catch(e){$('rLembaga').value='CKM 2'}
$('rLembaga').oninput=()=>{try{localStorage.setItem('ckm2_lembaga',$('rLembaga').value)}catch(e){}renderLap()};
let quiet=false;
const toCsv=rows=>'\uFEFF'+rows.map(r=>r.map(c=>{c=String(c==null?'':c);return /[";\n\r]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(';')).join('\r\n');
async function saveCsv(name,rows){
  if(!dls){flash('Unduhan tidak tersedia di tampilan ini.',true);return}
  try{await dls.save({filename:name.replace(/[^A-Za-z0-9._-]+/g,'-'),data:new Blob([toCsv(rows)],{type:'text/csv;charset=utf-8'})});flash('File CSV siap disimpan')}
  catch(e){if(!e||e.code!=='declined')flash('Gagal menyimpan CSV'+(e&&e.message?': '+e.message:''),true)}
}
$('expData').onclick=()=>{
  if(!$('rTgl').value){flash('Pilih tanggal dulu.',true);return}
  const R=calc(),[a,b]=range(),rows=[['Tanggal','Kelas','NIS','Nama','Status','Masuk','Pulang']];
  for(let x=new Date(a);x<=b;x.setDate(x.getDate()+1)){
    const d=fmt(x),r=st.rec[d];if(!r)continue;
    R.list.forEach(s=>{if(r[s.id]){const t=((st.tm||{})[d]||{})[s.id]||{};rows.push([d,R.cname(s.classId),s.nis,s.name,r[s.id],t.t||'',t.o||''])}});
  }
  if(rows.length<2){flash('Tidak ada data absensi pada periode dan kelas terpilih.',true);return}
  saveCsv('Absensi-'+fmt(a)+'_'+fmt(b)+'.csv',rows);
};
$('expRekap').onclick=()=>{
  if(!$('rTgl').value){flash('Pilih tanggal dulu.',true);return}
  const R=calc();
  if(!R.list.length){flash('Pilih kelas yang ada muridnya dulu.',true);return}
  const rows=[['Kelas','NIS','Nama',...S,'Total']],T=S.reduce((p,x)=>p+R.tot[x],0);
  R.list.forEach(s=>{const c=R.cnt[s.id];rows.push([R.cname(s.classId),s.nis,s.name,...S.map(x=>c[x]),S.reduce((p,x)=>p+c[x],0)])});
  rows.push(['','','SELURUH KELAS',...S.map(x=>R.tot[x]),T]);
  rows.push(['','','Persentase kehadiran (Hadir + SDC)',pc(R.tot.Hadir+R.tot.SDC,T)+'%']);
  saveCsv('Rekap-'+R.tipe+'-'+fmt(R.a)+'.csv',rows);
};
const SM={h:'Hadir',hadir:'Hadir',i:'Izin',izin:'Izin',s:'Sakit',sakit:'Sakit',a:'Alfa',alfa:'Alfa',alpha:'Alfa',sdc:'SDC'};
function pDate(x){
  x=String(x||'').trim();let m;
  if(m=x.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))return m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
  if(m=x.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/))return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
  return null;
}
const pTime=x=>{const m=String(x||'').match(/^(\d{1,2})[:.](\d{2})/);return m?m[1].padStart(2,'0')+':'+m[2]:''};
let aiPend=null;
$('aiFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{$('aiText').value=String(r.result).replace(/^\uFEFF/,'');previewAI()};r.onerror=()=>flash('File tidak bisa dibaca',true);r.readAsText(f);e.target.value=''};
$('aiPrev').onclick=previewAI;
function previewAI(){
  const rows=parseCsv($('aiText').value),o=$('aiOut');aiPend=null;
  if(!rows.length){o.textContent='Belum ada data. Pilih file CSV atau tempel isinya.';return}
  const h=rows[0].map(c=>c.toLowerCase()),ix=re=>h.findIndex(c=>re.test(c));
  let iD=ix(/^(tanggal|tgl|date)/),iK=ix(/^kelas/),iN=ix(/^(nis|nisn|kode|barcode|no\.? ?induk)/),iS=ix(/^status/),iM=ix(/^masuk/),iP=ix(/^pulang/);
  const hasH=iD>=0&&iN>=0&&iS>=0;
  if(!hasH){iD=0;iK=1;iN=2;iS=4;iM=5;iP=6}
  const nz=n=>String(n).replace(/^0+/,''),byN=new Map(),byZ=new Map();
  const add=(m,k,s)=>{const a=m.get(k)||[];a.push(s);m.set(k,a)};
  st.students.forEach(s=>{add(byN,s.nis,s);add(byZ,nz(s.nis),s)});
  const cands=n=>{let a=byN.get(n);if(!a||!a.length)a=byZ.get(nz(n));return a||[]};
  const seen=new Map(),skip=[];let dmin='9999-99-99',dmax='0000-00-00';
  rows.slice(hasH?1:0).slice(0,5000).forEach((r,i)=>{
    const ln=i+(hasH?2:1),d=pDate(r[iD]),nis=(r[iN]||'').trim(),kn=iK>=0?(r[iK]||'').trim().toLowerCase():'',v=SM[String(r[iS]||'').trim().toLowerCase()];
    if(!d||isNaN(new Date(d+'T00:00'))){skip.push('Baris '+ln+': tanggal tidak valid');return}
    if(!nis){skip.push('Baris '+ln+': NIS kosong');return}
    if(!v){skip.push('Baris '+ln+': status tidak dikenal ('+(r[iS]||'kosong')+')');return}
    let c=cands(nis);if(kn)c=c.filter(s=>cn(s.classId).toLowerCase()===kn);
    if(!c.length){skip.push('Baris '+ln+': murid NIS '+nis+(kn?' di kelas '+r[iK]:'')+' tidak ditemukan');return}
    if(c.length>1){skip.push('Baris '+ln+': NIS '+nis+' ada di beberapa kelas, isi kolom Kelas');return}
    seen.set(d+'|'+c[0].id,{d,s:c[0],v,t:v==='Hadir'?pTime(r[iM]):'',o:v==='Hadir'?pTime(r[iP]):''});
    if(d<dmin)dmin=d;if(d>dmax)dmax=d;
  });
  const ok=[...seen.values()];aiPend=ok;
  o.innerHTML='<b>'+ok.length+'</b> data siap diimpor'+(ok.length?' ('+dmin+' s.d. '+dmax+', '+new Set(ok.map(x=>x.s.id)).size+' murid)':'')+'. Dilewati: '+skip.length+'.'
   +(skip.length?'<div>'+skip.slice(0,5).map(esc).join('<br>')+(skip.length>5?'<br>…':'')+'</div>':'')
   +(ok.length?'<button id="aiGo" class="pr" style="margin-top:8px">Impor '+ok.length+' data</button>':'');
  const g=$('aiGo');if(g)g.onclick=doImportAI;
}
async function doImportAI(){
  if(!aiPend)return;const o=$('aiOut'),ok=aiPend;aiPend=null;const g=$('aiGo');if(g)g.disabled=true;
  o.textContent='Mengimpor…';quiet=!cloud;let n=0;
  try{await inChunks(ok,async x=>{if(await putAtt(x.d,x.s,x.v,'',{t:x.t,o:x.o}))n++})}
  finally{quiet=false;if(!cloud){saveLocal();renderAbs();renderLap()}}
  o.textContent='Selesai: '+n+' dari '+ok.length+' data diimpor'+(n<ok.length?'. Sebagian gagal disimpan.':'.');
  if(n===ok.length)$('aiText').value='';
}
$('waCopy').onclick=async()=>{
  const ta=$('waText');let ok=false;
  try{await navigator.clipboard.writeText(ta.value);ok=true}catch(e){ta.focus();ta.select();try{ok=document.execCommand('copy')}catch(x){}}
  flash(ok?'Teks disalin. Tempel di WhatsApp atau catatan.':'Gagal menyalin. Tekan lama teks lalu pilih Salin.',!ok);
};
$('waShare').onclick=async()=>{
  const t=$('waText').value;
  if(navigator.share){try{await navigator.share({text:t})}catch(e){if(e&&e.name!=='AbortError')flash('Bagikan gagal. Gunakan Salin teks.',true)}}
  else flash('Fitur Bagikan tidak tersedia di browser ini. Gunakan Salin teks.',true);
};
$('rTipe').onchange=$('rTgl').onchange=$('rTgl2').onchange=()=>{$('rTgl2').hidden=$('rTipe').value!=='rentang';need();renderLap()};

$('pdfBtn').onclick=async()=>{
  const J=window.jspdf&&window.jspdf.jsPDF;
  if(!J){flash('Library PDF gagal dimuat. Coba muat ulang halaman.',true);return}
  if(!dls){flash('Unduhan tidak tersedia di tampilan ini. Gunakan Export → PDF di halaman artifact.',true);return}
  const R=calc();if(!R.list.length){flash('Belum ada murid untuk dilaporkan.',true);return}
  const doc=new J({unit:'pt',format:'a4'});
  if(R.tipe==='harian'){
    const d=fmt(R.a);
    doc.setTextColor(20);doc.setFontSize(13);doc.setFont('helvetica','bold');doc.text('LAPORAN REKAPITULASI PRESENSI',40,44);
    doc.setFont('helvetica','normal');doc.setFontSize(10);
    [`Kelas: ${R.kelas}`,`Sesi: ${sesi()}`,`Semester: ${bulan(R.a)}`,`Tanggal: ${R.per}`].forEach((t,i)=>doc.text(t,40,60+i*13));
    const rows=R.list.map((s,i)=>{const x=((st.tm||{})[d]||{})[s.id]||{},v=(st.rec[d]||{})[s.id];return[i+1,s.nis,s.name,...(R.multi?[R.cname(s.classId)]:[]),sesi(),x.t||'-',x.o||'-',v?LBL[v]:'-']});
    doc.autoTable({startY:118,head:[['No','NIS','Nama Siswa',...(R.multi?['Kelas']:[]),'Sesi','Masuk','Pulang','Status']],body:rows,theme:'plain',styles:{fontSize:9,cellPadding:4,lineColor:[170,170,170],lineWidth:{bottom:0.5}},headStyles:{fillColor:[26,115,232],textColor:255,fontStyle:'bold'},
      didParseCell:h=>{if(h.section==='body'&&h.column.index===(R.multi?7:6)){const v=(st.rec[d]||{})[R.list[h.row.index].id];if(v){h.cell.styles.textColor=RGB[v];h.cell.styles.fontStyle='bold'}}}});
    const y=doc.lastAutoTable.finalY+18,tt=S.reduce((p,x)=>p+R.tot[x],0);
    doc.setFontSize(11);doc.setTextColor(26,115,232);doc.text('Persentase kehadiran seluruh kelas: '+pc(R.tot.Hadir+R.tot.SDC,tt)+'%',40,y);
    doc.setFontSize(8);doc.setTextColor(120);doc.text('Persentase kehadiran = (Hadir + SDC) ÷ jumlah murid tercatat × 100. Dicetak: '+new Date().toLocaleString('id-ID'),40,y+16);
    try{await dls.save({filename:`Laporan-harian-${R.kelas}-${d}.pdf`.replace(/[^A-Za-z0-9._-]+/g,'-'),data:doc.output('blob')});flash('PDF siap disimpan')}
    catch(e){if(!e||e.code!=='declined')flash('PDF gagal disimpan'+(e&&e.message?': '+e.message:''),true)}
    return;
  }
  doc.setFontSize(16);doc.setTextColor(79,70,229);doc.text('Laporan Absensi CKM2',40,44);
  doc.setFontSize(10);doc.setTextColor(60);doc.text(`Kelas: ${R.kelas}   |   Periode ${R.tipe}: ${R.per}`,40,62);
  const T=c=>S.reduce((p,x)=>p+c[x],0),cell=(c,x)=>c[x];
  const body=R.list.map((s,i)=>[i+1,s.name+(R.multi?' ('+R.cname(s.classId)+')':''),...S.map(x=>cell(R.cnt[s.id],x)),T(R.cnt[s.id])]);
  body.push(['','Seluruh kelas',...S.map(x=>cell(R.tot,x)),T(R.tot)]);
  doc.autoTable({startY:76,head:[['No','Nama',...S,'Total']],body,styles:{fontSize:9,halign:'center'},columnStyles:{1:{halign:'left'}},headStyles:{fillColor:[79,70,229]},alternateRowStyles:{fillColor:[243,244,255]},
    didParseCell:d=>{if(d.section==='body'&&d.row.index===body.length-1){d.cell.styles.fontStyle='bold';d.cell.styles.fillColor=[224,231,255]}}});
  const y=doc.lastAutoTable.finalY+18;doc.setFontSize(8);doc.setTextColor(120);
  doc.setFontSize(11);doc.setTextColor(79,70,229);doc.text('Persentase kehadiran seluruh kelas: '+pc(R.tot.Hadir+R.tot.SDC,T(R.tot))+'%',40,y);doc.setFontSize(8);doc.setTextColor(120);doc.text('Persentase kehadiran = (Hadir + SDC) ÷ jumlah hari tercatat × 100. Dicetak: '+new Date().toLocaleString('id-ID'),40,y+16);
  const name=`Laporan-${R.tipe}-${R.kelas}-${fmt(R.a)}.pdf`.replace(/[^A-Za-z0-9._-]+/g,'-');
  try{await dls.save({filename:name,data:doc.output('blob')});flash('PDF siap disimpan')}
  catch(e){if(!e||e.code!=='declined')flash('PDF gagal disimpan'+(e&&e.message?': '+e.message:''),true)}
};

function renderAll(){fillSelects();renderKChips();renderAChips();need();renderAbs();renderMur();renderLap();renderUsers()}

let usr=null,adm0=false,sess=null,usersReady=false,claudeReady=false,fails=0,lockUntil=0;
const b64=u=>btoa(String.fromCharCode(...u));
const newSalt=()=>b64(crypto.getRandomValues(new Uint8Array(16)));
async function hashPw(pw,salt){
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0)),iterations:100000},k,256);
  return b64(new Uint8Array(bits));
}
let lastCode='';const AL='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>AL[x%AL.length]).join('').match(/.{4}/g).join('-');
const normCode=c=>String(c).toUpperCase().replace(/[^A-Z0-9]/g,'');
const nAdmin=()=>st.users.filter(x=>x.role==='admin').length;
async function saveAccount(name,u,pw,role,err){
  u=u.trim().toLowerCase();name=name.trim();
  if(!/^[a-z0-9._-]{3,30}$/.test(u)){err.textContent='Username 3–30 karakter: huruf kecil, angka, titik, strip, garis bawah.';return false}
  if(!name){err.textContent='Nama wajib diisi.';return false}
  const old=st.users.find(x=>x.id===u);
  if((!old||pw)&&pw.length<6){err.textContent='Password minimal 6 karakter.';return false}
  if(old&&old.role==='admin'&&role!=='admin'&&nAdmin()<2){err.textContent='Harus ada minimal satu admin.';return false}
  let salt=old&&old.salt,hash=old&&old.hash,rsalt=old&&old.rsalt,rhash=old&&old.rhash;lastCode='';
  if(pw){try{salt=newSalt();hash=await hashPw(pw,salt);lastCode=newCode();rsalt=newSalt();rhash=await hashPw(normCode(lastCode),rsalt)}catch(e){err.textContent='Browser ini tidak mendukung enkripsi password.';return false}}
  err.textContent='';
  const ok=await putItem('users',{id:u,u,name,role,salt,hash,rsalt:rsalt||'',rhash:rhash||''});if(!ok)lastCode='';return ok;
}
function applyRole(){
  const adm=!!(sess&&sess.role==='admin');
  document.querySelector('nav button[data-t="mur"]').hidden=!adm;$('akunCard').hidden=!adm;
}
function enterApp(){
  $('login').hidden=true;$('lgOut').hidden=false;applyRole();renderUsers();
  badge((cloud?'● Tersinkron':'● Mode lokal')+' · '+sess.name,cloud?'rgba(16,185,129,.55)':'rgba(245,158,11,.6)');
}
async function doLogin(){
  const e=$('lgErr');
  if(Date.now()<lockUntil){e.textContent='Terlalu banyak percobaan. Coba lagi sebentar.';return}
  const a=st.users.find(x=>x.id===$('lgU').value.trim().toLowerCase()),p=$('lgP').value;
  let ok=false;
  if(a&&p){try{ok=(await hashPw(p,a.salt))===a.hash}catch(x){e.textContent='Browser ini tidak mendukung enkripsi password.';return}}
  if(!ok){fails++;if(fails>=5){lockUntil=Date.now()+30000;fails=0}e.textContent='Username atau password salah.';return}
  fails=0;$('lgP').value='';e.textContent='';sess=a;
  try{sessionStorage.setItem('ckm2_sess',a.id)}catch(x){}
  enterApp();
}
$('lgGo').onclick=doLogin;
$('lgP').onkeydown=e=>{if(e.key==='Enter')doLogin()};
$('lgU').onkeydown=e=>{if(e.key==='Enter')$('lgP').focus()};
$('sGo').onclick=async()=>{
  const e=$('lgErr'),u=$('sU').value.trim().toLowerCase(),n=$('sName').value.trim();
  if(await saveAccount(n,u,$('sP').value,'admin',e)){
    sess={id:u,u,name:n,role:'admin'};try{sessionStorage.setItem('ckm2_sess',u)}catch(x){}
    $('sP').value='';showCode(lastCode,enterApp);
  }
};
$('lgOut').onclick=()=>{
  stopCam();sess=null;try{sessionStorage.removeItem('ckm2_sess')}catch(e){}
  $('lgU').value=$('lgP').value='';$('lgErr').textContent='';$('login').hidden=false;$('lgOut').hidden=true;
  document.querySelector('nav button[data-t="abs"]').click();refreshLogin();
};
function refreshLogin(){
  if(!usersReady||!claudeReady)return;
  if(sess){const a=st.users.find(x=>x.id===sess.id);if(a){sess=a;applyRole()}return}
  let sid=null;try{sid=sessionStorage.getItem('ckm2_sess')}catch(e){}
  const a=sid&&st.users.find(x=>x.id===sid);
  if(a){sess=a;enterApp();return}
  if(!$('lgResetBox').hidden||!$('lgForgotBox').hidden||!$('lgCodeBox').hidden)return;
  const none=!st.users.length,canSetup=!cloud||adm0||!usr;
  $('lgForm').hidden=none;$('lgSetup').hidden=!(none&&canSetup);$('lgReset').hidden=none||!(cloud?adm0:true);
  $('lgMsg').textContent=none?(canSetup?'Belum ada akun. Buat akun admin pertama.':'Belum ada akun. Minta pemilik aplikasi membuat akun admin lebih dulu.'):'Masuk dengan username dan password Anda.';
}
function renderUsers(){
  $('uList').innerHTML=st.users.slice().sort((a,b)=>a.id.localeCompare(b.id)).map(a=>`<div class="st" style="flex-direction:row;justify-content:space-between;align-items:center"><span><b>${esc(a.name)}</b> <span class="mu">${esc(a.id)} · ${a.role==='admin'?'Admin':'Guru'}</span></span><span style="display:flex;gap:6px"><button data-r="${esc(a.id)}">Reset password</button><button class="dg" data-u="${esc(a.id)}">Hapus</button></span></div>`).join('')||'<div class="mu">Belum ada akun.</div>';
}
$('uList').onclick=async e=>{
  const b=e.target.closest('button[data-u]');if(!b)return;
  const id=b.dataset.u,a=st.users.find(x=>x.id===id),er=$('uErr');er.style.color='';
  if(sess&&sess.id===id){er.textContent='Anda tidak bisa menghapus akun yang sedang dipakai.';return}
  if(a&&a.role==='admin'&&nAdmin()<2){er.textContent='Harus ada minimal satu admin.';return}
  er.textContent='';await rmItem('users',id);
};
$('uList').addEventListener('click',async e=>{
  const b=e.target.closest('button[data-r]');if(!b)return;
  const id=b.dataset.r,a=st.users.find(x=>x.id===id),er=$('uErr');if(!a)return;
  er.style.color='';
  if(!b.dataset.c){b.dataset.c=1;b.textContent='Klik lagi untuk reset';setTimeout(()=>{delete b.dataset.c;b.textContent='Reset password'},3000);return}
  delete b.dataset.c;b.textContent='Reset password';
  const al='abcdefghjkmnpqrstuvwxyz23456789',tmp=Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>al[x%al.length]).join('');
  if(await saveAccount(a.name,a.id,tmp,a.role,er)){
    er.style.color='#059669';
    er.innerHTML='Password baru untuk <b>'+esc(a.name)+'</b> ('+esc(a.id)+'): <b style="font-size:16px;user-select:all">'+tmp+'</b><br>Kode pemulihan baru: <b style="user-select:all">'+lastCode+'</b><br>Catat dan berikan ke yang bersangkutan. Password dan kode hanya tampil sekarang.';
  }
});
$('uAdd').onclick=async()=>{$('uErr').style.color='';
  const er=$('uErr');
  if(await saveAccount($('uName').value,$('uU').value,$('uP').value,$('uRole').value,er)){$('uName').value=$('uU').value=$('uP').value='';er.style.color='#059669';er.innerHTML=lastCode?'Akun tersimpan. Kode pemulihan: <b style="user-select:all">'+lastCode+'</b><br>Berikan ke guru. Kode hanya tampil sekali.':'Akun tersimpan.'}
};
$('lgReset').onclick=()=>{
  const loc=!cloud;
  $('lgForm').hidden=true;$('lgResetBox').hidden=false;$('lgErr').textContent='';
  $('rCloud').hidden=loc;$('rLocal').hidden=!loc;
  $('rInfo').textContent=loc?'Mode lokal: reset menghapus semua akun lokal di browser ini. Data kelas, murid, dan absensi tidak ikut terhapus.':'Khusus pemilik atau Editor claude.ai. Isi username yang lupa password untuk menggantinya, atau isi username baru untuk membuat admin baru.';
};
$('rBack').onclick=()=>{$('lgResetBox').hidden=true;$('lgErr').textContent='';refreshLogin()};
$('rGo').onclick=async()=>{
  const er=$('lgErr'),u=$('rU').value.trim().toLowerCase(),old=st.users.find(x=>x.id===u);
  if(!old&&!$('rN').value.trim()){er.textContent='Akun baru butuh nama.';return}
  if(await saveAccount(old?old.name:$('rN').value,u,$('rP').value,old?old.role:'admin',er)){
    $('rU').value=$('rN').value=$('rP').value='';$('lgResetBox').hidden=true;
    showCode(lastCode,()=>{er.style.color='#059669';er.textContent='Password diperbarui. Silakan masuk.';setTimeout(()=>{er.style.color='#e11d48'},4000);refreshLogin()});
  }
};
$('rLocal').onclick=()=>{
  const b=$('rLocal');
  if(!b.dataset.c){b.dataset.c=1;b.textContent='Klik lagi untuk konfirmasi';setTimeout(()=>{delete b.dataset.c;b.textContent='Hapus semua akun lokal'},3000);return}
  delete b.dataset.c;b.textContent='Hapus semua akun lokal';st.users=[];saveLocal();$('lgResetBox').hidden=true;renderUsers();refreshLogin();
};
let afterCode=null;
function showCode(code,next){
  if(!code){next();return}
  ['lgForm','lgSetup','lgResetBox','lgForgotBox'].forEach(i=>$(i).hidden=true);
  $('lgCode').textContent=code;$('lgCodeBox').hidden=false;$('lgMsg').textContent='Akun siap dipakai.';$('lgErr').textContent='';afterCode=next;
}
$('lgCodeOk').onclick=()=>{$('lgCodeBox').hidden=true;$('lgCode').textContent='';const n=afterCode;afterCode=null;if(n)n()};
$('lgForgot').onclick=()=>{$('lgForm').hidden=true;$('lgForgotBox').hidden=false;$('lgErr').textContent='';$('fU').value=$('lgU').value};
$('fBack').onclick=()=>{$('lgForgotBox').hidden=true;$('lgErr').textContent='';refreshLogin()};
$('fGo').onclick=async()=>{
  const e=$('lgErr'),u=$('fU').value.trim().toLowerCase(),c=$('fC').value,p=$('fP').value,a=st.users.find(x=>x.id===u);
  if(Date.now()<lockUntil){e.textContent='Terlalu banyak percobaan. Coba lagi sebentar.';return}
  if(p.length<6){e.textContent='Password baru minimal 6 karakter.';return}
  if(a&&!a.rhash){e.textContent='Akun ini belum punya kode pemulihan. Hubungi admin untuk reset.';return}
  let ok=false;
  if(a&&c){try{ok=(await hashPw(normCode(c),a.rsalt))===a.rhash}catch(x){e.textContent='Browser ini tidak mendukung enkripsi password.';return}}
  if(!ok){fails++;if(fails>=5){lockUntil=Date.now()+30000;fails=0}e.textContent='Username atau kode pemulihan salah.';return}
  fails=0;
  if(await saveAccount(a.name,a.id,p,a.role,e)){
    $('fC').value=$('fP').value='';$('lgForgotBox').hidden=true;
    showCode(lastCode,()=>{e.style.color='#059669';e.textContent='Password diperbarui. Silakan masuk.';setTimeout(()=>{e.style.color='#e11d48'},4000);refreshLogin()});
  }
};
async function showClaude(){
  if(cloud&&usr){
    const me=await usr.me();adm0=!!(await usr.canEdit());const w=await usr.can('data.write');
    $('lgName').textContent=me.name||'Pengguna claude.ai';$('lgAv').src=me.avatarUrl;
    $('lgRole').textContent='Akun claude.ai · '+(adm0?'Pemilik/Editor':(w===false?'Pelihat':'Kontributor'));$('lgUser').hidden=false;
  }
  claudeReady=true;
}
/* ---------- sambungan sinkron ---------- */
(async()=>{
  renderAll();
  const to=new Promise(r=>setTimeout(()=>r(null),10000));
  try{if(window.claude){cloud=await Promise.race([claude.use('db'),to]);try{dls=await Promise.race([claude.use('downloads'),to])}catch(e){}try{usr=await Promise.race([claude.use('user'),to])}catch(e){}}}catch(e){cloud=null}
  if(cloud){
    badge('● Tersinkron','rgba(16,185,129,.55)');
    const er=e=>flash('Sinkron bermasalah: '+((e&&e.message)||''),true);
    cloud.collection('classes').onSnapshot(s=>{st.classes=s.docs.map(d=>d.data());renderAll()},er);
    cloud.collection('students').onSnapshot(s=>{st.students=s.docs.map(d=>d.data());renderAll()},er);
    cloud.collection('users').onSnapshot(s=>{st.users=s.docs.map(d=>d.data());if(!s.metadata.fromCache||s.docs.length)usersReady=true;renderUsers();refreshLogin()},er);
    need();
  }else{
    try{const r=localStorage.getItem('ckm2');if(r){const o=JSON.parse(r);st.classes=o.classes||[];st.students=o.students||[];st.rec=o.rec||{};st.tm=o.tm||{};st.users=o.users||[]}}catch(e){}
    usersReady=true;badge('● Mode lokal (tidak tersinkron)','rgba(245,158,11,.6)');renderAll();
  }
  await showClaude();refreshLogin();
})();
