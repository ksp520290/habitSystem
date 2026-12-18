/* ===== 起動 ===== */
async function boot(){$('#m').innerHTML='<p class="sm" style="text-align:center;margin-top:40px">読み込み中…</p>';
try{await loadState()}catch(e){console.error(e);ensure()}
pomoLoadLS();pomoSaveLS();ready=true;checkDay();rvSyncTodos();render();rvCheck();flush();NTFUI.boot();NTFUI.afterSW(null);
/* 初期画面が出たら、重い機能（音読・読書記録・ZIP・同期・チュートリアル）の読み込みを始める。読み終わったら、チュートリアルと同期を起動 */
if(window.startStage2)startStage2();
onStage2(()=>{tutAuto();syncBoot();if((S.tab=='my')&&!S.modal&&!SC.n)render()});
setTimeout(()=>{Assets.preload();SWreg()},800);if(teamOn())setTimeout(teamPush,2500);setTimeout(tqFlush,3500);
setInterval(penTick,1000);setInterval(()=>{if(teamOn()&&S.tab=='team'&&!document.hidden)teamPull()},15000);
setInterval(()=>{if(checkDay()&&!S.modal&&!SC.n)render();remind();rvCheck();nudgeRender();tqFlush()},30000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else{rvCheck();tqFlush();NTFUI.tick();if(checkDay()&&!S.modal&&!SC.n)render()}});
addEventListener('beforeunload',()=>{flush()});
addEventListener('pagehide',()=>{flush()})}
boot();
