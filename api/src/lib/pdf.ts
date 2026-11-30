// HTML → PDF for Gmail attachments, with headless Chromium (Debian's package in
// the API image — Dockerfile sets PUPPETEER_EXECUTABLE_PATH). The HTML comes
// from the apps' shared invoice/proposal builder (shared/src/lib/invoiceTemplate
// buildInvoiceHtml), so the PDF matches what the phone app produces.
// One browser is kept warm and reused; each render gets its own page.

import puppeteer, { type Browser } from 'puppeteer-core';

let browserPromise: Promise<Browser> | null = null;

function executablePath(): string {
  return process.env.PUPPETEER_EXECUTABLE_PATH
    ?? (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/chromium');
}

function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
    browserPromise = puppeteer.launch({
      executablePath: executablePath(),
      headless: true,
      // Cloud Run: no sandbox namespaces; /dev/shm is tiny.
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--font-render-hinting=none'],
    }).then(b => {
      b.on('disconnected', () => { browserPromise = null; });
      return b;
    }).catch(e => { browserPromise = null; throw e; });
  }
  return browserPromise;
}

export async function htmlToPdf(html: string): Promise<Buffer> {
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    // The invoice HTML is ours, but it's posted by the client: no scripts run,
    // and only the remote logo / fonts load. 20 s cap so a dead image can't hang the send.
    await page.setJavaScriptEnabled(false);
    await page.setContent(html, { waitUntil: 'load', timeout: 20_000 });
    const pdf = await page.pdf({ format: 'Letter', printBackground: true, preferCSSPageSize: true });
    return Buffer.from(pdf);
  } finally {
    await page.close().catch(() => {});
  }
}
