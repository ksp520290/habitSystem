/* =====================================================================
   端末間同期（Firebase Realtime Database の REST API・チーム機能と同じ方式）
   ・入力は3つ：サーバーURL／同期ID／パスワード。データはパスワードから作った鍵で端末内で暗号化(AES-GCM)してから送る。
   ・保存先：/sync/{同期ID}/meta（パスワード確認用）、/state（暗号化した本体）、/head（更新時刻と更新した端末）
   ・音源（dataUrl）・チーム情報・GitHubトークン・通知許可・画面の一時状態は同期しない（音源はZIPで）。
   ・競合：他の端末が更新済み＋この端末にも未同期の変更がある場合は、確認ダイアログで選ぶ。
   ・同期でデータが置き換わった後は、1分間だけ画面下に「元に戻す」バーを出す。
   ===================================================================== */
const SYNC_EX=new Set(['sync','team','notif','modal','ed','dd','dv','selDay','tab','mode','per','tag','tagT','st','tdy','xv','vw','vwMig','grp','showOff','skipOffer','rq','pen','stopCnt','tq']);
const SYN={busy:false,t:null,err:'',snooze:0,und:null,ut:null,g:false,lastJson:''};
const syncOn=()=>!!(S.sync&&S.sync.db&&S.sync.id&&S.sync.pw&&S.sync.uid);
const syncAutoOn=()=>syncOn()&&S.sync.auto!==false;
async function syncHttp(path,method,body,db){if(TUTSB&&method&&method!='GET')return null;db=db||S.sync.db;
const c=new AbortController(),t=setTimeout(()=>c.abort(),60000);
try{const r=await fetch(db.replace(/\/+$/,'')+path+'.json',{method:method||'GET',body:body===undefined?undefined:JSON.stringify(body),signal:c.signal,headers:body===undefined?undefined:{'Content-Type':'application/json'}});
if(!r.ok)throw new Error('サーバーエラー('+r.status+')。URLとデータベースのルールを確認してください');return await r.json()}
catch(e){if(e.name=='AbortError'||e instanceof TypeError)throw new Error('サーバーに接続できません');throw e}finally{clearTimeout(t)}}
const SyncAPI={
R(){return TeamAPI.raw},sid:id=>'sync:'+id,
async meta(db,id){return await syncHttp('/sync/'+id+'/meta','GET',undefined,db)},
async create(db,id,pw){this.R().need();await syncHttp('/sync/'+id+'/meta','PUT',{v:await this.R().seal(this.sid(id),pw,{ok:'shukan-sync'})},db)},
async verify(db,id,pw){const m=await this.meta(db,id);if(!m||!m.v)return false;try{await this.R().unseal(this.sid(id),pw,m.v)}catch(e){throw new Error('パスワードが違います')}return true},
async head(){return await syncHttp('/sync/'+S.sync.id+'/head')},
async getRaw(){return await syncHttp('/sync/'+S.sync.id+'/state')},
async open(raw){return await this.R().unseal(this.sid(S.sync.id),S.sync.pw,raw.c)},
async seal(o){return{c:await this.R().seal(this.sid(S.sync.id),S.sync.pw,o)}},
async putRaw(raw,head){await syncHttp('/sync/'+S.sync.id+'/state','PUT',raw);await syncHttp('/sync/'+S.sync.id+'/head','PUT',head)}};
function syncPayload(){const o={};for(const k in S)if(!SYNC_EX.has(k))o[k]=S[k];
const c=JSON.parse(JSON.stringify(o,(k,v)=>k==='dataUrl'?undefined:v));try{delete c.user.settings.github.token}catch(e){}return{obj:c,json:JSON.stringify(c)}}
const syncSnap=()=>JSON.stringify(snap(),(k,v)=>k==='dataUrl'?undefined:v);
function syncKeepAudio(){const m=new Map();S.dictationSets.forEach(s=>(s.audioFiles||[]).forEach(f=>{if(f.dataUrl)m.set(f.id,f.dataUrl)}));return m}
function syncPutAudio(m){S.dictationSets.forEach(s=>(s.audioFiles||[]).forEach(f=>{if(!f.dataUrl&&m.has(f.id))f.dataUrl=m.get(f.id)}))}
function syncApply(o,whole){SYN.g=true;try{const keep=syncKeepAudio(),tok=((((S.user||{}).settings||{}).github)||{}).token||'';
for(const k in o){if(whole?k=='sync':SYNC_EX.has(k))continue;S[k]=o[k]}
ensure();syncPutAudio(keep);try{if(tok&&!S.user.settings.github.token)S.user.settings.github.token=tok}catch(e){}try{pomoSaveLS()}catch(e){}}finally{SYN.g=false}}
function syncDirty(){if(SYN.g||TUTSB||!syncOn())return;S.sync.dirty=true;if(S.sync.auto===false)return;clearTimeout(SYN.t);SYN.t=setTimeout(()=>syncRun(),5000)}
const syncQuietSave=()=>{SYN.g=true;try{save()}finally{SYN.g=false}};
const fmtT=ms=>ms?new Date(ms).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
/* クラウド → この端末 */
async function syncTake(h){const raw=await SyncAPI.getRaw();if(!raw||!raw.c)throw new Error('クラウドのデータを読み込めません');
let o;try{o=await SyncAPI.open(raw)}catch(e){throw new Error('クラウドのデータを復号できません（パスワードが違う可能性があります）')}
if(!o||typeof o!='object'||Array.isArray(o))throw new Error('クラウドのデータ形式が不正です');
const prev=syncSnap();syncApply(o);const s=S.sync;s.base=h.upd;s.dirty=false;s.lastPull=Date.now();
SYN.g=true;try{await flush()}finally{SYN.g=false}SYN.lastJson=syncPayload().json;try{checkDay()}catch(e){}render();
syncBar('☁️ 他の端末の変更を取り込みました（'+fmtT(h.upd)+'）',async()=>{
syncApply(JSON.parse(prev),true);S.sync.base=h.upd;S.sync.dirty=true;SYN.lastJson='';SYN.g=true;try{await flush()}finally{SYN.g=false}render();
toast('元に戻しました。この端末の内容を、次の同期でクラウドへ反映します');syncDirty()})}
/* この端末 → クラウド（undo=trueのときは、上書きする前のクラウドを保持して「元に戻す」を出す） */
async function syncPush(undo,hOld){const s=S.sync,p=syncPayload();if(!undo&&p.json==SYN.lastJson){s.dirty=false;syncQuietSave();return}
const raw=await SyncAPI.seal(p.obj);if(raw.c.length>9500000)throw new Error('データが大きすぎて同期できません。ZIPバックアップをご利用ください');
let prev=null;if(undo){const pr=await SyncAPI.getRaw(),ph=hOld||await SyncAPI.head();if(pr&&pr.c&&ph&&ph.upd)prev={raw:pr,head:ph}}
const upd=Date.now();await SyncAPI.putRaw(raw,{upd,by:s.uid});s.base=upd;s.dirty=false;s.lastPush=upd;SYN.lastJson=p.json;syncQuietSave();
if(undo&&prev)syncBar('☁️ クラウドをこの端末の内容で上書きしました',async()=>{await SyncAPI.putRaw(prev.raw,prev.head);
s.base=prev.head.upd;s.dirty=true;s.auto=false;syncQuietSave();render();toast('クラウドを元に戻しました。自動同期は一時停止中です（同期設定から再開できます）')})}
async function syncConflict(h,initial){const v=await dlg({msg:initial?'クラウドにすでにデータがあります（最終更新 '+fmtT(h.upd)+'）。\nこの端末のデータとどちらを使いますか？':'⚠ 同期の競合\nクラウドは他の端末で更新されています（'+fmtT(h.upd)+'）。この端末にも、まだ同期していない変更があります。\n\nクラウドの新しい内容で、この端末のデータを更新しますか？',
btns:[{l:'クラウドの内容で更新する',v:'cloud',c:''},{l:'この端末の内容でクラウドを上書き',v:'local',c:'d'},{l:'あとで決める',v:'later'}]});
if(v=='cloud')await syncTake(h);else if(v=='local')await syncPush(true,h);else SYN.snooze=Date.now()+10*60000}
async function syncRun(manual){if(!syncOn()||SYN.busy||TUTSB||!ready)return;if(!manual&&S.sync.auto===false)return;
if(TM){if(manual)toast('計測中は同期できません。計測を終えてからお試しください');return}
SYN.busy=true;try{const s=S.sync,h=await SyncAPI.head();
if(!h||!h.upd)await syncPush(false);
else if(h.upd==s.base){if(s.dirty)await syncPush(false)}
else if(h.by==s.uid){s.base=h.upd;if(s.dirty)await syncPush(false)}
else if(!s.dirty)await syncTake(h);
else if(manual||Date.now()>SYN.snooze)await syncConflict(h,!s.base);
SYN.err='';s.lastPull=Date.now();if(manual)toast('同期しました')}
catch(e){SYN.err=e.message;if(manual)uiAlert('同期できませんでした：'+e.message)}
finally{SYN.busy=false;syncRefresh()}}
/* 画面下の「元に戻す」バー（変更後1分以内） */
function syncBar(msg,fn){clearInterval(SYN.ut);SYN.und={fn,t:Date.now()+60000};let el=$('#sb');if(!el){el=document.createElement('div');el.id='sb';document.body.appendChild(el)}
const draw=()=>{if(!SYN.und){clearInterval(SYN.ut);el.remove();return}const left=Math.ceil((SYN.und.t-Date.now())/1000);if(left<=0){syncBarClose();return}
el.innerHTML=`<span class="sp">${esc(msg)}<br><span class="sm">あと${left}秒は元に戻せます</span></span><button class="btn" onclick="syncUndo()">↩ 元に戻す</button><button class="btn g" onclick="syncBarClose()">✕</button>`};
draw();SYN.ut=setInterval(draw,1000)}
function syncBarClose(){clearInterval(SYN.ut);SYN.und=null;const el=$('#sb');if(el)el.remove()}
async function syncUndo(){const u=SYN.und;if(!u)return;syncBarClose();try{await u.fn()}catch(e){uiAlert('元に戻せませんでした：'+e.message)}}
/* ---------- 画面 ---------- */
const syncSetup=()=>{S.modal=syncHtml();render()};
function syncRefresh(){if(S.modal&&S.modal.includes('data-sync="on"')&&!SC.n&&!TUTSB){S.modal=syncHtml();render()}}
function syncSettingsHtml(){return `<p class="sm" style="margin:0 0 6px">サーバーURL・同期ID・パスワードを設定した端末どうしで、データが自動で同期されます（ZIPの書き出し／読み込みは、バックアップとして今までどおり使えます）。</p>
<div class="sm">${syncOn()?`状態：🟢 接続中（同期ID：${esc(S.sync.id)}）／最終同期 ${fmtT(S.sync.lastPull)}${SYN.err?`<br><span style="color:#d9534f">⚠ ${esc(SYN.err)}</span>`:''}`:'状態：未設定'}</div>
<button class="btn" style="width:100%;margin-top:8px" onclick="syncSetup()">${syncOn()?'同期の設定・操作':'端末間同期を設定する'}</button>`}
function syncHtml(){const s=S.sync;
if(syncOn())return `<div class="modal" data-sync="on"><div><div class="row"><b class="sp">🔄 端末間同期</b><button class="btn g" onclick="S.modal='';render()">閉じる</button></div>
<div class="card" style="margin-top:10px"><div class="sm">サーバー</div><div style="word-break:break-all">${esc(s.db)}</div><div class="sm" style="margin-top:8px">同期ID</div><b style="font-size:18px">${esc(s.id)}</b>
<div class="sm" style="margin-top:8px">状態</div><div>${SYN.busy?'同期中…':s.dirty?'🟡 未同期の変更があります':'🟢 同期済み'}　<span class="sm">最終確認 ${fmtT(s.lastPull)}／最終送信 ${fmtT(s.lastPush)}</span></div>${SYN.err?`<div style="color:#d9534f;margin-top:4px">⚠ ${esc(SYN.err)}</div>`:''}
<div class="row" style="margin-top:10px"><span class="sp">自動で同期する</span><input type="checkbox" ${s.auto!==false?'checked':''} onchange="syncAuto(this.checked)"></div></div>
<div class="row"><button class="btn sp" onclick="syncRun(true)">🔄 今すぐ同期</button><button class="btn d sp" onclick="syncLeave()">同期をやめる</button></div>
<p class="sm">同期するもの：ルーティーン・ToDo・日記・目標・コイン・森・読書記録・音読教材の文章など。<br>同期しないもの：音読教材の音源（ZIPで移してください）・チームの情報・GitHubトークン・通知の許可設定。<br>他の端末の変更を取り込んだ後は、1分間だけ「元に戻す」バーが出ます。</p></div></div>`;
return `<div class="modal"><div><div class="row"><b class="sp">🔄 端末間同期の設定</b><button class="btn g" onclick="S.modal='';render()">閉じる</button></div>
<p class="sm">サーバーURL・同期ID・パスワードの3つを、同期したい端末のすべてに同じように入力します。</p>
<label>サーバーURL（Firebase Realtime Database）</label><input id="sdb" placeholder="https://xxxx-default-rtdb.firebaseio.com" value="${esc(s.db||S.team.db||'')}" autocapitalize="off">
<details class="acc"><summary>サーバーの用意のしかた</summary><div class="accb sm">1. Firebaseコンソールでプロジェクトを作り、Realtime Databaseを作成<br>2. 「ルール」に下記を設定して公開（チーム機能を使っている場合は、teams の記述を残したまま sync を追加）<br><code style="user-select:all">{"rules":{"teams":{"$tid":{".read":true,".write":true}},"sync":{"$sid":{".read":true,".write":true}}}}</code><br>3. 画面上部のデータベースURLをここに貼り付け<br>※中身はパスワードで暗号化されて保存されます。ただし、同期IDを知っている人はデータを上書き・削除できるため、同期IDは推測されにくいものにし、パスワードは6文字以上にしてください。</div></details>
<label>同期ID（英数字・-・_、4〜40文字）</label><input id="sid" placeholder="例：taro-habit-7k2m" autocapitalize="off" autocomplete="off" value="${esc(s.id)}">
<label>パスワード（6文字以上）</label><input id="spw" type="password" autocomplete="off">
<button class="btn" style="width:100%;margin-top:12px;padding:10px" onclick="syncConnect()">接続して同期を始める</button>
<p class="sm">新しい同期IDなら、この端末のデータをクラウドへ保存します。すでにあるIDなら、パスワードを確認してから、どちらのデータを使うか選べます。</p></div></div>`}
async function syncConnect(){try{const db=($('#sdb').value||'').trim().replace(/\/+$/,''),id=($('#sid').value||'').trim(),pw=$('#spw').value||'';
if(!/^https:\/\/[^\s\/]+/.test(db))throw new Error('サーバーURL（https://…）を入力してください');
if(!/^[A-Za-z0-9_-]{4,40}$/.test(id))throw new Error('同期IDは英数字・-・_の4〜40文字にしてください');
if(pw.length<6)throw new Error('パスワードは6文字以上にしてください');
toast('確認中…');if(!await SyncAPI.verify(db,id,pw)){if(!await uiConfirm('同期ID「'+id+'」はまだありません。新しく作成して、この端末のデータを保存しますか？','作成する'))return;await SyncAPI.create(db,id,pw)}
S.sync={db,id,pw,uid:S.sync.uid||'d_'+rndId(10),auto:true,base:0,dirty:true,lastPull:0,lastPush:0};SYN.lastJson='';SYN.snooze=0;SYN.err='';
syncQuietSave();S.modal='';render();await syncRun(true);S.modal=syncHtml();render()}catch(e){uiAlert(e.message)}}
function syncAuto(on){S.sync.auto=!!on;syncQuietSave();if(on)syncRun()}
async function syncLeave(){if(!await uiConfirm('この端末の同期をやめますか？（クラウドのデータは残り、この端末のデータも消えません）','やめる'))return;
clearTimeout(SYN.t);S.sync={db:S.sync.db,id:'',pw:'',uid:'',auto:true,base:0,dirty:false,lastPull:0,lastPush:0};SYN.err='';SYN.lastJson='';syncBarClose();syncQuietSave();S.modal='';render();toast('同期をやめました')}
function syncBoot(){setTimeout(()=>syncRun(),1500);setInterval(()=>{if(!document.hidden&&syncAutoOn())syncRun()},60000);
document.addEventListener('visibilitychange',()=>{if(!syncAutoOn())return;if(document.hidden){if(S.sync.dirty)syncRun()}else syncRun()})}
