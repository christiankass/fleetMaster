const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', error => console.log('PAGE ERROR:', error.message));

  try {
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle', timeout: 30000 });
    
    // Inject fake token
    await page.evaluate(() => {
      localStorage.setItem('accessToken', 'fake-token-123');
      localStorage.setItem('user', JSON.stringify({ id: 1, email: 'admin@admin.com', role: 'admin', nom: 'Admin', prenom: 'Admin' }));
    });
    
    // Reload to go to dashboard
    await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
    
    console.log('Dashboard loaded successfully');
    await page.screenshot({ path: 'dashboard.png', fullPage: true });
    
    const html = await page.content();
    fs.writeFileSync('dashboard.html', html);
  } catch (err) {
    console.log('Navigation error:', err);
  }
  
  await browser.close();
})();
