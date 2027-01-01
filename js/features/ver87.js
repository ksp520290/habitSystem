/* ver.8.7：ロック解除で一時停止／計測の保存・復元／2段階ロック／初期ルーティーン */
(()=>{
const KEY='habit_tm87',H=1800;let detail=false,sig='';
let booted=false;
const persist=()=>{if(!booted)return;try{if(!TM)return localStorage.removeItem(KEY);const o={...TM,iv:0,savedAt:Date.now()};if(!o.pa){o.acc+=nowMs()-o.last;o.last=null}localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}};
const rep=()=>{const r=tmItem();return !!r&&String([r.tags,r.tag]).includes('反復')};
const two=()=>!!TM&&(TM.kind=='sw'?rep():TM.t>=H&&(rep()||TM.tot>=H));
const label=()=>{if(rep()){const d=new Date().toDateString();return (1+S.forest.filter(f=>f.kind!='abort'&&(TM.k=='T'?f.tid:f.rid)==TM.id&&new Date(f.at).toDateString()==d).length)+'回目'}
const m=Math.min(4,Math.floor(TM.t/H))*30;return '残り'+m+'分以上'};
window.unlockPause=()=>{S.modal='';detail=false;if(TM&&!TM.pa)pause();else render();persist()};
window.lockFlip=()=>{detail=!detail;lock()};
const lock0=lock;
lock=function(){if(!two()){sig='';return lock0()}sig=detail+label();
const body=detail?`<div id="lc" style="font-size:40px">${new Date().toTimeString().slice(0,5)}</div><div id="lt" style="font-size:48px">${fmt(TM.t)}</div>${TM.pomo?`<div>🍅 ${TM.cyc||1}回目・${TM.ph=='rest'?'休憩':'集中'}</div>`:''}<div class="row" onclick="event.stopPropagation()"><button class="btn sp" onclick="pause()">${TM.pa?'再開':'一時停止'}</button><button class="btn d sp" onclick="stopT()">停止</button></div>`:`<div style="font-size:36px">${label()}</div><div class="sm">タップで詳細</div>`;
S.modal=`<div class="lock"><div class="w" style="text-align:center" onclick="lockFlip()"><b>${esc(TM.name)}</b>${body}</div><button class="btn g" onclick="unlockPause()">ロック解除</button></div>`;render()};
const tick0=tick;
tick=function(){tick0();if(TM&&isLock()&&(two()?detail+label():'')!==sig)lock();persist()};
const end0=endT;endT=function(m){end0(m);persist()};
document.addEventListener('visibilitychange',persist);addEventListener('pagehide',persist);
const init=()=>{
if(!S.v87){['日記','音読','復習'].forEach((n,i)=>{if(!S.R.some(r=>r.n==n))S.R.push({id:Date.now()+i,n,w:'',tag:'',m:'check',st:0,done:0,c:0,alt:'',ic:'📘'})});S.v87=1;save()}
try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&!TM){if(!o.pa)o.acc+=Date.now()-o.savedAt;o.last=o.pa?null:nowMs();delete o.savedAt;TM=o;calc();TM.iv=setInterval(tick,500);msBind(1);msMeta();if(!TM.pa)lock();tick()}}catch(e){}
booted=true;persist();render()};
const w=setInterval(()=>{if(ready){clearInterval(w);init()}},100);
})();

/* 復習：分類モード・削除選択・予定日の保持・復習ルーティーン連携 */
(()=>{
let mode='date';
const key=e=>e.pid+'|'+e.n;
const keep=()=>{S.rvMeta=S.rvMeta||{};S.rv.forEach(v=>{S.rvMeta[key(v)]={due:v.due,src:v.src||'',name:v.sn||v.tp||rvTopic(v.t)}})};
const meta=e=>{const m=(S.rvMeta||{})[key(e)]||{};let due=e.due||m.due;
if(!due&&/^l[0-9a-z]{9,}$/.test(e.pid))due=parseInt(e.pid.slice(1,-3),36)+e.n*864e5;   // 旧データは投稿IDの時刻から復元
return{due,name:m.name||e.tp||'不明'}};
const day=d=>d?new Date(d).toLocaleDateString('ja-JP'):'不明';
const sched1=schedRv;
schedRv=(pid,...a)=>{if([...S.rv,...S.rr].some(v=>v.pid==pid))return;sched1(pid,...a);keep();save()};
const all=()=>[...S.rr.filter(e=>!e.del),...S.rv];
const item=(e,title)=>{const p=!e.due;return `<button class="rv86${p&&rvDone(e)?' ok':''}" ${p?`onclick="rvToggle('${esc(e.id)}')"`:'disabled'}><b>${esc(title)}</b><div class="sm">${e.n}日後 ・ 予定日 ${day(meta(e).due)} ・ ${p?(rvDone(e)?'✅ 達成済み':'未達成'):'予約済み'}</div></button>`};
const byDate=()=>{const g={};all().sort((a,b)=>(meta(a).due||0)-(meta(b).due||0)).forEach(e=>(g[day(meta(e).due)]=g[day(meta(e).due)]||[]).push(e));
return Object.entries(g).map(([d,L])=>`<h3>${d}</h3>`+L.map(e=>item(e,rvTitle(e))).join('')).join('')};
const box=(on,attr,fn)=>`<input type="checkbox" style="width:auto" ${on?'checked':''} ${attr} onchange="${fn}">`;
const byTask=()=>{const g={};all().forEach(e=>{const t=g[meta(e).name]=g[meta(e).name]||{};(t[e.pid]=t[e.pid]||[]).push(e)});
return `<button class="btn rvm-del" ${RVS.size?'':'disabled'} onclick="rvmDel()">選択した${RVS.size}件を削除</button>`+Object.entries(g).map(([name,units])=>`<h3>${esc(name)}</h3>`+Object.entries(units).map(([p,L])=>`<div class="rvm"><div class="rvm-l">${box(L.every(e=>RVS.has(key(e))),`data-p="${esc(p)}"`,'rvmSel(rvmKeys(this.dataset.p),this.checked)')}<button class="btn g sp" data-p="${esc(p)}" onclick="rvmOpen(this.dataset.p)">${esc(rvTitle(L[0]))}</button></div>${RVO.has(p)?L.sort((a,b)=>a.n-b.n).map(e=>`<div class="rvm-l">${box(RVS.has(key(e)),`data-k="${esc(key(e))}"`,'rvmSel([this.dataset.k],this.checked)')}<div class="sp">${item(e,e.n+'日後')}</div></div>`).join(''):''}</div>`).join('')).join('')};
window.rvMode=m=>{mode=m;render()};
const team1=team;
team=()=>{if(RVTAB=='team')return team1();const tab=(k,l)=>`<button class="btn sp${mode==k?'':' g'}" onclick="rvMode('${k}')">${l}</button>`;
return `<div class="row" style="gap:6px;margin-bottom:8px"><button class="btn sp">個人用</button><button class="btn g sp" onclick="RVTAB='team';render()">チーム</button></div><div class="row" style="gap:6px">${tab('date','予定日別')}${tab('task','元のタスク別')}</div>`+((mode=='date'?byDate():byTask())||'<p class="sm">復習の項目はありません</p>')};
const routine=()=>S.R.find(r=>r.n=='復習');
let was=false,pending=false,on=false;
const popup=()=>`<div class="modal rv87"><div style="max-height:80vh;overflow:auto"><h3>今日の復習</h3>${S.rr.filter(e=>!e.del).map(e=>item(e,rvTitle(e))).join('')||'<p class="sm">復習する項目はありません</p>'}<button class="btn g" onclick="S.modal='';render()">閉じる</button></div></div>`;
const render1=render;
render=(...a)=>{if(!on)return render1(...a);const now=!!(routine()||{}).done;if(now&&!was)pending=true;was=now;
if(pending&&!TM&&!S.modal&&!(S.rq||[]).length){pending=false;S.modal=popup()}else if(S.modal&&S.modal.includes('modal rv87'))S.modal=popup();
render1(...a);
document.querySelectorAll('input[data-p]').forEach(x=>{const k=rvmKeys(x.dataset.p),c=k.filter(y=>RVS.has(y)).length;x.indeterminate=c>0&&c<k.length})};
const w=setInterval(()=>{if(!ready)return;clearInterval(w);S.rv=S.rv||[];S.rr=S.rr||[];was=!!(routine()||{}).done;on=true;keep();save();render()},150);
})();

/* 音：止まったBGMの自動再開／#休憩タスクは rest.mp3、終了時は out.mp3 を流してから終了 */
(()=>{
const isBreak=()=>{const r=TM&&tmItem();return !!r&&String([r.tags,r.tag]).includes('休憩')};
const cur0=Bgm.cur;Bgm.cur=function(){const k=cur0.call(this);return k!='off'&&isBreak()?'rest':k};
let last=0;
const heal=()=>{if(!TM||TM.pa||Bgm.held||Date.now()-last<2000)return;
if(BG.paused||BG.error){last=Date.now();if(BG.error)Bgm.src='';Bgm.play()}};
setInterval(heal,1000);BG.addEventListener('canplay',heal);
['pointerdown','visibilitychange'].forEach(n=>document.addEventListener(n,heal));
let ending=false;const end1=endT;
endT=function(m){if(ending)return;if(m!='done'||!TM||!isBreak())return end1(m);
ending=true;const tm=TM;if(!tm.pa){tm.acc=elapsed();tm.last=null;tm.pa=1}Bgm.pause();
let ran=false;const a=new Audio(Assets.url('out'));
const go=()=>{if(ran)return;ran=true;ending=false;if(TM!==tm)return;const p=Sfx.play;Sfx.play=()=>{};try{end1(m)}finally{Sfx.play=p}};
a.onended=a.onerror=go;a.play().catch(go);setTimeout(go,10000)};
})();

/* ルーティーン編集：タスク名・タグ・計測方法もアコーディオン内へ */
(()=>{const m0=rModal;rModal=id=>{m0(id);if(!S.modal||!S.modal.includes('id="a_acc"'))return;
const d=document.createElement('div');d.innerHTML=S.modal;const acc=d.querySelector('#a_acc'),body=acc.querySelector('.accb'),all=[...acc.parentNode.children];
const rest=all.filter((e,i)=>e!==acc&&e.tagName!='H3'&&e.id!='a8'&&!(all[i+1]&&all[i+1].id=='a8')&&i<all.length-1);
const at=rest.findIndex(e=>e.id=='a1'||e.querySelector('#a1')),name=at<0?[]:rest.splice(Math.max(0,at-1),rest[at].id=='a1'?2:1);
body.prepend(...name);body.append(...rest);if(id==null)acc.setAttribute('open','');S.modal=d.innerHTML;render()}})();

/* チーム表彰（週間・月間・年間／JST）。確定結果はメンバー情報に載せて全員で同じ記録に揃える */
(()=>{
const M={tk:'タスク数',m:'集中時間(分)',days:'活動日数',rt:'ルーティーン数',bal:'両方の達成数'};
const DEF=[['最多タスク賞','tk',0],['最長集中賞','m',0],['継続賞','days',0],['ルーティーン達成賞','rt',0],['バランス賞','bal',0],['チャレンジ賞','m',60]];
let view='w';
const types=()=>S.awTypes||DEF,recs=()=>S.awards||(S.awards={});
const daily=()=>{const o={};for(const k in S.hist||{})o[k]=[S.hist[k].d||0,0,S.hist[k].m||0];for(const k in S.act||{}){const a=S.act[k];o[k]=[a.rt||0,(a.tk||0)+(a.td||0),a.m||0]}return o};
const mp0=myProfile;myProfile=()=>({...mp0(),day:daily(),aw:recs(),ty:{t:S.awTypesAt||0,L:types()}});
const D=(y,m,d)=>new Date(Date.UTC(y,m,d)),k=d=>d.getUTCFullYear()+'-'+(d.getUTCMonth()+1)+'-'+d.getUTCDate();
const now=()=>new Date(Date.now()+4*36e5);   // JSTの朝5時を日付の区切りにする
const monday=()=>{const n=now();return D(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate()-(n.getUTCDay()+6)%7)};
function calcAw(mem,from,to){const st=mem.map(p=>{const s={name:p.name,tk:0,m:0,days:0,rt:0};for(let t=+from;t<=+to;t+=864e5){const a=(p.day||{})[k(new Date(t))];if(!a)continue;s.rt+=a[0];s.tk+=a[1];s.m+=a[2];if(a[0]+a[1]+a[2]>0)s.days++}s.bal=Math.min(s.rt,s.tk);return s});
return st.map(s=>{const got=types().filter(([,key,min])=>s[key]>0&&(min>0?s[key]>=min:s[key]==Math.max(...st.map(x=>x[key])))).map(t=>t[0]);return[s.name,got.length?got:['参加賞']]})}
function run(mem){const n=now(),y=n.getUTCFullYear(),mo=n.getUTCMonth(),d=n.getUTCDate(),today=k(n),mon=monday();let changed=false;
const make=(key,from,to,final)=>{const r=recs()[key];if(r&&(r.final||(!final&&r.day==today)))return;recs()[key]={made:Date.now(),day:today,final,from:k(from),to:k(to),list:calcAw(mem,from,to)};changed=true};
make('w'+k(new Date(mon-7*864e5)),new Date(mon-7*864e5),new Date(mon-864e5),true);
make('m'+k(D(y,mo-1,1)),D(y,mo-1,1),D(y,mo,0),true);
if(D(y,mo,d+1).getUTCMonth()!=mo)make('m'+k(D(y,mo,1)),D(y,mo,1),D(y,mo,d),false);
make('y'+(y-1),D(y-1,0,1),D(y-1,11,31),true);
if(mo==11&&d>=25)make('y'+y,D(y,0,1),D(y,11,d),false);
if(changed)save();return changed}
window.awRun=run;
const merge=mem=>mem.forEach(p=>{for(const key in p.aw||{}){const a=recs()[key],b=p.aw[key];if(!a||(b.final&&!a.final)||(b.final==a.final&&(b.final?b.made<a.made:b.made>a.made)))recs()[key]=b}
if(p.ty&&p.ty.t>(S.awTypesAt||0)){S.awTypes=p.ty.L;S.awTypesAt=p.ty.t}});
const pull0=teamPull;teamPull=async f=>{await pull0(f);if(!teamOn()||TERR)return;const others=Object.entries(TMEM||{}).filter(([u])=>u!=S.team.uid).map(e=>e[1]);merge(others);if(run([myProfile(),...others])){teamDirty();if(S.tab=='team'&&!S.modal)render()}};
window.awSet=(a,v)=>{if(a=='view')view=v;if(a=='hide')S.awHide=k(monday());if(a=='show')S.awHide='';
if(a=='add'){const n=$('#awn').value.trim();if(!n)return;S.awTypes=[...types(),[n,$('#awm').value,+$('#awv').value||0]];S.awTypesAt=Date.now()}
if(a=='del'){S.awTypes=types().filter((_,i)=>i!=v);S.awTypesAt=Date.now()}save();render()};
const section=()=>{if(!teamOn()&&!Object.keys(recs()).length)return'';if(S.awHide==k(monday()))return `<button class="btn g" onclick="awSet('show')">🏆 表彰を表示</button>`;
const L=Object.entries(recs()).filter(e=>e[0][0]==view).sort((a,b)=>new Date(b[1].from.replace(/-/g,'/'))-new Date(a[1].from.replace(/-/g,'/')));
return `<h3>🏆 表彰</h3><div class="row" style="gap:6px">${[['w','週間'],['m','月間'],['y','年間']].map(([v,l])=>`<button class="btn sp${view==v?'':' g'}" onclick="awSet('view','${v}')">${l}</button>`).join('')}</div>${L.map(([,r])=>`<div class="post"><b>${r.from}〜${r.to}${r.final?'':'（速報）'}</b>${r.list.map(([n,a])=>`<div class="sm">${esc(n)}：${a.map(esc).join('・')}</div>`).join('')}</div>`).join('')||'<p class="sm">まだ結果はありません</p>'}<button class="btn g" onclick="awSet('hide')">今週は表示しない</button>`};
const team2=team;team=()=>team2()+(RVTAB=='team'?section():'');
const set0=settingsHtml;settingsHtml=(...a)=>set0(...a)+`<details class="acc" ${ACC.aw?'open':''} ontoggle="ACC.aw=this.open"><summary>🏆 表彰の管理</summary><div class="accb">${types().map(([n,key,min],i)=>`<div class="row"><span class="sp sm">${esc(n)}（${M[key]}・${min?min+'以上':'1位'}）</span><button class="btn g" onclick="awSet('del',${i})">削除</button></div>`).join('')}<input id="awn" placeholder="賞の名前"><select id="awm">${Object.entries(M).map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select><input id="awv" type="number" min="0" placeholder="以上の値（空欄なら1位）"><button class="btn" onclick="awSet('add')">追加</button><button class="btn g" onclick="awSet('show')">非表示の表彰を再表示</button></div></details>`;
})();
