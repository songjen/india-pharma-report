/* Run against a plain static server: no SPA fallback or URL rewriting. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const prefix = '/india-pharma-report/';
const overlay = process.env.TEST_DATA_ROOT;
const listing = process.env.TEST_LISTING
  ? JSON.parse(fs.readFileSync(process.env.TEST_LISTING, 'utf8'))
  : execFileSync('git', ['-c', 'core.quotepath=false', 'ls-tree', '-r', '--name-only', 'HEAD', 'reports'], { cwd: root, encoding: 'utf8' })
      .trim().split('\n').map(p => ({ name: p.slice('reports/'.length) }));
const output = process.env.TEST_OUTPUT || path.join(root, 'test-results');
fs.mkdirSync(output, { recursive: true });
const results = [], localErrors = [], pageErrors = [], resourceRequests = [];
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (!pathname.startsWith(prefix)) { res.writeHead(404).end(); return; }
  let relative = pathname.slice(prefix.length);
  if (!relative || relative.endsWith('/')) relative += 'index.html';
  let file = path.resolve(root, relative);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  if (!fs.existsSync(file) && overlay) file = path.resolve(overlay, relative);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    res.writeHead(301, {Location: pathname + '/'}).end(); return;
  }
  if (!fs.existsSync(file)) { res.writeHead(404).end(relative); return; }
  const size = fs.statSync(file).size;
  const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.md':'text/plain; charset=utf-8','.mp3':'audio/mpeg'}[path.extname(file)] || 'application/octet-stream';
  const range = req.headers.range?.match(/bytes=(\d+)-(\d*)/);
  if (range) {
    const start = +range[1], end = range[2] ? Math.min(+range[2], size-1) : size-1;
    res.writeHead(206, {'Content-Type':mime,'Content-Length':end-start+1,'Content-Range':`bytes ${start}-${end}/${size}`,'Accept-Ranges':'bytes'});
    fs.createReadStream(file,{start,end}).pipe(res);
  } else {
    res.writeHead(200, {'Content-Type':mime,'Content-Length':size,'Accept-Ranges':'bytes'});
    fs.createReadStream(file).pipe(res);
  }
});
async function test(name, run) {
  await run(); results.push({name, status:'PASS'}); console.log('PASS ' + name);
}
(async () => {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const base = `http://127.0.0.1:${server.address().port}${prefix}`;
  const browser = await chromium.launch({headless:true, channel:'chrome'});
  const context = await browser.newContext({viewport:{width:1440,height:1000}});
  context.on('page', page => {
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(base) && response.status() >= 400) localErrors.push({url:response.url(),status:response.status()});
    });
    page.on('request', request => resourceRequests.push(request.url()));
  });
  await context.route('https://api.github.com/repos/songjen/india-pharma-report/contents/reports', route => route.fulfill({json:listing}));
  if (process.env.TEST_MARKED) await context.route('https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js', route => route.fulfill({path:process.env.TEST_MARKED,contentType:'text/javascript'}));
  // Historical markdown contains production MP3 URLs. Serve identical baseline bytes locally.
  await context.route('https://songjen.github.io/india-pharma-report/audio/**', async route => {
    const local = base + new URL(route.request().url()).pathname.split('/india-pharma-report/')[1];
    const response = await route.fetch({url:local});
    assert.ok(response.ok(), local);
    await route.fulfill({response});
  });
  const page = await context.newPage();
  const names = {india:'印度',russia:'俄罗斯',brazil:'巴西',uscn:'美国对华合规'};
  async function ready(p = page) { await p.waitForFunction(() => /^\d{4}-\d{2}-\d{2}$/.test(document.getElementById('todayDate')?.textContent || '')); }
  async function countryIs(country, p=page) {
    await ready(p);
    assert.equal(await p.locator('#countrySelect').inputValue(),country);
    const title = await p.locator('#mainTitle').textContent();
    const english = (await p.locator('html').getAttribute('lang')) === 'en';
    assert.ok(english ? title.includes({india:'India',russia:'Russia',brazil:'Brazil',uscn:'US–China'}[country]) : title.includes(names[country]),title);
    const links = await p.locator('#historyList a, #todayLink, footer a').evaluateAll(nodes => nodes.map(n=>n.href));
    assert.ok(links.filter(url=>url.includes('viewer.html')).every(url=>new URL(url).pathname===prefix+'viewer.html'));
    for (const url of links.filter(url=>url.includes('viewer.html'))) {
      assert.ok(listing.some(file=>file.name===new URL(url).searchParams.get('file')),url);
    }
    assert.ok(!links.some(url=>/\/(india|russia|brazil|uscn)\/(reports|audio|viewer\.html|assets)/.test(url)));
  }
  try {
    await test('other countries retain their baseline client lists', async () => {
      const vm=require('node:vm'), sandbox={window:{}};
      vm.runInNewContext(fs.readFileSync(path.join(root,'assets/countries.js'),'utf8'),sandbox);
      for(const [lang,file] of [['zh','index.html'],['en','index-en.html']]) {
        const source=execFileSync('git',['show','0519c5624bbe307d31b3ffdf2dcf227505b4aa27:'+file],{cwd:root,encoding:'utf8'});
        const config=source.split('const COUNTRIES = ')[1].split('\n\n  const select')[0].trim().replace(/;$/,'');
        const original=vm.runInNewContext('('+config+')');
        for(const c of ['russia','brazil','uscn']) assert.equal(JSON.stringify(sandbox.window.DAILY_COUNTRIES[lang][c].clients),JSON.stringify(original[c].clients));
      }
    });
    for (const country of Object.keys(names)) {
      for (const language of ['zh','en']) {
        await test(`direct + refresh + index: ${country}/${language}`, async () => {
          const suffix = language==='en' ? '?lang=en' : '';
          assert.equal((await page.goto(base+country+'/'+suffix)).status(),200);
          await countryIs(country); await page.reload(); await countryIs(country);
          await page.goto(base+country+'/index.html'+suffix); await countryIs(country);
          const report = await page.locator('#todayLink').getAttribute('href');
          const reader = await context.newPage(); await reader.goto(report);
          await reader.locator('#content').waitFor({state:'visible'});
          assert.ok((await reader.locator('#content').textContent()).length>1000);
          assert.equal(new URL(await reader.locator('.topbar a').first().getAttribute('href')).pathname,prefix+country+'/');
          await reader.close();
        });
      }
    }
    for (const entry of ['', 'index.html','index-en.html']) await test(`legacy root defaults to India: ${entry || '/'}`, async () => { await page.goto(base+entry); await countryIs('india'); });
    await test('confirmed India client list and dynamic counts in both languages', async () => {
      const expected = ['SUN PHARMA','AUROBINDO',"DR. REDDY'S",'CIPLA','LUPIN','ZYDUS LIFESCIENCES','BIOCON','ALKEM LABORATORIES',"DIVI'S LABORATORIES",'IPCA LABORATORIES','LAURUS LABS','HETERO','GRANULES INDIA','AARTI DRUGS','NEULAND LABS','JUBILANT PHARMOVA','GLAND PHARMA','ALEMBIC PHARMA','OTSUKA CHEMICAL INDIA','AQUATIC REMEDIES','VIRCHOW PETRO CHEMICAL','ANUH PHARMA','LABORATE PHARMACEUTICALS','INNOVA CAPTAB','DALAS BIOTECH','MICRO LABS LTD','MACLEODS PHARMACEUTICALS'];
      for (const lang of ['zh','en']) {
        await page.goto(base+'india/?lang='+lang); await ready();
        assert.deepEqual(await page.locator('#clientsTags span').allTextContents(),expected);
        assert.match(await page.locator('#clientsTitle').textContent(),/27/);
        assert.match(await page.locator('#mainSub').textContent(),/27/);
        // Prove both count displays follow the array, rather than fixed copy.
        await page.evaluate(language=>window.DAILY_COUNTRIES[language].india.clients.push('COUNT TEST'),lang);
        await page.selectOption('#countrySelect','russia'); await ready();
        await page.selectOption('#countrySelect','india'); await ready();
        assert.match(await page.locator('#clientsTitle').textContent(),/28/);
        assert.match(await page.locator('#mainSub').textContent(),/28/);
      }
    });
    await test('neutral update and FX copy across all countries/languages', async () => {
      for (const country of Object.keys(names)) for (const lang of ['zh','en']) {
        await page.goto(base+country+'/?lang='+lang); await ready();
        const text=await page.locator('body').textContent();
        assert.doesNotMatch(text,/每日\s*\d{1,2}:\d{2}|实时汇率|real.time FX|auto.generated daily at|today.s report|今日日报|25\s*家/i);
        assert.match(await page.locator('#mainSub').textContent(),lang==='en'?/dates follow published reports/:/实际日期以已发布日报为准/);
        if(country!=='uscn') assert.match(await page.locator('#mainSub').textContent(),lang==='en'?/conversion basis are specified in each report/:/换算口径以每期日报标注为准/);
      }
    });
    await test('historical latest issue is labelled Latest Report rather than Today', async () => {
      await context.route('https://api.github.com/repos/songjen/india-pharma-report/contents/reports', route=>route.fulfill({json:[{name:'印度医药日报_20000101.md'},{name:'India_Pharma_Daily_20000101.md'}]}));
      for (const lang of ['zh','en']) {
        await page.goto(base+'india/?lang='+lang); await ready();
        assert.equal(await page.locator('#todayDate').textContent(),'2000-01-01');
        assert.equal(await page.locator('.today-badge').textContent(),lang==='zh'?'最新日报':'LATEST REPORT');
        assert.doesNotMatch(await page.locator('.today-card').textContent(),/今日日报|today/i);
      }
      await context.route('https://api.github.com/repos/songjen/india-pharma-report/contents/reports',route=>route.fulfill({json:listing}));
    });
    await test('switch + copied link + back/forward + refresh', async () => {
      await page.goto(base); await ready();
      for (const c of ['russia','brazil','uscn']) { await page.selectOption('#countrySelect',c); await countryIs(c); assert.equal(new URL(page.url()).pathname,prefix+c+'/'); }
      const copied = page.url(), direct = await context.newPage(); await direct.goto(copied); await countryIs('uscn',direct); await direct.close();
      await page.goBack(); await countryIs('brazil'); await page.goBack(); await countryIs('russia'); await page.goBack(); await countryIs('india');
      await page.goForward(); await countryIs('russia'); await page.goForward(); await countryIs('brazil'); await page.reload(); await countryIs('brazil');
    });
    await test('language switch retains country + English country switching/history', async () => {
      await page.goto(base+'russia/'); await ready(); await page.click('#languageEn'); await countryIs('russia');
      assert.equal(new URL(page.url()).searchParams.get('lang'),'en');
      await page.selectOption('#countrySelect','brazil'); await countryIs('brazil');
      assert.equal(new URL(page.url()).searchParams.get('lang'),'en');
      await page.goBack(); await countryIs('russia'); await page.click('#languageZh'); await countryIs('russia'); assert.equal(new URL(page.url()).search,'');
    });
    await test('historical date selector opens root viewer and original markdown', async () => {
      await page.goto(base+'india/'); await ready();
      const value = await page.locator('#dateSelect option').nth(1).getAttribute('value');
      await page.selectOption('#dateSelect',value);
      const opened = page.waitForEvent('popup'); await page.click('#openBtn'); const reader=await opened;
      await reader.locator('#content').waitFor({state:'visible'}); assert.equal(reader.url(),value);
      const raw=await context.request.get(base+'reports/'+encodeURIComponent(new URL(value).searchParams.get('file'))); assert.equal(raw.status(),200);
      await reader.close();
    });
    for (const file of ['印度医药日报_20261216.md','巴西医药日报_20261216.md','印度医药日报_20261215.md','India_Pharma_Daily_20261215.md','巴西医药日报_20261215.md','印度医药日报_20261213.md']) await test('real MP3 playback: '+file, async () => {
      await page.goto(base+'viewer.html?file='+encodeURIComponent(file));
      await page.locator('#content a[href*=".mp3"]').first().waitFor();
      await page.locator('#aAudio').evaluate(audio=>{audio.muted=true;});
      await page.locator('#content a[href*=".mp3"]').first().click();
      await page.waitForFunction(()=>{const a=document.getElementById('aAudio');return a.currentTime>.2 && a.duration>0 && !a.paused && !a.error;},{},{timeout:20000});
      await page.click('#aPlay'); assert.equal(await page.locator('#aAudio').evaluate(a=>a.paused),true);
    });
    await test('missing audio shows explicit status and no player', async () => {
      await page.goto(base+'viewer.html?file='+encodeURIComponent('俄罗斯医药日报_20261210.md'));
      await page.locator('#audioStatus').filter({hasText:'本期暂无音频'}).waitFor();
      assert.equal(await page.locator('#audioBar').isVisible(),false);
    });
    await test('legacy play=1 audio URL remains ready', async () => {
      await page.goto(base+'viewer.html?file='+encodeURIComponent('印度医药日报_20261215.md')+'&play=1');
      await page.waitForFunction(()=>document.getElementById('aAudio').src.endsWith('audio/india_daily_20261215.mp3'));
      assert.ok(await page.locator('#audioBar').isVisible());
    });
    await test('old manifest + raw report + MP3 resources return original bytes', async () => {
      for (const relative of ['daily-manifest.json','reports/印度医药日报_20261215.md','audio/india_daily_20261215.mp3']) {
        const response=await context.request.get(base+relative); assert.equal(response.status(),200);
        const file=fs.existsSync(path.join(root,relative))?path.join(root,relative):path.join(overlay,relative);
        assert.deepEqual(await response.body(),fs.readFileSync(file));
      }
    });
    await test('protected report, audio and manifest contents are unchanged', async () => {
      execFileSync('git',['diff','--exit-code','HEAD','--','reports','audio','daily-manifest.json'],{cwd:root});
      await page.goto(base+'viewer.html?file='+encodeURIComponent('印度医药日报_20261215.md'));
      assert.equal(await page.locator('.topbar a').last().getAttribute('href'),'https://github.com/songjen/india-pharma-report/tree/main/reports');
    });
    await test('rapid switching cannot render stale country data', async () => {
      await context.route('https://api.github.com/repos/songjen/india-pharma-report/contents/reports', async route=>{await new Promise(r=>setTimeout(r,350));await route.fulfill({json:listing});});
      await page.goto(base+'india/');
      for (const c of ['russia','brazil','india','uscn']) await page.selectOption('#countrySelect',c);
      await countryIs('uscn'); assert.ok((await page.locator('#todayLink').getAttribute('href')).includes(encodeURIComponent('美国对华合规')));
    });
    await test('empty archive and API failure disable report link', async () => {
      await context.route('https://api.github.com/repos/songjen/india-pharma-report/contents/reports',route=>route.fulfill({json:[]}));
      await page.goto(base+'uscn/'); await page.locator('#emptyTip').waitFor({state:'visible'}); assert.equal(await page.locator('#todayLink').getAttribute('href'),null);
      await context.route('https://api.github.com/repos/songjen/india-pharma-report/contents/reports',route=>route.fulfill({status:503,body:'Unavailable'}));
      await page.goto(base+'brazil/'); await page.locator('#errBox').waitFor({state:'visible'}); assert.equal(await page.locator('#todayLink').getAttribute('href'),null);
    });
    await test('403 rate-limit and 429 errors never render an empty archive', async () => {
      for (const status of [403,429]) for (const lang of ['zh','en']) {
        await context.route('https://api.github.com/repos/songjen/india-pharma-report/contents/reports',route=>route.fulfill({status,json:{message:'API rate limit exceeded'}}));
        await page.goto(base+'india/?lang='+lang); await page.locator('#errBox').waitFor({state:'visible'});
        assert.match(await page.locator('#errBox').textContent(),new RegExp('HTTP '+status));
        assert.equal(await page.locator('#emptyTip').isVisible(),false);
        assert.equal(await page.locator('#todayLink').getAttribute('href'),null);
        assert.doesNotMatch(await page.locator('#dateSelect').textContent(),/暂无|No archived/i);
      }
    });
    await context.route('https://api.github.com/repos/songjen/india-pharma-report/contents/reports',route=>route.fulfill({json:listing}));
    await test('desktop and mobile share original layout', async () => {
      await page.goto(base+'russia/'); await countryIs('russia'); await page.screenshot({path:path.join(output,'russia-desktop.png'),fullPage:true});
      await page.setViewportSize({width:390,height:844}); await page.goto(base+'brazil/'); await countryIs('brazil');
      const columns=await page.locator('.layout').evaluate(el=>getComputedStyle(el).gridTemplateColumns); assert.ok(!columns.includes(' '),columns);
      const countryBox=await page.locator('.country-selector').boundingBox(), languageBox=await page.locator('.top-switch').boundingBox();
      assert.ok(languageBox.y+languageBox.height<=countryBox.y,'language and country controls must not overlap');
      await page.screenshot({path:path.join(output,'brazil-mobile.png'),fullPage:true});
    });
    if (process.env.TEST_LIVE_API === '1') await test('live GitHub API integration (no listing interception)', async () => {
      await context.unroute('https://api.github.com/repos/songjen/india-pharma-report/contents/reports');
      await page.goto(base+'russia/'); await countryIs('russia');
    });
    await test('no local resource 404, country-prefixed resource requests or JS errors', async () => {
      assert.deepEqual(localErrors,[]); assert.deepEqual(pageErrors,[]);
      assert.ok(!resourceRequests.some(url=>/\/(india|russia|brazil|uscn)\/(reports|audio|viewer\.html|assets|daily-manifest)/.test(url)));
    });
  } catch (error) {
    results.push({name:'FAIL',status:'FAIL',error:error.stack}); console.error(error); process.exitCode=1;
  } finally {
    fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({results,localErrors,pageErrors,resourceRequests},null,2));
    await browser.close(); server.close();
    console.log(`${results.filter(r=>r.status==='PASS').length} checks passed; results: ${output}`);
  }
})();
