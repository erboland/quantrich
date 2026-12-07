// Quant.rich TLS probe — zero dependencies.
//
// How it works: we send a TLS ClientHello that lists the key-exchange groups a
// current browser offers, but with an EMPTY key_share (RFC 8446 §4.2.8 allows
// this). A TLS 1.3 server must answer with a HelloRetryRequest naming the group
// it wants to use. That tells us — without doing any cryptography and without
// completing a handshake — whether the server would negotiate a post-quantum
// hybrid group (X25519MLKEM768 etc.) with a modern browser.
import net from 'node:net';
import tls from 'node:tls';
import dns from 'node:dns/promises';
import crypto from 'node:crypto';

export const GROUPS = {
  0x11ec: { name: 'X25519MLKEM768', pq: true },
  0x11eb: { name: 'SecP256r1MLKEM768', pq: true },
  0x11ed: { name: 'SecP384r1MLKEM1024', pq: true },
  0x6399: { name: 'X25519Kyber768Draft00', pq: true, draft: true },
  0x001d: { name: 'X25519', pq: false },
  0x0017: { name: 'secp256r1', pq: false },
  0x0018: { name: 'secp384r1', pq: false },
  0x0019: { name: 'secp521r1', pq: false },
  0x001e: { name: 'X448', pq: false },
  0x0100: { name: 'ffdhe2048', pq: false },
  0x0101: { name: 'ffdhe3072', pq: false },
};
const PQ_GROUPS = [0x11ec, 0x11eb, 0x11ed];
const CLASSICAL_GROUPS = [0x001d, 0x0017, 0x0018];

const TLS13_SUITES = [0x1301, 0x1302, 0x1303];
const ECDHE_SUITES = [0xc02b, 0xc02f, 0xc02c, 0xc030, 0xcca9, 0xcca8, 0xc013, 0xc014, 0xc009, 0xc00a, 0xc027, 0xc028, 0xc023, 0xc024];
const DHE_SUITES = [0x009e, 0x009f, 0xccaa, 0x0033, 0x0039, 0x0067, 0x006b];
const RSA_KX_SUITES = [0x009c, 0x009d, 0x002f, 0x0035, 0x003c, 0x003d];

const SUITE_NAMES = {
  0x1301: 'TLS_AES_128_GCM_SHA256', 0x1302: 'TLS_AES_256_GCM_SHA384', 0x1303: 'TLS_CHACHA20_POLY1305_SHA256',
  0xc02b: 'ECDHE-ECDSA-AES128-GCM-SHA256', 0xc02f: 'ECDHE-RSA-AES128-GCM-SHA256',
  0xc02c: 'ECDHE-ECDSA-AES256-GCM-SHA384', 0xc030: 'ECDHE-RSA-AES256-GCM-SHA384',
  0xcca9: 'ECDHE-ECDSA-CHACHA20-POLY1305', 0xcca8: 'ECDHE-RSA-CHACHA20-POLY1305',
  0xc013: 'ECDHE-RSA-AES128-SHA', 0xc014: 'ECDHE-RSA-AES256-SHA',
  0xc009: 'ECDHE-ECDSA-AES128-SHA', 0xc00a: 'ECDHE-ECDSA-AES256-SHA',
  0xc027: 'ECDHE-RSA-AES128-SHA256', 0xc028: 'ECDHE-RSA-AES256-SHA384',
  0xc023: 'ECDHE-ECDSA-AES128-SHA256', 0xc024: 'ECDHE-ECDSA-AES256-SHA384',
  0x009e: 'DHE-RSA-AES128-GCM-SHA256', 0x009f: 'DHE-RSA-AES256-GCM-SHA384', 0xccaa: 'DHE-RSA-CHACHA20-POLY1305',
  0x0033: 'DHE-RSA-AES128-SHA', 0x0039: 'DHE-RSA-AES256-SHA', 0x0067: 'DHE-RSA-AES128-SHA256', 0x006b: 'DHE-RSA-AES256-SHA256',
  0x009c: 'AES128-GCM-SHA256 (RSA key exchange)', 0x009d: 'AES256-GCM-SHA384 (RSA key exchange)',
  0x002f: 'AES128-SHA (RSA key exchange)', 0x0035: 'AES256-SHA (RSA key exchange)',
  0x003c: 'AES128-SHA256 (RSA key exchange)', 0x003d: 'AES256-SHA256 (RSA key exchange)',
};

const HRR_RANDOM = Buffer.from('cf21ad74e59a6111be1d8c021e65b891c2a211167abb8c5e079e09e2c8a8339c', 'hex');

const u8 = (n) => Buffer.from([n & 0xff]);
const u16 = (n) => Buffer.from([(n >> 8) & 0xff, n & 0xff]);
const u24 = (n) => Buffer.from([(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff]);
const vec8 = (b) => Buffer.concat([u8(b.length), b]);
const vec16 = (b) => Buffer.concat([u16(b.length), b]);
const ext = (type, body) => Buffer.concat([u16(type), vec16(body)]);
const list16 = (arr) => Buffer.concat(arr.map(u16));

/**
 * A syntactically valid ML-KEM-768 encapsulation key without implementing ML-KEM:
 * 768 coefficients below q=3329 packed 12 bits each (FIPS 203 ByteEncode12) plus a
 * 32-byte seed. A server cannot tell it from a real key (that is the MLWE
 * assumption), so it answers exactly as it would answer a browser. We never
 * finish the handshake, so we never need the matching private key.
 */
function fakeMlKem768Key() {
  const out = Buffer.alloc(1184);
  for (let i = 0; i < 384; i++) {
    const a = crypto.randomInt(3329), b = crypto.randomInt(3329);
    out[3 * i] = a & 0xff;
    out[3 * i + 1] = (a >> 8) | ((b & 0x0f) << 4);
    out[3 * i + 2] = b >> 4;
  }
  crypto.randomBytes(32).copy(out, 1152);
  return out;
}
function x25519Share() {
  const { publicKey } = crypto.generateKeyPairSync('x25519');
  return publicKey.export({ type: 'spki', format: 'der' }).subarray(-32);
}
/** key_share entries exactly like Chrome/Firefox send: X25519MLKEM768 + X25519. */
function browserKeyShares() {
  const hybrid = Buffer.concat([fakeMlKem768Key(), x25519Share()]);
  return Buffer.concat([u16(0x11ec), vec16(hybrid), u16(0x001d), vec16(x25519Share())]);
}

export function buildClientHello({ host, groups, suites, tls13 = true, tls12 = true, keyShares = null }) {
  const exts = [];
  // server_name
  const name = Buffer.from(host, 'ascii');
  exts.push(ext(0, vec16(Buffer.concat([u8(0), vec16(name)]))));
  exts.push(ext(23, Buffer.alloc(0))); // extended_master_secret
  exts.push(ext(0xff01, Buffer.from([0]))); // renegotiation_info
  exts.push(ext(10, vec16(list16(groups)))); // supported_groups
  exts.push(ext(11, Buffer.from([1, 0]))); // ec_point_formats: uncompressed
  exts.push(ext(35, Buffer.alloc(0))); // session_ticket
  // ALPN: h2, http/1.1
  const alpn = Buffer.concat([vec8(Buffer.from('h2')), vec8(Buffer.from('http/1.1'))]);
  exts.push(ext(16, vec16(alpn)));
  // signature_algorithms
  exts.push(ext(13, vec16(list16([0x0403, 0x0804, 0x0401, 0x0503, 0x0805, 0x0501, 0x0806, 0x0601, 0x0807, 0x0603, 0x0201]))));
  if (tls13) {
    const versions = tls12 ? [0x0304, 0x0303] : [0x0304];
    exts.push(ext(43, vec8(list16(versions)))); // supported_versions
    exts.push(ext(45, Buffer.from([1, 1]))); // psk_key_exchange_modes: psk_dhe_ke
    exts.push(ext(51, vec16(keyShares || Buffer.alloc(0)))); // key_share: empty -> forces HelloRetryRequest
  }
  const body = Buffer.concat([
    u16(0x0303),
    crypto.randomBytes(32),
    vec8(crypto.randomBytes(32)),
    vec16(list16(suites)),
    Buffer.from([1, 0]),
    vec16(Buffer.concat(exts)),
  ]);
  const hs = Buffer.concat([u8(1), u24(body.length), body]);
  return Buffer.concat([u8(22), u16(0x0301), u16(hs.length), hs]);
}

function parseServerResponse(buf) {
  if (buf.length < 5) return null;
  const type = buf[0];
  const len = buf.readUInt16BE(3);
  if (buf.length < 5 + len) return null;
  const rec = buf.subarray(5, 5 + len);
  if (type === 21) return { kind: 'alert', level: rec[0], description: rec[1] };
  if (type !== 22) return { kind: 'unexpected', recordType: type };
  if (rec[0] !== 2) return { kind: 'unexpected', handshakeType: rec[0] };
  let p = 4;
  const legacyVersion = rec.readUInt16BE(p); p += 2;
  const random = rec.subarray(p, p + 32); p += 32;
  const sidLen = rec[p]; p += 1 + sidLen;
  const suite = rec.readUInt16BE(p); p += 2;
  p += 1; // compression
  let version = legacyVersion;
  let group = null;
  if (p + 2 <= rec.length) {
    const extLen = rec.readUInt16BE(p); p += 2;
    const end = Math.min(rec.length, p + extLen);
    while (p + 4 <= end) {
      const t = rec.readUInt16BE(p); const l = rec.readUInt16BE(p + 2); p += 4;
      if (t === 43 && l >= 2) version = rec.readUInt16BE(p);
      if (t === 51 && l >= 2) group = rec.readUInt16BE(p);
      p += l;
    }
  }
  return { kind: random.equals(HRR_RANDOM) ? 'hrr' : 'server_hello', version, suite, group };
}

function rawProbe({ ip, host, port = 443, hello, timeoutMs = 7000 }) {
  return new Promise((resolve) => {
    const sock = net.connect({ host: ip, port });
    let chunks = Buffer.alloc(0);
    let done = false;
    const finish = (r) => { if (done) return; done = true; sock.destroy(); resolve(r); };
    const timer = setTimeout(() => finish({ kind: 'timeout' }), timeoutMs);
    timer.unref?.();
    sock.on('connect', () => sock.write(hello));
    sock.on('data', (d) => {
      chunks = Buffer.concat([chunks, d]);
      let r;
      try { r = parseServerResponse(chunks); } catch (e) { return finish({ kind: 'parse_error', error: String(e.message) }); }
      if (r) finish(r);
      else if (chunks.length > 32768) finish({ kind: 'parse_error', error: 'oversized' });
    });
    sock.on('error', (e) => finish({ kind: 'error', error: e.code || e.message }));
    sock.on('close', () => finish({ kind: chunks.length ? 'parse_error' : 'closed' }));
  });
}

const ALERTS = { 40: 'handshake_failure', 47: 'illegal_parameter', 70: 'protocol_version', 71: 'insufficient_security', 80: 'internal_error', 86: 'inappropriate_fallback', 109: 'missing_extension', 112: 'unrecognized_name', 120: 'no_application_protocol' };

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
      (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const v = ip.toLowerCase();
  if (v.startsWith('::ffff:')) return isPrivateIp(v.slice(7));
  return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe8') || v.startsWith('fe9') || v.startsWith('fea') || v.startsWith('feb') || v.startsWith('ff');
}

export function normalizeHost(input) {
  let h = String(input || '').trim().toLowerCase();
  h = h.replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '').replace(/\.$/, '');
  if (h.includes('@')) h = h.split('@').pop();
  if (!h || h.length > 253) return null;
  if (net.isIP(h)) return null; // hostnames only
  if (!/^(?=.{1,253}$)([a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(h) && !/^([a-z0-9-]+\.)+xn--[a-z0-9-]+$/.test(h)) return null;
  return h;
}

async function resolvePublic(host) {
  const addrs = await Promise.race([
    dns.lookup(host, { all: true, verbatim: false }),
    new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('dns timeout'), { code: 'ETIMEOUT' })), 6000).unref?.()),
  ]);
  const pub = addrs.filter((a) => !isPrivateIp(a.address));
  if (!pub.length) throw Object.assign(new Error('Host does not resolve to a public address'), { code: 'EPRIVATE' });
  return (pub.find((a) => a.family === 4) || pub[0]).address;
}

function certProbe({ ip, host, port = 443, timeoutMs = 8000 }) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (r) => { if (done) return; done = true; try { sock.destroy(); } catch {} resolve(r); };
    const sock = tls.connect({ host: ip, port, servername: host, rejectUnauthorized: false, ALPNProtocols: ['h2', 'http/1.1'] }, () => {
      try {
        const x = sock.getPeerX509Certificate();
        const eph = sock.getEphemeralKeyInfo?.() || {};
        const pk = x?.publicKey;
        const d = pk?.asymmetricKeyDetails || {};
        let sigAlg = x?.signatureAlgorithm || null;
        if (!sigAlg && x) {
          const m = /Signature Algorithm:\s*([^\n]+)/.exec(x.toString());
          if (m) sigAlg = m[1].trim();
        }
        finish({
          ok: true,
          protocol: sock.getProtocol(),
          cipher: sock.getCipher()?.standardName || sock.getCipher()?.name,
          authorized: sock.authorized,
          authError: sock.authorized ? null : String(sock.authorizationError || ''),
          ephemeral: eph.name || eph.type || null,
          cert: x ? {
            subject: (x.subject || '').split('\n').find((l) => l.startsWith('CN='))?.slice(3) || x.subject,
            issuer: (x.issuer || '').split('\n').find((l) => l.startsWith('O='))?.slice(2) || (x.issuer || '').split('\n').find((l) => l.startsWith('CN='))?.slice(3) || x.issuer,
            validTo: x.validTo,
            keyType: pk?.asymmetricKeyType || null,
            keyBits: d.modulusLength || null,
            curve: d.namedCurve || null,
            sigAlg,
          } : null,
        });
      } catch (e) { finish({ ok: false, error: String(e.message) }); }
    });
    const timer = setTimeout(() => finish({ ok: false, error: 'timeout' }), timeoutMs);
    timer.unref?.();
    sock.on('error', (e) => finish({ ok: false, error: e.code || e.message }));
  });
}

const groupName = (id) => GROUPS[id]?.name || `0x${id.toString(16).padStart(4, '0')}`;
const describe = (r) => r.kind === 'alert' ? `alert:${ALERTS[r.description] || r.description}` : (r.kind === 'hrr' ? 'hello_retry_request' : r.kind) + (r.error ? `:${r.error}` : '');

function tcpReachable(ip, port, timeoutMs) {
  return new Promise((resolve) => {
    const sock = net.connect({ host: ip, port });
    const done = (v) => { clearTimeout(t); sock.destroy(); resolve(v); };
    const t = setTimeout(() => done(false), timeoutMs);
    sock.on('connect', () => done(true));
    sock.on('error', () => done(false));
  });
}
const definitive = (r) => r.kind === 'alert' || r.kind === 'hrr' || r.kind === 'server_hello';

/**
 * Scan one hostname. Returns a plain JSON-serialisable result.
 */
export async function scanHost(input, { timeoutMs = 7000 } = {}) {
  const host = normalizeHost(input);
  const started = Date.now();
  if (!host) return { ok: false, host: String(input || ''), error: 'invalid_host', message: 'Enter a domain like example.com' };
  let ip;
  try { ip = await resolvePublic(host); } catch (e) {
    return { ok: false, host, error: e.code === 'EPRIVATE' ? 'private_address' : 'dns_failed', message: e.code === 'EPRIVATE' ? 'That host is not on the public internet.' : `Could not resolve ${host}.` };
  }
  if (!(await tcpReachable(ip, 443, 5000))) {
    return { ok: false, host, ip, error: 'unreachable', message: `${host} did not answer on port 443 from our scanner's network.`, ms: Date.now() - started };
  }
  const base = { ip, host, timeoutMs };
  const notes = [];
  const ALL = [...TLS13_SUITES, ...ECDHE_SUITES, ...DHE_SUITES, ...RSA_KX_SUITES];

  // Probe A — the first flight a current browser sends: X25519MLKEM768 + X25519 key shares.
  // Probe B — PQ groups only, empty key_share: is any PQ group supported at all?
  // Probe C — TLS 1.2 with RSA key exchange only: is non-forward-secret RSA still accepted?
  // Probe D — full handshake with the platform TLS library, for certificate details.
  const first = await Promise.all([
    rawProbe({ ...base, hello: buildClientHello({ host, groups: [0x11ec, ...CLASSICAL_GROUPS], suites: ALL, keyShares: browserKeyShares() }) }),
    rawProbe({ ...base, hello: buildClientHello({ host, groups: PQ_GROUPS, suites: TLS13_SUITES, tls12: false }) }),
    rawProbe({ ...base, hello: buildClientHello({ host, groups: CLASSICAL_GROUPS, suites: RSA_KX_SUITES, tls13: false }) }),
    certProbe({ ip, host }),
  ]);

  let [a, b, c, cert] = first;
  // one retry for the probe the grade depends on
  if (!definitive(a)) {
    const again = await rawProbe({ ...base, hello: buildClientHello({ host, groups: [0x11ec, ...CLASSICAL_GROUPS], suites: ALL, keyShares: browserKeyShares() }) });
    if (definitive(again)) a = again;
  }
  let tlsVersion = null, selectedGroup = null, pqSupported = false, pqPreferred = false, pqGroup = null, tls12Suite = null;
  let conclusive = definitive(a);

  if ((a.kind === 'server_hello' && a.version === 0x0304) || a.kind === 'hrr') {
    tlsVersion = '1.3';
    selectedGroup = a.group;
    if (GROUPS[selectedGroup]?.pq) { pqSupported = true; pqPreferred = true; pqGroup = selectedGroup; }
  } else if (a.kind === 'server_hello') {
    tlsVersion = a.version === 0x0303 ? '1.2' : a.version === 0x0302 ? '1.1' : '1.0';
    tls12Suite = a.suite;
  } else {
    notes.push(`browser-style hello: ${describe(a)}`);
  }

  if (!pqPreferred && b.kind === 'hrr' && GROUPS[b.group]?.pq) { pqSupported = true; pqGroup = b.group; if (!tlsVersion) tlsVersion = '1.3'; }

  // The browser-style hello is ~1.5 kB and spans two packets. Some middleboxes break on that
  // (the "tldr.fail" bug). If it failed, fall back to a small classical hello and the library.
  if (!conclusive || a.kind === 'alert') {
    const small = await rawProbe({ ...base, hello: buildClientHello({ host, groups: CLASSICAL_GROUPS, suites: ALL }) });
    if (small.kind === 'hrr') { tlsVersion = '1.3'; selectedGroup = small.group; conclusive = true; if (a.kind !== 'alert') notes.push('answered a small classical hello but not a browser-sized post-quantum hello'); }
    else if (small.kind === 'server_hello') { tlsVersion = small.version === 0x0304 ? '1.3' : small.version === 0x0303 ? '1.2' : small.version === 0x0302 ? '1.1' : '1.0'; if (tlsVersion !== '1.3') tls12Suite = small.suite; conclusive = true; }
  }

  // Cross-check with the real library handshake when the runtime's TLS stack speaks ML-KEM.
  const libPq = cert.ok && /MLKEM/i.test(cert.ephemeral || '');
  if (libPq && !pqPreferred) { pqSupported = true; pqPreferred = true; pqGroup = 0x11ec; selectedGroup = 0x11ec; tlsVersion = '1.3'; conclusive = true; notes.push('post-quantum confirmed by full handshake'); }
  if (!tlsVersion && cert.ok) { tlsVersion = (cert.protocol || '').replace('TLSv', '') || null; conclusive = true; notes.push('version from library handshake'); }

  let staticRsa = null;
  if (c.kind === 'server_hello' && RSA_KX_SUITES.includes(c.suite)) staticRsa = true;
  else if (c.kind === 'alert' || c.kind === 'closed') staticRsa = false;

  if (!tlsVersion) {
    return { ok: false, host, ip, error: 'no_tls', message: `${host} accepted a connection but did not complete a TLS hello with our scanner.`, detail: notes.join('; '), ms: Date.now() - started };
  }

  const forwardSecret12 = tls12Suite != null ? !RSA_KX_SUITES.includes(tls12Suite) : null;
  const result = {
    ok: true,
    host, ip,
    scannedAt: new Date().toISOString(),
    ms: Date.now() - started,
    tlsVersion,
    keyExchange: {
      selected: selectedGroup != null ? groupName(selectedGroup) : (tls12Suite != null ? (forwardSecret12 ? 'ECDHE (classical)' : 'RSA (no forward secrecy)') : (cert.ok && cert.ephemeral) || null),
      pqSupported, pqPreferred,
      pqGroup: pqGroup != null ? groupName(pqGroup) : null,
      tls12Suite: tls12Suite != null ? (SUITE_NAMES[tls12Suite] || `0x${tls12Suite.toString(16)}`) : null,
      staticRsaAccepted: staticRsa,
    },
    certificate: cert.ok ? cert.cert : null,
    libraryHandshake: cert.ok ? { protocol: cert.protocol, cipher: cert.cipher, group: cert.ephemeral, trusted: cert.authorized } : { error: cert.error },
    evidence: { browserHello: describe(a) + (a.group != null ? `:${groupName(a.group)}` : ''), pqOnlyHello: describe(b) + (b.group != null ? `:${groupName(b.group)}` : ''), rsaOnlyHello: describe(c) },
    notes,
  };
  return { ...result, ...grade(result) };
}

/** Grade + plain-language findings. Deterministic, documented on /methodology. */
export function grade(r) {
  const kx = r.keyExchange;
  const findings = [];
  let g, headline, harvestable;
  const certPq = /ml-?dsa|slh-?dsa|dilithium|falcon|sphincs/i.test(`${r.certificate?.sigAlg || ''} ${r.certificate?.keyType || ''}`);

  if (kx.pqPreferred) {
    harvestable = false;
    g = certPq ? 'A+' : 'A';
    headline = 'Post-quantum key exchange is on.';
    findings.push({ level: 'good', text: `Negotiates ${kx.pqGroup} with modern browsers: classical X25519 combined with ML-KEM-768, the current post-quantum standard. Decrypting recorded traffic later would mean breaking both.` });
  } else if (kx.pqSupported) {
    harvestable = true;
    g = 'B';
    headline = 'Post-quantum is available but not preferred.';
    findings.push({ level: 'warn', text: `Supports ${kx.pqGroup} but picks ${kx.selected} when a browser offers both. One config change (group order) gets this to an A.` });
  } else if (r.tlsVersion === '1.3') {
    harvestable = true;
    g = 'C';
    headline = 'Modern TLS, but the key exchange is quantum-breakable.';
    findings.push({ level: 'bad', text: `Key exchange is ${kx.selected || 'classical elliptic-curve'} only. Traffic recorded today can be decrypted once a large quantum computer exists ("harvest now, decrypt later").` });
  } else if (r.tlsVersion === '1.2') {
    harvestable = true;
    g = kx.tls12Suite && /RSA key exchange/.test(kx.tls12Suite) ? 'F' : 'D';
    headline = g === 'F' ? 'No forward secrecy at all.' : 'TLS 1.2 only — post-quantum is not possible yet.';
    findings.push({ level: 'bad', text: 'No TLS 1.3. Post-quantum key exchange only exists in TLS 1.3, so this endpoint cannot be upgraded without a protocol upgrade first.' });
    if (g === 'F') findings.push({ level: 'bad', text: 'Prefers RSA key exchange: one stolen or broken server key decrypts every recorded session — no quantum computer needed.' });
  } else {
    harvestable = true;
    g = 'F';
    headline = `Obsolete TLS ${r.tlsVersion}.`;
    findings.push({ level: 'bad', text: `Only TLS ${r.tlsVersion} was negotiated. This is deprecated (RFC 8996) and cannot carry post-quantum key exchange.` });
  }

  if (kx.staticRsaAccepted && g !== 'F') {
    findings.push({ level: 'warn', text: 'Still accepts RSA key exchange from old clients (no forward secrecy). Not counted in the grade, but worth turning off.' });
  }
  const c = r.certificate;
  if (c) {
    if (certPq) findings.push({ level: 'good', text: `Certificate uses a post-quantum signature (${c.sigAlg}).` });
    else {
      const k = c.keyType === 'rsa' ? `RSA-${c.keyBits}` : c.keyType === 'ec' ? `ECDSA ${c.curve || ''}`.trim() : (c.keyType || 'classical');
      findings.push({ level: 'info', text: `Certificate key is ${k}. Like every public website today it is quantum-forgeable; that only matters once a quantum computer exists, so it does not lower the grade. A+ is reserved for post-quantum certificates.` });
    }
  }
  return { grade: g, headline, harvestable, findings };
}

// ---------------------------------------------------------------------------
// Landing-host resolution: chase.com and www.chase.com can be served by
// different infrastructure. We grade where a visitor actually lands.
// ---------------------------------------------------------------------------
import https from 'node:https';

function headOnce(host, path, timeoutMs) {
  return new Promise(async (resolve) => {
    let ip;
    const timer = setTimeout(() => { try { req?.destroy(); } catch {} resolve(null); }, timeoutMs);
    timer.unref?.();
    let req;
    try { ip = await resolvePublic(host); } catch { return resolve(null); }
    req = https.request({
      host: ip, servername: host, port: 443, path, method: 'GET', rejectUnauthorized: false,
      headers: { Host: host, 'User-Agent': 'Mozilla/5.0 (compatible; QuantRichBot/1.0; +https://quant.rich)', Accept: 'text/html,*/*' },
    }, (res) => { resolve({ status: res.statusCode, location: res.headers.location || null }); req.destroy(); });
    req.setTimeout(timeoutMs, () => { req.destroy(); resolve(null); });
    req.on('error', () => resolve(null));
    req.end();
  });
}

export async function resolveLanding(input, opts = {}) {
  return (await resolveLandingInfo(input, opts))?.host || null;
}

/** Like resolveLanding, but also says whether the first hop actually answered (confirmed). */
export async function resolveLandingInfo(input, { timeoutMs = 5000, maxHops = 4, family = false } = {}) {
  let host = normalizeHost(input);
  if (!host) return null;
  const start = host;
  let path = '/';
  let confirmed = false;
  for (let i = 0; i < maxHops; i++) {
    let r = await headOnce(host, path, timeoutMs);
    if (!r && i === 0) r = await headOnce(host, path, timeoutMs);
    if (r && i === 0) confirmed = true;
    if (!r || !r.location || r.status < 300 || r.status >= 400) break;
    let next;
    try { next = new URL(r.location, `https://${host}${path}`); } catch { break; }
    if (next.protocol !== 'https:') break;
    const nh = normalizeHost(next.hostname);
    if (!nh) break;
    // user scans: only follow apex <-> www. Leaderboard scans (family=true): anywhere under the same parent domain.
    const tail = (h) => h.split('.').slice(-2).join('.');
    const bare = (h) => h.replace(/^www\./, '');
    if (family ? tail(nh) !== tail(start) : bare(nh) !== bare(start)) break;
    host = nh; path = next.pathname + next.search;
  }
  return { host, confirmed };
}

/** Does the host answer a small, ordinary TLS hello at all? (false when a network path drops it) */
export async function tlsAlive(input, { timeoutMs = 6000 } = {}) {
  const host = normalizeHost(input);
  if (!host) return false;
  try {
    const ip = await resolvePublic(host);
    const ALL = [...TLS13_SUITES, ...ECDHE_SUITES, ...DHE_SUITES, ...RSA_KX_SUITES];
    const r = await rawProbe({ ip, host, timeoutMs, hello: buildClientHello({ host, groups: CLASSICAL_GROUPS, suites: ALL }) });
    return definitive(r);
  } catch { return false; }
}

/** DNS + TCP 443 only. */
export async function reachable(input) {
  const host = normalizeHost(input);
  if (!host) return false;
  try { return await tcpReachable(await resolvePublic(host), 443, 5000); } catch { return false; }
}

/** Scan the landing host for a domain; falls back to the literal host. */
export async function scanDomain(input, opts = {}) {
  const host = normalizeHost(input);
  if (!host) return scanHost(input, opts);
  let landing = host;
  try { landing = (await resolveLanding(host, { family: !!opts.family })) || host; } catch {}
  let r = await scanHost(landing, opts);
  if (!r.ok && landing === host && !host.startsWith('www.')) {
    const w = await scanHost(`www.${host}`, opts);
    if (w.ok) r = w;
  }
  return { ...r, requested: host };
}


// ---------------------------------------------------------------------------
// Related hosts: the marketing site is usually behind a CDN that turned
// post-quantum on for free. The API and login hosts often are not.
// ---------------------------------------------------------------------------
const RELATED_PREFIXES = ['www', 'api', 'app', 'login', 'auth', 'secure', 'my', 'online', 'accounts', 'mail'];

export async function quickProbe(input, { timeoutMs = 4000 } = {}) {
  const host = normalizeHost(input);
  if (!host) return null;
  let ip;
  try { ip = await resolvePublic(host); } catch { return null; } // does not exist: not listed
  if (!(await tcpReachable(ip, 443, 3000))) return { host, status: 'closed', label: 'No HTTPS on 443' };
  const ALL = [...TLS13_SUITES, ...ECDHE_SUITES, ...DHE_SUITES, ...RSA_KX_SUITES];
  let a = await rawProbe({ ip, host, timeoutMs, hello: buildClientHello({ host, groups: [0x11ec, ...CLASSICAL_GROUPS], suites: ALL, keyShares: browserKeyShares() }) });
  if (!definitive(a) || a.kind === 'alert') {
    const small = await rawProbe({ ip, host, timeoutMs, hello: buildClientHello({ host, groups: CLASSICAL_GROUPS, suites: ALL }) });
    if (definitive(small) && small.kind !== 'alert') a = small; else return { host, status: 'unknown', label: 'No answer' };
  }
  const v13 = a.kind === 'hrr' || a.version === 0x0304;
  if (v13 && GROUPS[a.group]?.pq) return { host, status: 'pq', grade: 'A', label: groupName(a.group) };
  if (v13) return { host, status: 'classical', grade: 'C', label: `${a.group != null ? groupName(a.group) : 'classical'} · TLS 1.3` };
  return { host, status: 'tls12', grade: 'D', label: 'TLS 1.2 only' };
}

export async function scanRelated(input) {
  const host = normalizeHost(input);
  if (!host) return [];
  const base = host.replace(/^www\./, '');
  const names = [base, ...RELATED_PREFIXES.map((p) => `${p}.${base}`)].filter((h) => h !== host);
  const out = await Promise.all(names.map((h) => quickProbe(h).catch(() => null)));
  return out.filter(Boolean).filter((r) => r.status !== 'closed');
}
