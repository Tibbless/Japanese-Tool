const { chromium } = require('playwright');
const dir = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1250, height: 1600 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const [q, name] of [['手紙', 'tegami'], ['晴', 'hare'], ['開ける', 'akeru'], ['学校', 'gakkou'], ['帰る', 'kaeru']]) {
    await page.goto('http://localhost:4173/dictionary?q=' + encodeURIComponent(q));
    await page.waitForTimeout(1200);
    const btn = page.getByRole('button', { name: /conjugation table/ });
    if (await btn.count()) await btn.click();
    await page.locator('.dict-detail').screenshot({ path: `${dir}/d-${name}.png` });
  }
  await page.goto('http://localhost:4173/conjugate');
  await page.locator('select').first().selectOption('5');
  await page.waitForTimeout(500);
  console.log('conj prompt:', await page.locator('.prompt').textContent(), await page.locator('.instruction').textContent());
  console.log('ERRORS', errors);
  await b.close();
})();
