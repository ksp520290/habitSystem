/* ver.8.6：復習は個人用タブで管理（ToDo連携は廃止） */
let RVTAB='me';
rvSyncTodos=()=>0;
rvNotify=m=>ntf(m,'🤖 復習bot');
const sched0=schedRv;
schedRv=(pid,t,at,m)=>{const n=S.rv.length;sched0(pid,t,at,m);
  const rg=(/範囲：(.*?)(?:\s#\S+)?$/.exec(t)||[])[1],mn=+(/（(\d+)分）/.exec(t)||[])[1]||0;
  S.rv.slice(n).forEach(v=>{v.rg=rg||'';v.mn=mn});save()};
const rvTitle=e=>{const rg=e.rg||(/範囲：(.*?)(?:\s#\S*)?$/.exec(e.t)||[])[1]||e.t,mn=e.mn||+(/（(\d+)分）/.exec(e.t)||[])[1];return rg+(mn?'（'+mn+'分）':'')};
const rvDone=e=>!!(e.ok||(!e.fin&&e.tid&&S.T.some(t=>t.id==e.tid&&t.c>0)));
function rvToggle(id){const e=S.rr.find(v=>v.id==id);if(!e)return;
  const ok=!rvDone(e);e.ok=ok?1:0;e.fin=1;e.rd=1;
  if(ok&&!e.rep){e.rep=1;   // 再達成しても二重投稿しない
    sendPost('📚 復習を達成しました！（'+e.n+'日後） 範囲：'+rvTitle(e)+' #'+STUDY_TAG,'',false)
      .then(r=>toast(r=='q'?'📶 接続が戻ったら自動送信します':'📚 グループに自動報告しました'))
      .catch(x=>{e.rep=0;save();toast('自動報告に失敗：'+x.message)})}
  save();render()}
const items0=teamItems;
teamItems=on=>items0(on).filter(x=>x.k!='rv');
const team0=team;
team=()=>{const tab=(k,l)=>`<button class="btn sp${RVTAB==k?'':' g'}" onclick="RVTAB='${k}';render()">${l}</button>`,head=`<div class="row" style="gap:6px;margin-bottom:8px">${tab('me','個人用')}${tab('team','チーム')}</div>`;
  if(RVTAB=='team')return head+team0();
  const list=S.rr.filter(e=>!e.del).map(e=>`<button class="rv86${rvDone(e)?' ok':''}" onclick="rvToggle('${esc(e.id)}')"><b>${esc(rvTitle(e))}</b><div class="sm">${e.n}日後の復習 ・ ${rvDone(e)?'✅ 達成済み':'未達成'}</div></button>`).join('');
  return head+(list||'<p class="sm">いま復習する項目はありません</p>')+`<p class="sm">これから届く予約：${S.rv.length}件</p>`};

/* 設定：復習予約の一覧と一括削除（投稿1件＝1範囲） */
const RVS=new Set(),RVO=new Set();   // 選択中（pid|回）・展開中（pid）
function rvmGroups(){const g=new Map();[[S.rr.filter(e=>!e.del),'投稿済み'],[S.rv,'予約済み']].forEach(([L,st])=>L.forEach(e=>{const x=g.get(e.pid)||{t:rvTitle(e),m:{}};x.m[e.n]=st;g.set(e.pid,x)}));return g}
const rvmKeys=p=>Object.keys((rvmGroups().get(p)||{m:{}}).m).map(n=>p+'|'+n);
function rvmSel(keys,on){keys.forEach(k=>on?RVS.add(k):RVS.delete(k));render()}
function rvmOpen(p){RVO.has(p)?RVO.delete(p):RVO.add(p);render()}
function rvmHtml(){const g=rvmGroups();if(!g.size)return '<p class="sm">復習予約はありません</p>';
  const box=(on,attr,fn)=>`<input type="checkbox" ${on?'checked':''} ${attr} onchange="${fn}">`,cl=s=>s=='予約済み'?'rvm-w':'rvm-p';
  return `<button class="btn rvm-del" ${RVS.size?'':'disabled'} onclick="rvmDel()">選択した${RVS.size}件を削除</button>`+[...g].map(([p,x])=>{const ns=Object.keys(x.m);
  return `<div class="rvm"><div class="rvm-l">${box(ns.every(n=>RVS.has(p+'|'+n)),`data-p="${esc(p)}"`,'rvmSel(rvmKeys(this.dataset.p),this.checked)')}<button data-p="${esc(p)}" onclick="rvmOpen(this.dataset.p)">${esc(x.t)} ${RVO.has(p)?'▲':'▼'}</button></div>
  <div class="chips">${ns.map(n=>`<span class="chip ${cl(x.m[n])}">${n}日後 ${x.m[n]}</span>`).join('')}</div>${RVO.has(p)?ns.map(n=>`<label class="rvm-l ${cl(x.m[n])}">${box(RVS.has(p+'|'+n),`data-k="${esc(p+'|'+n)}"`,'rvmSel([this.dataset.k],this.checked)')}<span>${n}日後　${x.m[n]}</span></label>`).join(''):''}</div>`}).join('')}
async function rvmDel(){if(!RVS.size||!await uiConfirm('選択した'+RVS.size+'件の復習予約・投稿を削除しますか？','削除'))return;
  const keep=e=>!RVS.has(e.pid+'|'+e.n);S.rv=S.rv.filter(keep);S.rr=S.rr.filter(keep);RVS.clear();save();render()}

/* ルーティーン「なんのため」：入力と開始時の読み上げ */
const rm86=rModal;
rModal=id=>{rm86(id);const r=S.R.find(x=>x.id==id),mark='<div class="sm" style="margin-top:4px">タイミングを';
  if(S.modal&&S.modal.includes(mark)){S.modal=S.modal.replace(mark,`<label>なんのため</label><input id="a4" value="${esc((r&&r.why)||'')}">`+mark);render()}};
const save86=saveR;
saveR=async id=>{const why=($('#a4')?$('#a4').value:'').trim(),n=S.R.length;await save86(id);
  const r=id!=null?(S.modal?null:S.R.find(x=>x.id==id)):(S.R.length>n?S.R[S.R.length-1]:null);if(r){r.why=why;save()}};
const start86=startT;
startT=(id,skip,k)=>{const had=TM;start86(id,skip,k);if(!TM||TM===had)return;const r=tmItem();
  if(r&&r.why)try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(r.why);u.lang='ja-JP';speechSynthesis.speak(u)}catch(e){}};

/* 計測の達成で植える木を、タグから選ぶ（所持している樹種のみ） */
const finish86=finish;
finish=(r,sec,isT)=>{finish86(r,sec,isT);const tree=S.forest[S.forest.length-1];if(!r||!tree)return;
  const tt=S.treeTags||{},own=trees().filter(t=>S.own.includes(t[0])).map(t=>t[0]),real=tagsOf(r).filter(t=>t!='未分類');
  const want=r.head&&r.head!='未分類'?[r.head]:real;
  const plant=e=>{tree.e=e;save();render()};
  if(want.length){const c=own.filter(e=>want.includes(tt[e]));if(c.length)plant(c[Math.floor(Math.random()*c.length)]);return}
  const free=own.filter(e=>!tt[e]);if(!free.length)return;
  uiConfirm('タグが未選択です。分類がわかりにくくなるため','OK').then(ok=>{if(!ok)return;S.treeIdx=S.treeIdx||0;const e=free[S.treeIdx%free.length];S.treeIdx++;plant(e)})};
