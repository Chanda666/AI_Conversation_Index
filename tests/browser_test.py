"""Chromium browser tests with release scripts injected into local mock DOM; no actual account access."""
import asyncio,json,tempfile,time,sys
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]
HTML='''<!doctype html><meta charset=utf-8><style>body{margin:0;font:16px Arial}main{width:65vw}.sc{height:510px;overflow:auto;display:flex;flex-direction:column;overflow-anchor:none}#inner{position:relative;flex-shrink:0;width:100%}.row{position:absolute;left:0;right:0;box-sizing:border-box;padding:10px 25px;display:flex;flex-direction:column;gap:14px}.user{min-height:46px;background:#e7eff5;padding:9px}.assistant{flex:1;min-height:50px;padding:9px}.loader{position:absolute;top:0;left:0;width:100%;height:28px;background:#ddd;z-index:3}</style><main><div id=scroll class=sc data-app-action-timeline-scroll role=region><div id=inner></div></div></main><script>
const cfg=CONFIG, sc=document.querySelector('#scroll'), inner=document.querySelector('#inner');
if(cfg.gem){sc.removeAttribute('data-app-action-timeline-scroll');sc.id='chat-history';sc.classList.add('chat-history');}if(cfg.reverse)sc.style.flexDirection='column-reverse';
let start=cfg.n-cfg.initial,loading=false,blocked=!!cfg.blocked,gen=0,oldWindow='',loads=0,scrolls=0;const H=cfg.h||220;
const max=()=>Math.max(0,sc.scrollHeight-sc.clientHeight),y=()=>cfg.reverse?max()+sc.scrollTop:sc.scrollTop;
function move(v){sc.scrollTop=cfg.reverse?v-max():v;}
function qtext(i){return i===4||i===5?'真正重复的问题':'问题 '+(i+1)+'：完整索引测试';}
function makeRow(i){const d=document.createElement('section');d.className='row'+(cfg.gem?' conversation-container':'');d.style.top=(i-start)*H+'px';d.style.height=H+'px';d.dataset.i=i;
if(cfg.gem)d.id='r_'+i;else if(!cfg.weak||i%3!==1||gen>=2){if(gen%2===0)d.dataset.turnKey='turn-'+i;}
let u=document.createElement(cfg.gem?'user-query':'div');u.className='user';if(cfg.gem){u.innerHTML='<div class="query-text"></div>';u.firstChild.textContent=qtext(i);}else{u.dataset.userMessageBubble='true';u.dataset.messageAuthorRole='user';u.textContent=qtext(i);if(!cfg.weak||i%3!==1||gen>=2){if(gen%2===1||gen>=2)u.dataset.messageId='u-'+i;}}
let a=document.createElement(cfg.gem?'model-response':'div');a.className='assistant';if(cfg.gem){a.innerHTML='<message-content></message-content>';a.firstChild.id='message-content-id-r_'+i;a.firstChild.textContent='回复 '+(i+1);}else{a.dataset.messageAuthorRole='assistant';a.dataset.messageId='a-'+i;a.textContent='回复 '+(i+1);}d.append(u,a);return d;}
function render(force=false){const yy=y();let lo=cfg.virtual?Math.max(start,start+Math.floor(yy/H)-2):start,hi=cfg.virtual?Math.min(cfg.n,start+Math.ceil((yy+sc.clientHeight)/H)+2):cfg.n;const key=lo+':'+hi+':'+gen+':'+loading;if(key===oldWindow&&!force)return;oldWindow=key;const f=document.createDocumentFragment();for(let i=lo;i<hi;i++)f.append(makeRow(i));if(loading){let l=document.createElement('div');l.className='loader';l.dataset.testid='history-loading';l.textContent='Loading history';f.append(l);}inner.replaceChildren(f);}
function load(){if(loading||start===0)return;loading=true;render(true);if(blocked)return;setTimeout(()=>{const yy=y(),prev=start;start=Math.max(0,start-5);inner.style.height=(cfg.n-start)*H+'px';loading=false;loads++;oldWindow='';move(yy+(prev-start)*H);render(true);},300);}
sc.addEventListener('scroll',()=>{scrolls++;render();if(y()<5)load();});window.fixture={get start(){return start},get loads(){return loads},get scrolls(){return scrolls},get y(){return y()},get max(){return max()},remount(){gen++;render(true)},release(){blocked=false;loading=false;render(true);load();},move,config:cfg};inner.style.height=(cfg.n-start)*H+'px';move(max());render(true);
</script>'''
async def counts(p):return tuple([int(await p.locator('#'+k).inner_text()) for k in ['total','qcount','acount']])
async def done(p,timeout=30000):await p.locator('#stop:disabled').wait_for(timeout=timeout)
async def manual(p):await p.locator('#scan').click();await p.locator('#stop:enabled').wait_for(timeout=4000);await done(p)
async def full(page,p):
    assert await counts(p)==(24,12,12),await counts(p)
    assert not await p.locator('#auto').is_checked()
    before=await page.evaluate('fixture.y');await page.wait_for_timeout(1000);assert abs(await page.evaluate('fixture.y')-before)<2
    for _ in range(3):
        await page.evaluate('fixture.remount()');await page.wait_for_timeout(850);assert await counts(p)==(24,12,12),await counts(p)
    assert await p.locator('.entry').filter(has_text='真正重复的问题').count()==2
    t=time.monotonic();await manual(p);assert time.monotonic()-t<9;assert await counts(p)==(24,12,12),await counts(p)
    assert '稳定' in await p.locator('#status').inner_text(),await p.locator('#status').inner_text()
    await p.locator('.entry').first.locator('.item').click();await done(p,15000);assert await page.evaluate('fixture.y')<100
async def paged(page,p):
    await manual(p);assert await page.evaluate('fixture.start')==0,await page.evaluate('fixture.start')
    assert await counts(p)==(46,23,23),(await counts(p),await p.locator('#status').inner_text())
    assert '稳定' in await p.locator('#status').inner_text(),await p.locator('#status').inner_text()
    assert await p.locator('.entry').filter(has_text='真正重复的问题').count()==2
    await p.locator('.entry').first.locator('.item').click();await done(p,15000);assert await page.evaluate('fixture.y')<100,(await page.evaluate('fixture.y'),await p.locator('#status').inner_text())
    await p.locator('.entry').nth(12).locator('.item').click();await done(p,15000);assert await page.evaluate('Math.abs(fixture.y-12*(fixture.config.h||220))<550')
async def slow(page,p):
    t=time.monotonic();await manual(p);elapsed=time.monotonic()-t;assert elapsed<10,elapsed
    assert '加载过慢' in await p.locator('#status').inner_text(),await p.locator('#status').inner_text()
    assert await p.locator('#scan').inner_text()=='继续补扫';assert await page.evaluate('fixture.scrolls')<10
    await page.evaluate('fixture.release()');await page.wait_for_timeout(650);await manual(p);assert await counts(p)==(24,12,12),(await counts(p),await p.locator('#status').inner_text())
async def resume(page,p):
    await p.locator('#auto').check();await p.locator('#stop:enabled').wait_for(timeout=6000);t=time.monotonic();await done(p,12000);assert time.monotonic()-t<10
    assert await p.locator('#scan').inner_text()=='继续补扫';n=await counts(p);assert 0<n[1]<80,n
    await p.locator('#scan').click();await p.locator('#stop:enabled').wait_for();await page.wait_for_timeout(750);await p.locator('#stop').click();await done(p,1500);assert (await counts(p))[1]>=n[1]
    for _ in range(3):
        if '本地扫描已稳定' in await p.locator('#status').inner_text():break
        await manual(p)
    assert await counts(p)==(160,80,80),(await counts(p),await p.locator('#status').inner_text())
    assert '本地扫描已稳定' in await p.locator('#status').inner_text(),await p.locator('#status').inner_text()
async def scenario(pw,name,cfg,fn):
    with tempfile.TemporaryDirectory(prefix='aci-test-') as tmp:
        context=await pw.chromium.launch_persistent_context(tmp,executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage',f'--disable-extensions-except={ROOT}',f'--load-extension={ROOT}'],viewport={'width':1250,'height':760})
        try:
            page=context.pages[0];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            url='https://gemini.google.com/app/fixture' if cfg.get('gem') else 'https://chatgpt.com/c/fixture'
            await context.route('**/*',lambda route:route.abort())
            await page.set_content(HTML.replace('CONFIG',json.dumps(cfg)));await page.add_script_tag(path=str(ROOT/'index-core.js'));await page.add_script_tag(content=(ROOT/'content.js').read_text().replace("const gemini=location.hostname==='gemini.google.com';", 'const gemini='+str(bool(cfg.get('gem'))).lower()+';'));panel=page.locator('#aci-root');await panel.wait_for(timeout=12000)
            await page.wait_for_function("Number(document.querySelector('#aci-root')?.shadowRoot?.querySelector('#qcount')?.textContent)>0",timeout=10000)
            await fn(page,panel);assert not errors,errors;print('PASS',name,flush=True)
        finally:await context.close()
async def main():
    jobs=[('remount + identical questions + passive mode',dict(n=12,initial=12,weak=True),full),('ChatGPT virtual paged',dict(n=23,initial=7,virtual=True),paged),('ChatGPT reverse virtual paged',dict(n=23,initial=7,virtual=True,reverse=True),paged),('Gemini paged',dict(n=23,initial=7,gem=True),paged),('slow loader bounded and resume',dict(n=12,initial=6,virtual=True,blocked=True),slow),('8-second automatic bound + stop + resume',dict(n=80,initial=80,virtual=True,h=630),resume)]
    async with async_playwright() as pw:
        selected=[j for k,j in enumerate(jobs) if not sys.argv[1:] or str(k) in sys.argv[1:]]
        results=await asyncio.gather(*(scenario(pw,*j) for j in selected),return_exceptions=True)
        for j,r in zip(selected,results):
            if isinstance(r,Exception):print('FAIL',j[0],repr(r),flush=True)
        if any(isinstance(r,Exception) for r in results):raise SystemExit(1)
if __name__=='__main__':asyncio.run(main())
