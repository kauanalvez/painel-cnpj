const D={muni:{},data:{}},AV=new Set(),$=i=>document.getElementById(i);
const PORTE={'01':'Microempresa','03':'EPP','05':'Demais'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const fc=c=>c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,'$1.$2.$3/$4-$5');
const fm=v=>v?'R$ '+v.toLocaleString('pt-BR',{minimumFractionDigits:2}):'—';
const S={uf:'PE',mu:'2611',cn:'',tp:'',pg:0,f:{}},PS=25;let cur=[];
const R={cnpj:0,rz:1,nf:2,mf:3,cc:4,cd:5,en:6,ba:7,tel:8,em:9,ab:10,cap:11,pt:12,nj:13,qs:14};
function fillMu(){$('mu').innerHTML=D.muni[S.uf].map(m=>`<option value="${m[0]}">${esc(m[1])}${AV.has(m[0])?' ●':''}</option>`).join('');if(!D.muni[S.uf].some(m=>m[0]===S.mu))S.mu=D.muni[S.uf][0][0];$('mu').value=S.mu}
const muNome=()=>(D.muni[S.uf].find(m=>m[0]===S.mu)||[,''])[1];
function sociosOf(r){return D.data[Object.keys(D.data)[0]].soc[r[0].slice(0,8)]||[]}
function find(c){for(const k in D.data){const x=D.data[k].rows.find(r=>r[0]===c);if(x)return [x,D.data[k]]}return null}
function rows(){const b=D.data[S.mu];if(!b)return null;const q=norm(S.cn);return b.rows.filter(r=>(!S.tp||r[3]===S.tp)&&(!q||norm(r[4]+' '+r[5]).includes(q)))}
$('res').onclick=e=>{const t=e.target.closest('[data-d]');if(t){const d=t.dataset.d,v=t.dataset.v;if(S.f[d]===v)delete S.f[d];else S.f[d]=v;S.pg=0;render();return}const c=e.target.closest('.ch');if(c){delete S.f[c.dataset.k];S.pg=0;render();return}if(e.target.id==='clr'){S.f={};S.pg=0;render()}};
function topN(a,f,n){const m={};a.forEach(r=>{const k=f(r);if(k)m[k]=(m[k]||0)+1});return Object.entries(m).sort((x,y)=>y[1]-x[1]).slice(0,n)}
function bars(l,cb){const mx=l[0]?l[0][1]:1;return l.map((x,i)=>`<div class="bar" data-i="${i}" ${cb?'':'style="cursor:default"'}><span title="${esc(x[0])}">${esc(x[0])}</span><span><i style="width:${Math.max(3,x[1]/mx*100)}%"></i></span><span>${x[1]}</span></div>`).join('')}
const COL=['var(--c1)','var(--c2)','var(--c3)','var(--c4)','var(--c5)'];
const NJ={'2062':'Sociedade Empresária Limitada','2135':'Empresário Individual (MEI/EI)','2305':'EIRELI','2054':'S.A. Fechada','3999':'Associação Privada','2143':'Cooperativa','2240':'Sociedade Simples Limitada','1244':'Município','4120':'Produtor Rural','2321':'Sociedade Unipessoal de Advocacia'};
const pc=(v,t)=>(t?v/t*100:0).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%';
const LAB={atv:'Atividade',ba:'Bairro',pt:'Porte',nj:'Natureza',cp:'Capital',id:'Tempo',ql:'Qualificação'};
const CAPL=['Até R$ 1 mil','R$ 1 a 10 mil','R$ 10 a 100 mil','R$ 100 mil a 1 mi','Acima de R$ 1 mi'],IDL=['Menos de 1 ano','1 a 3 anos','3 a 5 anos','5 a 10 anos','10 anos ou mais'];
const capB=v=>CAPL[v<1001?0:v<10001?1:v<100001?2:v<1000001?3:4];
const ageB=r=>{const p=r[10].split('/');if(p.length!==3)return null;const y=(Date.now()-new Date(+p[2],+p[1]-1,+p[0]))/31557600000;return IDL[y<1?0:y<3?1:y<5?2:y<10?3:4]};
const DIMS={atv:r=>r[4]+' · '+r[5],ba:r=>r[7],pt:r=>PORTE[r[12]]||r[12],nj:r=>NJ[r[13]]||r[13],cp:r=>capB(r[11]),id:ageB};
function pass(r,x,soc){for(const k in S.f){if(k===x)continue;const v=S.f[k];if(k==='ql'){if(!(soc[r[0].slice(0,8)]||[]).some(s=>s[2]===v))return false}else if(DIMS[k](r)!==v)return false}return true}
const ens=(l,d)=>{const v=S.f[d];return v&&!l.some(x=>x[0]===v)?[...l,[v,0]]:l};
const act=(d,v)=>S.f[d]===v?' sel':(d in S.f?' dim':'');
function chips(){const k=Object.keys(S.f);return k.length?`<div class="hl" style="margin-top:14px">${k.map(x=>`<span class="ch" data-k="${x}">${LAB[x]}: ${esc(S.f[x])} ✕</span>`).join('')}<button class="g" id="clr">Limpar filtros</button></div>`:'<div class="hl" style="margin-top:14px"><span>💡 Clique nos itens dos gráficos para filtrar e combine quantos quiser.</span></div>'}
const hb=(l,t,c,d)=>{const mx=Math.max(1,...l.map(x=>x[1]));return l.map(x=>`<div class="bar${act(d,x[0])}" data-d="${d}" data-v="${esc(x[0])}"><span title="${esc(x[0])}">${esc(x[0])}</span><span><i style="width:${Math.max(2,x[1]/mx*100)}%;background:${c}"></i></span><span><b>${pc(x[1],t)}</b> <small>${x[1]}</small></span></div>`).join('')};
function donut(l,c,d){const t=l.reduce((s,x)=>s+x[1],0)||1;let o=0;const r=42,C=2*Math.PI*r;
 return `<div class="dn"><svg viewBox="0 0 120 120" width="150" height="150"><g transform="rotate(-90 60 60)" fill="none" stroke-width="20">${l.map((x,i)=>{const w=x[1]/t*C,s=`<circle cx="60" cy="60" r="${r}" stroke="${COL[i%5]}" stroke-dasharray="${w} ${C-w}" stroke-dashoffset="${-o}" opacity="${d in S.f&&S.f[d]!==x[0]?.3:1}"/>`;o+=w;return s}).join('')}</g><text x="60" y="60" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">${c}</text><text x="60" y="73" text-anchor="middle" font-size="8" fill="var(--mut)">estabelecimentos</text></svg><div class="lg">${l.map((x,i)=>`<div class="lgi${act(d,x[0])}" data-d="${d}" data-v="${esc(x[0])}"><i style="background:${COL[i%5]}"></i>${esc(x[0])} <b>${pc(x[1],t)}</b> <small>${x[1]}</small></div>`).join('')}</div></div>`}
function combo(yl,y){const W=640,H=210,pb=20,pt=16,n=yl.length,v=yl.map(k=>y[k]),ym=Math.max(1,...v),bw=W/n,hh=H-pb-pt,Y=z=>H-pb-z/ym*hh,ma=v.map((_,i)=>{const s=v.slice(Math.max(0,i-2),i+1);return s.reduce((a,b)=>a+b,0)/s.length}),X=i=>i*bw+bw/2;
 return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Aberturas por ano">${[0,.5,1].map(f=>`<line x1="0" x2="${W}" y1="${Y(ym*f)}" y2="${Y(ym*f)}" stroke="var(--bd)"/>`).join('')}${v.map((z,i)=>`<rect x="${i*bw+bw*.15}" y="${Y(z)}" width="${bw*.7}" height="${H-pb-Y(z)}" rx="3" fill="var(--c1)" opacity=".85"/><text x="${X(i)}" y="${Y(z)-4}" text-anchor="middle" font-size="9" fill="var(--mut)">${z}</text><text x="${X(i)}" y="${H-6}" text-anchor="middle" font-size="9" fill="var(--mut)">${yl[i].slice(2)}</text>`).join('')}<polyline fill="none" stroke="var(--c3)" stroke-width="2.2" points="${ma.map((z,i)=>X(i)+','+Y(z)).join(' ')}"/>${ma.map((z,i)=>`<circle cx="${X(i)}" cy="${Y(z)}" r="3" fill="var(--c3)"/>`).join('')}</svg>`}
function render(){
 const a0=rows(),el=$('res');
 if(!a0){el.innerHTML=`<div class="card msg" style="margin-top:14px"><b>${esc(muNome())}/${S.uf}</b> ainda não tem base de dados publicada.<br>Os municípios com base disponível aparecem marcados com ● na lista.</div>`;return}
 const soc=D.data[S.mu].soc,a=a0.filter(r=>pass(r,null,soc));
 if(!a.length){el.innerHTML=chips()+'<div class="card msg" style="margin-top:14px">Nenhum estabelecimento encontrado para esses filtros.</div>';return}
 cur=a;const n=a.length,now=Date.now(),L=x=>x.toLocaleString('pt-BR',{maximumFractionDigits:1}),fa=d=>a0.filter(r=>pass(r,d,soc));
 const bs=[...new Set(a.map(r=>r[0].slice(0,8)))],mat=a.filter(r=>r[3]==='M').length,em=a.filter(r=>r[9]).length,tl=a.filter(r=>r[8]).length;
 let tot=0;bs.forEach(b=>tot+=(soc[b]||[]).length);const ems=bs.filter(b=>(soc[b]||[]).length).length;
 const age=a.map(r=>{const p=r[10].split('/');return p.length===3?(now-new Date(+p[2],+p[1]-1,+p[0]))/31557600000:null}).filter(v=>v!==null);
 const med=a.map(r=>r[11]).sort((x,y)=>x-y)[Math.floor(n/2)],am=age.reduce((s,v)=>s+v,0)/(age.length||1),n5=age.filter(v=>v<5).length;
 const cnt=(rs,f,lab)=>{const o=lab.map(l=>[l,0]);rs.forEach(r=>{const i=lab.indexOf(f(r));if(i>=0)o[i][1]++});return o};
 const fA=fa('atv'),fB=fa('ba'),fN=fa('nj'),fC=fa('cp'),fI=fa('id'),fP=fa('pt'),fQ=fa('ql');
 const cn=ens(topN(fA,DIMS.atv,8),'atv'),ba=ens(topN(fB,DIMS.ba,8),'ba'),pt=ens(topN(fP,DIMS.pt,4),'pt'),nj=ens(topN(fN,DIMS.nj,5),'nj');
 const cp=cnt(fC,r=>capB(r[11]),CAPL),ida=cnt(fI,ageB,IDL),idN=ida.reduce((s,x)=>s+x[1],0);
 const ql={};new Set(fQ.map(r=>r[0].slice(0,8))).forEach(b=>(soc[b]||[]).forEach(x=>{ql[x[2]]=(ql[x[2]]||0)+1}));
 const qlT=Object.values(ql).reduce((s,v)=>s+v,0),qlL=ens(Object.entries(ql).sort((x,y)=>y[1]-x[1]).slice(0,5),'ql');
 const t3=topN(a,DIMS.atv,3),b1=topN(a,DIMS.ba,1);
 const y={};a.forEach(r=>{const v=r[10].slice(-4);if(v)y[v]=(y[v]||0)+1});
 const yl=Object.keys(y).sort().slice(-16),yM=Object.keys(y).sort((p,q)=>y[q]-y[p])[0];
 const hl=[b1[0]&&`📍 ${b1[0][0]} concentra ${pc(b1[0][1],n)} dos estabelecimentos`,t3[0]&&`🏷️ As 3 maiores atividades somam ${pc(t3.reduce((s,x)=>s+x[1],0),n)}`,yM&&`📈 Pico de aberturas em ${yM} (${y[yM]})`].filter(Boolean);
 
const pages=Math.max(1,Math.ceil(a.length/PS));if(S.pg>=pages)S.pg=0;
 const pr=a.slice(S.pg*PS,S.pg*PS+PS);
 el.innerHTML=(D.data[S.mu].demo?'<div class="card" style="margin-top:14px;border-color:var(--ac)"><b>Exemplo ilustrativo:</b> os dados deste município são fictícios, criados só para demonstrar o layout.</div>':'')+chips()+`<div class="k"><div style="--a:var(--c1)"><span>Estabelecimentos ativos</span><b>${n}</b><em>${bs.length} empresas (CNPJ raiz)</em></div><div style="--a:var(--c2)"><span>Matrizes / filiais</span><b>${mat} / ${n-mat}</b><em>${pc(mat,n)} matrizes · ${pc(n-mat,n)} filiais</em></div><div style="--a:var(--c3)"><span>Com e-mail cadastrado</span><b>${em}</b><em>${pc(em,n)} do total</em></div><div style="--a:var(--c4)"><span>Sócios e administradores</span><b>${tot}</b><em>${pc(ems,bs.length)} das empresas · média ${L(tot/(ems||1))} por empresa</em></div></div>
 <div class="k s"><div style="--a:var(--c5)"><span>Com telefone</span><b>${pc(tl,n)}</b></div><div style="--a:var(--c1)"><span>Capital social mediano</span><b>${fm(med)}</b></div><div style="--a:var(--c2)"><span>Abertas nos últimos 5 anos</span><b>${pc(n5,age.length)}</b></div><div style="--a:var(--c3)"><span>Tempo médio de atividade</span><b>${L(am)} anos</b></div></div>
 <div class="hl">${hl.map(t=>`<span>${t}</span>`).join('')}</div>
 <div class="g12"><div class="card c8"><h2>Aberturas por ano <small>· barras = aberturas · linha = média móvel de 3 anos · ano corrente parcial</small></h2>${combo(yl,y)}</div>
 <div class="card c4"><h2>Porte das empresas</h2>${donut(pt,fP.length,'pt')}</div>
 <div class="card c6"><h2>Principais atividades</h2>${hb(cn,fA.length,'var(--c1)','atv')}</div>
 <div class="card c6"><h2>Principais bairros</h2>${hb(ba,fB.length,'var(--c2)','ba')}</div></div>
 <div class="g4"><div class="card"><h2>Natureza jurídica</h2>${hb(nj,fN.length,'var(--c4)','nj')}</div><div class="card"><h2>Faixa de capital social</h2>${hb(cp,fC.length,'var(--c3)','cp')}</div><div class="card"><h2>Tempo de atividade</h2>${hb(ida,idN,'var(--c5)','id')}</div><div class="card"><h2>Qualificação dos sócios</h2>${qlT?hb(qlL,qlT,'var(--c2)','ql'):'<div class="msg">Sem sócios informados</div>'}</div></div>

 <div class="bar2"><h2 style="margin:0">Resultados (${a.length})</h2><div><button class="g" id="d1">⬇ CSV da pesquisa</button> <button class="g" id="d2">⬇ CSV de sócios</button></div></div>
 <div class="card sc" style="padding:6px"><table><thead><tr><th>CNPJ</th><th>Empresa</th><th>Atividade</th><th>Bairro</th><th>Telefone</th><th>Abertura</th><th>Sócios</th></tr></thead><tbody>${pr.map((r,i)=>`<tr data-i="${S.pg*PS+i}"><td>${fc(r[0])}<br><span class="tg">${r[3]==='M'?'Matriz':'Filial'}</span></td><td><b>${esc(r[1])}</b><br>${esc(r[2])}</td><td>${esc(r[5])}</td><td>${esc(r[7])}</td><td>${esc(r[8])}</td><td>${esc(r[10])}</td><td>${r[14]||'—'}</td></tr>`).join('')}</tbody></table></div>
 <div class="pg"><button class="g" id="pv" ${S.pg?'':'disabled'}>←</button> Página ${S.pg+1} de ${pages} <button class="g" id="nx" ${S.pg<pages-1?'':'disabled'}>→</button></div>`;
  el.querySelector('tbody').onclick=e=>{const t=e.target.closest('tr');if(t)open(cur[t.dataset.i],D.data[S.mu])};
 $('pv').onclick=()=>{S.pg--;render();scrollTo(0,document.body.scrollHeight)};$('nx').onclick=()=>{S.pg++;render();scrollTo(0,document.body.scrollHeight)};
 $('d1').onclick=()=>dlCsv(0);$('d2').onclick=()=>dlCsv(1);
}
function detail(r,b){const s=b.soc[r[0].slice(0,8)]||[];
 return `<h2 style="font-size:18px;margin-bottom:2px">${esc(r[1])}</h2><div style="color:var(--mut)">${esc(r[2])} ${esc(r[2])?'· ':''}<span class="tg">${r[3]==='M'?'Matriz':'Filial'}</span> <span class="tg">Ativa</span> ${b.demo?'<span class="tg">Exemplo fictício</span>':''}</div>
 <dl class="dl"><dt>CNPJ</dt><dd>${fc(r[0])}</dd><dt>Atividade principal</dt><dd>${esc(r[4])} — ${esc(r[5])}</dd><dt>Endereço</dt><dd>${esc(r[6])}</dd><dt>Telefone</dt><dd>${esc(r[8])||'—'}</dd><dt>E-mail</dt><dd>${esc(r[9])||'—'}</dd><dt>Abertura</dt><dd>${esc(r[10])||'—'}</dd><dt>Capital social</dt><dd>${fm(r[11])}</dd><dt>Porte</dt><dd>${esc(PORTE[r[12]]||r[12])}</dd><dt>Natureza jurídica</dt><dd>${esc(r[13])}</dd></dl>
 <h2>Quadro de sócios e administradores (${s.length})</h2>${s.length?`<div class="sc"><table><thead><tr><th>Nome</th><th>Tipo</th><th>Qualificação</th><th>Entrada na sociedade</th></tr></thead><tbody>${s.map(x=>`<tr style="cursor:default"><td>${esc(x[0])}</td><td>${esc(x[1])}</td><td>${esc(x[2])}</td><td>${esc(x[3])||'—'}</td></tr>`).join('')}</tbody></table></div>`:'<div style="color:var(--mut)">Sem sócios informados (ex.: MEI / empresário individual).</div>'}`}
function open(r,b){$('md').innerHTML=detail(r,b)+'<p style="text-align:right"><button class="g" id="x">Fechar</button></p>';$('ov').classList.add('on');$('x').onclick=close}
function close(){$('ov').classList.remove('on')}
$('ov').onclick=e=>{if(e.target.id==='ov')close()};
const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
function toast(t){const e=$('toast');e.textContent=t;e.style.display='block';setTimeout(()=>e.style.display='none',2600)}
async function dlCsv(t){
 const b=D.data[S.mu];let h,L;
 if(!t){h=['cnpj','razao_social','nome_fantasia','matriz_filial','cnae_codigo','cnae_descricao','endereco','bairro','telefone','email','data_abertura','capital_social','porte','natureza_juridica','qtd_socios','socios'];
  L=cur.map(r=>[r[0],r[1],r[2],r[3]==='M'?'MATRIZ':'FILIAL',r[4],r[5],r[6],r[7],r[8],r[9],r[10],String(r[11]).replace('.',','),PORTE[r[12]]||r[12],r[13],r[14],(b.soc[r[0].slice(0,8)]||[]).map(x=>`${x[0]} (${x[2]})${x[3]?' desde '+x[3]:''}`).join(' | ')])}
 else{h=['cnpj','razao_social','socio_nome','socio_tipo','qualificacao','data_entrada_sociedade'];L=[];
  cur.forEach(r=>(b.soc[r[0].slice(0,8)]||[]).forEach(x=>L.push([r[0],r[1],x[0],x[1],x[2],x[3]])))}
 const csv='\ufeff'+[h.join(','),...L.map(l=>l.map(q).join(','))].join('\r\n');
 try{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.href=u;a.download=`cnpjs_${t?'socios_':''}${norm(muNome()).replace(/\W+/g,'_')}_${S.uf}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('Arquivo gerado')}catch(e){toast('Não foi possível salvar o arquivo')}
}
async function lerMun(c){
 for(const ext of ['.json.gz','.json']){
  const r=await fetch(`data/mun/${c}${ext}`);if(!r.ok)continue;
  const b=new Uint8Array(await r.arrayBuffer());
  if(b[0]===0x1f&&b[1]===0x8b){const s=new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'));return await new Response(s).json()}
  return JSON.parse(new TextDecoder().decode(b))}
 return null}
async function load(){S.f={};const c=S.mu;
 if(!D.data[c]){$('res').innerHTML='<div class="card msg" style="margin-top:14px">Carregando dados do município…</div>';
  if(AV.has(c)){try{const d=await lerMun(c);if(d)D.data[c]=d;else toast('Falha ao carregar os dados do município')}catch(e){toast('Falha ao carregar os dados do município')}}
  if(S.mu!==c)return}
 render()}
$('uf').onchange=e=>{S.uf=e.target.value;S.pg=0;fillMu();load()};
$('mu').onchange=e=>{S.mu=e.target.value;S.pg=0;load()};
$('cn').oninput=e=>{S.cn=e.target.value;S.pg=0;render()};$('tp').onchange=e=>{S.tp=e.target.value;S.pg=0;render()};
function tab(n){$('m1').style.display=n==1?'':'none';$('m2').style.display=n==2?'':'none';$('t1').className=n==1?'on':'';$('t2').className=n==2?'on':''}
$('t1').onclick=()=>tab(1);$('t2').onclick=()=>tab(2);
function buscar(){const c=$('cj').value.replace(/\D/g,''),e=$('cres');e.style.display='block';
 if(c.length!==14){e.innerHTML='<div class="msg">Informe um CNPJ com 14 dígitos.</div>';return}
 const f=find(c);e.innerHTML=f?detail(f[0],f[1]):'<div class="msg">CNPJ não encontrado nos municípios já carregados nesta sessão (estabelecimentos ativos). Selecione antes a UF e o município na aba “Por localidade”.</div>'}
$('bc').onclick=buscar;$('cj').onkeydown=e=>{if(e.key==='Enter')buscar()};
(async()=>{try{const[m,a]=await Promise.all([fetch('data/municipios.json').then(r=>r.json()),fetch('data/disponiveis.json').then(r=>r.json())]);
 D.muni=m;a.forEach(c=>AV.add(c));
 $('uf').innerHTML=Object.keys(D.muni).sort().map(u=>`<option>${u}</option>`).join('');$('uf').value=S.uf;fillMu();load()}
 catch(e){$('res').innerHTML='<div class="card msg">Não foi possível carregar a lista de municípios. Abra o site por um servidor (GitHub Pages ou <code>python -m http.server</code>), não direto pelo arquivo.</div>'}})();

const TEMAS=[['auto','🌓 Auto'],['light','☀️ Claro'],['dark','🌙 Escuro']];
function temaAtual(){try{return localStorage.getItem('tema')||'auto'}catch(e){return 'auto'}}
function aplicaTema(t){const r=document.documentElement;if(t==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',t);
 try{if(t==='auto')localStorage.removeItem('tema');else localStorage.setItem('tema',t)}catch(e){}
 $('tema').textContent=(TEMAS.find(x=>x[0]===t)||TEMAS[0])[1]}
$('tema').onclick=()=>{const i=TEMAS.findIndex(x=>x[0]===temaAtual());aplicaTema(TEMAS[(i+1)%TEMAS.length][0])};
aplicaTema(temaAtual());
