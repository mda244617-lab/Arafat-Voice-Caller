const $=id=>document.getElementById(id);
let db, recorder, chunks=[], startedAt, timerHandle, currentAudio;
const DB_NAME='arafat-voice-caller', STORE='recordings';
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2300)}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:'id',autoIncrement:true});req.onsuccess=()=>{db=req.result;resolve()};req.onerror=()=>reject(req.error)})}
function tx(mode='readonly'){return db.transaction(STORE,mode).objectStore(STORE)}
function allRecords(){return new Promise((res,rej)=>{const r=tx().getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function saveRecord(item){return new Promise((res,rej)=>{const r=tx('readwrite').add(item);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function updateRecord(item){return new Promise((res,rej)=>{const r=tx('readwrite').put(item);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
function deleteRecord(id){return new Promise((res,rej)=>{const r=tx('readwrite').delete(id);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
function fmt(sec){return `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`}
async function render(){const items=(await allRecords()).reverse();$('recordCount').textContent=items.length;$('recordings').innerHTML='';if(!items.length){$('recordings').innerHTML='<div class="empty">এখনো কোনো রেকর্ডিং নেই। প্রথম অডিওটি রেকর্ড করো।</div>';return}
 for(const item of items){const el=document.createElement('div');el.className='recorditem';const left=document.createElement('div');const title=document.createElement('div');title.className='recordtitle';title.textContent=item.name;const meta=document.createElement('div');meta.className='recordmeta';meta.textContent=`${new Date(item.created).toLocaleDateString('bn-BD')} · ${fmt(item.duration||0)}`;left.append(title,meta);const actions=document.createElement('div');actions.className='recordactions';
 const play=document.createElement('button');play.className='mini';play.textContent='▶';play.title='Play';play.onclick=()=>playItem(item);
 const rename=document.createElement('button');rename.className='mini';rename.textContent='✎';rename.title='নাম বদল';rename.onclick=async()=>{const n=prompt('রেকর্ডিংয়ের নতুন নাম লিখো',item.name);if(n&&n.trim()){item.name=n.trim();await updateRecord(item);render()}};
 const del=document.createElement('button');del.className='mini';del.textContent='⌫';del.title='মুছুন';del.onclick=async()=>{if(confirm('এই রেকর্ডিং মুছে ফেলবে?')){await deleteRecord(item.id);render();toast('রেকর্ডিং মুছে ফেলা হয়েছে')}};actions.append(play,rename,del);el.append(left,actions);$('recordings').append(el)}
}
function playItem(item){if(currentAudio){currentAudio.pause();currentAudio=null}currentAudio=new Audio(URL.createObjectURL(item.blob));currentAudio.play().catch(()=>toast('অডিও চালানো যায়নি'));currentAudio.onended=()=>currentAudio=null;toast('ফোনের স্পিকারে অডিও চলছে')}
$('recordBtn').onclick=async()=>{try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});chunks=[];recorder=new MediaRecorder(stream);recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onstop=async()=>{const blob=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});const duration=Math.max(1,Math.round((Date.now()-startedAt)/1000));await saveRecord({name:`আমার রেকর্ডিং ${(await allRecords()).length+1}`,blob,duration,created:Date.now()});stream.getTracks().forEach(t=>t.stop());await render();toast('রেকর্ডিং সংরক্ষণ হয়েছে')};recorder.start();startedAt=Date.now();$('recordBtn').disabled=true;$('stopRecordBtn').disabled=false;$('recordState').textContent='রেকর্ডিং চলছে…';$('recordHelp').textContent='শেষ হলে রেকর্ড বন্ধ চাপো।';timerHandle=setInterval(()=>$('timer').textContent=fmt(Math.floor((Date.now()-startedAt)/1000)),500)}catch(e){toast('মাইক্রোফোনের অনুমতি প্রয়োজন। HTTPS-এ অ্যাপটি খুলে অনুমতি দাও।')}};
$('stopRecordBtn').onclick=()=>{if(recorder&&recorder.state!=='inactive'){recorder.stop();clearInterval(timerHandle);$('recordBtn').disabled=false;$('stopRecordBtn').disabled=true;$('recordState').textContent='রেকর্ডিং সম্পন্ন';$('recordHelp').textContent='অডিও লাইব্রেরিতে সংরক্ষণ হচ্ছে।'}};
function openSettings(){$('appNameInput').value=localStorage.appName||'Arafat Voice Caller';$('dialPackage').value=localStorage.dialPackage||'com.beint.dial';$('brilliantPackage').value=localStorage.brilliantPackage||'com.brilliant.connect.com.bd';$('settingsModal').classList.remove('hidden')}
$('settingsOpen').onclick=openSettings;$('settingsNav').onclick=openSettings;$('settingsClose').onclick=()=>$('settingsModal').classList.add('hidden');
$('saveSettings').onclick=()=>{localStorage.appName=$('appNameInput').value.trim()||'Arafat Voice Caller';localStorage.dialPackage=$('dialPackage').value.trim()||'com.beint.dial';localStorage.brilliantPackage=$('brilliantPackage').value.trim()||'com.brilliant.connect.com.bd';applyName();$('settingsModal').classList.add('hidden');toast('সেটিংস সংরক্ষণ হয়েছে')};
function applyName(){const n=localStorage.appName||'Arafat Voice Caller';$('brandTitle').textContent=n;document.title=n}
function launch(packageId,label){
  if(!packageId){toast(`${label}: package ID সেটিংসে যোগ করো`);openSettings();return}
  const a=document.createElement('a');
  a.href=`intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${packageId};end`;
  a.style.display='none';document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>toast(`${label} না খুললে Chrome-এ ওয়েবসাইটটি খুলে আবার চেষ্টা করো।`),1200);
}
$('dialBtn').onclick=()=>launch(localStorage.dialPackage,'Dial');$('brilliantBtn').onclick=()=>launch(localStorage.brilliantPackage,'Brilliant Connect');
(async()=>{try{await openDB();applyName();await render()}catch(e){toast('এই ব্রাউজারে লোকাল ডেটাবেস চালু হয়নি')}})();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
