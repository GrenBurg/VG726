/* VG726 — automatische controle van de hele site
 *
 * Opent elke pagina in het Nederlands, Duits en Engels, op een groot scherm en
 * op een telefoon, en klikt de quiz en Melden oefenen door. Meldt:
 *   - JavaScript-fouten
 *   - bestanden of links binnen de site die niet bestaan (404)
 *   - tekst zonder Duitse of Engelse vertaling (zie bewust-onvertaald.json)
 *   - pagina's die op een telefoon breder zijn dan het scherm
 *
 * Draaien:  cd tools/controle && npm install && npx playwright install chromium && node controle.js
 * Op GitHub draait dit vanzelf bij elke push (.github/workflows/controle.yml).
 */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const PAGINAS = ['', 'uitrusting/', 'carpoolkaart/', 'quiz/', 'melden/', 'setboek/', 'reibert/', 'funkgeraet/',
  'downloads/', 'downloads/infobladen/', 'downloads/drukwerken/', 'downloads/kaarten/', 'tarntafel/', 'maps/'];
const TALEN = ['nl', 'de', 'en'];
const SCHERMEN = [{ naam: 'groot scherm', width: 1280, height: 800 }, { naam: 'telefoon', width: 390, height: 844 }];
const BEWUST = JSON.parse(fs.readFileSync(path.join(__dirname, 'bewust-onvertaald.json'), 'utf8'));

/* ---------- kleine webserver, zoals GitHub Pages ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
function server() {
  return new Promise(ok => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split(/[?#]/)[0]);
      let f = path.join(ROOT, p);
      if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) {
        if (!p.endsWith('/')) { res.writeHead(301, { Location: p + '/' }); return res.end(); }
        f = path.join(f, 'index.html');
      }
      if (!fs.existsSync(f)) { res.writeHead(404); return res.end('niet gevonden'); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    }).listen(0, () => ok(s));
  });
}

/* ---------- interacties: tekst die pas na een klik verschijnt ---------- */
const DOORKLIKKEN = {
  'quiz/': async pg => {
    const n = await pg.locator('button.cat').count();
    for (let c = 0; c < n; c++) {
      await pg.locator('button.cat').nth(c).click();
      for (let i = 0; i < 40; i++) {
        const o = pg.locator('button.opt:not([disabled])').first();
        if (await o.count()) await o.click();
        const verder = pg.locator('[data-next],[data-fwd],[data-hand]').first();
        if (await verder.count()) await verder.click(); else break;
      }
      const menu = pg.locator('[data-menu]');
      if (await menu.count()) await menu.click(); else await pg.reload();
    }
  },
  'melden/': async pg => {
    const n = await pg.locator('[role=tab]').count();
    for (let i = 0; i < n; i++) {
      await pg.locator('[role=tab]').nth(i).click();
      for (const id of ['#check', '#show', '#check', '#clear']) await pg.click(id);
    }
  }
};

function bewustOnvertaald(pagina, tekst) {
  const b = BEWUST[pagina];
  return b === '*' || (Array.isArray(b) && b.includes(tekst));
}

(async () => {
  const srv = await server();
  const BASIS = 'http://localhost:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const problemen = [];
  const meld = (waar, wat) => problemen.push(waar + ': ' + wat);
  const linksGezien = new Set();

  for (const scherm of SCHERMEN) for (const taal of TALEN) {
    const ctx = await browser.newContext({ viewport: { width: scherm.width, height: scherm.height }, serviceWorkers: 'block' });
    await ctx.addInitScript(l => { try { localStorage.setItem('vg726.lang', l); } catch (e) {} }, taal);
    for (const pagina of PAGINAS) {
      const waar = `/${pagina} (${taal}, ${scherm.naam})`;
      const pg = await ctx.newPage();
      pg.on('pageerror', e => meld(waar, 'JavaScript-fout: ' + e.message.split('\n')[0]));
      pg.on('response', r => { if (r.url().startsWith(BASIS) && r.status() >= 400) meld(waar, `${r.status()} voor ${r.url().slice(BASIS.length - 1)}`); });
      try {
        await pg.goto(BASIS + pagina, { waitUntil: 'load', timeout: 30000 });
        // niet wachten tot het netwerk stil is: kaarttegels en live verbindingen houden nooit op
        await pg.waitForTimeout(1500);
      } catch (e) { meld(waar, 'pagina laadt niet: ' + e.message.split('\n')[0]); await pg.close(); continue; }
      if (scherm.naam === 'groot scherm' && DOORKLIKKEN[pagina]) {
        try { await DOORKLIKKEN[pagina](pg); } catch (e) { meld(waar, 'doorklikken mislukt: ' + e.message.split('\n')[0]); }
      }
      const info = await pg.evaluate(() => ({
        missing: window.VG726 ? VG726.missing() : [],
        teBreed: document.documentElement.scrollWidth - window.innerWidth,
        links: [...document.querySelectorAll('a[href]')].map(a => a.href)
      }));
      if (taal !== 'nl') for (const m of info.missing) {
        const tekst = m.slice(3);
        if (!bewustOnvertaald(pagina, tekst)) meld(waar, `geen ${taal === 'de' ? 'Duitse' : 'Engelse'} vertaling voor "${tekst}"`);
      }
      if (scherm.naam === 'telefoon' && info.teBreed > 1) meld(waar, `pagina is ${info.teBreed}px breder dan het scherm`);
      for (const l of info.links) if (l.startsWith(BASIS)) linksGezien.add(l.split('#')[0] + '\t' + pagina);
      await pg.close();
    }
    await ctx.close();
  }

  // interne links nalopen
  const gecontroleerd = new Map();
  for (const regel of linksGezien) {
    const [url, pagina] = regel.split('\t');
    if (!gecontroleerd.has(url)) {
      const r = await fetch(url, { redirect: 'follow' }).catch(() => null);
      gecontroleerd.set(url, r ? r.status : 0);
    }
    const st = gecontroleerd.get(url);
    if (st !== 200) meld('/' + pagina, `link naar ${url.slice(BASIS.length - 1)} werkt niet (${st})`);
  }

  await browser.close(); srv.closeAllConnections(); srv.close();
  const uniek = [...new Set(problemen)];
  if (uniek.length) {
    console.log(`\n✗ ${uniek.length} probleem/problemen gevonden:\n`);
    for (const p of uniek) console.log('  - ' + p);
    process.exit(1);
  }
  // expliciet stoppen: open verbindingen houden Node anders in leven
  console.log(`✓ Alles in orde: ${PAGINAS.length} pagina's × ${TALEN.length} talen × ${SCHERMEN.length} schermen, ${gecontroleerd.size} interne links.`);
  process.exit(0);
})();
