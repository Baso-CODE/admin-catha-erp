import { chromium } from "playwright-core";

/** Only call with escaped, self-contained HTML from standaloneDocumentHtml. */
export async function renderPdf(html: string): Promise<Buffer> {
  const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH || (process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "/usr/bin/chromium");
  const browser = await chromium.launch({ executablePath, headless: true, timeout: 12000, chromiumSandbox: process.env.CHROMIUM_NO_SANDBOX !== "1", args: ["--disable-dev-shm-usage", "--disable-background-networking"] });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const context = await browser.newContext({ javaScriptEnabled: false, serviceWorkers: "block" });
    await context.route("**/*", route => route.abort()); // no remote resources
    const page = await context.newPage();
    await page.setContent(html, { waitUntil: "load", timeout: 10000 });
    const pdf = await Promise.race([
      page.pdf({ format: "A4", preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false, scale: 1 }),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("PDF render timeout")), 15000); }),
    ]);
    if (pdf.length < 5 || pdf.length > 20 * 1024 * 1024 || pdf.subarray(0, 5).toString("ascii") !== "%PDF-") throw new Error("Invalid PDF output");
    return pdf;
  } finally {
    if (timer) clearTimeout(timer);
    await browser.close();
  }
}
