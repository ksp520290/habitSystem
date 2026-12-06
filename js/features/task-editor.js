const edit=(k,id)=>k=='R'?rModal(id):tModal(id);
/* ---------- 計測の入力欄（ルーティーン・ToDo共通） ----------
   「計測」の選択に応じて、必要な時間設定だけを表示する：
   なし（チェック式）・ストップウォッチ … 時間設定なし ／ タイマー（カウントダウン） … 時間（分）のみ ／ タイマー（ポモドーロ） … 🍅 集中（分）・☕ 休憩（分）のみ */
function measHtml(p,x){const kind=x?(x.pomo?'pomo':(x.m||'check')):'check';
const op=(v,t)=>`<option value="${v}" ${kind==v?'selected':''}>${t}</option>`;
return `<label>計測</label><select id="${p}m" onchange="measShow('${p}')">${op('check','なし（チェック式）')}${op('timer','タイマー（カウントダウン）')}${op('pomo','タイマー（ポモドーロ）')}${op('sw','ストップウォッチ')}</select>
<div id="${p}cd" style="display:${kind=='timer'?'block':'none'}"><label>時間（分）</label><input id="${p}mn" type="number" min="1" max="600" value="${(x&&x.min)||10}"></div>
<div id="${p}pm" style="display:${kind=='pomo'?'block':'none'}"><div class="row" style="margin-top:8px"><div class="sp"><label>🍅 集中（分）</label><input id="${p}pw" type="number" min="1" max="180" value="${(x&&x.pw)||S.pomo.work}"></div><div class="sp"><label>☕ 休憩（分）</label><input id="${p}pr" type="number" min="1" max="60" value="${(x&&x.pr)||S.pomo.rest}"></div></div><div class="sm" style="margin-top:4px">ここで決めた時間は保存され、計測のたびに聞かれずに▶ですぐ始まります。</div></div>`}
function measShow(p){const k=$('#'+p+'m').value,a=$('#'+p+'cd'),b=$('#'+p+'pm');if(a)a.style.display=k=='timer'?'block':'none';if(b)b.style.display=k=='pomo'?'block':'none'}
function measRead(p,old){const k=$('#'+p+'m').value,o={m:k=='pomo'?'timer':k,pomo:k=='pomo'?1:0,min:(old&&old.min)||10};
if(k=='timer'){const v=+$('#'+p+'mn').value;if(!(v>=1&&v<=600))return '時間は1〜600分で入力してください';o.min=Math.round(v)}
if(k=='pomo'){const w=+$('#'+p+'pw').value,rs=+$('#'+p+'pr').value;if(!(w>=1&&w<=180)||!(rs>=1&&rs<=60))return '集中は1〜180分、休憩は1〜60分で入力してください';o.pw=Math.round(w);o.pr=Math.round(rs);o.min=(old&&old.min)||25}
return o}
/* ---------- ToDo：期限の表示と計測ボタン ---------- */
function dueHtml(t){const d=gParse(t.due),n=gDiff(d,today),lb=(d.getMonth()+1)+'/'+d.getDate();
const tx=n>0?`📅 期限 ${lb}（あと${n}日）`:n==0?`📅 期限 ${lb}（今日）`:`⚠ 期限切れ ${lb}（${-n}日超過）`;
return `<div class="tdue ${n<0?'over':n==0?'today':''}">${tx}</div>`}
const mLabel=x=>x.m=='sw'?'計測':x.pomo?(x.pw||S.pomo.work)+':'+(x.pr||S.pomo.rest):x.min+'分';
const tMeasBtn=t=>t.m&&t.m!='check'?`<div><button class="btn g" style="margin-top:6px;padding:3px 10px;font-size:11px" onclick="event.stopPropagation();startT(${t.id},0,'T')">▶ ${mLabel(t)}</button></div>`:'';
/* ---------- ルーティーン ---------- */
function rTitle(){const t=$('#a_t'),p=$('#a_pv');if(t)t.textContent=($('#a1').value||'').trim()||'（名前を入力）';
if(p)p.textContent='⏰ '+(($('#a2').value||'').trim()||'いつでも')+'　🔁 '+(($('#a3').value||'').trim()||'なし')}
function rModal(id){const r=id!=null?S.R.find(x=>x.id==id):null;if(id!=null&&!r)return;
S.modal=`<div class="modal"><div><h3>${r?'ルーティーン編集':'ルーティーン追加'}</h3><label>繰り返す曜日（未選択＝毎日）</label><div class="row" id="a8" style="flex-wrap:wrap;gap:6px">${WDO.map(w=>`<button type="button" class="chip ${r&&r.days&&r.days.includes(w)?'on':''}" data-w="${w}" onclick="this.classList.toggle('on')">${WD[w]}</button>`).join('')}</div><label>名前</label><input id="a1" value="${esc(r&&r.n)}" oninput="rTitle()">
<details class="acc racc" id="a_acc"><summary><b id="a_t">${esc((r&&r.n)||'（名前を入力）')}</b><span class="sm" id="a_pv">⏰ ${esc((r&&r.w)||'いつでも')}　🔁 ${esc((r&&r.alt)||'なし')}</span></summary><div class="accb"><div class="row racc-row"><div class="sp"><label>タイミング</label><input id="a2" placeholder="朝起きたら" value="${esc(r&&r.w)}" oninput="rTitle()"></div><div class="sp"><label>代替行動（ミニ目標）</label><input id="a3" placeholder="5分散歩" value="${esc(r&&r.alt)}" oninput="rTitle()"></div></div><div class="sm" style="margin-top:4px">タイミングを「07:30」の形式にすると、通知時刻にも使われます。</div></div></details>
<div class="row" style="margin:8px 0 3px"><label style="margin:0">タグ（複数選択OK）</label><button type="button" class="btn g" style="padding:0 9px;font-size:14px;line-height:24px" title="タグの説明" onclick="tgHelp()">❓</button></div><p id="tghelp" class="sm" style="display:none;margin:0 0 6px;background:var(--card);border:1px solid var(--bd);border-radius:8px;padding:8px">「反復」タグを付けると1日に何度でも達成できます（付けないと1日1回）。「継続」タグは、完了するとグループに自動投稿されます。</p>${tagPicker(r?tagsOf(r):[],[MULTI_TAG])}${measHtml('a',r)}
<div class="row" style="margin-top:12px"><button class="btn g sp" onclick="S.modal='';render()">キャンセル</button><button class="btn sp" onclick="saveR(${id==null?'null':id})">${r?'保存':'追加'}</button></div></div></div>`;render()}
function saveR(id){checkDay();const n=$('#a1').value.trim();if(!n)return uiAlert('名前を入力してください');
const old=id!=null?S.R.find(x=>x.id==id):null,mr=measRead('a',old);if(typeof mr=='string')return uiAlert(mr);
let days=[...document.querySelectorAll('#a8 .chip.on')].map(b=>+b.dataset.w);if(days.length>=7)days=[];
const o=Object.assign({n,w:$('#a2').value.trim()||'いつでも',alt:$('#a3').value.trim(),tags:readTags(),days},mr);o.tag=o.tags[0];
if(id!=null){const r=old;if(!r)return;Object.assign(r,o);if(TM&&TM.k!='T'&&TM.id==id)TM.name=o.n}else S.R.push(Object.assign({id:Date.now(),st:0,done:0,c:0},o));
S.modal='';syncToday();save();render()}
/* ---------- ToDo（期限・計測つき） ---------- */
function tModal(id){const t=id!=null?S.T.find(x=>x.id==id):null;if(id!=null&&!t)return;ICV.icpv=isImgIc(t&&t.ic)?t.ic:'';
S.modal=`<div class="modal"><div><h3>${t?'ToDo編集':'ToDoを追加'}</h3><p class="sm" style="margin:0">1日に何度でも達成できます。翌日にリセットされます。</p><label>ToDo名</label><input id="t1" value="${esc(t&&t.n)}"><label>アイコン（絵文字、または画像ファイル）</label>${icPickerHtml('t2',t?t.ic:'⭐','icpv',4)}<label>タグ（複数選択OK）</label>${tagPicker(t?tagsOf(t):[])}<label>きっかけ（既存の日常習慣）※通知の文面「【きっかけ】ToDo名」に使われます</label><select id="t3"><option value="">（なし）</option>${[...new Set([...(S.anchors||[]),...(t&&t.anchor?[t.anchor]:[])])].map(a=>`<option value="${esc(a)}" ${t&&t.anchor===a?'selected':''}>${esc(a)}</option>`).join('')}</select>
<label>期限（カレンダーから選べます）</label><div class="row"><input type="date" id="t4" class="sp" value="${t&&t.due?iso(t.due):''}"><button type="button" class="btn g" onclick="$('#t4').value=''">期限なし</button></div>
${measHtml('tk',t)}
<div class="row" style="margin-top:12px"><button class="btn g sp" onclick="S.modal='';render()">キャンセル</button><button class="btn sp" onclick="saveT(${id==null?'null':id})">${t?'保存':'追加'}</button></div></div></div>`;render()}
function saveT(id){const n=$('#t1').value.trim();if(!n)return uiAlert('名前を入力してください');const ic=ICV.icpv||$('#t2').value.trim().slice(0,4)||'⭐';
const old=id!=null?S.T.find(x=>x.id==id):null,mr=measRead('tk',old);if(typeof mr=='string')return uiAlert(mr);
const tv=$('#t4').value,due=tv?unIso(tv):'',tg=readTags(),an=$('#t3')?$('#t3').value:'';
if(id!=null){const t=old;if(t){Object.assign(t,mr,{n,ic,tags:tg,tag:tg[0],anchor:an,due});if(TM&&TM.k=='T'&&TM.id==id)TM.name=n}}
else S.T.push(Object.assign({id:Date.now(),n,ic,st:0,done:0,c:0,tags:tg,tag:tg[0],anchor:an,due},mr));
S.modal='';save();render()}
