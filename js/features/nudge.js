/* =====================================================================
   「自分への一言」＆未達成タスクのスマートリマインド
   ・checkDay() の日替わり処理で、各ルーティーン／ToDo の「連続未達成日数 miss」を更新（nudgeRoll）。
   ・未達成が続いているもののうち、いちばん日数が長い1つだけを抽出（HabitNotify.urgent）。
   ・画面内バナー（#nb）と、まとめ通知の「ルーティーン枠」（notify-core.js の pickTargets）の両方に使う。
   ===================================================================== */
function nudgeRoll(ld,n,k){const gaps=[],d=new Date(ld);
for(;;){d.setDate(d.getDate()+1);if(kd(d)==k||d>n)break;gaps.push(new Date(d))}
S.R.forEach(r=>{let m=r.miss||0;if(isDue(r,ld))m=r.done?0:m+1;gaps.forEach(g=>{if(isDue(r,g))m++});r.miss=m});
S.T.forEach(t=>{if(t.rv||tagsOf(t).includes('復習'))return;let m=t.miss||0;m=(t.done||t.c>0)?0:m+1;m+=gaps.length;t.miss=m})}
const NUDGE_CD=3600000;   // タスクを1つ完了したあと、通知バーを出さない時間（1時間）
/* ×で閉じた項目（その日だけ）を除いて、バーに出す対象を決める → 閉じると「次のタスク」が出る */
function nudgeExcl(){const s=S.nudge&&S.nudge.skip;return s&&s.d==kd(today)&&Array.isArray(s.ids)?s.ids:[]}
function nudgeTarget(){return HabitNotify.urgent(S,new Date(),nudgeExcl())}
/* バーの対象タスクを完了したか判定（完了処理の前に呼ぶ）→ 完了後に nudgeCool() */
function nudgeIs(kind,id){if(!S.nudge||S.nudge.on===false||HabitNotify.barCooling(S,new Date()))return false;const u=nudgeTarget();return !!u&&u.kind==kind&&u.id==id}
function nudgeCool(){S.nudge.cd=Date.now()+NUDGE_CD}
function nudgeBarHtml(){if(!S.nudge||S.nudge.on===false||TUTSB||HabitNotify.barCooling(S,new Date()))return '';
const u=nudgeTarget();if(!u)return '';const mo=(S.motto||'').trim();
return `<div class="nbar"><span style="font-size:22px">💬</span><div class="sp">${mo?`<b>${esc(mo)}</b>`:'<b>いちばん気になるタスク</b>'}<div class="sm">「${esc(u.n)}」が${u.miss}日続けてできていません。今日、最初の一歩だけでも！</div></div><button class="btn" onclick="nudgeDone()">✅ 達成</button><button class="btn g" onclick="nudgeHide()">✕</button></div>`}
function nudgeRender(){const el=$('#nb');if(el)el.innerHTML=nudgeBarHtml()}
function nudgeDone(){checkDay();const u=nudgeTarget();if(!u)return render();
if(u.kind=='R'){const r=S.R.find(x=>x.id==u.id);if(r&&isDue(r,today)&&!r.done)tog(u.id);else render()}else togT(u.id)}   // 完了すると tog/togT の中で1時間のクールダウンが始まる
function nudgeHide(){const u=nudgeTarget();if(u){const s=S.nudge.skip;const ids=s&&s.d==kd(today)?s.ids.slice():[];ids.push((u.kind=='R'?'R:':'T:')+u.id);S.nudge.skip={d:kd(today),ids}}save();render()}   // ×：この項目は今日は閉じて、次のタスクを表示
/* ---------- 「自分への一言」＋「未達成リマインド」（設定・連携のアコーディオン本文） ---------- */
function mottoHtml(){const p=NTFUI.perm(),pm={granted:'許可済み',denied:'ブロック中（ブラウザ設定で変更）',default:'未設定',unsupported:'このブラウザは未対応'}[p];
const u=HabitNotify.urgent(S,new Date());
return `<div data-tu="motto"><b>💬 自分への一言</b>
<div class="sm" style="margin:2px 0 4px">座右の銘や、自分へのメッセージを登録します。リマインドのとき、未達成が最も長く続いているタスクと一緒に表示されます。</div>
<textarea id="mtx" rows="2" maxlength="80" placeholder="例：小さく始めれば、必ず続く">${esc(S.motto)}</textarea>
<button class="btn" style="width:100%;margin-top:6px" onclick="mottoSave()">保存</button>
<div class="row" style="margin-top:10px"><span class="sp"><b>未達成リマインド</b><div class="sm">最も緊急度の高い1つだけを、画面上のバーと通知でお知らせします</div></div><input type="checkbox" ${S.nudge.on?'checked':''} onchange="S.nudge.on=this.checked;save();render()"></div>
<div class="sm" style="margin-top:6px">${u?`いまの対象：「${esc(u.n)}」（${u.miss}日続けて未達成）`:'いま、未達成が続いているタスクはありません 🎉'}</div>
<div class="row" style="margin-top:8px"><span class="sp sm">通知の許可：${pm}　／　まとめ通知：${S.notif.on?'ON':'OFF'}</span></div>
<div class="row" style="margin-top:6px"><button class="btn sp" onclick="askNotif()">🔔 通知を許可する</button><button class="btn g sp" onclick="ntfToggle(!S.notif.on)">まとめ通知を${S.notif.on?'OFF':'ON'}にする</button></div>
<p class="sm" style="margin:6px 0 0">通知は、まとめ通知の「ルーティーン枠」と入れ替わって届きます（時刻は「通知設定」で変更）。アプリを閉じている間は、対応ブラウザの定期同期、または Web Push サーバー設定時に届きます。</p></div>`}
function mottoSave(){S.motto=($('#mtx').value||'').trim().slice(0,80);save();toast('保存しました');render()}
