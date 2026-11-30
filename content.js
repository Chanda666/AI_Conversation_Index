/* AI 对话索引 v1.0.0. No network requests; no account or conversation data persisted. */
(() => {
  'use strict';
  if (window.top !== window || document.getElementById('aci-root')) return;
  const {Index,norm}=globalThis.ACI_CORE;
  const gemini=location.hostname==='gemini.google.com';
  const PLATFORM=gemini?'Gemini':'ChatGPT';
  const CHAT_NEW='[data-app-action-timeline-scroll]';
  const GM_SCROLL='infinite-scroller.chat-history,#chat-history,[data-test-id="chat-history-container"]';
  const MSG_CHAT={user:'[data-user-message-bubble="true"],[data-content-search-unit-key$=":user"],[data-chatgpt-search-unit-key$=":user"],[data-message-author-role="user"],[data-turn="user"]',assistant:'[data-content-search-unit-key$=":assistant"],[data-chatgpt-search-unit-key$=":assistant"],[data-message-author-role="assistant"],[data-turn="assistant"]'};
  const MSG_GM={user:'user-query,.query-text,[data-query-text]',assistant:'model-response,.response-content,.model-response-text'};
  const IGNORE='button,[role="button"],svg,script,style,[hidden],[aria-hidden="true"],.sr-only,.visually-hidden,.cdk-visually-hidden,.screen-reader-only,.screen-reader-user-query-label,.screen-reader-model-response-label,thinking-overlay,model-response-disclaimers,.response-footer';
  const QTEXT='[data-user-message-bubble="true"] .whitespace-pre-wrap,[data-user-message-bubble="true"] [dir="auto"],.query-text,.query-text-line,.user-message-bubble-color .whitespace-pre-wrap,.whitespace-pre-wrap';
  const ATEXT='[data-response-body],message-content,.model-response-text,.markdown-main-panel,.markdown.prose,.response-content';
  const MAX_TIME=15*60*1000, TOP_QUIET=12000, MAX_STEPS=5000;
  let index=new Index(), weakIds=new WeakMap(), weakCounter=0;
  let currentRoute=routeKey(), routeEpoch=0, routeReady=Date.now()+700, autoStarted=false, auto=true;
  let state={phase:'waiting',message:'正在等待对话加载…',details:''}, job=null, collapsed=false, mode='questions', filter='', expanded=new Set(), activeId=null;
  let lastRender=0, renderTimer=0, tickTimer=0, lastItems=[], lastScroller=null, nextAutoAt=0;
  const style=`
:host{all:initial;position:fixed;top:76px;right:12px;z-index:2147483600;display:block;pointer-events:none;font:13px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color-scheme:light dark}
*{box-sizing:border-box}button,input{font:inherit;color:inherit}button{cursor:pointer}button:disabled{cursor:default;opacity:.5}button:focus-visible,input:focus-visible{outline:2px solid #4c9d8f;outline-offset:2px}
.shell{--bg:#fff;--fg:#242a2e;--muted:#69737b;--line:#e3e7e9;--soft:#f5f7f7;--accent:#196d5e;--active:#e6f4ef;color:var(--fg);background:var(--bg);border:1px solid var(--line);border-radius:12px;box-shadow:0 5px 26px #0002;pointer-events:auto;width:340px;max-width:calc(100vw - 24px);max-height:min(80vh,860px);display:flex;flex-direction:column;overflow:hidden}
:host([data-dark]) .shell{--bg:#202225;--fg:#e9ebed;--muted:#a3acb1;--line:#3e4245;--soft:#292d30;--accent:#8ad8c8;--active:#25433e;box-shadow:0 5px 26px #0006}
.header,.metrics,.status,.actions,.search,.tabs,.foot{flex-shrink:0}.header{display:flex;align-items:center;padding:13px 13px 8px;gap:8px}.brand{font-weight:700;font-size:15px;flex:1}.plat{font-size:11px;font-weight:400;color:var(--muted);margin-left:5px}.icon{background:transparent;border:0;color:var(--muted);border-radius:5px;font-size:17px;min-width:26px;line-height:26px;padding:0}.icon:hover{background:var(--soft);color:var(--fg)}
.metrics{display:grid;grid-template-columns:1fr 1fr 1fr;margin:0 12px 9px;border:1px solid var(--line);border-radius:8px;overflow:hidden}.metric{padding:7px 4px;text-align:center}.metric+.metric{border-left:1px solid var(--line)}.num{font-size:20px;font-weight:650;line-height:1.25;font-variant-numeric:tabular-nums}.metric span{font-size:11px;color:var(--muted)}
.status{margin:0 12px 9px;font-size:11.5px;line-height:1.5;color:var(--muted);overflow-wrap:anywhere}.status strong{color:var(--accent);font-weight:600}.status[data-phase=partial] strong,.status[data-phase=error] strong{color:#b57526}:host([data-dark]) .status[data-phase=partial] strong,:host([data-dark]) .status[data-phase=error] strong{color:#f3bf78}
.actions{display:flex;gap:6px;margin:0 12px 9px}.control{border:1px solid var(--line);background:var(--soft);border-radius:6px;padding:6px 8px;white-space:nowrap;font-size:12px}.control.primary{flex:1;color:var(--accent);font-weight:600}.control:hover:not(:disabled){border-color:var(--accent)}
.search{display:flex;gap:6px;margin:0 12px 9px}.search input{width:100%;min-width:0;padding:7px 9px;border:1px solid var(--line);border-radius:7px;background:var(--bg)}.search input::placeholder{color:var(--muted)}.tabs{display:flex;border-bottom:1px solid var(--line);padding:0 12px;gap:12px}.tab{border:0;border-bottom:2px solid transparent;background:none;padding:6px 3px 8px;color:var(--muted);font-size:12px}.tab[aria-selected=true]{color:var(--accent);border-color:var(--accent);font-weight:650}.spacer{flex:1}.count{font-size:11px;color:var(--muted);align-self:center}
.list{flex:1 1 auto;overflow:auto;overscroll-behavior:contain;min-height:0;max-height:55vh;padding:4px 7px 8px;scrollbar-width:thin}.entry{display:flex;align-items:flex-start;gap:3px;border-radius:6px;margin:2px 0}.entry:hover{background:var(--soft)}.entry.active{background:var(--active)}.item{display:flex;align-items:flex-start;gap:8px;min-width:0;flex:1;background:none;border:0;text-align:left;padding:8px 5px;border-radius:6px;line-height:1.45}.tag{color:var(--accent);font-weight:650;font-size:11px;min-width:31px;white-space:nowrap;padding-top:2px;font-variant-numeric:tabular-nums}.entry.answer .tag{color:var(--muted)}.txt{overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;min-width:0;flex:1;white-space:pre-wrap}.entry.expanded .txt{display:block}.expand{font-size:14px;border:0;background:none;color:var(--muted);padding:7px 3px;line-height:1.5;flex-shrink:0}.empty{padding:23px 12px;color:var(--muted);text-align:center;line-height:1.7}.foot{font-size:10.5px;padding:7px 12px;border-top:1px solid var(--line);color:var(--muted)}.foot label{display:flex;gap:5px;align-items:center;cursor:pointer}.foot input{accent-color:var(--accent)}
.pill{display:none;pointer-events:auto;border:1px solid var(--line,#d7e4e0);background:#1c534e;color:#fff;border-radius:10px 0 0 10px;padding:10px 12px;box-shadow:0 3px 12px #0002;font-weight:600}.shell[hidden]{display:none}.pill.visible{display:block}.busy{display:inline-block;width:9px;height:9px;margin-right:4px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
@media(max-width:700px){:host{top:60px;right:6px}.shell{width:min(310px,calc(100vw - 12px));max-height:75vh}.list{max-height:44vh}}
`;
  const host=document.createElement('div');host.id='aci-root';const shadow=host.attachShadow({mode:'open'});
  shadow.innerHTML=`<style>${style}</style><button class="pill" id="pill" aria-label="打开对话索引">索引</button><section class="shell" id="shell" aria-label="AI 对话索引"><header class="header"><div class="brand">对话索引 <span class="plat">${PLATFORM}</span></div><button class="icon" id="collapse" aria-label="收起索引" title="收起">−</button></header><div class="metrics"><div class="metric"><div class="num" id="total">0</div><span>已索引消息</span></div><div class="metric"><div class="num" id="qcount">0</div><span>我的提问</span></div><div class="metric"><div class="num" id="acount">0</div><span>AI 回复</span></div></div><div class="status" id="status" role="status" aria-live="polite"></div><div class="actions"><button class="control primary" id="scan">全量扫描</button><button class="control" id="stop" disabled>停止</button><button class="control" id="latest" title="跳到最近一条消息">最新 ↓</button></div><div class="search"><input id="search" type="search" placeholder="搜索提问 / 回复预览…" autocomplete="off" aria-label="搜索索引"></div><div class="tabs" role="tablist"><button class="tab" id="questions" role="tab" aria-selected="true">全部提问</button><button class="tab" id="all" role="tab" aria-selected="false">全部消息</button><span class="spacer"></span><span class="count" id="shown"></span></div><div class="list" id="list" tabindex="0"></div><footer class="foot"><label><input type="checkbox" id="auto" checked>打开对话后自动补载历史</label><div>仅本地网页扫描 · 不访问账号接口</div></footer></section>`;
  const $=id=>shadow.getElementById(id);
  document.documentElement.appendChild(host);
  function routeKey(){return location.hostname+location.pathname.replace(/\/$/,'');}
  function visibleBox(el){if(!el||!el.isConnected)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden'&&!el.closest('[hidden],[inert],[aria-hidden="true"]');}
  function hasMessages(el){return !!el?.querySelector(gemini?MSG_GM.user+','+MSG_GM.assistant:MSG_CHAT.user+','+MSG_CHAT.assistant);}
  function activeRoot(){
    const nodes=[...document.querySelectorAll(gemini?GM_SCROLL:CHAT_NEW)].filter(visibleBox);
    if(!gemini){const region=nodes.find(x=>x.getAttribute('role')==='region'&&hasMessages(x))||nodes.find(x=>x.getAttribute('role')==='region');if(region)return region;}
    return nodes.find(hasMessages)||nodes[0]||document.querySelector('#thread')||document.querySelector('main')||document.body;
  }
  function scrollable(el){if(!el||el===document.body)return false;let c=getComputedStyle(el);return /(auto|scroll|overlay)/.test(c.overflowY)&&el.clientHeight>80;}
  function getScroller(root=activeRoot()){
    if(!root)return document.scrollingElement;
    if(root.matches?.(gemini?GM_SCROLL:CHAT_NEW)&&scrollable(root))return root;
    let node=root.querySelector(gemini?MSG_GM.user:MSG_CHAT.user)||root;
    for(let p=node;p&&p!==document.body;p=p.parentElement)if(scrollable(p)&&p.clientHeight>Math.min(180,innerHeight*.25))return p;
    if(root.matches?.(gemini?GM_SCROLL:CHAT_NEW)&&root.clientHeight>80)return root;
    return document.scrollingElement;
  }
  function scrollInfo(scroller){
    const isDoc=scroller===document.scrollingElement;
    const max=Math.max(0,scroller.scrollHeight-scroller.clientHeight),rev=!isDoc&&(scroller.scrollTop<-.5||getComputedStyle(scroller).flexDirection==='column-reverse');
    const y=Math.max(0,Math.min(max,rev?max+scroller.scrollTop:scroller.scrollTop));
    const box=isDoc?{top:0,bottom:innerHeight,height:innerHeight}:scroller.getBoundingClientRect();
    return {max,y,h:Math.max(1,scroller.clientHeight),height:scroller.scrollHeight,rev,box};
  }
  function move(scroller,y){const s=scrollInfo(scroller);const target=Math.max(0,Math.min(s.max,y));scroller.scrollTo({top:s.rev?target-s.max:target,behavior:'instant'});}
  function firstAttr(node,name){return node?.getAttribute(name)||node?.querySelector(`[${name}]`)?.getAttribute(name)||node?.closest(`[${name}]`)?.getAttribute(name)||'';}
  function realKey(v){return !!v&&!/^fallback[-_]|^undefined$|^null$/i.test(v);}
  function parseMessageId(s){const uuid=s.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);if(uuid)return uuid[0];const t=s.replace(/[\[\]"']/g,'').split(/[\s,]+/).filter(Boolean)[0];return realKey(t)?t:'';}
  function identity(node,role){
    let k='',turn='';
    if(gemini){
      const c=node.closest('.conversation-container');
      const id=c?.id||'';
      const answer=c?.querySelector('message-content[id^="message-content-id-r_"]')?.id||'';
      if(id&&!/^user-query-content-|^conversation-container-\d+$/.test(id))k=id;
      else if(answer)k=answer.replace('message-content-id-r_','');
      if(k)return {id:role+':'+k,stable:true};
    }else{
      turn=node.closest('[data-turn-key]')?.getAttribute('data-turn-key')||'';
      const search=parseMessageId(firstAttr(node,'data-chatgpt-search-message-ids'));
      const msg=firstAttr(node,'data-message-id');
      const oldTurn=firstAttr(node,'data-turn-id');
      if(role==='user')k=(realKey(turn)?turn:'')||search||msg||oldTurn;
      else k=search||msg||firstAttr(node,'data-dil-source-message-id')||oldTurn;
      if(!k&&realKey(turn)&&role==='assistant'){
        const unit=firstAttr(node,'data-content-search-unit-key'); const part=unit.match(/:(\d+):assistant$/)?.[1]||'0';
        k=turn+':answer:'+part;
      }
      if(realKey(k))return {id:role+':'+k,stable:true};
    }
    if(!weakIds.has(node))weakIds.set(node,++weakCounter);
    return {id:role+':local-'+weakIds.get(node),stable:false};
  }
  function readText(node,role){
    let body=node;
    if(role==='user'){
      if(gemini)body=node.matches('.query-text')?node:node.querySelector('.query-text')||node.querySelector('[data-query-text]')||node;
      else {const bubble=node.matches('[data-user-message-bubble="true"]')?node:node.querySelector('[data-user-message-bubble="true"]');body=bubble||node.querySelector('.user-message-bubble-color')||node.querySelector(QTEXT)||node;}
    }else body=node.querySelector(ATEXT)||node;
    // textContent/TreeWalker also see unpainted content-visibility:auto rows.
    const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT,{acceptNode(n){return n.parentElement?.closest(IGNORE)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;}});
    const parts=[];let size=0,n;const limit=role==='user'?Infinity:600;
    while((n=walker.nextNode())&&size<limit){let t=n.nodeValue||'';if(t.trim()){if(Number.isFinite(limit))t=t.slice(0,Math.max(0,limit-size));parts.push(t);size+=t.length;}}
    let text=norm(parts.join(' '));
    if(role==='assistant'&&size>=limit)text+='…';
    const media=!!node.querySelector('img,video,audio,canvas,[data-testid*="attachment"],.file-preview-container,[data-user-message-bubble="true"] [data-file-id]');
    if(!text&&media){const names=[...node.querySelectorAll('img[alt],[data-file-name]')].map(x=>x.getAttribute('data-file-name')||x.getAttribute('alt')).filter(Boolean).slice(0,5);text=names.length?'[图片/附件] '+names.join('、'):'[图片、附件或其他非文本内容]';}
    if(!text&&role==='user'&&(node.matches('user-query,[data-user-message-bubble="true"]')||node.querySelector('user-query,[data-user-message-bubble="true"]')))text='[无可提取文本的提问]';
    return text;
  }
  function outermost(nodes){const set=new Set(nodes);return nodes.filter(n=>{for(let p=n.parentElement;p;p=p.parentElement)if(set.has(p))return false;return true;});}
  function extract(){
    const root=activeRoot(),scroller=getScroller(root);if(!root||!scroller)return {items:[],scroller:null,info:null};
    const s=scrollInfo(scroller),items=[];const selectors=gemini?MSG_GM:MSG_CHAT;
    for(const role of ['user','assistant']){
      let nodes=outermost([...root.querySelectorAll(selectors[role])].filter(n=>!n.closest('[hidden],[inert],[aria-hidden="true"]')&&!n.closest('[contenteditable="true"]')));
      if(!gemini&&role==='assistant'&&!nodes.length)nodes=outermost([...root.querySelectorAll('[data-turn-key] [data-response-body]')].filter(n=>!n.closest('[hidden],[inert],[aria-hidden="true"]')));
      for(const node of nodes){
        const text=readText(node,role);if(!text)continue;
        const id=identity(node,role),rect=node.getBoundingClientRect();
        items.push({...id,role,text,node,pos:s.y+rect.top-s.box.top,rectTop:rect.top,rectBottom:rect.bottom,rectHeight:rect.height});
      }
    }
    items.sort((a,b)=>a.node===b.node?0:a.node.compareDocumentPosition(b.node)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
    // The scroll axis may be reversed, but transcript units normally retain chronological DOM order.
    // If an alternate layout actually renders DOM rows in reverse order, use measured row geometry.
    let up=0,down=0;
    for(let i=1;i<items.length;i++)if(items[i].rectHeight>0&&items[i-1].rectHeight>0){const delta=items[i].rectTop-items[i-1].rectTop;if(delta>3)down++;else if(delta< -3)up++;}
    if(up>down&&up>0)items.reverse();
    const unique=[],seen=new Set();for(const x of items)if(!seen.has(x.id)){seen.add(x.id);unique.push(x);}
    return {items:unique,scroller,info:s};
  }
  function capture(target=index,adjust=true){
    const res=extract();
    if(res.scroller){target.ingest(res.items,res.info.height,adjust);lastScroller=res.scroller;lastItems=res.items;
      if(!job){const visible=res.items.filter(x=>x.rectHeight>0&&x.rectBottom>res.info.box.top+5&&x.rectTop<res.info.box.bottom-5);if(visible.length){const near=visible.reduce((a,b)=>Math.abs(a.rectTop-res.info.box.top-80)<=Math.abs(b.rectTop-res.info.box.top-80)?a:b);activeId=near.id;}}
    }
    return res;
  }
  function setState(phase,message,details=''){state={phase,message,details};requestRender(true);}
  function requestRender(force=false){if(renderTimer){if(!force)return;clearTimeout(renderTimer);renderTimer=0;}const delay=force?0:Math.max(0,300-(Date.now()-lastRender));renderTimer=setTimeout(()=>{renderTimer=0;render();},delay);}
  function render(){
    lastRender=Date.now();const counts=index.counts(),ordered=index.ordered();
    $('total').textContent=counts.total;$('qcount').textContent=counts.q;$('acount').textContent=counts.a;$('pill').textContent=`索引 ${counts.q}`;
    $('status').dataset.phase=state.phase;$('status').replaceChildren();
    const head=document.createElement('strong');head.textContent=state.message;
    if(job){const busy=document.createElement('span');busy.className='busy';head.prepend(busy);}$('status').append(head);
    const detail=[state.details,counts.weak?`${counts.weak} 条缺少稳定 ID，计数可能不准。`:'',index.conflict?'检测到顺序冲突，建议重扫。':''].filter(Boolean).join(' ');
    if(detail){const d=document.createElement('div');d.textContent=detail;$('status').append(d);}
    $('scan').textContent=job?.kind==='scan'?'正在全量扫描…':state.phase==='partial'?'重新全量扫描':'全量扫描';$('scan').disabled=!!job;
    $('stop').disabled=!job;$('latest').disabled=!counts.total||!!job;
    $('questions').setAttribute('aria-selected',String(mode==='questions'));$('all').setAttribute('aria-selected',String(mode==='all'));
    let q=0,a=0;const needle=norm(filter).toLocaleLowerCase(), rows=[];
    for(let i=0;i<ordered.length;i++){const r=ordered[i];if(r.role==='user')q++;else a++;const tag=r.role==='user'?`Q${q}`:`A${a}`;
      if(mode==='questions'&&r.role!=='user')continue;
      if(needle&&!r.text.toLocaleLowerCase().includes(needle)&&!tag.toLowerCase().includes(needle)&&!String(i+1).includes(needle))continue;
      rows.push({r,tag,num:i+1});}
    $('shown').textContent=`${rows.length} 条`;
    // Reuse an unchanged list while scrolling; text is never interpolated as HTML.
    const sig=JSON.stringify(rows.map(({r,tag,num})=>[r.id,r.text,tag,num,expanded.has(r.id)]));
    if($('list')._sig===sig){for(const e of $('list').querySelectorAll('.entry'))e.classList.toggle('active',e.dataset.id===activeId);return;}
    const oldTop=$('list').scrollTop;const frag=document.createDocumentFragment();
    if(!rows.length){const e=document.createElement('div');e.className='empty';e.textContent=needle?'没有匹配的索引项。':counts.total?'当前筛选没有消息。':'尚未检测到对话消息。打开历史对话，或发送消息后再扫描。';frag.append(e);}
    for(const {r,tag,num} of rows){
      const line=document.createElement('div');line.className=`entry ${r.role==='assistant'?'answer':''}${r.id===activeId?' active':''}${expanded.has(r.id)?' expanded':''}`;line.dataset.id=r.id;
      const button=document.createElement('button');button.className='item';button.type='button';button.title=`第 ${num} 条消息 · ${r.text}`;button.dataset.id=r.id;
      const number=document.createElement('span');number.className='tag';number.textContent=mode==='all'?`${num} · ${tag}`:tag;
      const text=document.createElement('span');text.className='txt';text.textContent=r.text;button.append(number,text);line.append(button);
      if(r.text.length>45){const exp=document.createElement('button');exp.type='button';exp.className='expand';exp.dataset.expand=r.id;exp.title=expanded.has(r.id)?'收起文本':'展开文本';exp.setAttribute('aria-label',exp.title);exp.textContent=expanded.has(r.id)?'▴':'▾';line.append(exp);}
      frag.append(line);
    }
    $('list').replaceChildren(frag);$('list')._sig=sig;$('list').scrollTop=oldTop;
  }
  function abort(reason='已停止'){if(job){job.cancelled=true;job.reason=reason;job=null;setState('partial',reason,'已发现的索引保留，可重新全量扫描。');}}
  function check(j){if(j.cancelled||job!==j||j.epoch!==routeEpoch||routeKey()!==currentRoute)throw new Error('cancelled');if(Date.now()>j.deadline)throw new Error('time_limit');if(document.visibilityState==='hidden')throw new Error('hidden');}
  async function wait(j,ms){await new Promise(r=>setTimeout(r,ms));check(j);}
  function begin(kind){if(job)abort();const j={kind,epoch:routeEpoch,cancelled:false,deadline:Date.now()+(kind==='scan'?MAX_TIME:90000)};job=j;return j;}
  function snap(res){if(!res.info)return null;const s=res.info;const v=res.items.filter(x=>x.rectHeight>0&&x.rectBottom>s.box.top+5&&x.rectTop<s.box.bottom-5);const near=v.length?v.reduce((a,b)=>Math.abs(a.rectTop-s.box.top-60)<Math.abs(b.rectTop-s.box.top-60)?a:b):null;return {id:near?.id,offset:near?near.rectTop-s.box.top:0,y:s.y,max:s.max,atBottom:s.max-s.y<40};}
  function locate(id){const res=extract();return {res,item:res.items.find(x=>x.id===id)};}
  function scrollToItem(res,item,offset=null){
    if(!res.scroller||!item)return;
    const desired=offset===null?Math.min(100,res.info.h*.18):offset;
    move(res.scroller,res.info.y+item.rectTop-res.info.box.top-desired);
  }
  function flash(node){if(!node?.isConnected)return;try{node.animate([{outline:'2px solid #28a88c',outlineOffset:'5px',backgroundColor:'rgba(66,179,153,.15)'},{outline:'2px solid transparent',outlineOffset:'5px',backgroundColor:'transparent'}],{duration:1700,easing:'ease-out'});}catch(_){} }
  function priorLoadButton(scroller){const labels=/^(load (earlier|older|previous) messages|show (earlier|older|previous) messages|加载(更早的|更早|历史|之前的|之前)消息|查看更早消息)$/i;return [...scroller.querySelectorAll('button')].find(b=>visibleBox(b)&&!b.disabled&&labels.test(norm(b.getAttribute('aria-label')||b.textContent))&&b.getBoundingClientRect().top<scrollInfo(scroller).box.top+250);}
  async function goToTopAndPage(j,target){
    let quietSince=Date.now(),lastSize=target.records.size,lastHeight=0,lastFirst='',lastButton=0,buttonKey='',buttonTries=0,lastNudge=0,topHits=0,iterations=0;
    while(true){
      check(j);let res=capture(target);if(!res.scroller)throw new Error('no_scroller');const s=res.info;
      const first=res.items[0]?.id||'';
      if(target.records.size!==lastSize||Math.abs(s.height-lastHeight)>24||first!==lastFirst||s.y>Math.max(20,s.h*.07))quietSince=Date.now();
      lastSize=target.records.size;lastHeight=s.height;lastFirst=first;
      if(s.y<=Math.max(8,s.h*.015)){
        topHits++;
        const signature=first+':'+target.records.size+':'+Math.round(s.height/20);
        if(buttonKey!==signature){buttonKey=signature;buttonTries=0;}
        const button=priorLoadButton(res.scroller);
        if(button&&buttonTries<2&&Date.now()-lastButton>2300){button.click();buttonTries++;lastButton=Date.now();quietSince=Date.now();}
        // Some pagers only fire when a scroll event crosses the top boundary.
        // Briefly move away, then return; this also handles a page that prepends without re-anchoring.
        if(topHits>=2&&s.max>25&&Date.now()-lastNudge>2600){lastNudge=Date.now();move(res.scroller,Math.min(s.max,Math.max(60,s.h*.2)));await wait(j,130);}
      }else topHits=0;
      move(res.scroller,0);
      if(topHits>=4&&Date.now()-quietSince>=TOP_QUIET&&res.items.length){return res;}
      if(++iterations%3===0)setState('scanning','阶段 1/2：正在补载早期历史',`已发现 ${target.counts().q} 个提问；反复触发顶部加载，等待网页返回旧消息。`);
      await wait(j,500);
    }
  }
  function coverageStep(res){
    const {info:s,items}=res;let step=Math.max(60,s.h*.78);
    // Skip only the interior of an already captured, very tall message. Never jump over another message.
    const y=s.box.bottom-10;
    for(const m of items){if(m.rectHeight>0&&m.rectTop<=y&&m.rectBottom>s.box.bottom+s.h*1.6){const next=items.find(x=>x.id!==m.id&&x.rectTop>m.rectTop+3&&x.rectTop<m.rectBottom);if(!next)step=Math.max(step,m.rectBottom-s.box.bottom-s.h*.4);break;}}
    return step;
  }
  async function sweep(j,target){
    const seen=new Set();let loops=0,bottomSince=0,stalls=0,lastY=-1,emptyWindows=0,gap=false,lastCapture=null;
    while(true){
      check(j);const res=capture(target);lastCapture=res;const s=res.info;if(!s)throw new Error('no_scroller');
      for(const m of res.items)seen.add(m.id);
      if(!res.items.length)emptyWindows++;else emptyWindows=0;
      if(emptyWindows>=4)gap=true;
      if(s.max-s.y<8){if(!bottomSince)bottomSince=Date.now();if(Date.now()-bottomSince>1200)break;await wait(j,300);continue;}
      bottomSince=0;
      if(Math.abs(lastY-s.y)<2)stalls++;else stalls=0;
      if(stalls>12)throw new Error('stalled');
      if(++loops>MAX_STEPS)throw new Error('step_limit');lastY=s.y;
      if(loops%4===1)setState('scanning','阶段 2/2：逐段扫描全部消息',`已索引 ${target.counts().total} 条；扫描进度约 ${Math.min(99,Math.round(s.y/Math.max(1,s.max)*100))}%，含未同时挂载的消息。`);
      const step=coverageStep(res),wanted=Math.min(s.max,s.y+step);
      move(res.scroller,wanted);await wait(j,res.items.length?150:350);
      let after=scrollInfo(res.scroller);
      // If lazy height measurement skips over our intended window, revisit it.
      if(after.y>wanted+s.h*.8){move(res.scroller,wanted);await wait(j,200);after=scrollInfo(res.scroller);if(after.y>wanted+s.h*.8)gap=true;}
    }
    return {seen,gap,lastCapture,loops};
  }
  async function seek(j,id,options={}){
    const started=Date.now(),limit=options.limit||35000;let triedTop=false;
    let record=index.records.get(id);if(!record)return false;
    const ordered=index.ordered(),rank=new Map(ordered.map((r,i)=>[r.id,i])),wantedRank=rank.get(id);
    let lo=0,hi=Infinity,attempt=0,lastY=-1,stuck=0,initial=true;
    while(Date.now()-started<limit&&attempt++<95){
      check(j);let {res,item}=locate(id);if(!res.info)return false;
      if(item){scrollToItem(res,item,options.offset??null);await wait(j,180);let hit=locate(id);if(hit.item){
        if(hit.item.rectTop<hit.res.info.box.top-10||hit.item.rectTop>hit.res.info.box.bottom-25){scrollToItem(hit.res,hit.item,options.offset??null);await wait(j,180);hit=locate(id);}
        if(hit.item&&hit.item.rectBottom>hit.res.info.box.top&&hit.item.rectTop<hit.res.info.box.bottom){if(options.highlight!==false)flash(hit.item.node);activeId=id;return true;}
      }}
      const s=res.info;if(initial){initial=false;const scaled=record.pos*(s.height/Math.max(1,index.height||s.height));move(res.scroller,Number.isFinite(scaled)?scaled-s.h*.15:s.max/2);await wait(j,220);continue;}
      const visible=res.items.filter(x=>x.rectHeight>0&&x.rectBottom>s.box.top-30&&x.rectTop<s.box.bottom+30&&rank.has(x.id));
      const ranks=visible.map(x=>rank.get(x.id));const min=ranks.length?Math.min(...ranks):null,max=ranks.length?Math.max(...ranks):null;
      hi=Math.min(hi,s.max);if(min!==null&&wantedRank<min)hi=Math.min(hi,s.y);else if(max!==null&&wantedRank>max)lo=Math.max(lo,s.y);
      let desired;
      if(hi-lo>s.h*.9&&min!==null&&(wantedRank<min||wantedRank>max))desired=(lo+hi)/2;
      else if(min!==null&&wantedRank<min)desired=s.y-s.h*.75;
      else if(max!==null&&wantedRank>max)desired=s.y+s.h*.75;
      else {const sign=attempt%2===0?1:-1;desired=record.pos+sign*Math.ceil(attempt/2)*s.h*.7;}
      if(Math.abs(s.y-lastY)<2)stuck++;else stuck=0;lastY=s.y;
      if((s.y<8&&wantedRank<(min??Infinity)&&!triedTop)||stuck>6){
        if(triedTop&&stuck>6)break;triedTop=true;move(res.scroller,0);await wait(j,1800);lo=0;hi=Infinity;initial=true;stuck=0;continue;
      }
      move(res.scroller,desired);await wait(j,220);
    }
    return false;
  }
  async function restore(j,original){
    if(!original)return;const res=extract();if(!res.info)return;
    if(original.atBottom){move(res.scroller,res.info.max);await wait(j,150);return;}
    if(original.id&&index.records.has(original.id)&&await seek(j,original.id,{offset:original.offset,highlight:false,limit:15000}))return;
    const info=scrollInfo(res.scroller);move(res.scroller,Math.max(0,info.max-(original.max-original.y)));
  }
  async function fullScan(){
    if(job)return;
    const initial=extract();if(!initial.items.length){setState('partial','未识别到当前对话','请等待网页加载完成，再点击全量扫描。');return;}
    const original=snap(initial);const j=begin('scan');autoStarted=true;
    const fresh=new Index();index=fresh;index.ingest(initial.items,initial.info.height,false);expanded.clear();
    setState('scanning','阶段 1/2：正在补载早期历史','扫描会临时滚动对话，结束后尽量恢复原来的阅读位置。');
    let outcome;
    try{
      await goToTopAndPage(j,fresh);check(j);
      const r=extract();move(r.scroller,0);await wait(j,250);
      const result=await sweep(j,fresh);check(j);
      const finalCount=fresh.counts();const missed=[...fresh.records.keys()].filter(id=>!result.seen.has(id)).length;
      const ordered=fresh.ordered();
      const warnings=[];if(missed)warnings.push(`${missed} 条仅在补载阶段出现，未在扫描阶段复核`);if(result.gap)warnings.push('部分滚动窗口未稳定');if(finalCount.weak)warnings.push('部分消息身份不稳定');if(fresh.conflict)warnings.push('顺序存在冲突');if(!ordered.length)warnings.push('未识别到消息');
      setState('scanning','正在恢复原阅读位置…',`已索引 ${finalCount.total} 条消息。`);
      await restore(j,original);check(j);
      outcome=warnings.length?{phase:'partial',message:'扫描结束，完整性未确认',details:warnings.join('；')+'。可再次全量扫描。'}:{phase:'stable',message:'全量扫描稳定',details:'已到达顶部并等待历史加载稳定，随后扫描至底部；网站未提供权威总数，计数为实际索引到的可见消息。'};
    }catch(e){if(j.cancelled||job!==j)return;outcome={phase:'partial',message:e.message==='hidden'?'标签页已切换，扫描暂停':e.message==='time_limit'||e.message==='step_limit'?'达到单次扫描上限':e.message==='stalled'?'网页滚动受阻，扫描暂停':'扫描未完成',details:'已发现的索引保留；请回到对话并重新全量扫描。'};}
    finally{if(job===j){job=null;if(outcome)setState(outcome.phase,outcome.message,outcome.details);}}
  }
  async function jump(id){
    if(!index.records.has(id))return;if(job)abort('扫描已暂停');const previous=state;const j=begin('jump');
    setState('jumping','正在定位消息…','如果消息尚未挂载，会按索引位置重新加载并寻找。');
    try{const ok=await seek(j,id);if(job!==j)return;job=null;if(ok){setState(previous.phase==='stable'?'stable':'partial',previous.phase==='stable'?'全量扫描稳定':'已定位消息',previous.phase==='stable'?previous.details:'索引已保留，可继续全量扫描。');}else setState('partial','暂时未能定位该消息','可能是网页尚未加载、历史分支已改变或页面结构更新，请重新全量扫描。');}
    catch(e){if(job!==j)return;job=null;setState('partial','定位已暂停','请重新点击该索引或全量扫描。');}
  }
  function setCollapsed(v){collapsed=v;$('shell').hidden=v;$('pill').classList.toggle('visible',v);}
  function darkMode(){const dark=document.documentElement.classList.contains('dark')||document.documentElement.dataset.theme==='dark'||document.documentElement.getAttribute('data-color-scheme')==='dark'||getComputedStyle(document.documentElement).colorScheme==='dark'||matchMedia('(prefers-color-scheme: dark)').matches;host.toggleAttribute('data-dark',dark);}
  function resetRoute(){abort('对话已切换');currentRoute=routeKey();routeEpoch++;routeReady=Date.now()+1000;autoStarted=false;nextAutoAt=0;index=new Index();weakIds=new WeakMap();weakCounter=0;expanded.clear();activeId=null;lastItems=[];lastScroller=null;filter='';$('search').value='';setState('waiting','正在等待新对话加载…');}
  function tick(){
    if(routeKey()!==currentRoute)resetRoute();darkMode();
    if(Date.now()<routeReady||job||document.visibilityState==='hidden')return;
    const count=index.records.size,res=capture();const newCount=index.records.size;
    if(res.items.length){
      if(state.phase==='waiting'||state.phase==='error')setState('partial','已索引当前可见消息','历史可能尚未加载；可执行全量扫描。');
      else if(state.phase==='stable'&&newCount>count)setState('partial','发现新消息或新加载的历史','已实时追加；可重新全量扫描核对总数。');
      if(auto&&!autoStarted){if(!nextAutoAt)nextAutoAt=Date.now()+900;if(Date.now()>=nextAutoAt)void fullScan();}
    }
    requestRender();
  }
  $('collapse').addEventListener('click',()=>setCollapsed(true));$('pill').addEventListener('click',()=>setCollapsed(false));
  $('scan').addEventListener('click',()=>void fullScan());$('stop').addEventListener('click',()=>abort('已手动停止'));
  $('auto').addEventListener('change',e=>{auto=e.target.checked;if(!auto&&job?.kind==='scan')abort('自动补载已关闭');if(auto){autoStarted=false;nextAutoAt=0;}});
  $('search').addEventListener('input',e=>{filter=e.target.value;requestRender(true);});
  $('questions').addEventListener('click',()=>{mode='questions';requestRender(true);});$('all').addEventListener('click',()=>{mode='all';requestRender(true);});
  $('latest').addEventListener('click',()=>{const r=extract();if(r.scroller){move(r.scroller,r.info.max);capture();requestRender(true);}});
  $('list').addEventListener('click',e=>{const expand=e.target.closest('[data-expand]');if(expand){const id=expand.dataset.expand;if(expanded.has(id))expanded.delete(id);else expanded.add(id);requestRender(true);return;}const item=e.target.closest('button[data-id]');if(item)void jump(item.dataset.id);});
  // Real user interaction takes priority over programmatic scrolling.
  for(const event of ['wheel','touchstart','pointerdown','keydown'])document.addEventListener(event,e=>{
    if(e.composedPath().includes(host)||!e.isTrusted)return;
    if(job)abort('已暂停，避免干扰你的操作');
    else if(event==='pointerdown'){
      const b=e.target.closest?.('button');const label=norm(b?.getAttribute('aria-label')||b?.title||'');
      if(/(previous response|next response|previous version|next version|edit message|regenerate response|上一条回复|下一条回复|编辑消息|重新生成)/i.test(label)){
        autoStarted=false;nextAutoAt=Date.now()+2000;setState('partial','对话内容可能已改变','将重新扫描当前分支。');
      }
    }
  },{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&job)abort('标签页已切换，扫描暂停');else tick();});
  document.addEventListener('scroll',()=>{if(job)return;if(!tickTimer)tickTimer=setTimeout(()=>{tickTimer=0;tick();},170);},{capture:true,passive:true});
  const observer=new MutationObserver(mutations=>{if(job)return;if(mutations.every(m=>m.target===host||host.contains(m.target)))return;if(!tickTimer)tickTimer=setTimeout(()=>{tickTimer=0;tick();},200);});
  observer.observe(document.body||document.documentElement,{childList:true,subtree:true,characterData:true});
  setInterval(()=>{if(routeKey()!==currentRoute||state.phase==='waiting'||(auto&&!autoStarted&&!job))tick();else darkMode();},850);
  try{chrome.runtime.onMessage.addListener((msg,_,send)=>{if(msg?.type==='aci-toggle'){setCollapsed(!collapsed);send({ok:true});}});}catch(_){}
  darkMode();render();tick();
})();
