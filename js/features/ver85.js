/* ver.8.5：2時間制限／ToDoタイマー廃止／一括削除／#継続管理 */
const CAP=72e5,BRK=6e5;
function capChk(){if(!TM||TM.pa)return false;const end=(TM.since||nowMs())+CAP;
if(nowMs()<end||(TM.kind=='cd'&&TM.last+TM.tot*1000-TM.acc<=end))return false;
TM.acc+=Math.max(0,end-TM.last);TM.last=null;TM.pa=1;TM.hold=nowMs();calc();Bgm.pause();msMeta();if(isLock())lock();else render();return true}
const tick0=tick;tick=()=>{if(!capChk())tick0()};
const startT0=startT;startT=(id,skip,k)=>{if(k=='T')return;const had=TM;startT0(id,skip,k);if(TM&&TM!==had)TM.since=nowMs()};
const pause0=pause;pause=async()=>{const t=TM;if(!t)return;if(!t.pa){if(!capChk())pause0();return}
if(t.hold){Bgm.pause();msMeta();const left=t.hold+BRK-nowMs();
if(left>0)return uiAlert('2時間連続でタイマーを使用したため、現在は休憩時間です。あと'+Math.ceil(left/6e4)+'分休憩してから再開してください。');
if(t.ask)return;t.ask=1;const v=await dlg({msg:'タイマーを2時間連続で使用したため、一時停止しました。\n\n長時間の連続作業は、健康やその後の集中力に悪影響を及ぼすおそれがあります。\n\n十分に休憩を取ってから再開することをおすすめします。\n\nそれでもタイマーを再開しますか？',btns:[{l:'休憩を続ける',v:null},{l:'タイマーを再開する',v:1,c:''}]});t.ask=0;
if(v!==1||TM!==t||!t.pa)return;t.hold=0}
pause0();t.since=nowMs()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)capChk()});

/* 一括選択・削除 */
let SELM='';
const render0=render;render=()=>{if(!S.ed||S.tab!='home'||SELM!=S.mode){SEL.clear();SELM=S.mode}render0()};
const selBoxes=()=>[...document.querySelectorAll('.selbox')];
function selTog(id,on){on?SEL.add(id):SEL.delete(id);render()}
function selAll(){const a=selBoxes().map(e=>+e.dataset.id),all=a.every(i=>SEL.has(i));a.forEach(i=>all?SEL.delete(i):SEL.add(i));render()}
async function selDel(){const k=S.mode=='tk'?'T':'R',ids=new Set(SEL);if(!ids.size)return;
const busy=()=>TM&&TM.k==k&&ids.has(+TM.id);
if(busy())return uiAlert('計測中の項目が含まれているため、削除を中止しました');
if(!await uiConfirm('選択した'+ids.size+'件の項目を削除しますか？この操作は取り消せません。','削除'))return;
if(busy())return uiAlert('計測中の項目が含まれているため、削除を中止しました');
S[k].filter(x=>ids.has(x.id)).forEach(x=>{if(k=='T'&&x.rv){const e=S.rr.find(v=>v.id==x.rv);if(e){e.del=1;e.ok=0}}if(k=='R')delete S.rem[x.id]});
S[k]=S[k].filter(x=>!ids.has(x.id));SEL.clear();syncToday();save();render()}

/* #継続の管理（通常一覧の削除では予約を止めない） */
let KZ={},KZFROM=0;
const kzFind=key=>{const[k,id]=key.split(':');return tmFind(k,+id)};
function kzOpen(k,id){KZ={lock:isStudy(tmFind(k,id)),ed:KZFROM};KZFROM=0}
const rModal0=rModal;rModal=id=>{kzOpen('R',id);rModal0(id)};
const tModal0=tModal;tModal=id=>{kzOpen('T',id);tModal0(id)};
function kzEdit(k,id){KZFROM=1;edit(k,id)}
const tagTap0=tagTap;tagTap=b=>{if(b.dataset.t==STUDY_TAG&&KZ.lock&&!KZ.ed)return toast('#継続は「設定・連携」の継続管理から解除できます');tagTap0(b)};
const readTags0=readTags;readTags=()=>{const t=readTags0();return KZ.lock&&!KZ.ed&&!t.includes(STUDY_TAG)?[STUDY_TAG,...t.filter(x=>x!='未分類')].slice(0,6):t};
function kzStop(key){(S.kzStop=S.kzStop||{})[key]=1;S.rv=S.rv.filter(v=>v.src!==key);
(S.tq||[]).forEach(q=>{if(q.study&&q.study.src===key)q.study=false});(S.rq||[]).forEach(q=>{if(q.src===key){delete q.src;q.no=1}})}
const kzSaver=(k,f)=>async id=>{const x=id!=null?tmFind(k,id):null,had=isStudy(x),key=k+':'+id;
if(had&&!readTags().includes(STUDY_TAG)&&!await uiConfirm('「'+x.n+'」の#継続を解除しますか？今後の自動報告と復習通知は停止します。','解除'))return;
f(id);if(!x)return;if(had&&!isStudy(x))kzStop(key);else if(!had&&isStudy(x)&&S.kzStop)delete S.kzStop[key];save();render()};
saveR=kzSaver('R',saveR);saveT=kzSaver('T',saveT);
function kzList(){const m=new Map(),add=(key,n)=>{if(key&&!(S.kzStop||{})[key]&&!m.has(key))m.set(key,n)};
S.R.filter(isStudy).forEach(x=>m.set('R:'+x.id,x.n));S.T.filter(t=>isStudy(t)&&!t.rv).forEach(x=>m.set('T:'+x.id,x.n));
S.rv.forEach(v=>add(v.src,v.sn));(S.tq||[]).forEach(q=>q.study&&add(q.study.src,q.study.sn));(S.rq||[]).forEach(q=>add(q.src,q.n));return m}
function kzHtml(){const rows=[...kzList()].map(([key,sn])=>{const[k,id]=key.split(':'),x=kzFind(key),cnt=S.rv.filter(v=>v.src===key).length;
return `<div class="row kzr" style="flex-wrap:wrap;gap:6px;margin:8px 0"><span>${x?icoHtml(x.ic||(k=='R'?'🔁':'⭐'),20):'🗂'}</span><div class="sp"><b>${esc(x?x.n:sn)}</b><div class="sm">${k=='R'?'ルーティーン':'ToDo'} ・ ${!x?'元の項目は削除済み':isStudy(x)?'#継続':'#継続なし'} ・ 復習予約${cnt}件</div></div>${x?`<button class="btn g" onclick="kzEdit('${k}',${+id})">✏️ 編集・解除</button>`:''}<button class="btn" style="background:#d9534f" onclick="kzDel('${key}')">${x?'🗑️ 停止して削除':'停止'}</button></div>`}).join('');
const un=S.rv.filter(v=>!v.src).length;
return (rows||'<p class="sm">継続中の項目はありません</p>')+(un?`<p class="sm">関連元不明の復習予約：${un}件（以前のデータや手動投稿の分です。該当する投稿を削除すると停止できます）</p>`:'')}
async function kzDel(key){const[k]=key.split(':'),x=kzFind(key),n=x?x.n:kzList().get(key);
const busy=()=>x&&TM&&TM.k==k&&TM.id==x.id;if(busy())return uiAlert('計測中のため削除できません');
if(!await uiConfirm('「'+n+'」の継続を停止'+(x?'して削除':'')+'しますか？今後、この項目に関連する復習通知は届かなくなります。',x?'停止して削除':'停止'))return;
if(busy())return uiAlert('計測中のため削除できません');
kzStop(key);if(x){S[k]=S[k].filter(v=>v!==x);if(k=='R')delete S.rem[x.id]}syncToday();save();render()}
