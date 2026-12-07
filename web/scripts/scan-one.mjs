// node scripts/scan-one.mjs example.com   -> prints the full JSON result
import { scanDomain } from '../lib/probe.mjs';
const r = await scanDomain(process.argv[2] || '');
console.log(JSON.stringify(r, null, 2));
process.exit(r.ok ? 0 : 1);
