/* =====================================================================
   目標（人生・年間・月間・週間）
   ・データ：S.goals = [{id,kind,per,text,target,at,upd}]
       kind … 'life'|'year'|'month'|'week'
       per  … 'life' ／ '2027'（年）／ '2027-1'（月）／ '2026-12-6'（週の開始日＝日曜）
       target … 達成期限日（'YYYY-M-D'・任意）
   ・現在の目標＝per が今の期間と一致するもの（人生は最新の1件）。それ以外は「過去の目標」。
   ・無料で書き換えられる日：チュートリアル時／日曜（週間）／その月の最後の土曜（来月の月間）／12/25〜12/31（来年の年間）
     ／まだ1件も無い種類の初回入力。それ以外のマイページからの編集は、保存のたびにコインを消費。
   ===================================================================== */
const GK=[['life','人生','🌟'],['year','年間','🗓️'],['month','月間','📅'],['week','週間','🎯']];
const GCOST={life:100,year:50,month:20,week:10};
const GUI={ed:null,tab:'week'};
const gD=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const gAdd=(d,n)=>{const x=gD(d);x.setDate(x.getDate()+n);return x};
const gParse=k=>{const[a,b,c]=String(k).split('-').map(Number);return new Date(a,(b||1)-1,c||1)};
const gDiff=(a,b)=>Math.round((gD(a)-gD(b))/864e5);
const gWs=d=>gAdd(d,-d.getDay());
const isLastSat=d=>d.getDay()==6&&gAdd(d,7).getMonth()!=d.getMonth();   // その月の最後の土曜日
const inYearEnd=d=>d.getMonth()==11&&d.getDate()>=25;                    // 年末の最終週（12/25〜12/31）
const gMeta=k=>GK.find(x=>x[0]==k)||['','',''];
const gList=()=>Array.isArray(S.goals)?S.goals:(S.goals=[]);
function gPerOf(kind,d){d=d||today;return kind=='life'?'life':kind=='year'?''+d.getFullYear():kind=='month'?d.getFullYear()+'-'+(d.getMonth()+1):kd(gWs(d))}
function gPerNext(kind,d){d=d||today;if(kind=='year')return ''+(d.getFullYear()+1);if(kind=='month'){const x=new Date(d.getFullYear(),d.getMonth()+1,1);return x.getFullYear()+'-'+(x.getMonth()+1)}return gPerOf(kind,gAdd(d,7))}
function gStart(kind,per){if(kind=='week')return gParse(per);if(kind=='month'){const[a,b]=per.split('-').map(Number);return new Date(a,b-1,1)}if(kind=='year')return new Date(+per,0,1);return null}
function gEnd(kind,per){const s=gStart(kind,per);if(!s)return null;if(kind=='week')return gAdd(s,6);if(kind=='month')return new Date(s.getFullYear(),s.getMonth()+1,0);return new Date(s.getFullYear(),11,31)}
function gPerLabel(kind,per){if(kind=='life')return '人生';const s=gStart(kind,per);if(!s)return '';
if(kind=='year')return s.getFullYear()+'年';if(kind=='month')return s.getFullYear()+'年'+(s.getMonth()+1)+'月';const e=gAdd(s,6);return (s.getMonth()+1)+'/'+s.getDate()+'〜'+(e.getMonth()+1)+'/'+e.getDate()+'の週'}
const gGet=(kind,per)=>gList().find(g=>g.kind==kind&&g.per==per)||null;
const gLife=()=>gList().filter(g=>g.kind=='life').sort((a,b)=>b.at-a.at)[0]||null;
const gCur=kind=>kind=='life'?gLife():gGet(kind,gPerOf(kind,today));
const gNext=kind=>(kind=='year'||kind=='month')?gGet(kind,gPerNext(kind,today)):null;
function gPast(kind){const c=gCur(kind),n=gNext(kind);
return gList().filter(g=>g.kind==kind&&g!==c&&g!==n).sort((a,b)=>{const sa=gStart(kind,a.per),sb=gStart(kind,b.per);return (sb?+sb:b.at)-(sa?+sa:a.at)||b.at-a.at})}
/* 無料で作成・編集できるか */
function gFree(kind,per){
if(!gList().some(g=>g.kind==kind))return true;   // その種類の初回入力（チュートリアルを見ていない既存ユーザーも含む）
if(kind=='week')return today.getDay()==0&&per==gPerOf('week',today);
if(kind=='month')return isLastSat(today)&&per==gPerNext('month',today);
if(kind=='year')return inYearEnd(today)&&per==gPerNext('year',today);
return false}
function gUpsert(kind,per,text,target){text=String(text||'').trim().slice(0,200);if(!text)return null;
target=/^\d{4}-\d{1,2}-\d{1,2}$/.test(target||'')?target:'';const now=Date.now();
if(kind=='life'){const c=gLife();if(c&&c.text==text&&(c.target||'')==target)return c;
const g={id:'g'+now.toString(36)+Math.random().toString(36).slice(2,5),kind,per:'life',text,target,at:now,upd:now};gList().push(g);return g}
let g=gGet(kind,per);if(g){g.text=text;g.target=target;g.upd=now}
else{g={id:'g'+now.toString(36)+Math.random().toString(36).slice(2,5),kind,per,text,target,at:now,upd:now};gList().push(g)}return g}
/* 残り日数：期限日（ターゲット日）があればそれまで、なければ期間の終わり（今週末／今月末／年末）まで */
function gCountdown(g,past){if(!g||past)return '';let end=null,lb='';
if(g.target){end=gParse(g.target);lb='指定日'}
else if(g.kind!='life'){end=gEnd(g.kind,g.per);const cur=g.per==gPerOf(g.kind,today);lb=g.kind=='week'?'今週末':g.kind=='month'?(cur?'今月末':gStart('month',g.per).getMonth()+1+'月末'):(cur?'年末':gStart('year',g.per).getFullYear()+'年末')}
if(!end)return '';const n=gDiff(end,today);
if(g.kind!='life'&&!g.target&&gStart(g.kind,g.per)>gD(today))return `${gPerLabel(g.kind,g.per)}から始まります（あと${gDiff(gStart(g.kind,g.per),today)}日）`;
return n>0?`${lb}まであと${n}日`:n==0?`${lb}が期限日です（今日）`:`${lb}を${-n}日過ぎています`}
const gTargetTxt=g=>g&&g.target?'期限：'+g.target.replace(/-/g,'/'):'';
/* ---------- マイページ「目標」 ---------- */
function gCard(kind,per,g,tag){const[,nm,ic]=gMeta(kind),free=gFree(kind,per),cd=gCountdown(g,false);
return `<div class="gcard ${g?'':'empty'}"><div class="row" style="gap:6px;flex-wrap:wrap"><span class="gchip">${ic} ${nm}</span><span class="sm sp">${esc(gPerLabel(kind,per))}${tag=='予定'?'（予定）':''}</span><button class="btn g" onclick="gEdit('${kind}','${per}')">${g?'✏️ 編集':'＋ 設定'} <span class="sm">${free?'無料':'🪙'+GCOST[kind]}</span></button></div>
${g?`<div class="txt" style="margin:6px 0 2px"><b>${esc(g.text)}</b></div>${cd?`<div class="gcd">⏳ ${esc(cd)}</div>`:''}${g.target?`<div class="sm">${esc(gTargetTxt(g))}</div>`:''}`:'<div class="sm" style="margin-top:4px">未設定</div>'}</div>`}
function goalsHtml(){const cur=GK.map(x=>gCard(x[0],x[0]=='life'?'life':gPerOf(x[0]),gCur(x[0]),'現在')).join('');
const nx=['year','month'].map(k=>{const g=gNext(k);return g?gCard(k,g.per,g,'予定'):''}).join('');
const tab=GUI.tab,past=gPast(tab);
const pastH=`<details class="acc" ${ACC.gp?'open':''} ontoggle="ACC.gp=this.open"><summary>📜 過去の目標</summary><div class="accb"><div class="tabs t4">${GK.map(x=>`<button class="${tab==x[0]?'on':''}" onclick="GUI.tab='${x[0]}';ACC.gp=true;render()">${x[1]}</button>`).join('')}</div>
${past.length?past.map(g=>`<div class="gcard"><div class="row"><span class="gchip">${gMeta(g.kind)[2]} ${gMeta(g.kind)[1]}</span><span class="sm sp">${esc(g.kind=='life'?new Date(g.at).toLocaleDateString('ja-JP')+'に設定':gPerLabel(g.kind,g.per))}</span></div><div class="txt" style="margin:6px 0 2px">${esc(g.text)}</div>${g.target?`<div class="sm">${esc(gTargetTxt(g))}</div>`:''}</div>`).join(''):'<p class="sm">まだありません</p>'}</div></details>`;
return `<div class="card" data-tu="goals"><div class="row"><b class="sp">🎯 目標</b><span class="sm">所持🪙${S.coins}</span></div>
<div class="sm" style="margin:2px 0 8px">現在の目標です。日記の記入日（日曜／月の最後の土曜／12/25〜12/31）は無料、それ以外の編集は保存のたびにコインを使います（人生${GCOST.life}・年間${GCOST.year}・月間${GCOST.month}・週間${GCOST.week}）。</div>${cur}${nx?`<div class="sm" style="margin:8px 0 2px"><b>次の期間の予定</b></div>${nx}`:''}${pastH}</div>`}
function gEdit(kind,per){const g=kind=='life'?gLife():gGet(kind,per);GUI.ed={kind,per};const free=gFree(kind,per),[,nm,ic]=gMeta(kind);
S.modal=`<div class="modal"><div><div class="row"><b class="sp">${ic} ${nm}の目標（${esc(gPerLabel(kind,per))}）</b><button class="btn g" onclick="S.modal='';GUI.ed=null;render()">閉じる</button></div>
<label>目標</label><textarea id="ge1" rows="3" maxlength="200" placeholder="例：毎日30分、英語を続ける">${esc(g?g.text:'')}</textarea>
<label>達成期限日（任意・「あと〇日」が表示されます）</label><input type="date" id="ge2" value="${g&&g.target?iso(g.target):''}">
<p class="sm" style="margin:8px 0">${free?'🆓 いまは無料で保存できます。':`保存のたびに🪙${GCOST[kind]}を消費します（所持🪙${S.coins}）。`}</p>
<button class="btn" style="width:100%;padding:10px" onclick="gEditSave()">保存する</button></div></div>`;render()}
async function gEditSave(){const e=GUI.ed;if(!e)return;const text=($('#ge1').value||'').trim(),tv=$('#ge2').value,tg=tv?unIso(tv):'';
if(!text)return uiAlert('目標を入力してください');
const g=e.kind=='life'?gLife():gGet(e.kind,e.per);
if(g&&g.text==text&&(g.target||'')==tg){S.modal='';GUI.ed=null;render();return}
const cost=gFree(e.kind,e.per)?0:GCOST[e.kind];
if(cost){if(S.coins<cost)return uiAlert('コインが足りません（🪙'+cost+'必要・所持🪙'+S.coins+'）');if(!await uiConfirm('🪙'+cost+'を消費して保存します。よろしいですか？','保存する'))return;S.coins-=cost}
gUpsert(e.kind,e.per,text,tg);save();S.modal='';GUI.ed=null;render();toast(cost?'保存しました（🪙-'+cost+'）':'保存しました')}
/* ---------- 日記画面：目標の表示と入力 ---------- */
function gInputCard(kind,per,title,note){const g=gGet(kind,per),cd=gCountdown(g,false);
return `<div class="card gdiary"><b>${title}</b><div class="sm" style="margin:2px 0 4px">${note}</div>
<textarea id="gi_${kind}" rows="2" maxlength="200" placeholder="目標を入力">${esc(g?g.text:'')}</textarea>
<label class="sm">達成期限日（任意）</label><input type="date" id="gt_${kind}" value="${g&&g.target?iso(g.target):''}">
${cd?`<div class="gcd" style="margin-top:4px">⏳ ${esc(cd)}</div>`:''}<button class="btn" style="width:100%;margin-top:6px" onclick="gDiarySave('${kind}','${per}')">目標を保存</button></div>`}
function gShowCard(title,g){const cd=gCountdown(g,false);return `<div class="card gdiary"><div class="sm">${title}</div><div class="txt" style="margin:2px 0"><b>${esc(g.text)}</b></div>${cd?`<div class="gcd">⏳ ${esc(cd)}</div>`:''}</div>`}
function gDiaryHtml(){let h='';const sun=today.getDay()==0,wk=gCur('week');
if(sun)h+=gInputCard('week',gPerOf('week'),'🎯 今週の週間目標','日曜日は、この週の目標を決める日です（無料）。保存すると、この週の毎日の日記の一番上に表示されます。');
else if(wk)h+=gShowCard('🎯 今週の目標（'+esc(gPerLabel('week',wk.per))+'）',wk);
if(sun){const prev=gAdd(today,-1),per=isLastSat(prev)?gPerNext('month',prev):gPerOf('month'),mg=gGet('month',per);
if(mg)h+=gShowCard('📅 '+(per==gPerOf('month')?'今月':'来月')+'の月間目標（'+esc(gPerLabel('month',per))+'）',mg)}
if(isLastSat(today))h+=gInputCard('month',gPerNext('month'),'📅 来月の月間目標（'+esc(gPerLabel('month',gPerNext('month')))+'）','今月最後の土曜日です。翌月の月間目標を決めましょう（無料）。翌日の日曜日に、週間目標と一緒に確認できます。');
if(inYearEnd(today))h+=gInputCard('year',gPerNext('year'),'🗓️ 来年の年間目標（'+gPerNext('year')+'年）','年末の最終週（12/25〜12/31）は、毎日この欄から翌年の年間目標を編集できます（無料）。');
return h}
function gDiarySave(kind,per){const el=$('#gi_'+kind);if(!el)return;const text=(el.value||'').trim(),tv=($('#gt_'+kind)||{}).value;
if(!text)return uiAlert('目標を入力してください');
DD_TMP={k:S.dd||ykey(),c:($('#d1')||{}).value||'',f:($('#d2')||{}).value||'',e:($('#d3')||{}).value||''};   // 書きかけの日記を消さない
gUpsert(kind,per,text,tv?unIso(tv):'');save();render();toast('目標を保存しました')}

/* ---------- ホーム：「今日の木／達成数／達成率」カードに表示する目標 ----------
   タブは 週間・月間・年間・人生 の4つ。開いたときに選ばれるタブ（既定）は日付で決まる：
     12/25〜12/31（その年の最後の一週間） … 人生
     その月の最後の土曜日 … 年間／日曜日 … 月間／月〜土曜日 … 週間
   （優先順位は上から。タブは自由に切り替えられ、日付が変わると既定に戻る） */
const GH={tab:null,day:''};
const GHK=['week','month','year','life'];
function gHomeDef(){const d=today;if(inYearEnd(d))return 'life';if(isLastSat(d))return 'year';if(d.getDay()==0)return 'month';return 'week'}
function gHomeGoal(kind){
if(kind=='life')return gLife();
if(kind=='month'&&today.getDay()==0){const prev=gAdd(today,-1);if(isLastSat(prev)){const g=gGet('month',gPerNext('month',prev));if(g)return g}}   // 日曜は、前日（最終土曜）に決めた来月分を優先
return gCur(kind)}
function gHomeHtml(){const k0=kd(today);if(GH.day!=k0){GH.day=k0;GH.tab=null}
const def=gHomeDef(),tab=GHK.includes(GH.tab)?GH.tab:def,g=gHomeGoal(tab),[,nm,ic]=gMeta(tab),cd=g?gCountdown(g,false):'',nx=(tab=='year'&&inYearEnd(today))?gNext('year'):null;
const tabs=GHK.map(k=>`<button class="${tab==k?'on':''}" onclick="GH.tab='${k}';render()">${gMeta(k)[2]} ${gMeta(k)[1]}${k==def?'<i class="gdef">●</i>':''}</button>`).join('');
const lb=g?(g.kind=='life'?'人生の目標':gPerLabel(g.kind,g.per)+'の'+nm+'目標'):nm+'目標';
return `<div class="ghome" data-tu="ghome"><div class="seg ghtabs">${tabs}</div>
<div class="row" style="margin-top:8px;align-items:flex-start;gap:8px"><div class="sp"><div class="sm">${ic} ${esc(lb)}</div>${g?`<div class="ghtx">${esc(g.text)}</div>${cd?`<div class="gcd">⏳ ${esc(cd)}</div>`:''}${g.target?`<div class="sm">${esc(gTargetTxt(g))}</div>`:''}`:`<div class="sm" style="margin-top:4px">まだ設定されていません</div>`}${nx?`<div class="sm" style="margin-top:6px">🗓️ ${gPerNext('year')}年の予定：${esc(nx.text)}</div>`:''}</div><button class="btn g" onclick="goGoals('${tab}')">${g?'✏️ 編集':'＋ 設定'}</button></div></div>`}
function goGoals(k){GUI.tab=k;S.tab='my';S.mp='go';S.ed=0;render()}
