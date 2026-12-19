// The team server's board page: ranked this week, ranked all time, self-reported, and (signed in) upload tokens.
// Plain HTML; it reads the same /api/v1 endpoints as everything else. No outside requests.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function boardPage(title, authMode) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<style>
body{font:15px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;margin:0;background:#f6f4ef;color:#1d1c1a}
main{max-width:860px;margin:0 auto;padding:20px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:22px 0 8px}
.mute{color:#6b675f}.tabs button{border:1px solid #c9c3b6;background:#fff;border-radius:6px;padding:6px 10px;margin:0 6px 6px 0;cursor:pointer}
.tabs button.on{background:#1d1c1a;color:#fff;border-color:#1d1c1a}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:8px;overflow:hidden}
th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #ece8df}th{font-size:13px;color:#6b675f;font-weight:600}
tr.me td{background:#fff7e0}.num{text-align:right;font-variant-numeric:tabular-nums}
code{background:#fff;border:1px solid #ddd6c8;border-radius:4px;padding:2px 5px;word-break:break-all}
.card{background:#fff;border-radius:8px;padding:12px 14px;margin-top:8px}
button.act{border:0;background:#1d1c1a;color:#fff;border-radius:6px;padding:7px 12px;cursor:pointer}
</style></head><body><main>
<h1>${esc(title)}</h1>
<p class="mute">Ranked rounds: the server decided what each question earned and scored the round. Self-reported: played on someone's own machine, re-scored here for reference. Scores are the mean of each person's rounds (1 to 4).</p>
<div class="tabs" id="tabs"></div>
<table><thead><tr><th>#</th><th>Player</th><th class="num">Rounds</th><th class="num">Average</th><th class="num">Best</th></tr></thead><tbody id="rows"><tr><td colspan="5" class="mute">Loading...</td></tr></tbody></table>
<div id="tok"></div>
</main>
<script>
const TABS=[['ranked','week','Ranked this week'],['ranked','all','Ranked all time'],['self_reported','all','Self-reported']];
let cur=0;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function tabs(){document.getElementById('tabs').innerHTML=TABS.map((t,i)=>'<button class="'+(i===cur?'on':'')+'" data-i="'+i+'">'+t[2]+'</button>').join('');
  document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{cur=+b.dataset.i;tabs();load();});}
async function load(){const [b,w]=TABS[cur];const el=document.getElementById('rows');
  try{const r=await fetch('/api/v1/leaderboard?board='+b+'&window='+w,{credentials:'same-origin'});const j=await r.json();
    if(!r.ok){el.innerHTML='<tr><td colspan="5" class="mute">'+esc(j.message||'Sign in to see the board.')+'</td></tr>';return;}
    el.innerHTML=j.rows.length?j.rows.map((x,i)=>'<tr class="'+(x.me?'me':'')+'"><td>'+(i+1)+'</td><td>'+esc(x.name)+'</td><td class="num">'+x.rounds+'</td><td class="num">'+x.avg.toFixed(2)+'</td><td class="num">'+x.best.toFixed(2)+'</td></tr>').join(''):'<tr><td colspan="5" class="mute">No rounds yet.</td></tr>';
  }catch(e){el.innerHTML='<tr><td colspan="5" class="mute">The server did not answer.</td></tr>';}}
async function tokens(){const box=document.getElementById('tok');
  const r=await fetch('/api/v1/tokens',{credentials:'same-origin'}).catch(()=>null);if(!r||!r.ok)return;const j=await r.json();
  box.innerHTML='<h2>Play on your own machine</h2><div class="card"><p>Make an upload token, save it to a file, then start local play with it:</p>'+
  '<p><code>npm run play -- --backend claude-code --server '+esc(location.origin)+' --token-file ~/.fde-token</code></p>'+
  '<p><button class="act" id="mk">Make an upload token</button> <span id="newtok"></span></p>'+
  (j.tokens.length?'<p class="mute">Your tokens: '+j.tokens.map(t=>esc(t.label)+(t.revoked?' (revoked)':' <a href="#" data-rv="'+esc(t.id)+'">revoke</a>')).join(' · ')+'</p>':'')+'</div>';
  document.getElementById('mk').onclick=async()=>{const r=await fetch('/api/v1/tokens',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify({label:'laptop'})});
    const t=await r.json();document.getElementById('newtok').innerHTML=r.ok?'Shown once: <code>'+esc(t.token)+'</code>':esc(t.message||'Could not make a token');};
  document.querySelectorAll('[data-rv]').forEach(a=>a.onclick=async e=>{e.preventDefault();await fetch('/api/v1/tokens/'+a.dataset.rv,{method:'DELETE',credentials:'same-origin',headers:{'content-type':'application/json'}});tokens();});}
tabs();load();${authMode === 'token' ? '' : 'tokens();'}
</script></body></html>`;
}
