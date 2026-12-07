# quantrich

Find quantum-vulnerable cryptography in a codebase and write the inventory regulators ask for.

```bash
git clone https://github.com/erboland/quantrich
node quantrich/cli/bin/quantrich.mjs /path/to/your/repo
```

It walks the repository, matches RSA, Diffie-Hellman, elliptic-curve, weak-hash and TLS/SSH configuration patterns across JavaScript/TypeScript, Python, Go, Java/Kotlin, Rust, C#, Ruby, PHP, Solidity and common config files, then writes:

| File | What it is |
|---|---|
| `cbom.json` | CycloneDX 1.6 cryptography bill of materials, one component per algorithm with every occurrence as evidence |
| `quantrich.sarif` | SARIF 2.1.0 for GitHub code scanning |
| `QUANTRICH.md` | Human-readable report: grade, inventory, and what to replace first |

## How it prioritises

| Priority | Class | Why |
|---|---|---|
| critical | Private keys committed to the repo | A leak today |
| high | Key exchange and public-key encryption (RSA-OAEP, ECDH, X25519, TLS/SSH groups) | Data protected by these can be recorded now and decrypted later |
| high | MD5, SHA-1, DES, RC4, TLS 1.0/1.1 | Broken without a quantum computer |
| medium | Signatures and keys (RSA, ECDSA, Ed25519) | Forgeable only once a quantum computer exists |

Grade: **A** nothing found · **B** signatures only · **C** harvestable key exchange or weak algorithms · **D** both · **F** private keys in the repo.

## Options

```
--out <dir>        where to write the three files (default: the scanned path)
--no-write         print only
--json             full result as JSON
--fail-on <level>  exit 1 on findings at or above: critical | high | medium
--exclude <path>   skip a path (repeatable)
```

Suppress one line with a comment containing `quantrich:ignore`.

## GitHub Action

```yaml
name: Quant.rich
on: [push, pull_request]
jobs:
  crypto-inventory:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write
    steps:
      - uses: actions/checkout@v4
      - uses: erboland/quantrich@main
        with:
          fail-on: high
```

## Limits

This is a pattern scanner. It finds call sites and configuration, not data flow, so review each finding. It does not see cryptography inside compiled dependencies, cloud KMS settings or hardware. It reports where to look and in what order; it does not rewrite code.
