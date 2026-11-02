#!/usr/bin/env node
/**
 * scripts/capture-qa-screenshots.js
 *
 * Automated QA Screenshot Harness using Playwright and local Google Chrome.
 * Captures all inventory screens for mobile and admin across requested viewports and locales.
 *
 * Usage:
 *   node scripts/capture-qa-screenshots.js before
 *   node scripts/capture-qa-screenshots.js after
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const targetPhase = process.argv[2] === 'after' ? 'after' : 'before';
const baseOutDir = path.resolve(__dirname, `../docs/qa-screens/${targetPhase}`);
const adminOutDir = path.join(baseOutDir, 'admin');
const mobileOutDir = path.join(baseOutDir, 'mobile');

fs.mkdirSync(adminOutDir, { recursive: true });
fs.mkdirSync(mobileOutDir, { recursive: true });

const adminDist = path.resolve(__dirname, '../tbi-app/frontend/admin/dist');
const mobileDist = path.resolve(__dirname, '../tbi-app/frontend/mobile/dist');

// Simple static HTTP server for dist directories
function createStaticServer(distDir, port) {
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.ttf': 'font/ttf',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
  };

  const server = http.createServer((req, res) => {
    let reqPath = req.url.split('?')[0];
    if (reqPath === '/' || !path.extname(reqPath)) {
      reqPath = '/index.html';
    }
    const filePath = path.join(distDir, reqPath);

    fs.readFile(filePath, (err, data) => {
      if (err) {
        // SPA fallback to index.html
        fs.readFile(path.join(distDir, 'index.html'), (err2, indexData) => {
          if (err2) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('Not Found');
          } else {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(indexData);
          }
        });
        return;
      }
      const ext = path.extname(filePath);
      const contentType = mimeTypes[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    });
  });

  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      console.log(`[StaticServer] Serving ${distDir} on http://localhost:${port}`);
      resolve(server);
    });
  });
}

async function dismissOverlays(page) {
  try {
    const closeBtn = page.locator('.drawer-close-btn, .modal-close-btn, button:has-text("Close")');
    if (await closeBtn.count() > 0) {
      await closeBtn.first().click({ timeout: 800 }).catch(() => {});
    }
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
  } catch {}
}

async function run() {
  console.log('=====================================================');
  console.log(`TBI QA SCREENSHOT HARNESS — PHASE: ${targetPhase.toUpperCase()}`);
  console.log('=====================================================');

  const adminServer = await createStaticServer(adminDist, 4173);
  const mobileServer = await createStaticServer(mobileDist, 8082);

  // Require Playwright from admin node_modules
  const { chromium } = require(path.resolve(__dirname, '../tbi-app/frontend/admin/node_modules/playwright'));

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
  });

  console.log(`[Playwright] Chrome browser launched (version ${browser.version()})`);

  try {
    // =======================================================
    // 1. ADMIN CONSOLE SCREENSHOTS
    // =======================================================
    console.log('\n--- Capturing Admin Console Screenshots ---');

    const adminViewports = [
      { name: '1920x1080', width: 1920, height: 1080 },
      { name: '1366x768', width: 1366, height: 768 },
      { name: 'narrow_375x812', width: 375, height: 812 },
    ];

    for (const vp of adminViewports) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        locale: 'en-US',
      });
      const page = await context.newPage();

      const safeGoto = async (url) => {
        try {
          await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 10000 });
        } catch (e) {
          console.warn(`[safeGoto] warning navigating to ${url}: ${e.message}`);
        }
      };

      // ADM-04: Dashboard
      await safeGoto('http://localhost:4173/?tab=dashboard');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(adminOutDir, `admin_01_dashboard_${vp.name}.png`) });

      // ADM-05: Live Visits
      await safeGoto('http://localhost:4173/?tab=live-visits');
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(adminOutDir, `admin_02_live_visits_${vp.name}.png`) });

      // ADM-06: Live Visits Drawer
      const visitRow = page.locator('table tbody tr');
      if (await visitRow.count() > 0) {
        await visitRow.first().click().catch(() => {});
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(adminOutDir, `admin_03_live_visit_drawer_${vp.name}.png`) });
        await dismissOverlays(page);
      }

      // ADM-09: Certificates Page
      await safeGoto('http://localhost:4173/?tab=certificates');
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(adminOutDir, `admin_04_certificates_requests_${vp.name}.png`) });

      // ADM-12: Certificate Review Drawer
      const reviewBtn = page.locator('button:has-text("Review")');
      if (await reviewBtn.count() > 0) {
        await reviewBtn.first().click().catch(() => {});
        await page.waitForTimeout(400);
        await page.screenshot({ path: path.join(adminOutDir, `admin_05_certificate_review_drawer_${vp.name}.png`) });
        await dismissOverlays(page);
      }

      // Issued tab
      const issuedTab = page.locator('button:has-text("Issued")');
      if (await issuedTab.count() > 0) {
        await issuedTab.first().click().catch(() => {});
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(adminOutDir, `admin_06_certificates_issued_${vp.name}.png`) });
      }

      // ADM-16: Members Page
      await safeGoto('http://localhost:4173/?tab=members');
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(adminOutDir, `admin_07_members_${vp.name}.png`) });

      // Member profile drawer
      const memberRow = page.locator('table tbody tr');
      if (await memberRow.count() > 0) {
        await memberRow.first().click().catch(() => {});
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(adminOutDir, `admin_08_member_drawer_${vp.name}.png`) });
        await dismissOverlays(page);
      }

      // ADM-19: Verification Page
      await safeGoto('http://localhost:4173/?tab=verification');
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(adminOutDir, `admin_09_verification_queue_${vp.name}.png`) });

      // Verification drawer
      const verRow = page.locator('table tbody tr');
      if (await verRow.count() > 0) {
        await verRow.first().click().catch(() => {});
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(adminOutDir, `admin_10_verification_drawer_${vp.name}.png`) });
        await dismissOverlays(page);
      }

      // ADM-23: Help Requests Page
      await safeGoto('http://localhost:4173/?tab=requests');
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(adminOutDir, `admin_11_requests_${vp.name}.png`) });

      // ADM-25: Visits Page
      await safeGoto('http://localhost:4173/?tab=visits');
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(adminOutDir, `admin_12_visits_${vp.name}.png`) });

      // ADM-27: Donations Page
      await safeGoto('http://localhost:4173/?tab=donations');
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(adminOutDir, `admin_13_donations_${vp.name}.png`) });

      // 80G Receipt modal
      const receiptBtn = page.locator('button:has-text("Receipt"), button:has-text("View Receipt")');
      if (await receiptBtn.count() > 0) {
        await receiptBtn.first().click().catch(() => {});
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(adminOutDir, `admin_14_donation_receipt_modal_${vp.name}.png`) });
        await dismissOverlays(page);
      }

      // ADM-29: Reports Page
      await safeGoto('http://localhost:4173/?tab=reports');
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(adminOutDir, `admin_15_reports_${vp.name}.png`) });

      // ADM-32: Impact Report Page
      await safeGoto('http://localhost:4173/?tab=impact');
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(adminOutDir, `admin_16_impact_report_${vp.name}.png`) });

      await context.close();
      console.log(`  ✓ Captured admin suite at ${vp.name}`);
    }

    // =======================================================
    // 2. MOBILE EXPO WEB SCREENSHOTS
    // =======================================================
    console.log('\n--- Capturing Mobile Application Screenshots ---');

    const mobileConfigs = [
      { name: '360x800_en_scale1.0', width: 360, height: 800, lang: 'en', scale: 1.0 },
      { name: '360x800_hi_scale1.0', width: 360, height: 800, lang: 'hi', scale: 1.0 },
      { name: '412x915_en_scale1.3', width: 412, height: 915, lang: 'en', scale: 1.3 },
      { name: '412x915_hi_scale1.3', width: 412, height: 915, lang: 'hi', scale: 1.3 },
    ];

    for (const cfg of mobileConfigs) {
      const context = await browser.newContext({
        viewport: { width: cfg.width, height: cfg.height },
        locale: cfg.lang === 'hi' ? 'hi-IN' : 'en-IN',
        deviceScaleFactor: 2,
      });
      const page = await context.newPage();

      const safeGoto = async (url) => {
        try {
          await page.goto(url, { waitUntil: 'load', timeout: 10000 });
          await page.waitForTimeout(1400);
        } catch (e) {
          console.warn(`[safeGoto] warning navigating to ${url}: ${e.message}`);
        }
      };

      // MOB-01: Welcome Splash
      await safeGoto(`http://localhost:8082/?auth=welcome&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_01_welcome_${cfg.name}.png`) });

      // MOB-02 / MOB-03: Login Screen
      await safeGoto(`http://localhost:8082/?auth=login&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_02_login_otp_${cfg.name}.png`) });

      // Switch to PIN tab if present
      const pinTab = page.locator('text=Quick PIN').or(page.locator('text=त्वरित पिन'));
      if (await pinTab.count() > 0) {
        await pinTab.first().click().catch(() => {});
        await page.waitForTimeout(400);
        await page.screenshot({ path: path.join(mobileOutDir, `mob_03_login_pin_${cfg.name}.png`) });
      }

      // MOB-04: Register Screen
      await safeGoto(`http://localhost:8082/?auth=register&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_04_register_${cfg.name}.png`) });

      // MOB-17: Volunteer Home
      await safeGoto(`http://localhost:8082/?role=volunteer&tab=home&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_05_volunteer_home_${cfg.name}.png`) });

      // MOB-18: Nearby Requests
      await safeGoto(`http://localhost:8082/?role=volunteer&tab=requests&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_06_nearby_requests_${cfg.name}.png`) });

      // MOB-30: Wallet Screen
      await safeGoto(`http://localhost:8082/?role=volunteer&tab=wallet&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_07_wallet_${cfg.name}.png`) });

      // MOB-53: Donate Screen
      await safeGoto(`http://localhost:8082/?role=volunteer&tab=donate&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_08_donate_${cfg.name}.png`) });

      // MOB-41: Profile Settings Screen
      await safeGoto(`http://localhost:8082/?role=volunteer&tab=profile&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_09_profile_${cfg.name}.png`) });

      // MOB-10: Senior Simple Home
      await safeGoto(`http://localhost:8082/?role=senior&tab=home&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_10_senior_home_${cfg.name}.png`) });

      // MOB-11: Senior Ask For Help Sheet
      const askBtn = page.locator('text=Ask for Help').or(page.locator('text=मदद मांगें'));
      if (await askBtn.count() > 0) {
        await askBtn.first().click().catch(() => {});
        await page.waitForTimeout(500);
        await page.screenshot({ path: path.join(mobileOutDir, `mob_11_senior_ask_help_sheet_${cfg.name}.png`) });
      }

      // MOB-12: Family Home
      await safeGoto(`http://localhost:8082/?role=family&tab=home&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_12_family_home_${cfg.name}.png`) });

      // MOB-22: Active in-progress Visit
      await safeGoto(`http://localhost:8082/?role=volunteer&screen=visit&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_13_in_progress_visit_${cfg.name}.png`) });

      // MOB-20: Map Screen
      await safeGoto(`http://localhost:8082/?role=volunteer&screen=map&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_14_map_screen_${cfg.name}.png`) });

      // MOB-21: Arrival Screen
      await safeGoto(`http://localhost:8082/?role=volunteer&screen=arrival&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_15_arrival_screen_${cfg.name}.png`) });

      // MOB-05: Verification Screen
      await safeGoto(`http://localhost:8082/?role=volunteer&screen=verification&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_16_verification_${cfg.name}.png`) });

      // MOB-44: Trusted Circle Screen
      await safeGoto(`http://localhost:8082/?role=volunteer&screen=trusted_circle&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_17_trusted_circle_${cfg.name}.png`) });

      // MOB-36: Impact Screen
      await safeGoto(`http://localhost:8082/?role=volunteer&screen=impact&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_18_impact_${cfg.name}.png`) });

      // MOB-48: Voice Settings Screen
      await safeGoto(`http://localhost:8082/?role=volunteer&screen=voice&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_19_voice_${cfg.name}.png`) });

      // MOB-38: Notifications Screen
      await safeGoto(`http://localhost:8082/?role=volunteer&screen=notifications&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_20_notifications_${cfg.name}.png`) });

      // MOB-23: SOS Screen
      await safeGoto(`http://localhost:8082/?role=volunteer&screen=sos&lang=${cfg.lang}`);
      await page.screenshot({ path: path.join(mobileOutDir, `mob_21_sos_${cfg.name}.png`) });

      await context.close();
      console.log(`  ✓ Captured mobile suite at ${cfg.name}`);
    }

  } catch (err) {
    console.error('❌ Error during screenshot capture:', err);
  } finally {
    await browser.close();
    adminServer.close();
    mobileServer.close();
    console.log('\n✅ Screenshot capture session completed.');
  }
}

run();
