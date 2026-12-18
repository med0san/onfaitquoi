import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 640, height: 400 } })).newPage();
for (const [n, u] of [['rick-nocookie', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'], ['ours-yt', 'https://www.youtube.com/embed/kyf5WkG7jtw'], ['ours-watch', 'https://www.youtube.com/watch?v=kyf5WkG7jtw']]) {
  await p.setContent(`<iframe width=600 height=340 src="${u}" referrerpolicy="strict-origin-when-cross-origin"></iframe>`);
  await p.waitForTimeout(5000);
  const f = p.frames()[1]; const t = f ? await f.evaluate(() => document.body.innerText.slice(0, 120)).catch(e => 'x') : 'noframe';
  console.log(n, JSON.stringify(t));
}
await b.close();
