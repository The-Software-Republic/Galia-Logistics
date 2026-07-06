const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  try {
    console.log('📍 Navigating to ContactsPage...');
    await page.goto('http://localhost:5173/contacts', { waitUntil: 'networkidle', timeout: 30000 });
    
    await page.waitForTimeout(2000);
    
    console.log('📸 Screenshot...');
    await page.screenshot({ path: '/tmp/contacts-page.png', fullPage: true });
    console.log('✅ /tmp/contacts-page.png');
    
    // Checks
    const heroTitle = await page.locator('text=Commercial contacts').isVisible().catch(() => false);
    const searchBox = await page.locator('input[placeholder*="Search"]').isVisible().catch(() => false);
    const statsCards = await page.locator('text=CONTACTOS').isVisible().catch(() => false);
    const pagSizeDropdown = await page.locator('text=15 por página').isVisible().catch(() => false);
    const prevBtn = await page.locator('button:has-text("Prev")').first().isVisible().catch(() => false);
    
    console.log(`\n${heroTitle ? '✅' : '❌'} Hero "Commercial contacts"`);
    console.log(`${searchBox ? '✅' : '❌'} Search box`);
    console.log(`${statsCards ? '❌ WRONG' : '✅ CORRECT'} Stats cards (should be gone): ${statsCards}`);
    console.log(`${pagSizeDropdown ? '❌ WRONG' : '✅ CORRECT'} "15 por página" (should be gone): ${pagSizeDropdown}`);
    console.log(`${prevBtn ? '❌ WRONG' : '✅ CORRECT'} Prev button (should be gone): ${prevBtn}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }

  await browser.close();
})();
