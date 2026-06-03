/**
 * Seed the central Question Bank.
 * Idempotent — uses stable string ids so re-running upserts in place.
 * Run: npm run seed:bank
 */
require('dotenv').config();
const { connectDB, mongoose } = require('../config/db');
const { Domain, Subdomain, BankChallenge } = require('../models');

// ── Taxonomy ────────────────────────────────────────────────────────
const DOMAINS = [
  { _id: 'dom-web', key: 'WEB', name: 'Web Exploitation', description: 'XSS, SQLi, SSRF, auth bypass and the rest of the browser attack surface.', iconKey: 'Globe', colorKey: 'sky', order: 10 },
  { _id: 'dom-crypto', key: 'CRYPTO', name: 'Cryptography', description: 'Classic ciphers, modern primitives, side channels, oracle attacks.', iconKey: 'Key', colorKey: 'violet', order: 20 },
  { _id: 'dom-pwn', key: 'PWN', name: 'Binary Exploitation', description: 'Memory corruption, ROP, shellcoding — the dark arts.', iconKey: 'Terminal', colorKey: 'red', order: 30 },
  { _id: 'dom-rev', key: 'REVERSING', name: 'Reverse Engineering', description: 'Disassembly, decompilation, packers, obfuscation.', iconKey: 'Cpu', colorKey: 'amber', order: 40 },
  { _id: 'dom-forensics', key: 'FORENSICS', name: 'Forensics', description: 'PCAPs, disk images, memory dumps, steganography.', iconKey: 'Search', colorKey: 'emerald', order: 50 },
  { _id: 'dom-osint', key: 'OSINT', name: 'OSINT', description: 'Open-source intelligence and recon.', iconKey: 'Eye', colorKey: 'fuchsia', order: 60 },
];

const SUBDOMAINS = [
  { _id: 'sub-web-xss', domainId: 'dom-web', key: 'XSS', name: 'Cross-Site Scripting', order: 10 },
  { _id: 'sub-web-sqli', domainId: 'dom-web', key: 'SQLI', name: 'SQL Injection', order: 20 },
  { _id: 'sub-web-auth', domainId: 'dom-web', key: 'AUTH', name: 'Auth Bypass', order: 30 },
  { _id: 'sub-web-ssrf', domainId: 'dom-web', key: 'SSRF', name: 'SSRF / RCE', order: 40 },
  { _id: 'sub-cry-classic', domainId: 'dom-crypto', key: 'CLASSIC', name: 'Classical', order: 10 },
  { _id: 'sub-cry-rsa', domainId: 'dom-crypto', key: 'RSA', name: 'RSA', order: 20 },
  { _id: 'sub-cry-aes', domainId: 'dom-crypto', key: 'AES', name: 'AES / Block Ciphers', order: 30 },
  { _id: 'sub-pwn-bof', domainId: 'dom-pwn', key: 'BOF', name: 'Buffer Overflow', order: 10 },
  { _id: 'sub-pwn-fmt', domainId: 'dom-pwn', key: 'FMT', name: 'Format String', order: 20 },
  { _id: 'sub-pwn-heap', domainId: 'dom-pwn', key: 'HEAP', name: 'Heap Exploitation', order: 30 },
  { _id: 'sub-rev-static', domainId: 'dom-rev', key: 'STATIC', name: 'Static Analysis', order: 10 },
  { _id: 'sub-rev-dyn', domainId: 'dom-rev', key: 'DYNAMIC', name: 'Dynamic Analysis', order: 20 },
  { _id: 'sub-for-net', domainId: 'dom-forensics', key: 'NETWORK', name: 'Network', order: 10 },
  { _id: 'sub-for-stego', domainId: 'dom-forensics', key: 'STEGO', name: 'Steganography', order: 20 },
  { _id: 'sub-for-mem', domainId: 'dom-forensics', key: 'MEMORY', name: 'Memory Forensics', order: 30 },
  { _id: 'sub-osint-people', domainId: 'dom-osint', key: 'PEOPLE', name: 'People Search', order: 10 },
  { _id: 'sub-osint-geo', domainId: 'dom-osint', key: 'GEO', name: 'Geolocation', order: 20 },
];

const BANK = [
  // WEB
  { _id: 'bc-web-001', domainId: 'dom-web', subdomainId: 'sub-web-xss', category: 'WEB', difficulty: 'EASY', basePoints: 100, title: 'Cookie Monster',
    description: 'A guestbook strips <script> but forgets event handlers. Land the flag from the admin cookie.', tags: ['xss', 'cookie-theft'], templateFlag: 'HACKFLOW{}',
    hints: [{ id: 'h1', order: 1, text: 'Try onerror= on a broken image.', pointCost: 10 }] },
  { _id: 'bc-web-002', domainId: 'dom-web', subdomainId: 'sub-web-xss', category: 'WEB', difficulty: 'MEDIUM', basePoints: 250, title: 'DOM Sink',
    description: 'A search page reflects ?q= into innerHTML. The CSP looks airtight… does it?', tags: ['dom-xss', 'csp-bypass'] },
  { _id: 'bc-web-003', domainId: 'dom-web', subdomainId: 'sub-web-sqli', category: 'WEB', difficulty: 'EASY', basePoints: 100, title: 'Login Bypass 101',
    description: 'Classic auth form. Get in as admin.', tags: ['sqli', 'auth-bypass'] },
  { _id: 'bc-web-004', domainId: 'dom-web', subdomainId: 'sub-web-sqli', category: 'WEB', difficulty: 'HARD', basePoints: 400, title: 'Blind Time',
    description: 'No errors. No reflection. Time is all you have.', tags: ['blind-sqli', 'time-based'] },
  { _id: 'bc-web-005', domainId: 'dom-web', subdomainId: 'sub-web-auth', category: 'WEB', difficulty: 'MEDIUM', basePoints: 250, title: 'JWT, the J is for Junk',
    description: 'The API trusts a JWT. The header has options. Read the flag at /admin.', tags: ['jwt', 'alg-none'] },
  { _id: 'bc-web-006', domainId: 'dom-web', subdomainId: 'sub-web-ssrf', category: 'WEB', difficulty: 'HARD', basePoints: 400, title: 'Metadata Tour',
    description: 'A PDF generator fetches URLs server-side. What lives at 169.254.169.254?', tags: ['ssrf', 'imds'] },
  { _id: 'bc-web-007', domainId: 'dom-web', subdomainId: 'sub-web-ssrf', category: 'WEB', difficulty: 'INSANE', basePoints: 600, title: 'Polyglot Pivot',
    description: 'SSRF behind a strict allowlist. Forge a request that passes both filters.', tags: ['ssrf', 'gopher', 'polyglot'] },

  // CRYPTO
  { _id: 'bc-cry-001', domainId: 'dom-crypto', subdomainId: 'sub-cry-classic', category: 'CRYPTO', difficulty: 'EASY', basePoints: 75, title: 'Caesar in a Hat',
    description: 'A note your colleague left, shifted just enough.', tags: ['caesar', 'classical'] },
  { _id: 'bc-cry-002', domainId: 'dom-crypto', subdomainId: 'sub-cry-classic', category: 'CRYPTO', difficulty: 'EASY', basePoints: 100, title: 'Vigenère Vibes',
    description: 'Key is short. English is helpful.', tags: ['vigenere', 'frequency'] },
  { _id: 'bc-cry-003', domainId: 'dom-crypto', subdomainId: 'sub-cry-rsa', category: 'CRYPTO', difficulty: 'MEDIUM', basePoints: 250, title: 'Small Sins',
    description: 'e=3, no padding, three ciphertexts. You know what to do.', tags: ['rsa', 'broadcast-attack'] },
  { _id: 'bc-cry-004', domainId: 'dom-crypto', subdomainId: 'sub-cry-rsa', category: 'CRYPTO', difficulty: 'HARD', basePoints: 400, title: 'Common Factor',
    description: 'Two moduli share a prime. Carry on.', tags: ['rsa', 'gcd'] },
  { _id: 'bc-cry-005', domainId: 'dom-crypto', subdomainId: 'sub-cry-aes', category: 'CRYPTO', difficulty: 'MEDIUM', basePoints: 250, title: 'ECB Penguin',
    description: 'An admin cookie encrypted with AES-ECB. The block boundary is your friend.', tags: ['aes-ecb', 'block-shuffle'] },
  { _id: 'bc-cry-006', domainId: 'dom-crypto', subdomainId: 'sub-cry-aes', category: 'CRYPTO', difficulty: 'HARD', basePoints: 400, title: 'Padding Oracle',
    description: 'The server tells you when padding is wrong. That is enough.', tags: ['aes-cbc', 'padding-oracle'] },

  // PWN
  { _id: 'bc-pwn-001', domainId: 'dom-pwn', subdomainId: 'sub-pwn-bof', category: 'PWN', difficulty: 'EASY', basePoints: 150, title: 'Welcome Overflow',
    description: 'gets(buf). No canary, no PIE. Win.', tags: ['stack-bof', 'ret2win'] },
  { _id: 'bc-pwn-002', domainId: 'dom-pwn', subdomainId: 'sub-pwn-bof', category: 'PWN', difficulty: 'MEDIUM', basePoints: 300, title: 'Tiny ROP',
    description: 'NX + ASLR. PIE off. Build a 3-gadget chain.', tags: ['rop', 'aslr'] },
  { _id: 'bc-pwn-003', domainId: 'dom-pwn', subdomainId: 'sub-pwn-fmt', category: 'PWN', difficulty: 'MEDIUM', basePoints: 300, title: 'Format Whisper',
    description: 'printf(user_input). Leak the canary and own RIP.', tags: ['format-string', 'canary-leak'] },
  { _id: 'bc-pwn-004', domainId: 'dom-pwn', subdomainId: 'sub-pwn-heap', category: 'PWN', difficulty: 'INSANE', basePoints: 600, title: 'Tcache Tango',
    description: 'libc-2.31 + tcache. Convert a UAF to arbitrary write.', tags: ['heap', 'tcache', 'uaf'] },

  // REVERSING
  { _id: 'bc-rev-001', domainId: 'dom-rev', subdomainId: 'sub-rev-static', category: 'REVERSING', difficulty: 'EASY', basePoints: 100, title: 'Strings.exe',
    description: 'Sometimes the answer is just sitting there. Look harder.', tags: ['static', 'strings'] },
  { _id: 'bc-rev-002', domainId: 'dom-rev', subdomainId: 'sub-rev-static', category: 'REVERSING', difficulty: 'MEDIUM', basePoints: 250, title: 'XOR Curtain',
    description: 'The binary decrypts itself at runtime with a 4-byte key. Find it without running.', tags: ['static', 'xor'] },
  { _id: 'bc-rev-003', domainId: 'dom-rev', subdomainId: 'sub-rev-dyn', category: 'REVERSING', difficulty: 'HARD', basePoints: 400, title: 'Anti-Anti-Debug',
    description: 'ptrace, IsDebuggerPresent, the works. Patch them out and reach the flag.', tags: ['dynamic', 'anti-debug'] },

  // FORENSICS
  { _id: 'bc-for-001', domainId: 'dom-forensics', subdomainId: 'sub-for-net', category: 'FORENSICS', difficulty: 'EASY', basePoints: 100, title: 'pcap Plain Text',
    description: 'An HTTP login is in the capture. The flag is the user-agent.', tags: ['pcap', 'http'] },
  { _id: 'bc-for-002', domainId: 'dom-forensics', subdomainId: 'sub-for-net', category: 'FORENSICS', difficulty: 'MEDIUM', basePoints: 250, title: 'DNS Tunnel',
    description: 'Someone is exfiltrating through subdomain queries. Decode it.', tags: ['pcap', 'dns'] },
  { _id: 'bc-for-003', domainId: 'dom-forensics', subdomainId: 'sub-for-stego', category: 'FORENSICS', difficulty: 'EASY', basePoints: 100, title: 'LSB Sunset',
    description: 'A pretty sunset PNG. The bottom bits are not what they seem.', tags: ['stego', 'lsb'] },
  { _id: 'bc-for-004', domainId: 'dom-forensics', subdomainId: 'sub-for-stego', category: 'FORENSICS', difficulty: 'MEDIUM', basePoints: 250, title: 'Audio Spectrum',
    description: 'It is just static. Until you look at the spectrogram.', tags: ['stego', 'audio'] },
  { _id: 'bc-for-005', domainId: 'dom-forensics', subdomainId: 'sub-for-mem', category: 'FORENSICS', difficulty: 'HARD', basePoints: 400, title: 'Volatility 101',
    description: 'A Windows 10 memory dump. Find the malicious process and pull its config.', tags: ['memory', 'volatility'] },

  // OSINT
  { _id: 'bc-osint-001', domainId: 'dom-osint', subdomainId: 'sub-osint-people', category: 'OSINT', difficulty: 'EASY', basePoints: 100, title: 'Hello, Handle',
    description: 'A single GitHub username. Find the rest of their footprint.', tags: ['social', 'github'] },
  { _id: 'bc-osint-002', domainId: 'dom-osint', subdomainId: 'sub-osint-geo', category: 'OSINT', difficulty: 'MEDIUM', basePoints: 200, title: 'Window Seat',
    description: 'A photo out of a plane window. Where was it taken from? (Lat,lon rounded.)', tags: ['geo', 'photo'] },
  { _id: 'bc-osint-003', domainId: 'dom-osint', subdomainId: 'sub-osint-geo', category: 'OSINT', difficulty: 'HARD', basePoints: 350, title: 'Skyline Shadow',
    description: 'A blurry city skyline. Identify the building and the time of day.', tags: ['geo', 'shadow'] },
];

async function upsert(model, docs) {
  for (const d of docs) {
    await model.updateOne({ _id: d._id }, { $set: d }, { upsert: true });
  }
}

async function recalcCounts() {
  for (const d of DOMAINS) {
    const c = await BankChallenge.countDocuments({ domainId: d._id, isRetired: { $ne: true } });
    await Domain.updateOne({ _id: d._id }, { $set: { challengeCount: c } });
  }
  for (const s of SUBDOMAINS) {
    const c = await BankChallenge.countDocuments({ subdomainId: s._id, isRetired: { $ne: true } });
    await Subdomain.updateOne({ _id: s._id }, { $set: { challengeCount: c } });
  }
}

async function run() {
  await connectDB();
  console.log('→ Seeding domains…');
  await upsert(Domain, DOMAINS);
  console.log('→ Seeding subdomains…');
  await upsert(Subdomain, SUBDOMAINS);
  console.log('→ Seeding bank challenges…');
  await upsert(BankChallenge, BANK.map((b) => ({
    ...b,
    freshnessScore: 100,
    usageCount: 0,
    usedByOrgIds: [],
    isRetired: false,
  })));
  await recalcCounts();
  console.log(`✅ Question Bank seeded: ${DOMAINS.length} domains, ${SUBDOMAINS.length} subdomains, ${BANK.length} challenges.`);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
