const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle', timeout: 30000 });
  const html = await page.content();
  fs.writeFileSync('page_content.html', html);
  
  await browser.close();
})();
