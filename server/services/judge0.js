// All communication with Judge0 lives here, so swapping providers = editing one file.

// Our friendly keys -> how to find the matching language in Judge0's /languages list.
// We look languages up by NAME (ids differ between Judge0 versions) and pick the newest.
const LANGUAGE_PATTERNS = {
  python: { label: 'Python', monaco: 'python', regex: /^Python \(3/ },
  javascript: { label: 'JavaScript (Node.js)', monaco: 'javascript', regex: /^JavaScript \(Node/ },
  cpp: { label: 'C++ (GCC)', monaco: 'cpp', regex: /^C\+\+ \(GCC/ },
  c: { label: 'C (GCC)', monaco: 'c', regex: /^C \(GCC/ },
  java: { label: 'Java', monaco: 'java', regex: /^Java \(/ },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const toB64 = (s) => Buffer.from(s || '', 'utf8').toString('base64');
const fromB64 = (s) => (s ? Buffer.from(s, 'base64').toString('utf8') : '');

function baseUrl() {
  const url = (process.env.JUDGE0_URL || '').trim().replace(/\/+$/, '');
  if (!url) throw new Error('JUDGE0_URL is not set in server/.env');
  return url;
}

function headers() {
  const h = { 'Content-Type': 'application/json' };
  if (process.env.JUDGE0_RAPIDAPI_KEY) {
    h['X-RapidAPI-Key'] = process.env.JUDGE0_RAPIDAPI_KEY;
    h['X-RapidAPI-Host'] = process.env.JUDGE0_RAPIDAPI_HOST || new URL(baseUrl()).host;
  }
  if (process.env.JUDGE0_AUTH_TOKEN) h['X-Auth-Token'] = process.env.JUDGE0_AUTH_TOKEN;
  return h;
}

// ---------- languages (cached for 1 hour) ----------
let cache = { at: 0, list: [] };

async function getLanguages() {
  if (cache.list.length && Date.now() - cache.at < 60 * 60 * 1000) return cache.list;

  const res = await fetch(`${baseUrl()}/languages`, { headers: headers() });
  if (!res.ok) throw new Error(`Judge0 /languages failed (HTTP ${res.status})`);
  const all = await res.json();

  const list = [];
  for (const [key, cfg] of Object.entries(LANGUAGE_PATTERNS)) {
    const matches = all.filter((l) => cfg.regex.test(l.name)).sort((a, b) => b.id - a.id);
    if (matches.length) {
      list.push({ key, label: cfg.label, monaco: cfg.monaco, id: matches[0].id, name: matches[0].name });
    }
  }
  if (!list.length) throw new Error('Judge0 returned no supported languages');
  cache = { at: Date.now(), list };
  return list;
}

async function resolveLanguageId(key) {
  const list = await getLanguages();
  const found = list.find((l) => l.key === key);
  if (!found) throw new Error(`Language "${key}" is not available on this Judge0 server`);
  return found.id;
}

// ---------- run one program ----------
// Creates a submission, then polls until Judge0 finishes. Works on every Judge0 host,
// including ones that disable the "wait=true" shortcut.
async function runCode({ source, languageId, stdin }) {
  const base = baseUrl();

  const create = await fetch(`${base}/submissions?base64_encoded=true&wait=false`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      source_code: toB64(source),
      language_id: languageId,
      stdin: toB64(stdin || ''),
    }),
  });
  if (!create.ok) {
    const text = await create.text();
    throw new Error(`Judge0 rejected the submission (HTTP ${create.status}) ${text.slice(0, 200)}`);
  }
  const { token } = await create.json();

  const fields = 'stdout,stderr,compile_output,message,time,memory,status';
  for (let i = 0; i < 40; i++) {
    await sleep(600);
    const res = await fetch(`${base}/submissions/${token}?base64_encoded=true&fields=${fields}`, {
      headers: headers(),
    });
    if (!res.ok) throw new Error(`Judge0 result fetch failed (HTTP ${res.status})`);
    const data = await res.json();

    // status ids: 1 = in queue, 2 = processing, 3+ = finished
    if (data.status && data.status.id > 2) {
      return {
        statusId: data.status.id,
        status: data.status.description,
        stdout: fromB64(data.stdout),
        stderr: fromB64(data.stderr),
        compileOutput: fromB64(data.compile_output),
        message: fromB64(data.message),
        time: data.time,
        memory: data.memory,
      };
    }
  }
  throw new Error('Judge0 took too long to respond');
}

module.exports = { getLanguages, resolveLanguageId, runCode };
