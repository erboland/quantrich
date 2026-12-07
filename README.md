# Quant.rich

The code behind [quant.rich](https://quant.rich): a scanner that answers one question about a website.

**Has this site switched its key exchange to the post-quantum standard (X25519MLKEM768)?**

It also holds the public leaderboard of banks, exchanges and payment companies, with the raw scan data, and a small tool that lists the quantum-vulnerable cryptography in a codebase.

| Folder | What it is | Run it |
|---|---|---|
| `web/lib/probe.mjs` | The scanner. One file, no dependencies. | `node web/scripts/scan-one.mjs example.com` |
| `web/` | The site: result pages, leaderboard, whole-company check, methodology, JSON API | `cd web && npm install && npm run dev`, then http://localhost:3210 |
| `web/data/` | The leaderboard scan as JSON, the list of targets, and earlier scans in `history/` | |
| `cli/` | `quantrich`: finds RSA, ECDH, ECDSA and friends in code and config, writes a CycloneDX CBOM, SARIF and a report | `node cli/bin/quantrich.mjs <path>` |
| `action.yml` | GitHub Action wrapper around the CLI | `uses: erboland/quantrich@main` |

## How the scanner works

It sends the first TLS message a current browser sends, with X25519MLKEM768 and X25519 key shares, reads which key-exchange group the server picks in its reply, and closes the connection. The handshake is never finished.

To do that without implementing ML-KEM, the hybrid key share carries a syntactically valid encapsulation key: 768 coefficients below q, packed 12 bits each, plus a seed. The server cannot tell it from a real one, and because the handshake stops at the ServerHello the private key is never needed.

An earlier version sent an empty `key_share` and read the group from the HelloRetryRequest. That was wrong for some servers, which pick a different group on a retry than when a browser offers a real share. It produced false negatives for three banks before anything was published.

Three more probes follow: a hello that offers post-quantum groups only, one that checks whether RSA key exchange is still accepted, and one ordinary handshake that reads the certificate. Private and internal addresses are refused.

## Grades

| Grade | Meaning |
|---|---|
| A+ | Post-quantum key exchange and a post-quantum certificate. Nobody has this yet. |
| A | Post-quantum key exchange is on |
| B | Supported, but the server does not prefer it |
| C | TLS 1.3 with classical key exchange only |
| D | TLS 1.2 only |
| F | No forward secrecy, or obsolete TLS |

An A is not a claim that a site is "quantum-safe". It means the site made the move current guidance asks for on its front door.

## Check a result yourself

You do not need this code to check a row. With OpenSSL 3.5 or newer:

```bash
openssl s_client -connect www.example.com:443 -groups X25519MLKEM768:X25519 -tls1_3 </dev/null 2>/dev/null | grep -E "Negotiated|Temp Key"
```

`Negotiated TLS1.3 group: X25519MLKEM768` means post-quantum. A `Temp Key` line with X25519 or a P-curve means classical.

## The leaderboard scan

```bash
cd web
npm run scan:leaderboard                 # every target in data/targets.mjs, written to data/leaderboard.json
npm run scan:leaderboard -- --failed     # only rows that had no grade last time
node scripts/scan-one.mjs example.com    # one domain, full JSON
```

The leaderboard scan is stricter than a single check. It grades the host visitors land on, scans every row that is not an A two more times and drops a row whose runs disagree, and compares each result with an independent OpenSSL 3.5 handshake where it can.

## Known limits

- Two vantage points. CDNs can answer differently by region, and some sites block data-centre or foreign networks.
- Front door only. It says nothing about APIs, mobile apps, VPNs, internal services or stored data.
- An A mostly tells you which CDN or cloud a company uses. Most sites that pass never made a decision; their provider switched it on.
- A low grade is not a breach. Nobody can break this traffic today. It means traffic copied now could be opened later, if a large quantum computer is built.

## Corrections

If a result looks wrong, run the OpenSSL command above and open an issue with the output. If the scanner was wrong, the row gets fixed and the fix is noted.

## How it was built

Built with AI coding agents. Reports of mistakes in the method are welcome.

## Licence

MIT. See `LICENSE`.
