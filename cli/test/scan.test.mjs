import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanRepo, scanText } from '../lib/scan.mjs';
import { toCbom, toSarif, toMarkdown } from '../lib/report.mjs';

const fx = (n) => path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', n);
const ids = (res, file) => res.findings.filter((f) => f.file.endsWith(file)).map((f) => f.rule);

test('sample app: finds each class of problem', () => {
  const res = scanRepo(fx('sample-app'));
  assert.equal(res.grade, 'D');
  assert.deepEqual(ids(res, 'session.ts').sort(), ['ecdh', 'rsa-encrypt', 'rsa-keygen', 'rsa-sign', 'weak-hash'].sort());
  assert.ok(ids(res, 'wallet.py').includes('x25519'));
  assert.ok(ids(res, 'wallet.py').includes('ecdsa'));
  assert.ok(ids(res, 'wallet.py').includes('eddsa'));
  assert.ok(ids(res, 'wallet.py').includes('ec-keygen'));
  assert.ok(ids(res, 'Vault.sol').includes('ecdsa'));
  assert.ok(ids(res, 'server.go').includes('old-tls'));
  assert.ok(ids(res, 'server.go').includes('tls-classical-groups'));
  assert.ok(ids(res, 'nginx.conf').includes('tls-classical-groups'));
  assert.ok(ids(res, 'nginx.conf').includes('tls-rsa-kx'));
  assert.ok(ids(res, 'nginx.conf').includes('old-tls'));
  assert.ok(ids(res, 'sshd_config').includes('ssh-kex'));
  assert.deepEqual([...new Set(res.libraries.map((l) => l.library))].sort(), ['elliptic', 'jsonwebtoken']);
});

test('quantrich:ignore suppresses a line', () => {
  const res = scanRepo(fx('sample-app'));
  assert.equal(res.findings.filter((f) => f.file.endsWith('session.ts') && f.rule === 'weak-hash').length, 1);
});

test('clean app with a post-quantum TLS group gets an A', () => {
  const res = scanRepo(fx('clean-app'));
  assert.equal(res.grade, 'A');
  assert.equal(res.vulnerable, 0);
  assert.equal(res.counts.pq, 1);
});

test('committed private key is an F', () => {
  const f = scanText('-----BEGIN RSA PRIVATE KEY-----\nMIIB\n-----END RSA PRIVATE KEY-----\n', 'deploy/key.pem');
  assert.equal(f[0].rule, 'private-key');
});

test('TLS 1.2/1.3-only config is not flagged as obsolete', () => {
  assert.equal(scanText('ssl_protocols TLSv1.2 TLSv1.3;\n', 'nginx.conf').filter((f) => f.rule === 'old-tls').length, 0);
});

test('reports are well-formed', () => {
  const res = scanRepo(fx('sample-app'));
  const cbom = toCbom(res, { name: 'sample-app' });
  assert.equal(cbom.bomFormat, 'CycloneDX');
  assert.equal(cbom.specVersion, '1.6');
  assert.ok(cbom.components.every((c) => c.type === 'cryptographic-asset' && c.evidence.occurrences.length));
  const sarif = toSarif(res);
  assert.equal(sarif.version, '2.1.0');
  assert.ok(sarif.runs[0].results.length >= 10);
  assert.ok(sarif.runs[0].results.every((r) => sarif.runs[0].tool.driver.rules.some((x) => x.id === r.ruleId)));
  assert.match(toMarkdown(res), /# Quant.rich: D/);
});
