// Jalankan dari folder app dengan node tests/sisa-browser.mjs.
import { spawn } from "node:child_process";
import { mkdtemp, rm, realpath } from "node:fs/promises";
import { tmpdir } from "node:os";
import { createServer } from "node:net";
import { join, dirname, basename } from "node:path";
import assert from "node:assert/strict";

const profile = await mkdtemp(join(tmpdir(), "sisa-browser-"));
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", "3217"], {
  windowsHide: true, stdio: "ignore",
});
const port = await new Promise((resolve) => {
  const server = createServer();
  server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    server.close(() => resolve(address.port));
  });
});
const chrome = spawn(process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run", `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`, "about:blank",
], { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let socket;
try {
  let serverReady = false;
  for (let n = 0; n < 120; n++) {
    try { if ((await fetch("http://127.0.0.1:3217/sisa/?demo=outlet")).ok) { serverReady = true; break; } } catch {}
    await pause(500);
  }
  if (!serverReady) throw new Error("Server dev tidak siap");
  const origin = `http://127.0.0.1:${port}`;
  let available = false;
  for (let n = 0; n < 100; n++) {
    try { if ((await fetch(`${origin}/json/version`)).ok) { available = true; break; } } catch {}
    await pause(150);
  }
  if (!available) throw new Error("Chrome tidak siap");
  const target = await (await fetch(`${origin}/json/new?about:blank`, { method: "PUT" })).json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, { resolve, reject });
    socket.send(JSON.stringify({ id: n, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const waitForForm = async () => {
    for (let n = 0; n < 120; n++) {
      if (await evaluate('!!document.querySelector("input[data-qty]")')) return;
      await pause(500);
    }
    throw new Error("Form Sisa tidak muncul");
  };
  await send("Network.enable");
  // Pengujian tidak menghubungi database produksi.
  await send("Network.setBlockedURLs", { urls: ["*supabase*"] });
  await send("Page.navigate", { url: "http://127.0.0.1:3217/sisa/?demo=outlet" });
  await waitForForm();
  await evaluate(`(() => {
    const input = document.querySelector("input[data-qty]");
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "210");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  await pause(300);
  assert.equal(await evaluate('document.querySelector("input[data-qty]").value'), "210");
  await evaluate('document.dispatchEvent(new Event("visibilitychange"))');
  await pause(500);
  assert.equal(await evaluate('document.querySelector("input[data-qty]").value'), "210", "Refresh menghapus draf");
  await send("Page.reload");
  await waitForForm();
  for (let n = 0; n < 20 && await evaluate('document.querySelector("input[data-qty]").value') !== "210"; n++) await pause(100);
  assert.equal(await evaluate('document.querySelector("input[data-qty]").value'), "210", "Reload menghapus draf");
  console.log("Lulus: input parsial bertahan saat refresh data dan reload halaman.");
} finally {
  socket?.close();
  chrome.kill();
  server.kill();
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const actual = await realpath(profile).catch(() => null);
  const temp = await realpath(tmpdir());
  if (actual && dirname(actual) === temp && basename(actual).startsWith("sisa-browser-")) {
    await rm(actual, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
  }
}
