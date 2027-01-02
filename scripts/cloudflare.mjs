// Publishes apps/web/out (`pnpm build:static` first) on Cloudflare without an API token, for an agent whose connector
// can run code against the API. With a token, `npx wrangler deploy --config apps/web/cloudflare/wrangler.jsonc` does it all.
//   session                      prints the code that opens an upload; run it, keep the `jwt` it returns in a file
//   upload <account> <jwt file>  sends the files and prints the token that closes the upload
//   publish <that token>         prints the code that puts the version online
// Both tokens last an hour and give access to this upload only. Do not commit them.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), out = `${root}apps/web/out`, NAME = 'roque';
const TYPES = { html: 'text/html; charset=utf-8', txt: 'text/plain; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', ico: 'image/x-icon', woff2: 'font/woff2', wasm: 'application/wasm', webmanifest: 'application/manifest+json' };
const sha = (data) => createHash('sha256').update(data).digest('hex');

const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name).slice(out.length)).filter((f) => !/^\/(_headers|404\.html|_not-found)/.test(f)).sort();
// The build as a whole names each file's content, so that the code to run holds no list of hashes.
const stamp = sha(files.map((f) => sha(readFileSync(out + f))).join()).slice(0, 12), hashOf = (f) => sha(stamp + f).slice(0, 32);

/** The files of each page, in both languages, then the scripts, then the rest. Runs here and at the other end. */
const expand = (R, C, O) => {
  const o = [];
  for (const l of ['fr', 'en']) for (const r of R.split(' ')) {
    const b = '/' + l + (r === '/' ? '' : r), s = r.slice(1).replace(/\//g, '.').replace('_', '$d$name').replace('lost', '$c$rest');
    o.push(b + '.html', b + '.txt', b + '/__next._tree.txt', b + '/__next.$d$locale.' + (s ? '!KGFwcCk.' + s + '.' : '') + '__PAGE__.txt');
  }
  for (const c of C.split(' ')) o.push('/_next/static/chunks/' + c + '.js');
  return O ? o.concat(O.split(' ')) : o;
};

function session() {
  const has = new Set(files), pages = files.filter((f) => /^\/fr(\/.*)?\.html$/.test(f)).map((f) => f.slice(3, -5) || '/');
  const R = pages.filter((r) => expand(r, 'x', '').slice(0, 8).every((f) => has.has(f))).join(' ');
  const C = files.map((f) => /^\/_next\/static\/chunks\/([^./]*)\.js$/.exec(f)?.[1]).filter(Boolean).join(' ');
  const known = new Set(expand(R, C, '')), O = files.filter((f) => !known.has(f)).join(' ');
  const list = expand(R, C, O), sizes = list.map((f) => readFileSync(out + f).length).join(' ');
  if (list.length !== files.length || list.some((f) => !has.has(f))) throw new Error('The list of files does not match the folder');
  const check = sha([stamp, list.join(' '), sizes].join('|')).slice(0, 16), q = (s) => `'${s}'`;
  return `async () => {
const stamp=${q(stamp)},R=${q(R)},C=${q(C)},O=${q(O)},Z=${q(sizes)};
const list=(${expand.toString().replace(/\n\s*/g, ' ')})(R,C,O),hex=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('');
if((await hex([stamp,list.join(' '),Z].join('|'))).slice(0,16)!=='${check}')return 'copied wrong';
const z=Z.split(' ').map(Number),manifest={};for(let i=0;i<list.length;i++)manifest[list[i]]={hash:(await hex(stamp+list[i])).slice(0,32),size:z[i]};
return (await cloudflare.request({method:'POST',path:\`/accounts/\${accountId}/workers/scripts/${NAME}/assets-upload-session\`,body:{manifest}})).result.jwt
}`;
}

function upload(account, jwtFile) {
  const jwt = readFileSync(jwtFile, 'utf8').trim(), dir = mkdtempSync(join(tmpdir(), 'roque-')), body = join(dir, 'body'), head = join(dir, 'head');
  let done = null;
  try {
    for (let i = 0; i < files.length; i += 100) {
      const edge = `----roque${i}`;
      writeFileSync(body, files.slice(i, i + 100).map((f) => {
        const type = TYPES[extname(f).slice(1)];
        if (!type) throw new Error(`No type for ${f}`);
        return `--${edge}\r\nContent-Disposition: form-data; name="${hashOf(f)}"; filename="${hashOf(f)}"\r\nContent-Type: ${type}\r\n\r\n${readFileSync(out + f).toString('base64')}\r\n`;
      }).join('') + `--${edge}--\r\n`);
      writeFileSync(head, `Authorization: Bearer ${jwt}\nContent-Type: multipart/form-data; boundary=${edge}\n`, { mode: 0o600 });
      const answer = JSON.parse(execFileSync('curl', ['-sS', '--retry', '3', '-H', `@${head}`, '--data-binary', `@${body}`, `https://api.cloudflare.com/client/v4/accounts/${account}/workers/assets/upload?base64=true`]).toString());
      if (!answer.success) throw new Error(JSON.stringify(answer.errors));
      done = answer.result?.jwt ?? done;
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
  if (!done) throw new Error('Cloudflare still misses some files');
  return done;
}

function publish(jwt) {
  const worker = readFileSync(`${root}apps/web/cloudflare/worker.mjs`, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join('\n'), headers = readFileSync(`${out}/_headers`, 'utf8');
  return `async () => {
const W=${JSON.stringify(worker)};
const H=${JSON.stringify(headers)};
const hex=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('');
if(await hex(W+H)!=='${sha(worker + headers)}')return 'copied wrong';
const metadata={main_module:'worker.mjs',compatibility_date:'2026-12-01',bindings:[{type:'assets',name:'ASSETS'}],assets:{jwt:'${jwt}',config:{html_handling:'none',not_found_handling:'none',_headers:H}}};
const f=new FormData();f.append('metadata',new Blob([JSON.stringify(metadata)],{type:'application/json'}));f.append('worker.mjs',new Blob([W],{type:'application/javascript+module'}),'worker.mjs');
const path=\`/accounts/\${accountId}/workers/scripts/${NAME}\`;
await cloudflare.request({method:'PUT',path,body:f});
return (await cloudflare.request({method:'POST',path:path+'/subdomain',body:{enabled:true,previews_enabled:false}})).result
}`;
}

const [step, ...args] = process.argv.slice(2), run = { session, upload, publish }[step];
if (!run) throw new Error('session | upload <account> <jwt file> | publish <token>');
console.log(run(...args));
