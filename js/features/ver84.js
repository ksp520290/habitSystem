/* ver.8.4 追加機能 */
const TAG_BAN=['反復','勉強','継続','未分類'];
/* 先頭ハッシュタグ：追加 → 黄色 → 外す */
function tagTap(b){const c=b.classList;if(TAG_BAN.includes(b.dataset.t))return c.toggle('on');
if(!c.contains('on'))c.add('on');else if(!c.contains('head')){document.querySelectorAll('#tgp .head').forEach(e=>e.classList.remove('head'));c.add('head')}else c.remove('on','head')}
const readHead=()=>{const b=$('#tgp .head');return b?b.dataset.t:''};

/* 復習通知：当日分を朝の指定時刻にまとめて発火（端末の時計で判定） */
const rvAt=due=>{const d=new Date(due),[h,m]=(S.rvTime||'06:00').split(':');d.setHours(+h,+m,0,0);return +d};
rvCheck=function(){if(!ready)return;checkDay();const now=Date.now(),X=S.rvX||[];S.rv=S.rv.filter(v=>!X.includes(v.pid));
const du=S.rv.filter(v=>rvAt(v.due)<=now);if(!du.length)return;
const ids=du.sort((a,b)=>a.due-b.due).map((v,i)=>{const id='rv'+now.toString(36)+i;
S.rr.unshift({id,pid:v.pid,t:v.t,n:v.n,at:kd(new Date(v.due))==kd(today)?v.due:now,rd:0,tp:v.tp||rvTopic(v.t),an:v.an||''});return id});
S.rv=S.rv.filter(v=>!du.includes(v));S.rr=S.rr.slice(0,200);rvSyncTodos();save();
S.T.filter(t=>ids.includes(t.rv)).forEach(t=>{const it=HabitNotify.reviewItem(S,t);if(NTFUI.perm()==='granted')NTFUI.show(it.title,{body:it.body,tag:'rv-'+t.id});else toast(it.body)});
if(!S.modal&&!SC.n)render()};
setInterval(()=>rvCheck(),30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)rvCheck()});

/* 削除した履歴は今後の復習通知の対象外（保存される） */
function rvCut(pid){if(!pid)return;pid=String(pid);S.rvX=[...new Set([...(S.rvX||[]),pid])];S.rv=S.rv.filter(v=>v.pid!==pid)}

/* 過去の履歴：選択して一括削除 */
let HS=null,HKEYS=[];
function histKey(x,on){if(x.k=='rv')return 'rv:'+x.e.id;if(x.k=='rep')return 'rep:'+x.day;const p=x.p;
if(on)return p.uid==S.team.uid?'post:'+p.id:'';return !p.bot&&p.uid=='me'?'post:'+p.idx:''}
function histBar(sel,on){HKEYS=sel.map(x=>histKey(x,on)).filter(Boolean);if(!HS)return `<button class="btn g" onclick="HS=new Set();render()">選択モード</button>`;
return `<div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn g" onclick="HS=HKEYS.every(k=>HS.has(k))?new Set():new Set(HKEYS);render()">すべて選択／解除</button><button class="btn" onclick="histDel()">削除（${HS.size}）</button><button class="btn g" onclick="HS=null;render()">終了</button></div>`}
function histWrap(x,html,on){const k=HS&&S.tdy=='past'&&histKey(x,on);if(!k)return html;
return `<label class="row" style="align-items:flex-start;gap:6px"><input type="checkbox" style="width:auto" data-k="${esc(k)}" ${HS.has(k)?'checked':''} onchange="this.checked?HS.add(this.dataset.k):HS.delete(this.dataset.k);render()"><div class="sp" style="pointer-events:none">${html}</div></label>`}
async function histDel(){const keys=HKEYS.filter(k=>HS.has(k));if(!keys.length)return;
if(!await uiConfirm(keys.length+'件の履歴を削除しますか？元に戻せません。','削除'))return;
const on=teamOn(),local=new Set();let ng=0;
for(const key of keys){const i=key.indexOf(':'),k=key.slice(0,i),id=key.slice(i+1);
if(k=='rep')(S.hideRep=S.hideRep||{})[id]=1;
else if(k=='rv'){const e=S.rr.find(v=>v.id==id);if(!e)continue;rvCut(e.pid);if(e.tid)S.T=S.T.filter(t=>t.id!=e.tid);S.rr=S.rr.filter(v=>v!==e)}
else if(!on){const p=S.P[+id];if(p){rvCut(p.lid);local.add(p)}}
else if(id.startsWith('q:'))S.tq=S.tq.filter(q=>'q:'+q.qid!=id);
else try{await TeamAPI.delPost(id);rvCut(id);TP=TP.filter(p=>p.id!=id)}catch(e){ng++}}
S.P=S.P.filter(p=>!local.has(p));HS=null;TSIG='';save();render();toast(ng?ng+'件は削除できませんでした':'削除しました')}

/* 樹種のタグ紐付け（長押し・設定タブ共通：S.treeTags） */
const treeTagOpts=()=>[...new Set([...allTags(),...Object.values(S.treeTags||{})])].filter(t=>!TAG_BAN.includes(t));
function treeTagSet(tr,v){S.treeTags=S.treeTags||{};if(v)S.treeTags[tr]=v;else delete S.treeTags[tr];save();render()}
function treeTagSel(tr){const cur=(S.treeTags||{})[tr]||'';return `<select data-tr="${esc(tr)}" onchange="treeTagSet(this.dataset.tr,this.value)"><option value="">（なし）</option>${treeTagOpts().map(t=>`<option value="${esc(t)}" ${t==cur?'selected':''}>${esc(t)}</option>`).join('')}</select>`}
function treeTagModal(tr){S.modal=`<div class="modal"><div><h3>${vHtml(tr)} のタグ</h3>${treeTagSel(tr)}<p class="sm">新しいタグは、ルーティーンかToDoで作成すると選べます。</p><button class="btn" style="width:100%" onclick="S.modal='';render()">閉じる</button></div></div>`;render()}
let lpT=0,lpHit=0,lpX=0,lpY=0;const lpOff=()=>clearTimeout(lpT);
document.addEventListener('pointerdown',e=>{lpHit=0;lpOff();const b=e.target.closest('.shop [data-tr]');if(!b)return;lpX=e.clientX;lpY=e.clientY;lpT=setTimeout(()=>{lpHit=1;treeTagModal(b.dataset.tr)},600)});
document.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-lpX,e.clientY-lpY)>10)lpOff()});
['pointerup','pointercancel'].forEach(n=>document.addEventListener(n,lpOff));
document.addEventListener('click',e=>{if(lpHit){lpHit=0;e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('contextmenu',e=>{if(e.target.closest('.shop [data-tr]'))e.preventDefault()});
let STAB=0;
function treeTabs(add,stage,note){const body=[add,stage+note,'<p class="sm">樹種ごとの先頭ハッシュタグ</p>'+trees().map(t=>`<label>${vHtml(t[0])} ${esc(t[1])}</label>${treeTagSel(t[0])}`).join('')];
return `<div class="chips">${['樹種の追加','成長段階の指定','タグ設定'].map((n,i)=>`<button class="chip ${STAB==i?'on':''}" onclick="STAB=${i};render()">${n}</button>`).join('')}</div>${body[STAB]}`}
