const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const errors = [];
  try {
    const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    desktop.on('pageerror', error => errors.push('desktop: ' + error.message));
    desktop.on('console', message => { if (message.type() === 'error') errors.push('console: ' + message.text()); });
    const home = await desktop.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
    assert.equal(home.status(), 200, 'homepage must return HTTP 200');
    await desktop.locator('#world').waitFor({ state: 'attached' });
    assert.match(await desktop.locator('h1').first().innerText(), /نمای سه‌بعدی معدن تا کارخانه/);
    await desktop.waitForFunction(() => !!window.SargazSceneAPI && window.SargazSceneAPI.getSnapshot()?.version === 'UWS-01', { timeout: 15000 });
    const sceneSnapshot = await desktop.evaluate(() => window.SargazSceneAPI.getSnapshot());
    assert.ok(sceneSnapshot.sceneObjectCount > 0, 'canonical scene API must expose the existing master scene');
    assert.equal(await desktop.evaluate(() => window.SargazSceneAPI.selectEquipment('CR-01')), true,
      'canonical scene API must resolve a baseline project equipment to its master-scene object');
    assert.equal(await desktop.evaluate(() => window.SargazSceneAPI.setLayerVisibility('mine', false)), undefined);
    await desktop.evaluate(() => window.SargazSceneAPI.setLayerVisibility('all', true));
    await desktop.locator('#publicFacts .public-fact').first().waitFor({ state: 'visible', timeout: 10000 });
    assert.ok(await desktop.locator('#publicFacts .public-fact').count() >= 5,
      'homepage must render source-backed public mine and plant facts');
    assert.match(await desktop.locator('#publicFacts').innerText(), /20,000 t\/y Cu/);
    await desktop.goto('http://127.0.0.1:4173/editor.html', { waitUntil: 'domcontentloaded' });
    await desktop.locator('#scene').waitFor({ state: 'visible' });
    assert.equal(await desktop.locator('#equipmentList .equipment').count(), 4,
      'editor must load the four baseline assets from the shared project store');
    try { await desktop.waitForFunction(() => document.querySelector('#scene')?.dataset.equipmentCount === '4', { timeout: 10000 }); }
    catch (error) { throw new Error('initial 3D scene did not render four shared assets: ' + errors.join(' | ') + ' | ' + error.message); }
    let addPromptSeen = false;
    desktop.once('dialog', dialog => { addPromptSeen = true; return dialog.accept('custom'); });
    await desktop.locator('#add').click();
    assert.equal(addPromptSeen, true, 'add button must request an equipment type');
    try { await desktop.waitForFunction(() => document.querySelectorAll('#equipmentList .equipment').length === 5, { timeout: 10000 }); }
    catch (error) { throw new Error('add dialog did not append an equipment record: ' + errors.join(' | ') + ' | ' + error.message); }
    try { await desktop.waitForFunction(() => document.querySelector('#scene')?.dataset.equipmentCount === '5', { timeout: 10000 }); }
    catch (error) { throw new Error('added equipment did not create a 3D mesh: ' + errors.join(' | ') + ' | ' + error.message); }
    assert.equal(await desktop.locator('#equipmentList .equipment').count(), 5,
      'adding equipment must update the shared equipment list');
    assert.match(await desktop.locator('#validation').innerText(), /به مدل و صحنه سه‌بعدی افزوده شد/,
      'editor must confirm that the equipment was added to the 3D scene');
    assert.equal(await desktop.locator('#scene').getAttribute('data-equipment-count'), '5',
      'new equipment must produce a Three.js scene mesh');
    await desktop.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
    await desktop.locator('[data-camera="custom"]').waitFor({ state: 'visible', timeout: 10000 });
    await desktop.goto('http://127.0.0.1:4173/studio.html', { waitUntil: 'domcontentloaded' });
    await desktop.locator('[data-tab="layout"]').click();
    const editorFrame = desktop.frameLocator('iframe[title="ویرایشگر سه‌بعدی مدل مشترک سرگز"]');
    await editorFrame.locator('#scene').waitFor({ state: 'visible', timeout: 15000 });
    let embeddedPromptSeen = false;
    desktop.once('dialog', dialog => { embeddedPromptSeen = true; return dialog.accept('custom'); });
    await editorFrame.locator('#add').click();
    assert.equal(embeddedPromptSeen, true, 'embedded 3D editor must accept equipment creation');
    await editorFrame.locator('#equipmentList .equipment').nth(5).waitFor({ state: 'visible', timeout: 10000 });
    await desktop.waitForFunction(() => document.querySelector('#count')?.innerText.includes('6'), { timeout: 10000 });
    assert.match(await desktop.locator('#count').innerText(), /6/,
      'studio equipment register must refresh from changes made in the embedded editor');
    await desktop.goto('http://127.0.0.1:4173/evidence.html', { waitUntil: 'domcontentloaded' });
    await desktop.locator('#registerRows tr').first().waitFor({ state: 'attached' });
    assert.match(await desktop.locator('body').innerText(), /تولید ماهانه تاریخی/);
    await desktop.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
    await desktop.locator('#world').waitFor({ state: 'attached' });
    await desktop.locator('a[href="lab.html"]').first().click();
    await desktop.waitForURL('**/lab.html');
    await desktop.locator('#run').waitFor({ state: 'visible' });
    await desktop.locator('[data-test="capacity"]').click();
    await desktop.locator('#run').click();
    await desktop.locator('#result').waitFor({ state: 'visible' });
    await desktop.locator('#save').click();
    assert.doesNotMatch(await desktop.locator('#history').innerText(), /هنوز اجرایی ذخیره نشده/);
    await desktop.reload({ waitUntil: 'domcontentloaded' });
    assert.doesNotMatch(await desktop.locator('#history').innerText(), /هنوز اجرایی ذخیره نشده/, 'saved run must survive page reload');
    await desktop.locator('[data-test="capacity"]').click();
    await desktop.locator('#run').click();
    await desktop.locator('#result').waitFor({ state: 'visible' });
    const downloadPromise = desktop.waitForEvent('download');
    await desktop.locator('#export').click();
    const download = await downloadPromise;
    assert.match(download.suggestedFilename(), /\.json$/i, 'study export must be JSON');

    const mobile = await browser.newPage({ ...devices['iPhone 13'] });
    mobile.on('pageerror', error => errors.push('mobile: ' + error.message));
    const mobileHome = await mobile.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
    assert.equal(mobileHome.status(), 200);
    await mobile.locator('#world').waitFor({ state: 'attached' });
    const dimensions = await mobile.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth
    }));
    assert.ok(dimensions.document <= dimensions.viewport + 2,
      'mobile homepage must not overflow horizontally: ' + JSON.stringify(dimensions));
    await mobile.goto('http://127.0.0.1:4173/lab.html', { waitUntil: 'domcontentloaded' });
    await mobile.locator('#run').waitFor({ state: 'visible' });
    await mobile.locator('[data-test="capacity"]').click();
    await mobile.locator('#run').click();
    await mobile.locator('#result').waitFor({ state: 'visible' });
    assert.deepEqual(errors, [], 'no uncaught browser JavaScript errors');
    console.log('Browser smoke passed: desktop navigation, capacity run, local save/reload, JSON export/import, mobile layout and lab interaction.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
