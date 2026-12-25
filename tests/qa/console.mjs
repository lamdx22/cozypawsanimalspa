// Every console line and every outside request while level 1 is played, with its address. Usage: console.mjs [blocked|refused|open]
//   blocked  as in every other script; refused  outside servers cannot be reached; open  the real network (the only script that lets it through)
import { connect, serve, sleep, Report } from './lib.mjs';
const mode = process.argv[2] ?? 'blocked', c = await connect(), srv = await serve(), r = new Report('console ' + mode);
const lines = [], net = new Map();
const g = await c.page('about:blank#', 540, 960, { offline: mode === 'blocked', skip: true, tap: (d) => {
  const p = d.params;
  if (d.method === 'Runtime.consoleAPICalled') lines.push([p.type, p.args.map((a) => a.value ?? a.description).join(' ').slice(0, 260), (p.stackTrace?.callFrames[0]?.url ?? '').slice(0, 80)]);
  if (d.method === 'Runtime.exceptionThrown') lines.push(['EXCEPTION', (p.exceptionDetails.exception?.description ?? p.exceptionDetails.text).slice(0, 260), p.exceptionDetails.url ?? '']);
  if (d.method === 'Log.entryAdded') lines.push([`log ${p.entry.level} ${p.entry.source}`, p.entry.text.slice(0, 260), p.entry.url ?? '']);
  if (d.method === 'Network.requestWillBeSent' && /^(https?|wss?):/.test(p.request.url) && !p.request.url.includes('127.0.0.1')) net.set(p.requestId, [p.request.method, p.request.url.slice(0, 120), 'sent']);
  if (d.method === 'Network.responseReceived' && net.has(p.requestId)) net.get(p.requestId)[2] = 'HTTP ' + p.response.status;
  if (d.method === 'Network.loadingFailed' && net.has(p.requestId)) net.get(p.requestId)[2] = p.errorText + (p.blockedReason ? ' ' + p.blockedReason : '') + (p.corsErrorStatus ? ' CORS ' + p.corsErrorStatus.corsError : '');
  if (d.method === 'Fetch.requestPaused') g0.s('Fetch.failRequest', { requestId: p.requestId, errorReason: 'ConnectionRefused' }).catch(() => {});
}, before: async (x) => { globalThis.g0 = x; if (mode === 'refused') await x.s('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }, { urlPattern: 'wss://*' }] }); } });
await g.s('Page.navigate', { url: srv.url + '?mock=1' }); await g.until('!!window.__COZY__ && document.body.classList.contains("ready")', 60000);
await g.care(); const res = await g.play(); await sleep(3500); await g.press('next'); await sleep(1500); await g.press('help'); await g.care(); await sleep(4000);
r.note('level 1 played', [res.phase, res.stars, +res.sec.toFixed(1)]);
const count = (rows) => Object.entries(rows.reduce((m, x) => ((m[x.join(' | ')] = (m[x.join(' | ')] ?? 0) + 1), m), {})).map(([k, n]) => `${n}x ${k}`);
console.log('  console lines ' + lines.length); for (const l of count(lines)) console.log('   ' + l);
console.log('  outside requests ' + net.size); for (const l of count([...net.values()])) console.log('   ' + l);
const own = lines.filter((l) => /EXCEPTION|error|assert/i.test(l[0]) && !/falcongames|net::ERR/.test(l.join(' ')));
r.ok('no error of the game itself', !own.length, own.slice(0, 5)); await g.done(); r.end(); srv.close(); c.close();
