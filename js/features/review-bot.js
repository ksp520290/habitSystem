/* ---------- 学習報告：復習の通知（1・3・7・14・28日後に、自分の投稿への返信として届く） ---------- */
const RV_DAYS=[1,3,7,14,28],STUDY_RE=/英単語|単語|英語|英文|勉強|学習|暗記|復習|問題集|参考書|リスニング|音読|ディクテーション|読書|資格/;
function schedRv(pid,t,at0,m){const src=m&&m.src;if(!pid||(src&&(S.kzStop||{})[src]))return;const at=at0||Date.now(),tp=rvTopic(t),an=rvAnchorNow();RV_DAYS.forEach(n=>S.rv.push({pid:String(pid),t:String(t).slice(0,60),n,due:at+n*864e5,tp,an,...(src?{src,sn:m.sn}:{})}));save();NTFUI.request('review')}   // 復習を予約するとき、通知の許可もお願いする
function rvCheck(){if(!ready)return;const now=Date.now(),du=S.rv.filter(v=>v.due<=now);if(!du.length)return;
du.sort((x,y)=>x.due-y.due).forEach((v,i)=>S.rr.unshift({id:'rv'+now.toString(36)+i,pid:v.pid,t:v.t,n:v.n,at:now,rd:0,tp:v.tp||rvTopic(v.t),an:v.an||'',rg:v.rg||'',mn:v.mn||0}));S.rv=S.rv.filter(v=>v.due>now);S.rr=S.rr.slice(0,200);rvSyncTodos();save();
const m=du.length==1?'📚 復習のタイミングです（'+du[0].n+'日後）：'+du[0].t.slice(0,30):'📚 復習のタイミングです（'+du.length+'件）';rvNotify(m);toast('🤖 復習bot：復習のタイミングです（チーム画面の「個人用」）');if(!S.modal&&!SC.n)render()}
const rvUnread=()=>S.rr.filter(r=>!r.rd).length;
function rvRead(i){if(S.rr[i]){S.rr[i].rd=1;save();render()}}
function rvReadAll(){S.rr.forEach(r=>r.rd=1);save();render()}
async function sendPost(t,img,study){
if(teamOn()){const day=kd(today),tm=hmNow(),at=Date.now();   // 投稿ボタンを押した時点の日時（オフラインのときはこの日時のまま後で送る）
try{if(!navigator.onLine)throw new Error('サーバーに接続できません');
const r=await TeamAPI.post({u:S.team.uid,n:S.team.name||'ゲスト',i:isImgIc(S.team.icon)?'🙂':(S.team.icon||'🙂'),t,img,day,tm});if(study)schedRv(r&&r.name,t,at,study);await teamPull(true);return}
catch(e){if(!isNetErr(e))throw e;tqAdd({t,img:'',day,tm,at,study:study||false});return 'q'}}
const lid='l'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);S.P.push({u:'あなた',d:'td',day:kd(today),t,img,tm:hmNow(),st:[],lid});if(study)schedRv(lid,t,0,study);save();render()}
/* 「継続」タグのタスクを完了したら、自動でグループに投稿（学習報告として復習通知も予約） */
function autoPost(t,m=true){sendPost(t,'',m).then(r=>{toast(r=='q'?'📶 オフラインです。接続が戻ったら、いまの時刻で自動送信します':'📚 グループに自動投稿しました');if(S.tab=='team'&&!S.modal&&!SC.n)render()}).catch(e=>toast('グループへの自動投稿に失敗：'+e.message))}
function studyPost(x,mn){if(TUTSB||!isStudy(x))return;if(!Array.isArray(S.rq))S.rq=[];S.rq.push({n:x.n,mn:mn||0,src:(S.T.includes(x)?'T:':'R:')+x.id});save();   // 報告する前に「学習範囲」を入力するポップアップを出す（render()で順番に表示）
setTimeout(()=>{if(S.rq.length&&!S.modal&&!SC.n)render()},60)}
/* 継続タグの自動報告：学習範囲が空のあいだは「報告する」を押せない。「報告しない」なら理由を選ぶ（理由はチームに送らず、この端末にだけ保存） */
let RQSTEP=0;   // 0＝報告の確認 ／ 1＝報告しない理由の選択
const RG_REASONS=[['sleep','😴 眠ってしまった'],['neglect','🕳 放置していた'],['other','✏️ その他（自由記入）']];
function rqHtml(){const q=S.rq[0],more=S.rq.length>1?`<p class="sm" style="margin:6px 0 0">ほかに報告待ち：${S.rq.length-1}件</p>`:'';
if(RQSTEP==1)return `<div class="modal"><div><h3 style="margin:0 0 6px">報告理由を教えてください</h3><p class="sm" style="margin:0 0 8px">「${esc(q.n)}」を報告しない理由です。チームには送られず、この端末にだけ保存されます。</p>
<div class="col" style="display:flex;flex-direction:column;gap:8px">${RG_REASONS.slice(0,2).map(r=>`<button class="btn g" style="padding:10px" onclick="rgPick('${r[0]}')">${r[1]}</button>`).join('')}<button class="btn g" style="padding:10px" onclick="$('#rgo').style.display='block';$('#rgt').focus()">${RG_REASONS[2][1]}</button></div>
<div id="rgo" style="display:none;margin-top:8px"><textarea id="rgt" rows="3" maxlength="80" placeholder="理由を書いてください（80文字まで）"></textarea><button class="btn" style="width:100%;margin-top:6px" onclick="rgPick('other')">この理由で保存</button></div>
<div class="row" style="margin-top:10px"><button class="btn g sp" onclick="RQSTEP=0;S.modal=rqHtml();render()">← 戻る</button></div>${more}</div></div>`;
return `<div class="modal"><div><h3 style="margin:0 0 6px">🤖 報告bot：学習報告</h3><p class="sm" style="margin:0 0 6px">「${esc(q.n)}」${q.mn?'（'+q.mn+'分）':''}をグループに報告します。今回の学習範囲を入力してください（入力すると「報告する」を押せます）。</p><label>学習範囲</label><input id="rqr" placeholder="例：英単語 p.10〜20 ／ No.101〜150" maxlength="60" autocomplete="off" oninput="rqChk()"><div class="row" style="margin-top:10px"><button class="btn g sp" onclick="rqGo(0)">報告しない</button><button class="btn sp" id="rqok" disabled style="opacity:.45" onclick="rqGo(1)">報告する</button></div>${more}</div></div>`}
function rqChk(){const b=$('#rqok'),e=$('#rqr');if(!b||!e)return;const ok=!!e.value.trim();b.disabled=!ok;b.style.opacity=ok?1:.45}
function rqGo(y){const el=$('#rqr'),rg=el?el.value.trim():'';
if(!y){RQSTEP=1;S.modal=rqHtml();render();return}
if(!rg)return;   // 学習範囲が空のときは報告できない
const q=S.rq.shift();RQSTEP=0;S.modal='';save();
if(q)autoPost('📚 「'+q.n+'」を完了しました！'+(q.mn?'（'+q.mn+'分）':'')+' 範囲：'+rg+' #'+STUDY_TAG,q.no?false:q.src?{src:q.src,sn:q.n}:true);render()}
function rgPick(r){const q=S.rq[0];if(!q)return;let tx='';if(r=='other'){tx=($('#rgt').value||'').trim().slice(0,80);if(!tx)return uiAlert('理由を入力してください')}
if(!Array.isArray(S.reg))S.reg=[];S.reg.push({id:'rg'+Date.now().toString(36),at:Date.now(),day:kd(today),r,tx,n:String(q.n||'').slice(0,40)});S.reg=S.reg.slice(-500);
S.rq.shift();RQSTEP=0;S.modal='';save();render();toast('理由を保存しました（この端末だけに残ります）')}
/* マイページ設定一覧の「過去の反省」：報告しなかった理由の統計（メインの統計欄には出さない） */
function regretHtml(){const L=Array.isArray(S.reg)?S.reg:[],tot=L.length,now=Date.now(),m30=L.filter(x=>x.at>=now-30*864e5).length;
if(!tot)return '<p class="sm" style="margin:0">まだ記録がありません。継続タグの項目で「報告しない」を選ぶと、その理由がここにたまります。</p>';
const mx=Math.max(1,...RG_REASONS.map(r=>L.filter(x=>x.r==r[0]).length)),col={sleep:'#7c8cf8',neglect:'#f59e0b',other:'#9ca3af'};
const bars=RG_REASONS.map(r=>{const n=L.filter(x=>x.r==r[0]).length;return `<div style="margin:8px 0"><div class="row"><span class="sp">${r[1]}</span><b>${n}</b><span class="sm">回（${Math.round(n/tot*100)}%）</span></div><div style="height:10px;border-radius:5px;background:var(--bd);overflow:hidden"><div style="height:100%;width:${Math.round(n/mx*100)}%;background:${col[r[0]]}"></div></div></div>`}).join('');
const ot=L.filter(x=>x.r=='other'&&x.tx).slice(-10).reverse().map(x=>`<div class="sm" style="margin:3px 0">・${esc(x.day)}　${esc(x.tx)}<span style="opacity:.7">（${esc(x.n)}）</span></div>`).join('');
return `<p class="sm" style="margin:0 0 4px">報告しなかった理由の記録です（チームには送られません）。合計 <b>${tot}</b> 回 ／ 直近30日 <b>${m30}</b> 回</p>${bars}${ot?`<div class="sm" style="margin-top:8px"><b>その他の理由（最近10件）</b></div>${ot}`:''}<button class="btn g" style="width:100%;margin-top:8px" onclick="regretClear()">記録をすべて消す</button>`}
async function regretClear(){if(!await uiConfirm('「過去の反省」の記録をすべて消しますか？','消す'))return;S.reg=[];save();render()}
function post(){const t=$('#pt').value.trim(),f=$('#pi').files[0];if(!t&&!f)return;const study=!!($('#pst')&&$('#pst').checked)||STUDY_RE.test(t);
const add=async img=>{
if(teamOn()){if(img&&/^data:/.test(img)){toast('画像をチームで共有するにはGitHub連携が必要です。テキストのみ投稿します');img=''}if(!t&&!img)return;
try{const q=await sendPost(t,img,study);DRAFT='';S.coins+=3;save();render();if(q=='q')toast('📶 オフラインです。接続が戻ったら、いま押した時刻で自動送信します');else if(study)toast('📚 復習の通知を予約しました（1・3・7・14・28日後）')}catch(e){uiAlert('投稿できませんでした：'+e.message)}return}
DRAFT='';await sendPost(t,img,study);S.coins+=3;save();if(study)toast('📚 復習の通知を予約しました（1・3・7・14・28日後）');
setTimeout(()=>{S.P.push({u:'にゃんチャレAI',bot:1,d:'td',day:kd(today),t:'素晴らしい継続力ですね！その調子にゃ！🐾',img:'',tm:hmNow(),st:[]});save();render()},700)};
if(f&&typeof AssetManager=='undefined')return toast('画像機能を読み込み中です。少し待ってからもう一度投稿してください');
if(f)AssetManager.uploadImage(f,'post').then(o=>add(o.image));else add('')}

