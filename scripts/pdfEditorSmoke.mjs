import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, extname, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { PDFDocument } from 'pdf-lib';

const root = resolve('client/public');
const server = createServer(async (req, res) => {
  if (req.url === '/setup') {
    res.setHeader('Content-Type', 'text/html');
    res.end('<script>localStorage.setItem("seif-offline-account","1");location.replace("/pdf-editor.html?owner=1")</script>');
    return;
  }
  const path = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!path.startsWith(root + '\\') && !path.startsWith(root + '/')) { res.writeHead(403).end(); return; }
  try {
    const data = await readFile(path);
    res.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.bcmap': 'application/octet-stream' })[extname(path)] || 'application/octet-stream');
    res.end(data);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const temp = await mkdtemp(join(tmpdir(), 'seif-pdf-smoke-'));
const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', '--user-data-dir=' + temp, 'http://127.0.0.1:' + port + '/setup',
], { windowsHide: true, stdio: 'ignore' });
let ws;
try {
  let debuggerPort;
  for (let i = 0; i < 100; i++) {
    try { debuggerPort = Number((await readFile(join(temp, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); break; }
    catch { await new Promise(resolve => setTimeout(resolve, 150)); }
  }
  if (!debuggerPort) throw new Error('Edge debug port did not open');
  let target;
  for (let i = 0; i < 100; i++) {
    const tabs = await fetch('http://127.0.0.1:' + debuggerPort + '/json').then(r => r.json());
    target = tabs.find(tab => tab.type === 'page' && tab.url.includes('pdf-editor.html'));
    if (target) break;
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  if (!target) throw new Error('PDF editor did not load');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let sequence = 0;
  const pending = new Map();
  ws.onmessage = event => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const item = pending.get(message.id); pending.delete(message.id);
    message.error ? item.reject(new Error(message.error.message)) : item.resolve(message.result);
  };
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params }));
  });
  const evalInPage = async expression => {
    const result = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  for (let i = 0; i < 40; i++) {
    if (await evalInPage('document.readyState') === 'complete') break;
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  await new Promise(resolve => setTimeout(resolve, 1200));
  const source = await PDFDocument.create();
  source.addPage([450, 550]).drawText('Study question', { x: 60, y: 450 });
  const bytes = await source.save();
  const encoded = Buffer.from(bytes).toString('base64');
  await evalInPage(`(async () => { const data = Uint8Array.from(atob('${encoded}'), c => c.charCodeAt(0)); const file = new File([data], 'study.pdf', {type:'application/pdf'}); const transfer = new DataTransfer(); transfer.items.add(file); const input = document.getElementById('file'); input.files = transfer.files; input.dispatchEvent(new Event('change', {bubbles:true})); return true })()`);
  let status;
  for (let i = 0; i < 80; i++) {
    status = await evalInPage('document.getElementById("status").textContent');
    if (status === 'study.pdf') break;
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  if (status !== 'study.pdf') throw new Error('PDF load failed: ' + status);
  await evalInPage(`(() => { const ink = document.getElementById('ink'); ink.setPointerCapture = () => {}; const rect = ink.getBoundingClientRect(); for (const type of ['pointerdown','pointerup']) ink.dispatchEvent(new PointerEvent(type, { bubbles:true, pointerId:1, clientX:rect.left+rect.width/2, clientY:rect.top+rect.height/2 })); HTMLAnchorElement.prototype.click = function() { window.__savedName = this.download; fetch(this.href).then(r => r.arrayBuffer()).then(buffer => window.__savedPdf = btoa(String.fromCharCode(...new Uint8Array(buffer)))); }; document.getElementById('download').click(); return true })()`);
  let exported;
  for (let i = 0; i < 80; i++) {
    exported = await evalInPage('window.__savedPdf ?? null');
    if (exported) break;
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  if (!exported) throw new Error('Edited PDF not exported: ' + await evalInPage('document.getElementById("status").textContent'));
  const result = await PDFDocument.load(Buffer.from(exported, 'base64'));
  const name = await evalInPage('window.__savedName');
  if (result.getPageCount() !== 1 || !name.endsWith('-معدّل.pdf') || Buffer.from(exported, 'base64').length <= bytes.length)
    throw new Error('Exported PDF is missing the annotation or has a wrong name');
  process.stdout.write('PDF editor smoke passed: opened, annotated, exported valid PDF (' + name + ')\n');
} finally {
  ws?.close(); edge.kill(); server.close();
  if (resolve(temp).startsWith(resolve(tmpdir()) + sep) && temp.includes('seif-pdf-smoke-'))
    await rm(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 }).catch(() => {});
}
