import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const baseUrl = process.env.SCREENSHOT_URL ?? 'http://127.0.0.1:4173/'
const chromePath =
  process.env.CHROME_PATH ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const outputDirectory = join(root, 'docs/assets')
const demoPdf = join(root, 'tests/fixtures/generated/demo.pdf')

await mkdir(outputDirectory, { recursive: true })
await mkdir(dirname(demoPdf), { recursive: true })

const server = (await isReachable(baseUrl))
  ? null
  : spawn(
      process.execPath,
      [
        join(root, 'node_modules/vite/bin/vite.js'),
        '--host',
        '127.0.0.1',
        '--port',
        '4173',
      ],
      {
        cwd: root,
        stdio: 'ignore',
        detached: false,
      },
    )

try {
  await waitForUrl(baseUrl)
  const browser = await chromium.launch({
    headless: true,
    executablePath: chromePath,
  })
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1024 },
    deviceScaleFactor: 1,
  })
  const page = await context.newPage()
  const requests = []
  const consoleErrors = []
  page.on('request', (request) => requests.push(request.url()))
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })
  page.on('pageerror', (error) => consoleErrors.push(error.message))

  await page.goto(baseUrl, { waitUntil: 'networkidle' })
  await page.screenshot({
    path: join(outputDirectory, 'app-preview.png'),
    fullPage: true,
  })

  const mobile = await context.newPage()
  await mobile.setViewportSize({ width: 390, height: 844 })
  await mobile.goto(baseUrl, { waitUntil: 'networkidle' })
  await mobile.screenshot({
    path: join(outputDirectory, 'app-mobile.png'),
    fullPage: true,
  })
  await mobile.close()

  const pdf = await createDemoPdf(context)
  await writeFile(demoPdf, pdf)
  await page.locator('input[type="file"]').setInputFiles(demoPdf)
  await page.locator('.page-card').first().waitFor({ timeout: 120_000 })
  await page.locator('.processing-banner .processing-icon.done').waitFor({
    timeout: 120_000,
  })
  await page.screenshot({
    path: join(outputDirectory, 'app-results.png'),
    fullPage: true,
  })

  const nonLocal = requests.filter((url) => {
    if (url.startsWith('data:') || url.startsWith('blob:')) return false
    return !url.startsWith(new URL(baseUrl).origin)
  })

  await browser.close()
  if (consoleErrors.length > 0) {
    throw new Error(`Browser console errors:\n${consoleErrors.join('\n')}`)
  }
  if (nonLocal.length > 0) {
    throw new Error(`Unexpected external runtime request:\n${nonLocal.join('\n')}`)
  }
  console.log('Captured app-preview.png, app-mobile.png, and app-results.png.')
  console.log(`Generated ${demoPdf}.`)
} finally {
  if (server) server.kill('SIGTERM')
}

async function createDemoPdf(context) {
  const font = await readFile(
    join(
      root,
      'node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-arabic-wght-normal.woff2',
    ),
  )
  const fontData = font.toString('base64')
  const html = `<!doctype html>
  <html dir="rtl" lang="fa">
  <head>
  <meta charset="utf-8">
  <style>
    @font-face { font-family: Vazirmatn; src: url(data:font/woff2;base64,${fontData}) format("woff2"); font-weight: 100 900; }
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Vazirmatn, sans-serif; color: #17392f; background: #f6f0e4; }
    .page { width: 210mm; height: 297mm; padding: 21mm 20mm; position: relative; overflow: hidden; }
    .top { display: flex; align-items: center; justify-content: space-between; padding-bottom: 9mm; border-bottom: 1px solid #d8d4c7; }
    .brand { display: flex; align-items: center; gap: 10px; font-size: 12px; font-weight: 700; letter-spacing: .04em; }
    .mark { width: 32px; height: 32px; background: #163d34; border-radius: 8px; display: grid; place-items: center; color: #fffaf0; font-size: 18px; }
    .meta { color: #7a8882; font-size: 9px; }
    h1 { margin: 21mm 0 4mm; font-size: 35px; line-height: 1.25; letter-spacing: -.04em; font-weight: 720; max-width: 155mm; }
    .deck { margin: 0 0 13mm; color: #5f746c; font-size: 14px; line-height: 1.9; max-width: 150mm; }
    .rule { width: 34mm; height: 3px; background: #d8aa4d; border-radius: 3px; margin-bottom: 11mm; }
    .body { display: grid; grid-template-columns: 1fr 49mm; gap: 13mm; }
    h2 { margin: 0 0 4mm; font-size: 17px; font-weight: 680; }
    p { margin: 0 0 5mm; font-size: 11.5px; line-height: 2; color: #405950; text-align: justify; }
    .side { padding: 7mm; background: #163d34; color: #fffaf0; border-radius: 6mm; height: fit-content; }
    .side h3 { margin: 0 0 4mm; font-size: 14px; color: #f2d690; font-weight: 650; }
    .side p { color: #dce5de; font-size: 9px; line-height: 1.8; margin-bottom: 4mm; text-align: right; }
    .metric { padding-top: 4mm; margin-top: 4mm; border-top: 1px solid rgba(255,255,255,.16); }
    .metric strong { display: block; font-size: 24px; color: #fff; }
    .metric span { color: #bfd0c7; font-size: 8px; }
    .footer { position: absolute; bottom: 15mm; left: 20mm; right: 20mm; display: flex; justify-content: space-between; padding-top: 5mm; border-top: 1px solid #d8d4c7; color: #81918b; font-size: 8px; }
  </style>
  </head>
  <body>
    <main class="page">
      <header class="top">
        <div class="brand"><span class="mark">پ</span> بایگانی و اطلاع‌رسانی</div>
        <div class="meta">گزارش داخلی · پاییز ۱۴۰۵ · شماره ۲۴</div>
      </header>
      <h1>راهنمای نگهداری و بازیابی اسناد دیجیتال</h1>
      <p class="deck">این سند نمونه برای ارزیابی خوانایی متن فارسی، حفظ فاصله‌ها و سطرهای پاراگراف در ابزار اصلاح PDF تهیه شده است.</p>
      <div class="rule"></div>
      <div class="body">
        <section>
          <h2>ساختار یک آرشیو قابل جست‌وجو</h2>
          <p>هر سند دیجیتال باید نامی روشن، تاریخ مشخص و شناسه یکتا داشته باشد. متن استخراج‌شده از فایل نیز باید در کنار نسخه اصلی نگهداری شود تا جست‌وجو در سال‌های آینده ممکن بماند.</p>
          <p>پیش از پذیرش یک پرونده، از سالم بودن حروف فارسی، ترتیب کلمات و پیوستگی سطرها اطمینان حاصل کنید. عبارت‌هایی مانند «کپی متن» و «جست‌وجوی واژه» آزمون‌های ساده و کارآمد هستند.</p>
          <p>اگر لایه متنی فایل معیوب باشد، بازسازی خودکار بیشترین اولویت را دارد. اعتبارسنجی تصویری صفحه، پیش از انتشار نسخه نهایی، بخش ضروری فرایند باقی می‌ماند.</p>
          <h2>نگهداری بلندمدت</h2>
          <p>نسخه پشتیبان را در دو محل مستقل نگه دارید و هر سال یک نمونه تصادفی را بازیابی کنید. فرمول‌ها، جدول‌ها و نمودارها را جداگانه بازبینی کنید.</p>
        </section>
        <aside class="side">
          <h3>خلاصه اجرایی</h3>
          <p>متن فارسی باید قابل کپی، جست‌وجو و ویرایش باشد. تصویر صفحه برای بررسی نهایی نگهداری می‌شود.</p>
          <div class="metric"><strong>۱۲۴</strong><span>پرونده نمونه</span></div>
          <div class="metric"><strong>۹۸٪</strong><span>خوانایی متن پیوسته</span></div>
          <div class="metric"><strong>۷</strong><span>گام کنترل کیفیت</span></div>
        </aside>
      </div>
      <footer class="footer"><span>نسخه آزمایشی برای ارزیابی ابزار</span><span>صفحه ۱ از ۱</span></footer>
    </main>
  </body>
  </html>`

  const page = await context.newPage()
  await page.setContent(html, { waitUntil: 'networkidle' })
  const pdf = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: { top: '0', right: '0', bottom: '0', left: '0' },
  })
  await page.close()
  return pdf
}

async function isReachable(url) {
  try {
    const response = await fetch(url)
    return response.ok
  } catch {
    return false
  }
}

async function waitForUrl(url) {
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    if (await isReachable(url)) return
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error(`Timed out waiting for ${url}`)
}
