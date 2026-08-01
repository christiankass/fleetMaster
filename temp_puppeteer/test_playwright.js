const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', error => console.log('PAGE ERROR:', error.message));

  try {
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle', timeout: 30000 });
    console.log('Page loaded successfully');
    await page.screenshot({ path: 'screenshot.png', fullPage: true });
    console.log('Screenshot saved');
  } catch (err) {
    console.log('Navigation error:', err);
  }
  
  await browser.close();
})();
