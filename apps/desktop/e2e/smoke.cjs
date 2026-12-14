const { _electron } = require('playwright');
const app_ = require('node:path').resolve(__dirname, '..');
const SP = require('node:os').tmpdir() + '/selaras-e2e';
require('node:fs').rmSync(SP, { recursive: true, force: true });
require('node:fs').mkdirSync(SP, { recursive: true });
(async () => {
  const launch = () => _electron.launch({
    executablePath: require(app_ + '/node_modules/electron'),
    args: ['--no-sandbox', '--user-data-dir=' + SP + '/ud', app_],
    env: { ...process.env, NODE_OPTIONS: '' },
  });
  let app = await launch();
  let page = await app.firstWindow();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.getByRole('button', { name: 'Tambah sesi' }).waitFor();
  const add = async (p, t) => {
    await page.getByLabel('Platform').selectOption(p);
    await page.getByLabel('Target').fill(t);
    await page.getByRole('button', { name: 'Tambah sesi' }).click();
  };
  await add('demo', 'panggung-utama');
  await add('demo', 'kolaborasi');
  await add('youtube', 'https://youtu.be/dQw4w9WgXcQ');
  await add('twitch', 'contohchannel');
  await page.waitForTimeout(9000);
  console.log('header:', await page.locator('header').innerText());
  console.log('sidebar:', (await page.locator('aside').first().innerText()).replace(/\n/g, ' | '));
  await page.getByRole('button', { name: /Jeda/ }).click();
  await page.waitForTimeout(500);
  const row = page.locator('.group').nth(6);
  await row.hover(); await row.getByRole('button', { name: 'Tandai' }).click();
  await page.getByRole('button', { name: /Ditandai/ }).click();
  await page.screenshot({ path: SP + '/dark.png' });
  await page.waitForTimeout(2500);
  console.log('paused:', await page.getByRole('button', { name: /Lanjutkan/ }).innerText());
  await page.getByRole('button', { name: /Lanjutkan/ }).click();
  await page.getByRole('button', { name: 'Atur' }).click();
  await page.getByRole('button', { name: /Tema/ }).click();
  await page.getByLabel('Simpan riwayat di komputer ini').click();
  await page.waitForTimeout(2000);
  await page.screenshot({ path: SP + '/light.png' });
  const [pop] = await Promise.all([app.waitForEvent('window'), page.getByRole('button', { name: /Jendela chat/ }).click()]);
  await pop.waitForSelector('.group');
  console.log('popout rows:', await pop.locator('.group').count());
  console.log('isolation:', await page.evaluate(() => ({ require: typeof window.require, process: typeof window.process })));
  await app.close();
  app = await launch(); page = await app.firstWindow();
  await page.waitForSelector('.group');
  console.log('after restart:', await page.locator('header').innerText(), '| theme', await page.evaluate(() => document.documentElement.dataset.theme));
  await page.getByRole('button', { name: 'Akun' }).click();
  console.log('akun:', (await page.locator('aside').first().innerText()).replace(/\n/g, ' | '));
  const metrics = await app.evaluate(({ app }) => app.getAppMetrics().map((m) => [m.type, m.name ?? '', Math.round(m.memory.workingSetSize / 1024)]));
  console.log('mem MB:', JSON.stringify(metrics));
  await page.getByRole('button', { name: 'Overlay', exact: true }).click();
  await page.getByLabel('Aktifkan overlay OBS').click();
  const link = await page.getByLabel('Link overlay').inputValue();
  // Overlay dibuka di jendela terpisah tanpa preload, mirip Browser Source OBS.
  const [obs] = await Promise.all([
    app.waitForEvent('window'),
    app.evaluate(({ BrowserWindow }, url) => {
      new BrowserWindow({ width: 460, height: 640, useContentSize: true, webPreferences: { sandbox: true } }).loadURL(url);
    }, link),
  ]);
  obs.on('pageerror', (e) => errors.push(e.message));
  obs.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await obs.waitForLoadState();
  await obs.locator('.msg').nth(5).waitFor();
  await page.getByRole('button', { name: 'Kirim pesan uji' }).click();
  await obs.getByText('Ini pesan uji overlay').waitFor();
  await obs.screenshot({ path: SP + '/overlay.png', omitBackground: true });
  console.log('overlay rows:', await obs.locator('.msg').count(), '| app:', await page.getByText(/overlay tersambung/).innerText());
  await page.getByRole('button', { name: /Salin link/ }).click();
  console.log('clipboard ok:', (await app.evaluate(({ clipboard }) => clipboard.readText())) === link);
  const name = await obs.locator('.msg .name').last().innerText();
  await page.getByRole('button', { name: /Jeda/ }).click();
  await page.waitForTimeout(500);
  const target = page.locator('.group').nth(6);
  const muted = await target.locator('b').innerText();
  await target.hover(); await target.getByRole('button', { name: 'Bisukan user' }).click();
  await page.waitForTimeout(3000);
  console.log('muted user on overlay:', await obs.locator('.msg .name', { hasText: muted }).count());
  await page.screenshot({ path: SP + '/app-overlay.png' });
  console.log('errors:', errors);
  await app.close();
})().catch((e) => { console.error(e); process.exit(1); });
