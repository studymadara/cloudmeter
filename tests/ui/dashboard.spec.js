'use strict'

const { test, expect } = require('@playwright/test')
const path = require('path')

const SCREENSHOTS = path.resolve(__dirname, 'screenshots')

// ── helpers ───────────────────────────────────────────────────────────────────

async function waitForData(page) {
  // Wait until the total-cost card has real data (not "—")
  await page.waitForFunction(
    () => document.getElementById('total-cost')?.textContent !== '—',
    { timeout: 5000 }
  )
}

async function shot(page, name) {
  await page.screenshot({
    path: path.join(SCREENSHOTS, name),
    fullPage: false,
  })
}

// ── Test 1: empty dashboard ───────────────────────────────────────────────────

test('01 — empty dashboard (no data)', async ({ page }) => {
  // Override /api/projections to return empty before navigating
  await page.route('/api/projections', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        meta: { provider: 'AWS', region: 'us-east-1', targetUsers: 1000, pricingDate: '2025-01', pricingSource: 'static' },
        projections: [],
        summary: { totalProjectedMonthlyCostUsd: 0, anyExceedsBudget: false, warmupMetricsExcluded: 0 },
      }),
    })
  )
  await page.route('/api/stats', route =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ stats: [] }) })
  )

  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await shot(page, '01-empty.png')

  // Empty state panels are visible
  await expect(page.locator('.empty').first()).toBeVisible()
})

// ── Test 2: dashboard with full cost data ─────────────────────────────────────

test('02 — dashboard with full cost data', async ({ page }) => {
  await page.goto('/')
  await waitForData(page)
  // Give chart a moment to render
  await page.waitForTimeout(300)
  await shot(page, '02-with-data.png')

  await expect(page.locator('#total-cost')).not.toHaveText('—')
  await expect(page.locator('#endpoint-count')).toHaveText('2')
})

// ── Test 3: recording state ───────────────────────────────────────────────────

test('03 — after clicking Start Recording', async ({ page }) => {
  await page.goto('/')
  await waitForData(page)

  await page.click('#btn-start')
  await page.waitForTimeout(200)
  await shot(page, '03-recording.png')

  // Toast "Recording started" persists for 2.6s — reliable signal that start was clicked
  await expect(page.locator('#toast')).toHaveClass(/show/)
  await expect(page.locator('#toast')).toContainText('Recording started')
})

// ── Test 4: budget alert ──────────────────────────────────────────────────────

test('04 — budget alert triggered', async ({ page }) => {
  await page.goto('/')
  await waitForData(page)
  await page.waitForTimeout(300)
  await shot(page, '04-budget-alert.png')

  // Budget alerts card should show 1 (one endpoint exceeds budget)
  await expect(page.locator('#budget-alerts')).toHaveText('1')
  await expect(page.locator('#budget-alerts')).toHaveClass(/warn/)
  // Budget flag in table
  await expect(page.locator('.budget-flag').first()).toBeVisible()
})

// ── Test 5: tooltip visible on hover ─────────────────────────────────────────

test('05 — tooltip visible on hover over info icon', async ({ page }) => {
  await page.goto('/')
  await waitForData(page)

  // Hover over the first tip icon in the summary row
  const tipIcon = page.locator('.tip').first()
  await tipIcon.hover()
  await page.waitForTimeout(200)
  await shot(page, '05-tooltip.png')

  await expect(page.locator('#tip-portal')).toBeVisible()
})

// ── Test 6: slider dragged ────────────────────────────────────────────────────

test('06 — cost curve slider at midpoint', async ({ page }) => {
  await page.goto('/')
  await waitForData(page)
  await page.waitForTimeout(300)

  const slider = page.locator('#user-slider')
  const max = await slider.getAttribute('max')
  const mid = Math.floor(parseInt(max, 10) / 2)
  await slider.evaluate((el, v) => {
    el.value = v
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, String(mid))
  await page.waitForTimeout(150)
  await shot(page, '06-curve-slider.png')

  await expect(page.locator('#slider-readout')).toBeVisible()
  await expect(page.locator('#ro-cost')).not.toHaveText('—')
})

// ── Test 7: variance warning ──────────────────────────────────────────────────

test('07 — variance table with high-variance warning', async ({ page }) => {
  await page.goto('/')
  await waitForData(page)
  await page.waitForTimeout(300)
  await shot(page, '07-variance-warning.png')

  await expect(page.locator('.variance-badge.warn').first()).toBeVisible()
})

// ── Test 8: AI chat panel open (aiProvider=anthropic) ────────────────────────

test('08 — AI chat panel open', async ({ page }) => {
  // Override /api/config to return anthropic
  await page.route('/api/config', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ aiProvider: 'anthropic' }),
    })
  )

  await page.goto('/')
  await waitForData(page)
  await page.waitForTimeout(200)

  // Toggle button should be visible when provider is set
  await expect(page.locator('#ai-toggle-btn')).toBeVisible()
  await page.click('#ai-toggle-btn')
  await page.waitForTimeout(150)
  await shot(page, '08-ai-panel.png')

  await expect(page.locator('#ai-panel')).toBeVisible()
  await expect(page.locator('#ai-panel-header')).toContainText('AI Cost Advisor')
})

// ── Test 9: no AI toggle when aiProvider=null ─────────────────────────────────

test('09 — no AI toggle when no provider configured', async ({ page }) => {
  // /api/config is already null (mock-server default without --ai flag)
  await page.goto('/')
  await waitForData(page)
  await page.waitForTimeout(200)
  await shot(page, '09-no-ai.png')

  // Toggle button should be hidden
  await expect(page.locator('#ai-toggle-btn')).toBeHidden()
})
