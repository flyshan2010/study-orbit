/* ---------- APP：存檔、作答紀錄、側欄 ----------
   試玩模式（還沒登入）：進度只記在這個分頁（sessionStorage），關掉就沒了，不上傳、不上排行榜。
   登入後（APP.me 有值）：作答事件照代理 so_push 格式（P2 SPEC §5.3 與 §15 前台約定）排進上傳佇列（api.js），
   進度快取在這台載具、以伺服器拉回的為準；paused＝代理暫停中，退回只能試玩、不記錄。 */
const APP={me:null,paused:false,ready:false,save:{}, /* ready＝登入狀態與存檔都讀好了，可以開始闖關 */
  m(book){return this.save[book]||(this.save[book]=decodeSave(null))},
  rec(){return!!this.me&&!this.paused}, /* 這一回合會不會記錄 */
  persist(book){const s=encodeSave(this.m(book));if(this.me){API.cache(book,s);return}try{sessionStorage.setItem('so-trial-'+book,s)}catch(e){}},
  restore(){for(const b of DATA.index.books){try{const s=this.me?(API.cached(b.code)||{}).save:sessionStorage.getItem('so-trial-'+b.code);if(s)this.save[b.code]=decodeSave(s)}catch(e){}}},
  log(book,e){if(this.rec())API.enqueue(book,e)},
  /* 換載具接續：每答完一題記一次 mid（只在登入時送） */
  midSet(LV,mid){if(!this.rec())return;this.m(LV.book).mid=mid;this.persist(LV.book);API.setMid(LV.book,mid)},
  /* 今日任務來源（§1 第 4 項）：n 下一關／r 複習（沒有卡要複習時，重玩沒到 3 星的關）／f 自選 */
  taskOf(LV,m,before){const r=R.find(x=>x.book===LV.book),keys=r?r.units.flatMap(u=>u.keys):[],today=todayStr();
    const hasDue=R.some(x=>{const d=deckOf(this.m(x.book),today);return d.todo.length+d.due.length>0});
    return taskSrc(this.me.today.done,{isNext:nextLevelKey(keys,m.lv)===LV.key,before,hasDue})},
  best(LV){return(this.m(LV.book).lv[LV.key]||[0])[0]},
  short(book,code){return code.indexOf(book+'-')===0?code.slice(book.length+1):code},
  setCard(book,code,st){const m=this.m(book),k=this.short(book,code),t=todayStr();
    if(st==='t'){m.cd[k]=['t',t];m.ok=m.ok.filter(x=>x!==k)}
    else if(st==='d'){if(m.cd[k]&&m.cd[k][0]==='t')m.cd[k]=['d',t]}
    else if(st==='o'){delete m.cd[k];if(!m.ok.includes(k))m.ok.push(k)}},
  /* 闖關作答 ["a", 關, 格, 題目ID, 選項, 提示數, 秒數, 第幾次]；第一次答錯就發卡（待複習） */
  answer(LV,slot,q,opt,hints,sec,nth,cards){this.log(LV.book,['a',LV.key,slot,q.id,opt,hints,sec,nth]);
    if(nth===1)cards.forEach(c=>{this.setCard(LV.book,c,'t');LV.got=(LV.got||0)+1})},
  /* 配合題：一對一筆事件，選項只帶那一對（例 "2D"）；代理 soJudge_ 只判那一對、一題最多發兩張卡（與 cardsFor 同一套） */
  answerMatch(LV,slots,idx,q,pairs,hints,sec,nth,cards){idx.forEach(i=>this.log(LV.book,['a',LV.key,slots[i],q.id,(i+1)+(pairs[i+1]||''),hints,sec,nth])); /* 再挑戰只記原本配錯的那幾對 */
    if(nth===1)cards.forEach(c=>{this.setCard(LV.book,c,'t');LV.got=(LV.got||0)+1})},
  overcome(LV,codes){codes.forEach(c=>this.setCard(LV.book,c,'d'))},
  card(book,code){const full=code.indexOf(book+'-')===0?code:book+'-'+code,b=(DATA.books[book]||{blindspots:[]}).blindspots.find(x=>x.code===full);
    return b?{name:b.name,...b.card}:{name:'秘笈卡',fix:'',ex:'',chk:''}},
  /* 回合結束 ["e", 關, 任務來源]：最高星等、曾經全金、挑戰次數、故事卡 */
  endRound(LV,g,sv){const m=this.m(LV.book),before=(m.lv[LV.key]||[0])[0],src=this.rec()?this.taskOf(LV,m,before):'',was=chestOpen(LV.isl,m.lv);
    const res=applyRound(m.lv[LV.key]||[0,0,0],g,sv),got=LV.got||0;LV.got=0;
    if(this.rec()){if(m.mid&&m.mid.k===LV.key)m.mid=null;API.setMid(LV.book,null);if(src)this.me.today.done.push(src)}
    m.lv[LV.key]=res.record;let storyNew=false;
    if(passed(g,sv)&&LV.story&&!m.sc.includes(LV.key)){m.sc.push(LV.key);storyNew=true}
    this.log(LV.book,['e',LV.key,src]);this.persist(LV.book);if(this.rec())API.flush();
    const now=chestOpen(LV.isl,m.lv);
    return{gained:res.gained,storyNew,cards:got,chest:now,chestNew:now&&!was}},
  /* 卡冊挑戰 ["c", 盲點, 題目ID, 選項, 秒數] */
  cardResult(c,q,opt,sec,ok){const m=this.m(c.book),k=this.short(c.book,c.code),now=cardAfter(m.cd[k],ok,todayStr());
    this.log(c.book,['c',k,q.id,opt,sec]);
    if(now==='o')this.setCard(c.book,c.code,'o');else m.cd[k]=now;
    if(this.rec()){const d=this.me.today.done;if(!d.includes('r')&&d.length<3)d.push('r');API.flush()} /* 卡冊一張算「複習」（代理同一套） */
    this.persist(c.book);return now},
  /* 闖關關閉、伺服器進度拉回：只更新外觀和側欄，鏡頭不動 */
  afterPlay(){applyProgress(R,this.save);MAP.update();refresh()}};

/* ---------- 側欄（範本的示意文字換成真資料） ---------- */
const bar=(v,c)=>`<div class="bar"><i style="width:${v}%;background:${c}"></i></div>`;
const trialNote='<p class="trial-note">試玩中：進度只留在這個分頁，不會記錄、不上排行榜。<button class="lnk" data-login>登入</button></p>';
/* 目前進度的下一個還沒過的關：照科目順序找第一本有下一關的。「接著玩」、今日任務「前進」、全島畫面的貓頭鷹都用這一支 */
function findNext(){for(const r of R)if(r.next){const{u,l}=r.next,x=r.units[u];return{r:r.id,u,l,t:r.name+'・'+x.lv[l],un:x.un,lt:x.keys[l]+' '+x.pin[l]}}return null}
function tasksHTML(noStreak){if(!APP.rec())return'';const d=APP.me.today.done,n=findNext(),it=(k,t,s)=>`<li class="${d.includes(k)?'ok':''}"><span>${d.includes(k)?'✅':'⬜'}</span><span><b>${t}</b><small>${s}</small></span></li>`;
  return`<h3>📋 今日任務 ${Math.min(d.length,3)}／3${d.length>=3?'　🎉 3／3 完成！':''}</h3><ul class="tasks">${it('r','複習','卡冊挑一張卡；沒有卡要複習，就把還沒 3 星的關再玩一次')}${it('n','前進',n?'下一關：'+n.t:'目前開放的關都過了！')}${it('f','自選','任選一關打一回合')}</ul>`
   +(APP.me.streak&&!noStreak?`<p>🔥 連續自學 <b>${APP.me.streak}</b> 天<small class="mut">（週末、放假沒玩不會中斷）</small></p>`:'')
   +(n&&!d.includes('n')&&d.length<3?`<button class="btn" id="toNext">▶ 前進：${n.t}</button>`:'')}
function wireLogin(){panel.querySelectorAll('[data-login]').forEach(b=>b.onclick=loginDlg);const n=$('#toNext');if(n)n.onclick=()=>{const x=findNext();if(x)go({k:'level',r:x.r,u:x.u,l:x.l})}}
/* 全島畫面不開側欄（範本 14）；歡迎文字與今日任務改放皇城側欄最上方 */
function pWorld(){panel.innerHTML=''}
const helloHTML=()=>`<details class="hello"${APP.rec()?'':' open'}><summary>👋 歡迎來到自學星圖：怎麼玩</summary><ul><li><b>中間皇城</b>＝我的星星、複習卡冊、故事卡</li><li><b>各科</b>＝國語、數學、社會…，點一科看小島</li><li><b>小島</b>＝單元；島上的燈籠＝<b>島嶼點燈</b>，一關 7 題</li><li><b>移動地圖</b>：單指拖曳移動，兩指縮放、轉動；點名牌或直接點島進入</li></ul><p class="mut">老師把新的單元做好，這裡就會自動多出小島。</p></details>`;
function totalsAll(){let s=0,c=0;R.forEach(r=>{const t=totals(APP.m(r.book).lv);s+=t.stars;c+=t.completed});return{stars:s,completed:c}}
/* ---------- 皇城側欄（P3 §2.1，範本 13 第①頁）：資料全部來自存檔與代理既有回覆，不新增代理欄位 ---------- */
function pCastle(){return pCastleV2()}
function ringSVG(p,c,mid){const r=40,L=2*Math.PI*r;return`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" fill="none" stroke="#e3d6b8" stroke-width="11"/>${p>0?`<circle cx="50" cy="50" r="${r}" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${(L*p).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 50 50)"/>`:''}<text x="50" y="57" text-anchor="middle" fill="currentColor" font-size="${mid.length>4?15:20}" font-weight="800">${mid}</text></svg>`}
const ringBox=(p,c,mid,t,sub)=>`<div class="ring">${ringSVG(p,c,mid)}<b>${t}</b><small>${sub}</small></div>`;
/* 島的短名（data.js shortName） */
const isleShort=(r,u)=>u.sn;
/* 下一步建議：依存檔照固定順序挑前 2 條成立的（句子寫死，P3 §2.1 第 6 項；第②步加島心、第④步加百鍊塔） */
function castleTips(due){const t=[];
  if(due)t.push(`🃏 有 ${due} 張秘笈卡到期了，先複習最划算。`);
  for(const r of R){const u=r.units.find(u=>u.left>0&&u.left<=2);if(u){t.push(`🌙 ${r.name}科「${u.un}」還有 ${u.left} 關沒亮，過完就能挑戰島心試煉。`);break}}
  for(const r of R){const u=r.units.find(u=>u.open&&!u.chest&&u.core>=0);if(u){const b=u.best[u.core]||0;
    t.push(b===3?`💠 ${r.name}科「${u.un}」的島心試煉還差 1 盞金燈就開寶箱。`:`💠 ${r.name}科「${u.un}」的島心試煉七盞全金，就能打開寶箱。`);break}}
  if(TWR.on()){const w=TWR.next();if(w.all)t.push(`🏆 百鍊之塔${TOWER_STAIR_TITLE[w.st]}全部過關了！挑一層打破自己的最佳紀錄，就是金階。`);
    else if(w.f)t.push(`🗼 百鍊之塔${TOWER_STAIR_TITLE[w.st]}第 ${w.f} 層（${esc(w.name)}）等你挑戰，10 題答對 9 題就過層。`)}
  outer:for(const r of R)for(const u of r.units)for(let i=0;i<u.best.length;i++)if(u.best[i]===1||u.best[i]===2){t.push(`⭐ ${r.name}科「${u.lv[i]}」再玩一次有機會拿 3 星。`);break outer}
  if(!t.length)t.push('✨ 今天挑一座新的島探險吧！');return t.slice(0,2)}
/* 本週七格：代理回 days 才畫（第②步部署後才有 weekDays）；沒有就只顯示連續天數，不用本機資料假造 */
function weekHTML(today){if(!APP.rec())return'';const w=Array.isArray(APP.me.days)&&typeof weekDays==='function'?weekDays(APP.me.days,today):null;
  return`<h3>🔥 ${w?'本週自學 '+w.filter(Boolean).length+' 天・':''}連續 ${APP.me.streak||0} 天</h3>`
    +(w?`<div class="week">${w.map((on,i)=>`<i class="${on?'on':''}">${'一二三四五六日'[i]}</i>`).join('')}</div>`:'')+'<p class="mut">週末、放假沒玩不會中斷。</p>'}
function pCastleV2(){const t=totalsAll(),today=todayStr(),decks=R.map(r=>({r,d:deckOf(APP.m(r.book),today)}));
  const sum=f=>decks.reduce((a,x)=>a+f(x.d),0),nT=sum(d=>d.todo.length),nDue=sum(d=>d.due.length),nD=nDue+sum(d=>d.wait.length),nO=sum(d=>d.ok);
  const lvDone=R.reduce((a,r)=>a+r.done,0),lvAll=R.reduce((a,r)=>a+r.total,0),isl=R.flatMap(r=>r.units),chests=isl.filter(u=>u.chest).length;
  const rings=ringBox(lvAll?lvDone/lvAll:0,'var(--ok)',lvAll?Math.round(lvDone/lvAll*100)+'%':'0%','島嶼點燈',`${lvDone}／${lvAll} 關`)
   +(TWR.on()?(()=>{const t=TWR.sum();return`<button class="ringbtn" id="toTower" aria-label="百鍊之塔：各階合計已過 ${t.p} 層，可挑戰 ${t.n} 層">${ringBox(t.n?t.p/t.n:0,'var(--lamp)',t.p+'／'+t.n,'百鍊之塔',t.p?'三階已過 '+t.p+' 層':'還沒挑戰')}</button>`})():ringBox(0,'var(--lamp)','🔒','百鍊之塔','暫時關閉'))
   +ringBox(isl.length?chests/isl.length:0,'#8f7be0',chests+'／'+isl.length,'島心試煉',`寶箱已開 ${chests}／${isl.length} 個`);
  const cons=R.map(r=>`<div class="crow"><span class="sj" style="color:${r.ui}">${r.name}</span><div class="isles">`+r.units.map((u,ui)=>
    `<button class="isle${u.xs?' x-'+u.xs:''}" data-isle="${r.id}|${ui}" title="${u.un}" aria-label="${r.name}${u.un}：${u.xt?u.xt+'，':''}${u.done}／${u.total} 關${u.chest?'，寶箱已開':''}"><span class="dots">${u.best.map((v,i)=>`<i class="dot${i===u.core?' dia'+(u.open?'':' lk'):''}${v?' s'+v:''}"></i>`).join('')}${u.chest?'🎁':''}</span><small>${u.xs&&u.xs!=='later'?u.xi:''}${isleShort(r,u)}</small></button>`).join('')+'</div></div>').join('');
  const row=(r,k,due)=>{const c=APP.card(r.book,k);return`<li class="dk"><span><b>${esc(c.name)}</b><small>${r.name}・${due?'7 天到了，確認一次':'待複習'}</small></span><button class="btn" data-card="${r.book}|${k}|${due?1:0}">${due?'確認':'再挑戰'}</button></li>`};
  const list=decks.flatMap(({r,d})=>[...d.due.map(k=>row(r,k,1)),...d.todo.map(k=>row(r,k,0))]).join('');
  const stories=R.map(r=>{const m=APP.m(r.book),bk=DATA.books[r.book];if(!bk)return'';const got=bk.stories.filter(s=>m.sc.includes(APP.short(r.book,s.level)));
    return`<div class="mut">${r.name}　${got.length}／${bk.stories.length} 張</div>`+got.map(s=>`<details class="sty"><summary>📖 ${esc(s.title)}</summary>${esc(s.body)}</details>`).join('')}).join('');
  panel.innerHTML=`<h2>皇城・我的自學情況</h2>${APP.rec()?'':trialNote}${tasksHTML(true)}${helloHTML()}
   <h3>我的三種練習</h3><div class="rings">${rings}</div><p class="mut">累計 ${t.stars} ★・完成 ${t.completed} 關</p>
   <h3>我的星座圖</h3><p class="mut">一點＝一關、一串＝一座島；點一串就飛過去。</p><div class="cons">${cons}</div>
   <div class="lgd"><span><i class="dot"></i>還沒過</span><span><i class="dot s1"></i>1 星</span><span><i class="dot s2"></i>2 星</span><span><i class="dot s3"></i>3 星</span><span><i class="dot dia"></i>島心</span></div>
   <div class="lgd">${['now','later','done','none'].filter(k=>R.some(r=>r.units.some(u=>u.xs===k))).map(xTag).join('')}</div>
   <h3>各科進度</h3><div class="rows">${R.map(r=>`<button class="row" data-reg="${r.id}" style="--c:${r.ui}"><i class="sj">${r.subj[0]}</i><span>${r.bookTitle}${bar(r.total?r.done/r.total*100:0,r.ui)}</span><small>${r.done}／${r.total} 關</small></button>`).join('')}</div>
   ${weekHTML(today)}
   <h3>🃏 秘笈卡冊</h3><div class="stacks"><div class="stk"><b>${nT}</b>待複習</div><div class="stk"><b>${nD}</b>7 天後確認${nDue?`<small>今天到期 ${nDue} 張</small>`:''}</div><div class="stk"><b>${nO}</b>已克服</div></div>
   ${list?`<details class="deckbox"><summary class="btn">🃏 去複習（${nT+nDue} 張）</summary><ul class="deck">${list}</ul></details>`:'<p class="mut">目前沒有要複習的卡。答錯拿到的秘笈卡會收在這裡。</p>'}
   <h3>💡 下一步建議</h3><ul class="tips">${castleTips(nDue).map(x=>`<li>${x}</li>`).join('')}</ul>
   <details class="more"><summary>📖 故事卡圖鑑・🏆 排行榜</summary>${stories}<button class="btn" id="toRank">🏆 看排行榜</button></details>`;
  $('#toRank').onclick=()=>tab('t4');wireLogin();const tt=$('#toTower');if(tt)tt.onclick=()=>go({k:'tower'});
  panel.querySelectorAll('[data-reg]').forEach(b=>b.onclick=()=>go({k:'region',r:b.dataset.reg}));
  panel.querySelectorAll('[data-isle]').forEach(b=>b.onclick=()=>{const[r,u]=b.dataset.isle.split('|');go({k:'island',r,u:+u})});
  panel.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{const[book,k,due]=b.dataset.card.split('|'),full=book+'-'+k;if(!DATA.books[book]||!APP.ready){toast(DATA.bad[book]?'這一科的題目讀不到，請重新整理':'題目準備中，等一下再點');return}
    const q=cardQuestion(DATA.books[book].questions,full);if(!q){b.disabled=true;b.textContent='沒有題目';return}G8.openCard({book,code:full,name:APP.card(book,k).name,q,due:due==='1'})})}
/* 這一科的題本讀不到：只有這一科不能玩，其他科照常 */
const badHTML=book=>DATA.bad[book]?'<div class="trial-note">這一科的題目讀不到，請檢查網路。<button class="btn" id="again">重新整理</button></div>':'';
function retryBook(book){toast('重新讀取中…');loadBook(book).then(refresh,()=>toast('還是讀不到，請檢查網路後再試'))}
const dotsOf=u=>`<span class="dots">${u.best.map((v,i)=>`<i class="dot${i===u.core?' dia'+(u.open?'':' lk'):''}${v?' s'+v:''}"></i>`).join('')}${u.chest?'🎁':''}</span>`;
const starsOf=n=>n?`<span class="st" aria-label="${n} 顆星">${'★'.repeat(n)+'☆'.repeat(3-n)}</span>`:'';
/* 考試狀態的小牌子：顏色＋圖示＋文字，三樣一起，不只靠顏色 */
const xTag=k=>k?`<b class="xt x-${k}">${EXAM[k].join(' ')}</b>`:'';
const XNOTE={now:'先練這些',later:'還沒輪到，可以先預習',done:'想複習再來',none:'自己闖關練功'};
/* 小島清單：這次要考的排最前面，其他依序往下；沒有考試資料就照原樣一整串 */
function isleRows(r,nx){const row=(u,i,p)=>`${u.ul&&(!p||p.uno!==u.uno)?`<div class="uh">${u.ul}</div>`:''}<button class="row${u.done===u.total?' on':nx&&nx.u===i?' now':''}${u.xs?' x-'+u.xs:''}" data-u="${i}"><i>${i+1}</i><span>${u.un}${dotsOf(u)}</span><small>${u.done}／${u.total} 關</small></button>`;
  return['now','later','done','none',''].map(k=>{const L=r.units.map((u,i)=>[u,i]).filter(([u])=>u.xs===k);if(!L.length)return'';
    const dt=k==='now'||k==='later'?[...new Set(L.flatMap(([u])=>u.exam.filter(e=>e&&examState(u.sem,e)===k).map(e=>examTx(u.sem,e))))].join('、'):'';
    return`${k?`<h3 class="xh">${xTag(k)}<small>${dt||XNOTE[k]}</small></h3>`:'<h3>小島</h3>'}<div class="rows">${L.map(([u,i],n)=>row(u,i,n&&L[n-1][0])).join('')}</div>`}).join('')}
function pRegion(r){const bs=DATA.index.books.filter(b=>b.subject===r.subj),nx=r.next;
  panel.innerHTML=`<h2>${r.name}・${r.zone}</h2><p class="mut">${r.bookTitle}｜${r.units.length} 座小島・${r.done}／${r.total} 關</p>${bar(r.total?r.done/r.total*100:0,r.ui)}${badHTML(r.book)}`
  +(bs.length>1?`<h3>換一本題本</h3><div class="books">${bs.map(b=>`<button class="btn${b.code===r.book?' on':' ghost'}" aria-pressed="${b.code===r.book}" data-bk="${esc(b.code)}">${esc(b.title)}</button>`).join('')}</div>`:'')
  +isleRows(r,nx);
  const g=$('#again');if(g)g.onclick=()=>retryBook(r.book);
  panel.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>go({k:'island',r:r.id,u:+b.dataset.u}));
  /* 換題本＝地圖要重排，整頁重新載入最單純（試玩進度存在分頁裡，不會掉），回來還停在這一科 */
  panel.querySelectorAll('[data-bk]').forEach(b=>b.onclick=()=>{if(b.dataset.bk===r.book)return;setBookOf(r.subj,b.dataset.bk);MAP.reload({k:'region',r:r.id})})}
function pIsland(r,ui){const u=r.units[ui],nx=r.next&&r.next.u===ui?r.next.l:-1;
  const row=i=>{const c=i===u.core;return`<button class="row${u.on[i]?' on':i===nx?' now':''}${c?' core':''}" data-l="${i}" aria-label="${c?coreTitle(u):u.keys[i]+' '+u.lv[i]}"><i>${c?'心':u.keys[i]}</i><span>${c?coreTitle(u):u.pin[i]}</span>${c&&!u.open?`<small>🔒 還差 ${u.left} 關</small>`:starsOf(u.best[i])||`<small>${i===nx?'下一關':'未挑戰'}</small>`}</button>`};
  panel.innerHTML=`<h2>${u.un}</h2><p class="mut">${r.name}・${u.u}｜${u.done}／${u.total} 關</p>${u.xs?`<p class="xl">${xTag(u.xs)}<small>${XNOTE[u.xs]}</small></p>`:''}${bar(u.total?u.done/u.total*100:0,r.ui)}
   <h3>🏮 島嶼點燈</h3><div class="rows">${u.lv.map((_,i)=>i===u.core?'':row(i)).join('')}</div>
   ${u.core>=0?`<h3>島心與寶箱</h3><div class="rows">${row(u.core)}</div>`:''}
   <button class="lnk" id="toChest">${u.chest?'🎁 寶箱打開了！':'🎁 島心試煉七盞全金，寶箱就會打開。'}</button>
   <div class="foot2"><button class="btn ghost" data-to="${ui-1}"${ui?'':' disabled'}>上一座島</button><button class="btn ghost" data-to="${ui+1}"${ui<r.units.length-1?'':' disabled'}>下一座島</button></div>`;
  $('#toChest').onclick=()=>go({k:'chest',r:r.id,u:ui});
  panel.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>go({k:'island',r:r.id,u:+b.dataset.to}));
  panel.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>go({k:'level',r:r.id,u:ui,l:+b.dataset.l}))}
/* 島心的標題：國語「💠 島心・1-5 美麗島・評量複習」；虛擬島心「💠 島心試煉」 */
const coreTitle=u=>u.virt?'💠 島心試煉':'💠 島心・'+u.keys[u.core]+' '+u.lv[u.core];
function lvCtx(r,ui,li){const u=r.units[ui],bk=DATA.books[r.book],code=u.codes[li],isCore=li===u.core,virt=isCore&&u.virt;
  const slotsOf=c=>{const k=u.codes.indexOf(c);return k>=0?u.slots[k]:[]};
  return{book:r.book,key:u.keys[li],code,subj:r.id,crumb:`${r.name}區・${u.un}`,title:isCore?coreTitle(u):u.keys[li]+' '+u.lv[li],slots:u.slots[li],
    questions:bk.questions,story:bk.stories.find(s=>s.level===code)||null,islandKeys:u.keys,isl:u.isl,isCore,
    coreLv:virt?u.coreLv:null,slotsOf,src:''}}
function pLevel(r,ui,li){const u=r.units[ui],m=APP.m(r.book),rec=m.lv[u.keys[li]]||[0,0,0],bk=DATA.books[r.book],isCore=li===u.core,ok=!!bk&&APP.ready,lx=isCore&&u.virt?u.xs:examState(u.sem,u.exam[li]);
  if(isCore&&!u.open){panel.innerHTML=`<h2>${coreTitle(u)}</h2><p class="mut">${r.name}・${u.un}</p><p>🔒 這座島其他的關都過關（至少 1 星），島心試煉就會開放。</p><p><b>還差 ${u.left} 關</b></p>
     <p class="mut">島心試煉七盞全金，就能打開這座島的寶箱。</p>`;return}
  const kps=bk?bk.kps.filter(k=>isCore&&u.virt?u.coreLv.includes(k.level):k.level===u.codes[li]):[];
  /* 換載具接續：存檔裡有這一關答到一半的 mid → 「繼續上次（第 N 題）」 */
  const rs=APP.rec()&&ok&&m.mid&&m.mid.k===u.keys[li]?resumeOf(m.mid,bk.questions,u.codes[li],isCore&&u.virt?u.coreLv:null):null;
  panel.innerHTML=`<h2>${isCore?coreTitle(u):u.keys[li]+' '+u.lv[li]}</h2><p class="mut">${r.name}・${u.un}</p>${lx?`<p class="xl">${xTag(lx)}<small>${examTx(u.sem,u.exam[li])||XNOTE[lx]}</small></p>`:''}
   ${rs?`<button class="btn go" id="resume">⏯ 繼續上次（${rs.n>=rs.plan.length?'看結果':'第 '+midSlot(m.mid)+' 題'}）</button> `:''}${ok?`<button class="btn go${rs?' ghost':''}" id="enter">▶ ${rs?'重新開始':'進入這一關'}</button>`:badHTML(r.book)||'<button class="btn go" id="enter" disabled>題目準備中…</button>'}
   <p>${rec[0]?`最高紀錄 ${'★'.repeat(rec[0])+'☆'.repeat(3-rec[0])}・挑戰 ${rec[2]} 次${rec[1]?'・曾經七盞全金':''}`:'還沒挑戰過'}</p>
   ${kps.length?`<h3>${isCore?'這座島':'這一關'}的學習重點</h3><ul>${kps.map(k=>`<li>${esc(k.name)}</li>`).join('')}</ul>`:''}
   <p class="mut">${isCore?(u.virt?'島心試煉從這座島各關抽 7 題；':'')+'7 盞燈全部金燈，就能打開這座島的寶箱'+(u.chest?'（🎁 已打開）':'')+'。':'一關 7 題，答對一題點亮一盞燈；3 盞以上就過關，可以翻一張故事卡。'}</p>`;
  if(!ok){const b=$('#again');if(b)b.onclick=()=>retryBook(r.book);return}
  $('#enter').onclick=()=>G8.open(lvCtx(r,ui,li));if(rs)$('#resume').onclick=()=>G8.open({...lvCtx(r,ui,li),resume:rs})}
function pChest(r,ui){const u=r.units[ui];
  panel.innerHTML=`<h2>${u.un}的寶箱</h2><p><b>島心試煉七盞全金</b>，寶箱就會打開。</p><p class="mut">${u.chest?'🎁 寶箱打開了！':u.open?'💠 島心試煉已經開放，去挑戰吧！':'🔒 島心試煉還沒開放：其他的關還差 '+u.left+' 關過關。'}</p>
   ${u.core>=0&&!u.chest?`<button class="btn go" id="toCore">💠 去島心試煉</button>`:''}`;
  const b=$('#toCore');if(b)b.onclick=()=>go({k:'level',r:r.id,u:ui,l:u.core})}

/* ---------- 快速前往列、接著玩、今日任務 ---------- */
/* 有哪些鈕由題本決定：地圖上沒有位置的科目（自然、英語）也一定排進來，不會整科消失（P4 SPEC §4.4） */
function dockItems(R,tw){const T=R.reduce((a,r)=>a+r.done,0),A=R.reduce((a,r)=>a+r.total,0),pc=(a,b)=>b?Math.round(a/b*100):0;
  return[{k:'world',ic:'全',t:'全島',s:'整張地圖',c:'#2f7775',p:100},{k:'castle',ic:'城',t:'皇城',s:T+'／'+A+' 關',c:'#3f5f95',p:pc(T,A)},
    ...R.map(r=>({k:r.id,reg:1,ic:r.subj[0],t:r.subj,s:r.done+'／'+r.total+' 關',c:r.ui,p:pc(r.done,r.total)})),
    ...(tw?[{k:'tower',ic:'塔',t:'百鍊之塔',s:tw.n?tw.p+'／'+tw.n+' 層':'基本功',c:'#6a50b5',p:pc(tw.p,tw.n)}]:[])]}
function drawNav(){const dock=$('#dock'),it=dockItems(R,TWR.on()?TWR.sum():null),h=it.map(d=>`<button data-k="${d.k}"${d.reg?' data-reg="1"':''} style="--c:${d.c};--p:${d.p}" aria-label="${d.t}，${d.s}"><span class="rg">${d.ic}</span><span>${d.t}<small>${d.s}</small></span></button>`).join('');
  if(dock._h!==h){const x=dock.scrollLeft;dock._h=h;dock.innerHTML=h;dock.scrollLeft=x;dock.querySelectorAll('button').forEach(b=>b.onclick=()=>go(b.dataset.reg?{k:'region',r:b.dataset.k}:{k:b.dataset.k}))}
  const cur=view.r||view.k;dock.querySelectorAll('button').forEach(b=>{const on=b.dataset.k===cur;if(on&&b.getAttribute('aria-current')!=='true'&&dock.scrollWidth>dock.clientWidth)dock.scrollLeft=b.offsetLeft-(dock.clientWidth-b.offsetWidth)/2;b.setAttribute('aria-current',on)});
  const n=findNext(),b=$('#next'),t=$('#today'),d=APP.rec()?Math.min(APP.me.today.done.length,3):-1;
  b.hidden=!n;if(n){b.innerHTML=`<b>接著玩：${n.un}</b><small>${n.lt}${MAP.flat?'':'，貓頭鷹在那裡等你'}</small>`;b.onclick=()=>go({k:'level',r:n.r,u:n.u,l:n.l})}
  t.hidden=d<0;t.innerHTML=`今日任務<b>${d}／3</b>`;t.onclick=()=>go({k:'castle'});
  $('#go').hidden=view.k!=='world'||(!n&&d<0)}
/* 內容有變時重畫（題本到了、進度拉回、作答完）：手指還按著就等放開再畫，免得正要點的按鈕被換掉 */
let pressing=false,due=false;
addEventListener('pointerdown',()=>{pressing=true},true);
for(const e of['pointerup','pointercancel'])addEventListener(e,()=>setTimeout(()=>{pressing=false;if(due){due=false;refresh()}},80),true);
/* 題本一本一本到：150 毫秒內的合併成一次重畫，不跟 3D 準備搶時間 */
let soonT=0;function refreshSoon(){clearTimeout(soonT);soonT=setTimeout(refresh,150)}
function refresh(){if(!BOOTED)return;clearTimeout(soonT);if(pressing){due=true;return}go(view,true)}

/* ---------- 小提示、詢問、浮窗 ---------- */
let toastT=0;function toast(s){const t=$('#toast');t.textContent=s;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,3200)}
function ask(q,yes,no,fn){const a=$('#ask');a.innerHTML=`<p>${q}</p><div class="foot2"><button class="btn" data-y>${yes}</button><button class="btn ghost" data-n>${no}</button></div>`;a.hidden=false;a.querySelector('[data-y]').onclick=()=>{a.hidden=true;fn()};a.querySelector('[data-n]').onclick=()=>{a.hidden=true}}
function pop(id,on){for(const k of['set','who'])$('#'+k).hidden=!(k===id&&on);$('#gear').setAttribute('aria-expanded',id==='set'&&on)}
addEventListener('pointerdown',e=>{if(!e.target.closest('.pop,#gear,#acct'))pop('',false)},true);
/* ⚙️ 設定：季節、時間（寬螢幕攤在工具列）、平面地圖、背景音樂、今天的節氣 */
const SEG={season:[['spring','春'],['summer','夏'],['autumn','秋'],['winter','冬']],time:[['day','白天'],['dusk','黃昏'],['night','夜晚']]};
function drawSegs(){document.querySelectorAll('[data-seg]').forEach(g=>{const k=g.dataset.seg;g.innerHTML=SEG[k].map(x=>`<button data-v="${x[0]}" aria-pressed="${MAP[k]===x[0]}">${x[1]}</button>`).join('');
  g.querySelectorAll('button').forEach(b=>b.onclick=()=>{MAP.look(k,b.dataset.v);drawSegs()})})}
function drawSet(){const s=$('#set'),on=MUS.state().on;s.innerHTML=`<h2>⚙️ 設定</h2><p class="mut">今天的節氣：<b>${solarTerm(todayStr())}</b></p>
  <div class="only3d"><h3>季節</h3><div class="seg" data-seg="season" role="group" aria-label="季節"></div><h3>時間</h3><div class="seg" data-seg="time" role="group" aria-label="時間"></div><p class="mut">只改這次的畫面，重新開啟會回到現在的季節和白天。</p></div>
  <h3>背景音樂</h3><button class="btn ghost" id="musmap" aria-pressed="${on}">${on?'🎵 音樂：開':'🎵 音樂：關'}</button>
  <h3>地圖</h3><button class="btn ghost" id="flatBtn" aria-pressed="${MAP.flat}">${MAP.flat?'🗺️ 改回 3D 地圖':'🗺️ 改用平面地圖'}</button><p class="mut">地圖跑不順時可以改用平面地圖，會記在這台載具。</p>`;
  drawSegs();$('#musmap').onclick=()=>MUS.toggle();$('#flatBtn').onclick=()=>{pop('',false);MAP.setFlat(!MAP.flat,true)}}
$('#gear').onclick=()=>{const on=$('#set').hidden;if(on)drawSet();pop('set',on)};
$('#sndmap').onclick=()=>G8.setSnd(!G8.snd);

/* ---------- 排行榜：蓋在地圖上的整頁，關掉就回到原來的位置 ---------- */
function tab(id){const on=id==='t4';$('#t4').hidden=!on;if(on){pop('',false);drawBoard();$('#rankX').focus({preventScroll:true})}MAP.sync()}
$('#rankBtn').onclick=()=>tab('t4');$('#rankX').onclick=()=>tab('t1');
addEventListener('keydown',e=>{if(e.key!=='Escape'||$('#dlg')||!$('#g8play').hidden)return;if(!$('#t4').hidden)tab('t1');else pop('',false)});
/* 排行榜（§5.5）：總排行／各科 × 星數／進度／本週星數；只有前 5 名＋自己，只顯示座號 */
const MET={stars:'星數',progress:'進度（完成關數）',weekly:'本週星數'};
async function drawBoard(){const lb=$('#lb');
  if(!APP.rec()||!APP.me.token){lb.innerHTML=`<div class="lock-msg"><b>🏆 登入後才看得到排行榜</b><p>${APP.paused?'自學星圖暫停中，現在只能試玩。':'試玩的成績不會上排行榜。'}</p>${API.url&&!APP.paused?'<button class="btn" id="lbIn">登入</button>':''}</div>`;const b=$('#lbIn');if(b)b.onclick=loginDlg;return}
  const S=API.rk,subs=[...new Set(DATA.index.books.map(b=>b.subject))];
  lb.innerHTML=`<div class="rk"><div class="seg2" role="group" aria-label="範圍">${[['all','總排行'],...subs.map(s=>[s,s])].map(([v,t])=>`<button class="btn${S.scope===v?'':' ghost'}" aria-pressed="${S.scope===v}" data-sc="${esc(v)}">${esc(t)}</button>`).join('')}</div>
   <div class="seg2" role="group" aria-label="排法">${Object.entries(MET).map(([v,t])=>`<button class="btn${S.metric===v?'':' ghost'}" aria-pressed="${S.metric===v}" data-mt="${v}">${t}</button>`).join('')}</div><div id="rkl"><p class="mut">排行榜讀取中…</p></div></div>`;
  lb.querySelectorAll('[data-sc]').forEach(b=>b.onclick=()=>{S.scope=b.dataset.sc;drawBoard()});
  lb.querySelectorAll('[data-mt]').forEach(b=>b.onclick=()=>{S.metric=b.dataset.mt;drawBoard()});
  const want=S.scope+'|'+S.metric,r=await API.rank(),box=$('#rkl');if(!box||want!==S.scope+'|'+S.metric)return;
  if(!r||r.err){box.innerHTML=`<p class="mut">${esc(r?r.err:'請先登入')}</p>`;return}
  const unit=S.metric==='progress'?' 關':' ★',me=APP.me.seat,row=x=>`<tr class="${x.seat===me?'me':''}"><td>${x.rank}</td><td>${seatTxt(x.seat)}${x.seat===me?'（你）':''}</td><td>${x.value}${unit}</td></tr>`;
  const inTop=r.me&&r.top.some(x=>x.seat===r.me.seat);
  box.innerHTML=(r.top.length?`<table class="rkt"><thead><tr><th>名次</th><th>座號</th><th>${MET[S.metric]}</th></tr></thead><tbody>${r.top.map(row).join('')}${r.me&&!inTop?'<tr class="gap"><td colspan="3">⋯</td></tr>'+row(r.me):''}</tbody></table>`:'<p class="mut">還沒有人上榜，闖完一關就會出現。</p>')
   +(r.me?`<p class="cu">${r.me.rank===1?'🥇 你是第一名！':esc(catchUpText(S.metric,r.catchUp))}</p>`:'<p class="mut">你在這個排行還沒有成績，闖完一關就會上榜。</p>')
   +'<p class="mut">只顯示前 5 名和你自己；排行一分鐘更新一次。</p>'}
