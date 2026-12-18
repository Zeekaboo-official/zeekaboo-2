// PNG versions of the brand marks (needs Playwright + Chromium): node tools/brand/png.cjs
//   public/icons/apple-touch-icon.png (180), icon-192.png, icon-512.png, logo.png (structured data), og-default.png (1200×630)
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const font = fs.readFileSync(path.join(ROOT, 'public/fonts/bricolage-latin.woff2')).toString('base64');
(async () => {
  const b = await chromium.launch();
  const shot = async (w, h, html, out) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await p.setContent(`<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${font})}html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden}svg{display:block;width:100%;height:100%}</style>${html}`);
    await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(ROOT, out), omitBackground: true }); await p.close();
  };
  const icon = read('public/brand/icon.svg');
  await shot(180, 180, `<div style="background:#2443D6">${icon.replace('rx="120"', 'rx="0"')}</div>`, 'public/icons/apple-touch-icon.png');
  await shot(192, 192, icon, 'public/icons/icon-192.png');
  await shot(512, 512, icon, 'public/icons/icon-512.png');
  await shot(600, 600, `<div style="width:600px;height:600px;background:#FFF8EF;display:grid;place-items:center"><div style="width:420px">${read('public/brand/logo-stacked.svg')}</div></div>`, 'public/icons/logo.png');
  await shot(1200, 630, `<div style="position:relative;width:1200px;height:630px;background:#2443D6;overflow:hidden;font-family:B">
    <div style="position:absolute;right:-120px;top:-140px;width:560px;height:560px;border-radius:50%;background:#FF6A55"></div>
    <div style="position:absolute;right:170px;bottom:-200px;width:420px;height:420px;border-radius:50%;background:#FFC93C"></div>
    <div style="position:absolute;right:120px;top:150px;width:300px;height:300px">${read('public/brand/icon-on-dark.svg')}</div>
    <div style="position:absolute;left:80px;top:110px;width:560px">${read('public/brand/wordmark-on-dark.svg')}</div>
    <p style="position:absolute;left:84px;top:290px;margin:0;color:#FFF8EF;font-size:64px;line-height:1.02;font-weight:800;letter-spacing:-0.02em;width:600px">Toys that make<br>every day a<br>little brighter.</p>
    <p style="position:absolute;left:86px;bottom:56px;margin:0;color:#DCE2FF;font-size:24px;font-weight:600">zeekaboo.com · Delivered across Pakistan</p></div>`, 'public/icons/og-default.png');
  await b.close(); console.log('PNG brand files written');
})();
