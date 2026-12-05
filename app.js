const GH={o:'snoopx25',r:'stream-analyst',b:'main',f:'dados.json'};
const API=`https://api.github.com/repos/${GH.o}/${GH.r}/contents/${GH.f}`,TK='glacixel-gh-token';
const tok=()=>{try{return localStorage.getItem(TK)||''}catch(e){return ''}};
let syncMsg='',chain=Promise.resolve();

const PF={tw:{n:'Twitch',f:[['views','Visualizações','Views'],['avg','Média de espectadores','Average viewers'],['peak','Pico','Peak viewers'],['uniq','Espectadores únicos','Unique viewers'],['chat','Pessoas no chat','Chatters'],['fol','Novos seguidores','New followers'],['subs','Novas inscrições (subs)','New subs']]},
tk:{n:'TikTok',f:[['views','Visualizações','Views'],['com','Comentários','Comments'],['likes','Curtidas','Likes'],['gift','Presenteadores','Gifters']]},
kk:{n:'Kick',f:[['views','Visualizações','Views'],['avg','Média de espectadores','Average viewers'],['peak','Pico','Peak viewers'],['uniq','Espectadores únicos','Unique viewers'],['chat','Pessoas no chat','Chatters'],['fol','Novos seguidores','New followers']]},
yt:{n:'YouTube',f:[['avg','Média de espectadores','Average viewers'],['peak','Pico','Peak viewers'],['views','Visualizações','Views'],['chat','Pessoas no chat','Chatters'],['fol','Novos inscritos','New subscribers']]}};
const COL={tw:'#9146FF',tk:'#FE2C55',kk:'#1DB954',yt:'#E62117'};
const TX={pt:{nr:'sem números reportados ainda',lives:'Lives',time:'Tempo no ar',fol:'Seguidores na Twitch',earn:'Rendimentos vs. meta',lg:'pt-BR'},
en:{nr:'No numbers reported yet',lives:'Lives',time:'Time on air',fol:'Twitch followers',earn:'Earnings vs. goal',lg:'en-US'}};
let S=null,lang='pt',owner=(window.MODE=='owner'),editing=null,delId=null,showForm=false,showSet=false,theme=null;
const $=s=>document.querySelector(s),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=n=>Number(n).toLocaleString(TX[lang].lg);
const dur=m=>Math.floor(m/60)+'h'+String(m%60).padStart(2,'0');
const fdate=d=>{const[y,m,dd]=d.split('-');return lang=='pt'?`${dd}/${m}/${y}`:new Date(+y,m-1,+dd).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})};
const idx=l=>lang=='pt'?1:2;
function rate(){return S.settings.jpyPerUsd||150}
function usd(){return S.settings.tiktokEarningsJpy/rate()}
function lives(){return [...S.lives].sort((a,b)=>a.date<b.date?-1:1)}
function plat(l,p){const o=l[p];return o&&Object.keys(o).length?o:null}
function sum(p,k){return lives().reduce((a,l)=>a+(plat(l,p)?.[k]||0),0)}
function chart(title,labels,series){const W=600,H=190,pl=36,pb=26,n=labels.length;const mx=Math.max(1,...series.flatMap(s=>s.v.map(x=>x||0)));
let g='',gw=(W-pl)/n,bw=Math.min(40,gw*.8/series.length);
for(let t=0;t<=2;t++){const y=10+(H-pb-10)*(1-t/2);g+=`<line x1="${pl}" x2="${W}" y1="${y}" y2="${y}" stroke="#8884" /><text x="2" y="${y+4}">${nf(Math.round(mx*t/2))}</text>`}
labels.forEach((lb,i)=>{const cx=pl+gw*i+gw/2;g+=`<text x="${cx}" y="${H-8}" text-anchor="middle">${esc(lb)}</text>`;
series.forEach((s,j)=>{const v=s.v[i];if(v==null)return;const h=(H-pb-10)*v/mx,x=cx-bw*series.length/2+j*bw;g+=`<rect x="${x}" y="${H-pb-h}" width="${bw-2}" height="${Math.max(h,1)}" rx="3" fill="${s.c}"/><text x="${x+bw/2-1}" y="${H-pb-h-3}" text-anchor="middle">${nf(v)}</text>`})});
return `<div class="card"><h3>${esc(title)}</h3><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(title)}">${g}</svg><div class="leg">${series.map(s=>`<span><i style="background:${s.c}"></i>${esc(s.n)}</span>`).join('')}</div></div>`}
function charts(p){const L=lives().filter(l=>plat(l,p)),f=PF[p].f,c=COL[p],pt=lang=='pt',lb=L.map(l=>fdate(l.date).replace(/, \d{4}$/,'').replace(/\/\d{4}$/,''));
const has=k=>L.some(l=>plat(l,p)[k]!=null),g=(k,col)=>({n:f.find(x=>x[0]==k)[idx()],v:L.map(l=>plat(l,p)[k]??null),c:col});
const box=(t,ks)=>{const s=ks.filter(([k])=>has(k)).map(([k,col])=>g(k,col));return s.length?chart(t,lb,s):`<div class="card"><h3>${t}</h3><p class="nr">${TX[lang].nr}</p></div>`};
return `<div class="grid2">${box(pt?'Visualizações':'Views',[['views',c]])}${p=='tk'?box(pt?'Comentários e curtidas':'Comments & likes',[['com','#FF8FA7'],['likes',c]]):box(pt?'Média e pico de espectadores':'Average & peak viewers',[['avg','#B79CFF'],['peak',c]])}</div>`}
function numsHTML(l,p){const o=plat(l,p);if(!o)return `<div class="nr">${TX[lang].nr}</div>`;return `<div class="nums">${PF[p].f.filter(f=>o[f[0]]!=null).map(f=>`<span>${f[idx()]}: <b>${nf(o[f[0]])}</b></span>`).join('')}</div>`}
function stat(k,v,x=''){return `<div class="card"><div class="k">${k}</div><div class="v">${v}</div>${x}</div>`}
function totals(){const L=lives(),min=L.reduce((a,l)=>a+l.dur,0),goal=S.settings.twitchPayoutGoalUsd||50,pc=Math.min(100,usd()/goal*100);return{L,min,goal,pc}}
const gm=l=>lang=='en'?(l.gameEn||l.game):l.game;
function note(l){return lang=='en'?(l.noteEn||(l.note?l.note+' (PT original)':'')):l.note||''}
const mt=l=>lang=='en'&&l.noteAuto&&l.noteEn?' <span class="nr">(machine-translated from Portuguese)</span>':''
/* ---------- Analyst page ---------- */
function analyst(){const T=totals(),en=lang=='en';let h=`<header><div><h1>Glacixel — Creator Analytics</h1><p>Last updated: ${esc(new Date(S.updated||Date.now()).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}))}</p></div></header>
<h2>Executive summary</h2><div class="grid">${stat('Total lives',T.L.length)}${stat('Hours on air',(T.min/60).toFixed(1)+' h')}${stat('Twitch followers',nf(S.settings.twitchFollowers))}${stat('TikTok views',nf(sum('tk','views')))}${stat('TikTok likes',nf(sum('tk','likes')))}${stat('Earnings vs. goal','US$ '+usd().toFixed(2)+' / '+T.goal,`<div class="bar"><i style="width:${T.pc}%"></i></div><div class="nr">TikTok: ¥${nf(S.settings.tiktokEarningsJpy)} (≈ at ¥${rate()}/US$)</div>`)}</div>`;
for(const p of ['tw','tk','kk','yt']){h+=`<h2 style="color:${COL[p]}">${PF[p].n}</h2>${charts(p)}`}
h+=`<h2>Live-by-live comparison</h2><div class="card tbl"><table><tr><th>Date</th><th>Game</th><th>Duration</th><th>Twitch avg / peak</th><th>TikTok views</th><th>TikTok comments</th><th>TikTok likes</th><th>Gifters</th></tr>${T.L.map(l=>{const t=plat(l,'tw'),k=plat(l,'tk'),n='<span class="nr">No numbers reported yet</span>';return `<tr><td>${fdate(l.date)}</td><td>${esc(gm(l))}</td><td>${dur(l.dur)}</td><td>${t&&t.avg!=null?nf(t.avg)+' / '+nf(t.peak??0):n}</td>${k?['views','com','likes','gift'].map(x=>`<td>${k[x]!=null?nf(k[x]):'—'}</td>`).join(''):`<td colspan="4">${n}</td>`}</tr>`}).join('')}</table></div>`;
h+=`<h2>Live notes</h2><div class="grid2">${T.L.map(l=>`<div class="card"><b>${fdate(l.date)} — ${esc(gm(l))}</b><p>${esc(note(l))||'<span class="nr">—</span>'}${mt(l)}</p></div>`).join('')}</div>`;
h+=`<h2>Insights</h2><div class="card"><ul class="ins">${insights(T).map(i=>`<li>${i}</li>`).join('')}</ul></div>`;
h+=`<h2>Analyst comments</h2><div class="card">${cmForm()}</div>`;
return h}
function insights(T){const o=[],tk=T.L.filter(l=>plat(l,'tk')&&plat(l,'tk').likes!=null);
if(tk.length){const b=tk.reduce((a,l)=>plat(l,'tk').likes>plat(a,'tk').likes?l:a);const t=plat(b,'tk');o.push(`<b>Best TikTok engagement:</b> ${esc(gm(b))} (${fdate(b.date)}) — ${nf(t.likes)} likes and ${nf(t.com||0)} comments on ${nf(t.views||0)} views.`)}
const tv=T.L.filter(l=>plat(l,'tw')?.avg!=null);o.push(tv.length?`<b>Twitch data:</b> only ${tv.length} of ${T.L.length} lives have Twitch numbers; best average is ${nf(Math.max(...tv.map(l=>plat(l,'tw').avg)))} viewers with a peak of ${nf(Math.max(...tv.map(l=>plat(l,'tw').peak||0)))}. Logging Twitch stats on every live would make the trend readable.`:`<b>Twitch data:</b> no Twitch numbers reported yet — logging them on every live would unlock trend analysis.`);
o.push(`<b>Payout progress:</b> estimated US$ ${usd().toFixed(2)} of US$ ${T.goal} (${T.pc.toFixed(1)}%), ${T.L.length} lives and ${(T.min/60).toFixed(1)} h on air so far.`);return o}
/* ---------- Owner page ---------- */
const val=(l,p,k)=>l?.[p]?.[k]??'';
function formHTML(){const l=editing?S.lives.find(x=>x.id==editing):null,m=l?.dur||0;
return `<form class="card" id="lf" onsubmit="saveLive(event)"><h3>${l?'Editar live':'+ Registrar nova live'}</h3>
<div class="f"><div><label>Data</label><input type="date" name="date" required value="${l?.date||new Date().toISOString().slice(0,10)}"></div><div style="grid-column:span 2"><label>Jogo</label><input name="game" required value="${esc(l?.game)}"></div><div><label>Horas</label><input type="number" min="0" name="h" value="${l?Math.floor(m/60):''}"></div><div><label>Minutos</label><input type="number" min="0" max="59" name="m" value="${l?m%60:''}"></div></div>
${Object.keys(PF).map(p=>`<details ${p=='tw'||p=='tk'||PF[p].f.some(f=>val(l,p,f[0])!=='')?'open':''}><summary style="color:${COL[p]}">${PF[p].n}</summary><div class="f">${PF[p].f.map(f=>`<div><label>${f[1]}</label><input type="number" min="0" name="${p}.${f[0]}" value="${val(l,p,f[0])}"></div>`).join('')}</div></details>`).join('')}
<label>Observação (português)</label><textarea name="note" rows="3">${esc(l?.note)}</textarea><label>Observação em inglês (opcional: se deixar em branco, é traduzida automaticamente)</label><textarea name="noteEn" rows="3">${esc(l?.noteEn)}</textarea>
<p class="nr">Deixe em branco o que você não tem: nada é inventado.</p><button class="btn">Salvar live</button> <button type="button" class="btn g" onclick="showForm=false;editing=null;render()">Cancelar</button></form>`}
function owner_(){const T=totals();let h=`<header><div><h1>Glacixel — Meu Painel</h1><p>Só você vê esta tela. Tudo é salvo automaticamente.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="showForm=true;editing=null;render();scrollTo(0,0)">+ Registrar nova live</button><button class="btn" style="background:#fff;color:#2A1650" onclick="dl()">⬇ Baixar dados.json</button><button class="btn g" style="color:#fff" onclick="location.href='analista.html'">Ver página da analista (EN)</button></div></header>
<div class="help"><b>Como funciona:</b> registre a live aqui: o painel salva e publica sozinho, e a página da analista (<code>analista.html</code>, sempre o mesmo link) se atualiza sozinha. <div id="pend"></div></div>`;
h+=cmHTML();if(showForm)h+=formHTML();
h+=`<div class="grid">${stat('Lives',T.L.length)}${stat('Tempo no ar',dur(T.min))}${stat('Seguidores na Twitch',nf(S.settings.twitchFollowers))}${stat('Rendimentos vs. meta','US$ '+usd().toFixed(2)+' / '+T.goal,`<div class="bar"><i style="width:${T.pc}%"></i></div><div class="nr">TikTok: ¥${nf(S.settings.tiktokEarningsJpy)}</div>`)}</div>
<p><button class="btn g s" onclick="showSet=!showSet;render()">⚙ Configurações gerais</button></p>`;
if(showSet)h+=`<form class="card" onsubmit="saveSet(event)"><div class="f"><div><label>Seguidores atuais da Twitch</label><input type="number" min="0" name="twitchFollowers" value="${S.settings.twitchFollowers}"></div><div><label>Ganhos do TikTok (¥)</label><input type="number" min="0" name="tiktokEarningsJpy" value="${S.settings.tiktokEarningsJpy}"></div><div><label>Meta de pagamento Twitch (US$)</label><input type="number" min="1" name="twitchPayoutGoalUsd" value="${S.settings.twitchPayoutGoalUsd}"></div><div><label>Câmbio: ¥ por US$ (aproximado, ajuste)</label><input type="number" min="1" name="jpyPerUsd" value="${rate()}"></div></div><p><button class="btn">Salvar configurações</button></p></form>`;
if(showSet)h+=`<form class="card" onsubmit="saveTok(event)"><h3>Publicação automática (GitHub)</h3><p class="nr">Cole aqui o token do GitHub (só com permissão "Contents: Read and write" neste repositório). Fica guardado apenas neste navegador. ${tok()?'<b>✔ Token salvo.</b>':''}</p><input type="password" name="tok" placeholder="github_pat_..." autocomplete="off" required><p><button class="btn">Salvar token</button> ${tok()?'<button type="button" class="btn g" onclick="saveTok()">Remover token</button>':''}</p></form>`;
h+=`<h2>Crescimento live a live</h2>`+(T.L.length?['tw','tk','kk','yt'].map(p=>`<h3 style="color:${COL[p]};margin-top:14px">${PF[p].n}</h3>${charts(p)}`).join(''):'<p class="nr">Cadastre a primeira live.</p>');
h+=`<h2>Ficha de cada live</h2><div class="grid2">${[...T.L].reverse().map(l=>`<div class="card"><b>${fdate(l.date)} — ${esc(l.game)}</b> <span class="nr">(${dur(l.dur)})</span>${Object.keys(PF).map(p=>`<div class="pl ${p}"><b>${PF[p].n}</b>${numsHTML(l,p)}</div>`).join('')}${l.note?`<p style="font-size:.9rem">📝 ${esc(l.note)}</p>`:''}<button class="btn g s" onclick="editing=${l.id};showForm=true;render();scrollTo(0,0)">Editar</button> <button class="btn ${delId==l.id?'r':'g'} s" onclick="delLive(${l.id})">${delId==l.id?'Clique de novo para apagar':'Apagar'}</button></div>`).join('')}</div>`;
return h}
/* ---------- plumbing ---------- */
function render(){if(!S){return}const a=$('#app');lang=owner?'pt':'en';document.documentElement.lang=lang;a.innerHTML=lang=='pt'?owner_():analyst()}
function render(){if(!S)return;const a=$('#app');lang=owner?'pt':'en';document.documentElement.lang=lang;a.innerHTML=lang=='pt'?owner_():analyst();if(owner&&syncMsg&&$('#pend'))$('#pend').innerHTML='<br><b>'+esc(syncMsg)+'</b>'}
let dirty=false;
function persist(){S.updated=new Date().toISOString();dirty=true;try{localStorage.setItem('glacixel-dados',JSON.stringify(S));localStorage.setItem('glacixel-pend','1')}catch(e){}chain=chain.then(push);render()}
function saveTok(e){try{if(e){e.preventDefault();localStorage.setItem(TK,new FormData(e.target).get('tok').trim());chain=chain.then(push)}else localStorage.removeItem(TK)}catch(x){}syncMsg='';render()}
async function fetchRemote(){try{const r=await fetch(API+'?ref='+GH.b+'&t='+Date.now(),{headers:{Accept:'application/vnd.github.raw'},cache:'no-store'});if(r.ok)return await r.json()}catch(e){}return (await fetch(GH.f+'?'+Date.now())).json()}
async function push(){const t=tok();if(!t){syncMsg='⚠ Salvo só neste navegador. Conecte o GitHub em ⚙ Configurações gerais para publicar automático.';render();return}
syncMsg='⏳ Publicando…';render();
try{const h={Authorization:'Bearer '+t,Accept:'application/vnd.github+json'};const g=await fetch(API+'?ref='+GH.b,{headers:h,cache:'no-store'});const sha=g.ok?(await g.json()).sha:undefined;
const body={message:'Atualiza dados das lives',content:btoa(unescape(encodeURIComponent(JSON.stringify(S,null,2)))),branch:GH.b};if(sha)body.sha=sha;
const r=await fetch(API,{method:'PUT',headers:{...h,'Content-Type':'application/json'},body:JSON.stringify(body)});
if(!r.ok)throw new Error(r.status==401||r.status==403||r.status==404?'token inválido ou sem permissão':'erro '+r.status);
dirty=false;try{localStorage.removeItem('glacixel-pend')}catch(e){}syncMsg='✔ Salvo e publicado: a página da analista já está atualizada.'}catch(e){syncMsg='⚠ Não consegui publicar ('+e.message+'). Seus dados estão salvos neste navegador.'}render()}
function dl(){const b=new Blob([JSON.stringify(S,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='dados.json';a.click()}
function alert_(m){const d=document.createElement('div');d.className='help';d.textContent=m;$('#app').prepend(d)}
function saveLive(e){e.preventDefault();const f=new FormData(e.target),l={id:editing||Date.now(),date:f.get('date'),game:f.get('game').trim(),dur:(+f.get('h')||0)*60+(+f.get('m')||0),note:f.get('note').trim(),noteEn:f.get('noteEn').trim()};
for(const p in PF){const o={};PF[p].f.forEach(([k])=>{const v=f.get(p+'.'+k);if(v!=='')o[k]=+v});if(Object.keys(o).length)l[p]=o}
const prev=editing?S.lives.find(x=>x.id==editing):null;if(prev&&prev.noteAuto&&l.noteEn===prev.noteEn){l.noteAuto=true;l.noteSrc=prev.noteSrc}if(prev){l.gameEn=prev.gameEn;l.gameAuto=prev.gameAuto;l.gameSrc=prev.gameSrc}
S.lives=editing?S.lives.map(x=>x.id==editing?l:x):[...S.lives,l];showForm=false;editing=null;persist();ensureTr()}
function saveSet(e){e.preventDefault();const f=new FormData(e.target);for(const k of ['twitchFollowers','tiktokEarningsJpy','twitchPayoutGoalUsd','jpyPerUsd'])S.settings[k]=+f.get(k)||0;S.settings.commentsUrl=(f.get('commentsUrl')||'').trim().replace(/\/+$/,'');showSet=false;persist();loadCm()}
function delLive(id){if(delId!=id){delId=id;render();return}S.lives=S.lives.filter(x=>x.id!=id);delId=null;persist()}
function cmForm(){const n=new Date(),z=x=>String(x).padStart(2,'0'),d=`${n.getFullYear()}-${z(n.getMonth()+1)}-${z(n.getDate())}`,t=`${z(n.getHours())}:${z(n.getMinutes())}`;
return `<form id="cf" onsubmit="sendCm(event)"><h3>Leave a comment</h3><p class="nr" style="margin-top:0">Fill in the fields and click the button: your email app opens with everything already written. You only need to press send.</p><div class="f"><div><label>Date</label><input type="date" name="date" required value="${d}"></div><div><label>Time</label><input type="time" name="time" required value="${t}"></div></div><label>Platform(s): select at least one</label><div style="display:flex;flex-wrap:wrap;gap:6px 16px;margin:6px 0">${Object.keys(PF).map(k=>`<label style="display:flex;gap:6px;align-items:center;margin:0;color:${COL[k]};font-weight:600"><input type="checkbox" name="pl" value="${k}" style="width:auto"> ${PF[k].n}</label>`).join('')}</div><label>Your analysis / comment</label><textarea id="ctext" name="text" rows="4" required maxlength="1500"></textarea><p><button class="btn">Send your comment by email</button> <button type="button" class="btn g s" onclick="copyCm()">Copy text</button></p><p class="big">snoowjp25@gmail.com</p><p id="cstat" class="nr">If your email app does not open, click "Copy text" and paste it into an email to the address above. Subject: Analyst comment — Glacixel Live Panel</p></form>`}
function buildMail(){const f=new FormData($('#cf')),pl=f.getAll('pl');if(!pl.length)return null;
return{subject:'Analyst comment — Glacixel Live Panel',body:`Date: ${fdate(f.get('date'))}\nTime: ${f.get('time')}\nPlatform(s): ${pl.map(k=>PF[k].n).join(', ')}\n\nComment:\n${f.get('text').trim()}`}}
function sendCm(e){e.preventDefault();const m=buildMail(),st=$('#cstat');if(!m){st.textContent='Please select at least one platform.';return}
st.textContent='Opening your email app…';location.href='mailto:snoowjp25@gmail.com?subject='+encodeURIComponent(m.subject)+'&body='+encodeURIComponent(m.body)}
async function copyCm(){const m=buildMail(),st=$('#cstat');if(!m){st.textContent='Please select at least one platform.';return}
try{await navigator.clipboard.writeText('To: snoowjp25@gmail.com\nSubject: '+m.subject+'\n\n'+m.body);st.textContent='✔ Copied. Paste it into a new email.'}catch(x){st.textContent='Could not copy. Please select and copy the text manually.'}}
let CM=[],TC={},seen='';try{seen=localStorage.getItem('glacixel-seen')||''}catch(e){}
function cmHTML(){const u=S.settings.commentsUrl;if(!u)return '<div id="cm"></div>';const nw=CM.filter(c=>(c.created||'')>seen).length;
let h=`<div class="card" id="cm" style="border:2px solid var(--pri);background:var(--soft);margin-bottom:14px"><h3>💬 Comentários da analista${nw?`<span class="badge">${nw} novo${nw>1?'s':''}</span>`:''}</h3>`;
if(!u)h+=`<p class="nr">Para receber comentários aqui, cole o link do Firebase em ⚙ Configurações gerais.</p>`;
else if(!CM.length)h+=`<p class="nr">Nenhum comentário ainda. Eles aparecem aqui sozinhos.</p>`;
else{h+=CM.map(c=>`<div class="cmt ${(c.created||'')>seen?'new':''}"><div class="nr">📅 ${c.date?esc(fdate(c.date)):''} ⏰ ${esc(c.time||'')} ${(c.platforms||[]).map(p=>PF[p]?`<span class="chip" style="background:${COL[p]}">${PF[p].n}</span>`:'').join('')}</div><p>${esc(c.text)}</p><button class="btn g s" onclick="trCm('${esc(c.id)}')">🌐 Ver em português</button><p id="t-${esc(c.id)}" style="color:var(--mut)">${esc(TC[c.id]||'')}</p></div>`).join('');if(nw)h+=`<p><button class="btn s" onclick="markSeen()">Marcar como lidos</button></p>`}
return h+'</div>'}
function drawCm(){const el=$('#cm');if(el)el.outerHTML=cmHTML()}
async function loadCm(){const u=S&&S.settings.commentsUrl;if(!u||!owner)return;try{const r=await fetch(u+'/comments.json');const j=(await r.json())||{};CM=Object.entries(j).map(([id,c])=>({id,...c})).sort((a,b)=>(b.created||'')<(a.created||'')?-1:1);drawCm()}catch(e){}}
function markSeen(){seen=new Date().toISOString();try{localStorage.setItem('glacixel-seen',seen)}catch(e){}drawCm()}
async function trCm(id){const c=CM.find(x=>x.id==id);if(!c)return;TC[id]='Traduzindo…';drawCm();try{TC[id]=await tr(c.text,'en','pt')}catch(e){TC[id]='Não consegui traduzir agora.'}drawCm()}
let trBusy=false;
async function tr1(c,f,t){try{const r=await fetch('https://api.mymemory.translated.net/get?langpair='+f+'|'+t+'&q='+encodeURIComponent(c));const j=await r.json();if(+j.responseStatus===200&&j.responseData&&j.responseData.translatedText)return j.responseData.translatedText}catch(e){}
const r=await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl='+f+'&tl='+t+'&dt=t&q='+encodeURIComponent(c));const j=await r.json();return j[0].map(x=>x[0]).join('')}
async function tr(text,f='pt',t='en'){const parts=text.match(/[^.!?\n]+[.!?]*\s*/g)||[text],ch=[];let cur='';for(const p of parts){if((cur+p).length>400&&cur){ch.push(cur);cur=p}else cur+=p}if(cur)ch.push(cur);const out=[];for(const c of ch)out.push((await tr1(c.trim(),f,t)).trim());return out.join(' ')}
async function ensureTr(){if(trBusy||!owner||!S)return;trBusy=true;try{for(const l of S.lives){const jobs=[];
if(l.note&&(!l.noteEn||l.noteEn.trim()===l.note.trim()||(l.noteAuto&&l.noteSrc!==l.note)))jobs.push(['note','noteEn','noteAuto','noteSrc']);
if(l.game&&(!l.gameEn||(l.gameAuto&&l.gameSrc!==l.game)))jobs.push(['game','gameEn','gameAuto','gameSrc']);
for(const[k,e,a,sr]of jobs){syncMsg='🌐 Traduzindo para o inglês…';render();try{l[e]=await tr(l[k]);l[a]=true;l[sr]=l[k];persist()}catch(x){syncMsg='⚠ Não consegui traduzir agora. Salve a live de novo mais tarde.';render();return}}}}finally{trBusy=false}}
async function refresh(){try{const r=await fetchRemote();if(JSON.stringify(r)!==JSON.stringify(S)){S=r;const t=$('#ctext');if(!(t&&t.value))render()}}catch(e){}}
(async()=>{try{let saved=null;if(owner){try{saved=JSON.parse(localStorage.getItem('glacixel-dados'))}catch(e){}}
const remote=await fetchRemote();let pend='';try{pend=localStorage.getItem('glacixel-pend')||''}catch(e){}
const has=id=>remote.lives.some(r=>r.id==id),extra=saved&&saved.lives?saved.lives.filter(l=>!has(l.id)):[];
if(owner&&saved&&pend){S=saved;dirty=true;render();chain=chain.then(push)}
else if(owner&&extra.length){S={...remote,lives:[...remote.lives,...extra],settings:saved.settings||remote.settings,updated:new Date().toISOString()};dirty=true;try{localStorage.setItem('glacixel-dados',JSON.stringify(S));localStorage.setItem('glacixel-pend','1')}catch(e){}render();chain=chain.then(push)}
else{S=remote;render();try{if(owner)localStorage.setItem('glacixel-dados',JSON.stringify(S))}catch(e){}}
if(owner){ensureTr();loadCm();setInterval(loadCm,30000)}
if(!owner){setInterval(refresh,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})}}
catch(e){$('#app').innerHTML='<p class="nr">Não foi possível carregar os dados. / Could not load data.</p>'}})();
