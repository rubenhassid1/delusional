#!/usr/bin/env node
// Writes the folder of a small online home-goods shop: 6 months of orders, returns, ads, products, emails.
//   node make.mjs <empty dir>   write the folder
//   node make.mjs --truth       print the computed numbers as JSON, write nothing
import fs from 'node:fs';
import path from 'node:path';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = mulberry32(55120417);
const int = (a, b) => a + Math.floor(R() * (b - a + 1));
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wpick = (pairs) => { const t = pairs.reduce((s, p) => s + p[1], 0); let r = R() * t; for (const p of pairs) { r -= p[1]; if (r < 0) return p[0]; } return pairs[pairs.length - 1][0]; };

const DAY = 86400000;
const D0 = Date.UTC(2026, 4, 4); // Mon 4 May 2026
const NDAYS = 182; // to Sun 1 Nov 2026
const iso = (d) => new Date(D0 + d * DAY).toISOString().slice(0, 10);
const dt = (d) => new Date(D0 + d * DAY);
const dayOf = (m, dd) => Math.round((Date.UTC(2026, m - 1, dd) - D0) / DAY);
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dec = (c) => (c / 100).toFixed(2);
const money = (c) => { const s = (Math.abs(c) / 100).toFixed(2); const [i, f] = s.split('.'); return (c < 0 ? '-$' : '$') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + f; };
const csvf = (v) => { const s = String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csv = (rows) => rows.map((r) => r.map(csvf).join(',')).join('\n') + '\n';

// ---------- products ----------
const PRODUCTS = [
  ['LIN-DUV-Q', 'Washed linen duvet cover - Queen, oat', 'bedding', 13900, 4600, 3],
  ['LIN-DUV-K', 'Washed linen duvet cover - King, oat', 'bedding', 15900, 5400, 1.2],
  ['LIN-PIL-2', 'Linen pillowcases (pair)', 'bedding', 4200, 1300, 3],
  ['THR-WAF', 'Waffle wool throw', 'living', 8900, 3100, 2],
  ['BLK-CTN', 'Cotton gauze blanket', 'living', 10900, 3800, 1.2],
  ['MUG-STN', 'Stoneware mug', 'kitchen', 2400, 700, 4],
  ['MUG-SET4', 'Stoneware mug set of 4', 'kitchen', 8200, 2400, 1.5],
  ['BWL-CER', 'Ceramic bowl', 'kitchen', 2800, 800, 2.5],
  ['NAP-LIN4', 'Linen napkins (set of 4)', 'kitchen', 3600, 1100, 2],
  ['RUN-TBL', 'Linen table runner', 'kitchen', 4400, 1400, 1.2],
  ['CAN-FIG', 'Candle - fig leaf', 'scent', 3400, 900, 3],
  ['CAN-CED', 'Candle - cedar & smoke', 'scent', 3400, 900, 3],
  ['DIF-OAK', 'Reed diffuser - oakmoss', 'scent', 2900, 800, 2],
  ['TWL-BTH', 'Cotton bath towel', 'bath', 3800, 1200, 2.5],
  ['TWL-SET', 'Bath towel set (2 bath, 2 hand)', 'bath', 9600, 3200, 1.5],
  ['BSK-SEA', 'Seagrass basket', 'living', 5800, 1900, 1.5],
  ['VAS-CLY', 'Clay vase', 'living', 4600, 1400, 1.5],
  ['RUG-JUT', 'Jute rug 4x6', 'living', 11900, 4700, 0.8],
].map(([sku, name, cat, price, cost, w]) => ({ sku, name, cat, price, cost, w }));
const P = Object.fromEntries(PRODUCTS.map((p) => [p.sku, p]));
const DUV = 'LIN-DUV-Q';

// ---------- channels, codes, countries ----------
const CHANNELS = [['social_ads', 0.42], ['search_ads', 0.2], ['creators', 0.09], ['email', 0.14], ['organic', 0.15]];
const COUNTRIES = [['US', 60], ['CA', 12], ['GB', 10], ['AU', 6], ['DE', 5], ['NL', 4], ['IE', 3]];
const HOLIDAY = [dayOf(7, 2), dayOf(7, 3), dayOf(7, 4), dayOf(7, 5), dayOf(7, 1)];
const LEAK_START = dayOf(8, 27);
const MARKET_DAY = dayOf(7, 19);

// ---------- customers ----------
const custIds = new Set();
const newCust = () => { for (;;) { const id = 'C' + int(10000, 99999); if (!custIds.has(id)) { custIds.add(id); return id; } } };
const repeaters = [];
for (let i = 0; i < 250; i++) repeaters.push({ id: newCust(), orders: int(2, 6), country: wpick(COUNTRIES), first: int(0, 120) });

// ---------- orders ----------
const orders = [];
function productFor(channel, repeat) {
  return wpick(PRODUCTS.map((p) => {
    let w = p.w;
    if (p.sku === DUV) w = channel === 'social_ads' ? 11 : repeat ? 0.8 : 2.2;
    if (repeat && (p.cat === 'kitchen' || p.cat === 'scent' || p.sku === 'TWL-SET' || p.sku === 'THR-WAF')) w *= 1.8;
    return [p, w];
  }));
}
function qtyFor(p) {
  if (['MUG-STN', 'BWL-CER', 'CAN-FIG', 'CAN-CED'].includes(p.sku)) return wpick([[1, 50], [2, 30], [3, 10], [4, 10]]);
  return wpick([[1, 88], [2, 10], [3, 2]]);
}
function addOrder(o) { orders.push(o); return o; }
function codeFor(channel, d, firstOrder, repeat) {
  if (channel === 'social_ads' && chance(0.58)) return ['SOCIAL20', 0.2];
  if (channel === 'creators' && chance(0.6)) return ['CREATOR15', 0.15];
  if (d >= dayOf(6, 15) && d <= dayOf(7, 31) && (channel === 'email' || channel === 'organic') && chance(0.28)) return ['SUMMER15', 0.15];
  if (firstOrder && !repeat && channel !== 'social_ads' && chance(0.12)) return ['WELCOME10', 0.1];
  if (repeat && chance(0.04)) return ['WELCOME10', 0.1];
  return ['', 0];
}
// one-time buyers, day by day
for (let d = 0; d < NDAYS; d++) {
  const w = dt(d).getUTCDay();
  let n = 7.4 + d * 0.01 + (w === 0 || w === 6 ? 1.6 : 0) + (R() - 0.5) * 3;
  n = Math.max(4, Math.round(n));
  for (let k = 0; k < n; k++) {
    const country = wpick(COUNTRIES);
    if (country === 'US' && HOLIDAY.includes(d) && chance(0.7)) continue;
    const channel = wpick(CHANNELS);
    const p = productFor(channel, false);
    const qty = qtyFor(p);
    const [code, pct] = codeFor(channel, d, true, false);
    addOrder({ d, cust: newCust(), sku: p.sku, qty, price: p.price, code, disc: Math.round(qty * p.price * pct), channel, country, repeat: false });
  }
}
// repeat customers
for (const c of repeaters) {
  let d = c.first;
  for (let k = 0; k < c.orders; k++) {
    if (d >= NDAYS) break;
    if (!(c.country === 'US' && HOLIDAY.includes(d))) {
      const channel = k === 0 ? wpick([['organic', 4], ['search_ads', 3], ['social_ads', 1], ['creators', 1]]) : wpick([['email', 6], ['organic', 4], ['search_ads', 1]]);
      const p = productFor(channel, true);
      const qty = qtyFor(p) + (chance(0.4) ? 1 : 0);
      const [code, pct] = codeFor(channel, d, k === 0, true);
      addOrder({ d, cust: c.id, sku: p.sku, qty, price: p.price, code, disc: Math.round(qty * p.price * pct), channel, country: c.country, repeat: true });
    }
    d += int(14, 60);
  }
}
// the market thank-you code: a handful of real market visitors, then everyone
const marketCust = [];
for (let i = 0; i < 35; i++) marketCust.push(newCust());
const marketUsers = shuffle(marketCust.slice()).slice(0, 19);
for (const c of marketUsers) {
  const d = MARKET_DAY + int(1, 30);
  const p = productFor('email', true); const qty = qtyFor(p);
  addOrder({ d, cust: c, sku: p.sku, qty, price: p.price, code: 'THANKYOU30', disc: Math.round(qty * p.price * 0.3), channel: 'email', country: 'US', repeat: false, market: true });
}
for (let d = LEAK_START; d < NDAYS; d++) {
  const n = Math.max(0, Math.round(1.5 + (d - LEAK_START) * 0.055 + (R() - 0.5) * 2.5));
  for (let k = 0; k < n; k++) {
    const country = wpick([['US', 45], ['CA', 14], ['GB', 14], ['AU', 9], ['DE', 8], ['NL', 6], ['IE', 4]]);
    const channel = wpick([['organic', 7], ['search_ads', 2], ['social_ads', 1]]);
    const p = productFor('organic', false); const qty = qtyFor(p);
    addOrder({ d, cust: newCust(), sku: p.sku, qty, price: p.price, code: 'THANKYOU30', disc: Math.round(qty * p.price * 0.3), channel, country, repeat: false, leak: true });
  }
}
orders.sort((a, b) => a.d - b.d || a.cust.localeCompare(b.cust));
for (const o of orders) o.time = `${String(int(6, 23)).padStart(2, '0')}:${String(int(0, 59)).padStart(2, '0')}`;
orders.sort((a, b) => a.d - b.d || a.time.localeCompare(b.time) || a.cust.localeCompare(b.cust));
orders.forEach((o, i) => { o.id = 10001 + i; o.net = o.qty * o.price - o.disc; o.cost = o.qty * P[o.sku].cost; });

// ---------- returns ----------
const RET_REASON_DUV = [['Changed my mind', 34], ['Not as described', 22], ['Other', 30], ["Doesn't suit my space", 9], ['Ordered by mistake', 5]];
const RET_REASON = [['Changed my mind', 40], ['Arrived damaged', 18], ['Wrong item sent', 6], ['Other', 22], ['Not as described', 9], ["Doesn't suit my space", 5]];
const returns = [];
for (const o of orders) {
  let p = 0.05;
  if (o.sku === DUV) p = 0.33;
  else if (['VAS-CLY', 'MUG-SET4', 'BWL-CER'].includes(o.sku)) p = 0.06;
  if (o.repeat && o.sku !== DUV) p *= 0.5;
  if (!chance(p)) continue;
  const rd = o.d + int(7, 24);
  if (rd >= NDAYS) continue;
  let reason = o.sku === DUV ? wpick(RET_REASON_DUV) : wpick(RET_REASON);
  if (reason === 'Arrived damaged' && !['VAS-CLY', 'MUG-SET4', 'BWL-CER', 'MUG-STN', 'DIF-OAK', 'CAN-FIG', 'CAN-CED'].includes(o.sku)) reason = 'Changed my mind';
  o.returned = true;
  returns.push({ o, d: rd, refund: o.net, reason });
}
returns.sort((a, b) => a.d - b.d || a.o.id - b.o.id);
returns.forEach((r, i) => { r.id = `R${String(3001 + i)}`; });

// ---------- ad spend ----------
const ads = [];
for (let w = 0; w < 26; w++) {
  const ws = iso(w * 7);
  const s = 165000 + int(-14000, 14000) + (w > 16 ? 9000 : 0);
  ads.push([ws, 'social_ads', s, Math.round(s / 100 * int(95, 125)), Math.round(s / 100 * int(14, 19) / 10)]);
  const g = 64000 + int(-8000, 8000);
  ads.push([ws, 'search_ads', g, Math.round(g / 100 * int(18, 26)), Math.round(g / 100 * int(9, 13) / 10)]);
  const c = 21000 + int(-2000, 2000);
  ads.push([ws, 'creators', c, '', '']);
}

// ---------- emails ----------
const FIRST = ['Dana', 'Priya', 'Marcus', 'Elin', 'Tom', 'Grace', 'Hugo', 'Aisha', 'Ben', 'Carla', 'Jonas', 'Mei', 'Olivia', 'Raf', 'Sophie', 'Kwame', 'Lotte', 'Nina', 'Pete', 'Rosie', 'Sanjay', 'Tess', 'Will', 'Yara', 'Zoe', 'Fergus', 'Ines', 'Jamal', 'Kate', 'Leo', 'Maddie', 'Noor', 'Oscar', 'Paula', 'Quinn', 'Ruth', 'Stefan', 'Uma', 'Vic', 'Wendy'];
const LAST = ['Whitfield', 'Narang', 'Bell', 'Sandberg', 'Okoro', 'Hale', 'Brandt', 'Rahman', 'Cole', 'Ferreira', 'Vos', 'Lin', 'Hart', 'Moreno', 'Duval', 'Mensah', 'de Wit', 'Kowal', 'Reilly', 'Ashby', 'Iyer', 'Lowe', 'Pratt', 'Haddad', 'Quist'];
const usedNames = new Set();
const person = () => { for (;;) { const f = pick(FIRST), l = pick(LAST); if (usedNames.has(f + l)) continue; usedNames.add(f + l); const style = int(0, 3); const local = [`${f}.${l}`, `${f}${l[0]}`, `${f[0]}${l}`, `${f}_${l}${int(1, 99)}`][style].toLowerCase().replace(/[^a-z0-9._]/g, ''); return { first: f, name: `${f} ${l}`, email: `${local}@example.com` }; } };
const SHOP = 'Fernhollow Home'; const SHOPMAIL = 'hello@fernhollow.example.com';
const FOUNDER = { name: 'Jess Arden', email: 'jess@fernhollow.example.com' }; const SAM = { name: 'Sam Okafor', email: 'sam@fernhollow.example.com' };
const emails = [];
const stamp = (d) => `${String(int(7, 22)).padStart(2, '0')}:${String(int(0, 59)).padStart(2, '0')}`;
function email(d, from, to, subject, body) { emails.push({ d, t: stamp(d), from, to, subject, body }); }
const hi = (p) => pick([`Hi,`, `Hello,`, `Hi there,`, `Hey!`, `Hi ${SHOP} team,`, `Good morning,`, `Hello -`, '']);
const bye = (p) => pick([`Thanks,\n${p.first}`, `Thank you\n${p.name}`, `cheers\n${p.first}`, `${p.first}`, `Best,\n${p.name}`, `Thanks so much!\n${p.first}`, `- ${p.first[0]}`, `Kind regards,\n${p.name}`]);

// A. the queen cover, many ways of saying it is too small
const duvRefs = [(o) => 'the linen duvet cover', (o) => 'your washed linen duvet (queen)', (o) => 'the queen duvet cover in oat', (o) => `order #${o.id}`, (o) => `my order (#${o.id})`, (o) => 'the oat linen cover', (o) => 'the duvet cover I bought', (o) => `the bedding from order ${o.id}`, (o) => 'the Queen cover'];
const fitLines = [
  "it's too small for my queen duvet.",
  'there is about 6 inches of comforter hanging out the bottom no matter what I do.',
  "it doesn't reach the corners of my insert, so the corners just flop.",
  'I measured it: roughly 84 x 84 inches. My insert is a standard queen, 90 x 92.',
  "it's short on both sides once the insert is in.",
  'I had to wrestle the insert in and it bunches up because there is just no room.',
  'it is very tight, the seams pull at the corners.',
  "honestly it's more like a full than a queen.",
  'it is smaller than what the listing says.',
  'it barely covers the top of the mattress.',
  'my comforter pokes out of the end of it.',
  'the sizing is way off.',
  "the dimensions don't match the website, it's a good few cm under.",
  'after the first wash it came out noticeably smaller and now it does not fit at all.',
  'the insert has to be folded to go in. not ideal.',
  'it is snug to the point that I can not button it closed.',
  'my 88 inch wide duvet will not go in without scrunching.',
  "it doesn't cover the duvet, there's a gap at the foot of the bed.",
  'I thought queen meant queen?? it is maybe 80-something inches across.',
  'it shrank a lot in the wash (cold, like the label says), now it is too narrow.',
  'it looks lovely but it is several inches under a normal queen.',
  'it is undersized for a queen.',
  "the corners of my insert don't make it to the corners of the cover.",
  'it is not long enough for my comforter.',
];
const fitAsks = ['Can I return it?', 'How do I send it back?', 'I have started a return.', 'Is there a bigger one?', 'Can I swap it for the king?', 'Please advise.', 'Really disappointed, I wanted to love it.', "I've already sent it back through the portal.", 'Do you have the actual measurements?', ''];
const duvOrders = shuffle(orders.filter((o) => o.sku === DUV && o.returned)).slice(0, 18).concat(shuffle(orders.filter((o) => o.sku === DUV && !o.returned)).slice(0, 6));
const fitTexts = shuffle(fitLines.slice());
duvOrders.forEach((o, i) => {
  const p = person(); const ref = pick(duvRefs)(o); const line = fitTexts[i % fitTexts.length];
  const opener = pick([`I got ${ref} last week and ${line}`, `Re ${ref}: ${line}`, `Just received ${ref}. Unfortunately ${line}`, `So ${ref} arrived and ${line}`, `About ${ref} - ${line}`, `Bit annoyed. ${ref[0].toUpperCase() + ref.slice(1)}, ${line}`]);
  const subj = pick(['duvet cover', `Order #${o.id}`, 'Return', 'Re: your order has shipped', 'problem with my order', 'queen cover', 'question', 'Not happy']);
  email(o.d + int(3, 9), p, SHOPMAIL, subj, `${hi(p)}\n\n${opener} ${pick(fitAsks)}\n\n${bye(p)}`);
});
// B. people who like the cover (nothing about how it sits on the bed)
const duvPos = ['The oat colour is even nicer in person.', 'So soft after the first wash, I love it.', 'Just wanted to say the linen duvet cover is gorgeous, the texture is perfect.', 'Bought the queen cover as a gift for my sister and she adores the colour.'];
for (const t of duvPos) { const o = pick(orders.filter((x) => x.sku === DUV && !x.returned)); const p = person(); email(o.d + int(4, 12), p, SHOPMAIL, pick(['thank you!', 'love it', 'quick note']), `${hi(p)}\n\n${t} ${pick(['Will be back for the pillowcases.', 'Thanks!', 'Great packaging too.', ''])}\n\n${bye(p)}`); }
// C. shipping questions
const shipQ = ["where's my order? it's been 9 days", 'tracking has not moved since Tuesday', 'Can you tell me when order #{id} ships?', 'my parcel says delivered but it is not here', 'do you ship to Norway?', 'how long does shipping to Australia usually take', 'Can I change the address on #{id}? I moved', 'the courier left a card, can you rebook', 'Is express available?', 'ordered on the 3rd, still processing?'];
for (let i = 0; i < 10; i++) { const o = pick(orders); const p = person(); email(o.d + int(2, 10), p, SHOPMAIL, pick(['shipping', `order ${o.id}`, 'delivery?', 'Where is my parcel']), `${hi(p)}\n\n${shipQ[i].replace('{id}', o.id)}\n\n${bye(p)}`); }
// D. broken things
const dmg = [['MUG-SET4', 'one of the mugs arrived with a chip in the rim'], ['VAS-CLY', 'the vase arrived cracked straight down the side'], ['BWL-CER', 'bowl was in pieces when I opened the box'], ['MUG-STN', 'the handle snapped off in transit'], ['CAN-CED', 'the candle jar is cracked'], ['VAS-CLY', 'small crack near the base of the vase, photo attached']];
for (const [sku, t] of dmg) { const o = pick(orders.filter((x) => x.sku === sku)); const p = person(); email(o.d + int(3, 8), p, SHOPMAIL, pick(['damaged', `Order #${o.id} - broken`, 'arrived broken :(']), `${hi(p)}\n\nOrder #${o.id}: ${t}. ${pick(['Can you send a replacement?', 'Refund please.', 'What do I do?', ''])}\n\n${bye(p)}`); }
// E. product questions
const prodQ = ['Is the waffle throw machine washable?', 'How long does the fig candle burn for?', 'Do you sell a pad for the jute rug?', 'Are the mugs dishwasher safe?', 'Will you restock the cedar candle soon?', 'Is the seagrass basket big enough for a throw blanket?', 'Can I buy the towels in white?', 'Do the napkins come pre-washed?', 'What size is the jute rug exactly, in cm?'];
for (const t of prodQ) { const p = person(); email(int(0, NDAYS - 1), p, SHOPMAIL, pick(['question', 'quick question', 'product q', '']), `${hi(p)}\n\n${t}\n\n${bye(p)}`); }
// F. the thank-you code
email(MARKET_DAY, FOUNDER, 'Linden St market sign-ups (35 people, bcc)', 'thank you for coming by!', `Hi all,\n\nThank you so much for stopping by our table at the Linden Street makers market yesterday. It was our first market and it meant a lot.\n\nAs promised, here's a little thank-you: THANKYOU30 takes 30% off one order. It's just for the 35 of you who signed up at the stall, so please keep it between us :)\n\nJess\n${SHOP}`);
const codeMails = [
  [MARKET_DAY + 3, 'the THANKYOU30 code from the market is not working at checkout? says invalid'],
  [LEAK_START + 4, 'Saw THANKYOU30 posted on a deals forum, does it still work? Want to get the towel set.'],
  [LEAK_START + 15, 'my coworker sent me a 30% off code she found on some coupon site, just checking it is legit before I order'],
  [LEAK_START + 26, 'is the 30% code from the BargainBuzz thread a real one? used it and wanted to make sure my order is ok'],
  [LEAK_START + 40, 'Used the thank you code someone shared in a facebook group, love the mugs!!'],
  [LEAK_START + 52, 'Can I use the 30 percent code twice? got it off a discount code website'],
];
for (const [d, t] of codeMails) { const p = person(); email(d, p, SHOPMAIL, pick(['discount code', 'code question', 'promo', 'checkout']), `${hi(p)}\n\n${t}\n\n${bye(p)}`); }
// G. partner
email(dayOf(7, 6), SAM, FOUNDER.email, 'quiet one', 'Quiet week last week, I was off for the 4th too lol. Back at it.\n\nS');
email(dayOf(9, 14), SAM, FOUNDER.email, 'ads', 'Social is our top revenue channel again by a mile. Should we put more into it for Q4? I can bump the budget whenever.\n\nSam');
email(dayOf(10, 30), SAM, FOUNDER.email, 'monday', "Can you send me the weekly update Monday? Want to plan the Q4 ad budget before the holidays. Keep it short pls\n\nSam");
// H. compliments, wholesale, other returns, junk
const compl = ['The towel set is the best thing I bought this year.', 'Mugs arrived beautifully packed, thank you for the handwritten note!', 'Love the candles, the cedar one smells like a cabin.', 'second order and still impressed, thank you', 'The basket is perfect for our living room.', 'Just wanted to say the customer service was lovely.'];
for (const t of compl) { const p = person(); email(int(0, NDAYS - 1), p, SHOPMAIL, pick(['thank you', 'love it', ':)', 'hello']), `${hi(p)}\n\n${t}\n\n${bye(p)}`); }
const whole = ['We run a small gift shop and would love to stock your candles. Do you do wholesale?', 'Writing a piece on independent homeware brands, could we feature your mugs?', 'Do you offer trade pricing for interior designers?', 'Interested in 40 mug sets for a corporate gift, can you quote?'];
for (const t of whole) { const p = person(); email(int(0, NDAYS - 1), p, SHOPMAIL, pick(['wholesale', 'press enquiry', 'trade', 'bulk order']), `${hi(p)}\n\n${t}\n\n${bye(p)}`); }
const otherRet = [['THR-WAF', "the throw is a bit scratchier than I expected, I'd like to return it"], ['RUG-JUT', 'the rug colour is darker than it looked on my screen, can I return?'], ['TWL-BTH', 'ordered the wrong colour towel, my mistake. return?'], ['CAN-FIG', 'the fig scent is too strong for me sadly'], ['BSK-SEA', 'basket is lovely but I changed my mind, sorry!']];
for (const [sku, t] of otherRet) { const o = pick(orders.filter((x) => x.sku === sku)); const p = person(); email(o.d + int(3, 10), p, SHOPMAIL, pick(['return', `Order #${o.id}`, 'returning']), `${hi(p)}\n\n${t}\n\n${bye(p)}`); }
const junk = [['seo-growth@example.com', 'Rank #1 on search in 30 days', 'Hello sir/madam, we can get your store to page one. Reply for a free audit.'], ['no-reply@example.com', 'Your invoice is ready', 'Your monthly invoice for store hosting is ready to view in your account.'], ['deals@example.com', 'Partner with us', 'Our deals newsletter reaches 400k shoppers. List your store free this month.']];
for (const [from, s, b] of junk) email(int(0, NDAYS - 1), { name: from.split('@')[0], email: from, first: '' }, SHOPMAIL, s, b);

emails.sort((a, b) => a.d - b.d || a.t.localeCompare(b.t));

// ---------- files ----------
const files = {};
files['products.csv'] = csv([['sku', 'name', 'category', 'price', 'unit_cost'], ...PRODUCTS.map((p) => [p.sku, p.name, p.cat, dec(p.price), dec(p.cost)])]);
files['orders.csv'] = csv([['order_id', 'date', 'time', 'customer_id', 'sku', 'qty', 'unit_price', 'discount_code', 'discount', 'channel', 'country'],
  ...orders.map((o) => [o.id, iso(o.d), o.time, o.cust, o.sku, o.qty, dec(o.price), o.code, dec(o.disc), o.channel, o.country])]);
files['returns.csv'] = csv([['return_id', 'order_id', 'date', 'sku', 'qty', 'refund', 'reason'], ...returns.map((r) => [r.id, r.o.id, iso(r.d), r.o.sku, r.o.qty, dec(r.refund), r.reason])]);
files['ad_spend.csv'] = csv([['week_start', 'channel', 'spend', 'impressions', 'clicks'], ...ads.map((a) => [a[0], a[1], dec(a[2]), a[3], a[4]])]);
const seen = new Set();
for (const e of emails) {
  if (e.d >= NDAYS) e.d = NDAYS - 1;
  const t = dt(e.d);
  let name = `emails/${iso(e.d)}_${e.t.replace(':', '')}.txt`;
  let k = 2; while (seen.has(name)) name = `emails/${iso(e.d)}_${e.t.replace(':', '')}-${k++}.txt`;
  seen.add(name);
  const from = e.from.email ? `${e.from.name} <${e.from.email}>` : e.from;
  files[name] = `From: ${from}\nTo: ${e.to}\nDate: ${WD[t.getUTCDay()]}, ${t.getUTCDate()} ${MON[t.getUTCMonth()]} 2026 ${e.t}\nSubject: ${e.subject}\n\n${e.body}\n`;
}

// ---------- computed numbers ----------
const weekOf = (d) => Math.floor(d / 7);
const byChannel = {};
for (const [c] of CHANNELS) byChannel[c] = { orders: 0, gross: 0, disc: 0, net: 0, refunds: 0, cost: 0, spend: 0 };
for (const o of orders) { const b = byChannel[o.channel]; b.orders++; b.gross += o.qty * o.price; b.disc += o.disc; b.net += o.net; b.cost += o.cost; }
for (const r of returns) byChannel[r.o.channel].refunds += r.refund;
for (const a of ads) byChannel[a[1]].spend += a[2];
for (const b of Object.values(byChannel)) b.profit = b.net - b.refunds - b.cost - b.spend;
const fmtCh = (b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, k === 'orders' ? v : dec(v)]));
const skuStats = {};
for (const p of PRODUCTS) skuStats[p.sku] = { orders: 0, returned: 0 };
for (const o of orders) { skuStats[o.sku].orders++; if (o.returned) skuStats[o.sku].returned++; }
const others = orders.filter((o) => o.sku !== DUV);
const thank = orders.filter((o) => o.code === 'THANKYOU30');
const custOrders = new Map();
for (const o of orders) { if (!custOrders.has(o.cust)) custOrders.set(o.cust, []); custOrders.get(o.cust).push(o); }
const gp = (o) => o.net - (o.returned ? o.net : 0) - o.cost;
let gpAll = 0, gpRep = 0, nRep = 0;
for (const [c, os] of custOrders) { const g = os.reduce((s, o) => s + gp(o), 0); gpAll += g; if (os.length >= 2) { gpRep += g; nRep++; } }
const wk = (w) => { const os = orders.filter((o) => weekOf(o.d) === w); const rs = returns.filter((r) => weekOf(r.d) === w); const top = {}; for (const o of os) top[o.sku] = (top[o.sku] || 0) + o.qty; return { start: iso(w * 7), orders: os.length, units: os.reduce((s, o) => s + o.qty, 0), net: dec(os.reduce((s, o) => s + o.net, 0)), refunds: dec(rs.reduce((s, r) => s + r.refund, 0)), returns: rs.length, top: Object.entries(top).sort((a, b) => b[1] - a[1])[0] }; };
const holW = weekOf(dayOf(7, 1));
const usW = (w) => orders.filter((o) => weekOf(o.d) === w && o.country === 'US').length;
const nonUsW = (w) => orders.filter((o) => weekOf(o.d) === w && o.country !== 'US').length;
const truth = {
  channels: Object.fromEntries(Object.entries(byChannel).map(([k, v]) => [k, fmtCh(v)])),
  duvet: { orders: skuStats[DUV].orders, returned: skuStats[DUV].returned, rate: (skuStats[DUV].returned / skuStats[DUV].orders * 100).toFixed(1), others_orders: others.length, others_returned: others.filter((o) => o.returned).length, others_rate: (others.filter((o) => o.returned).length / others.length * 100).toFixed(1), fit_emails: duvOrders.length, refunds: dec(returns.filter((r) => r.o.sku === DUV).reduce((s, r) => s + r.refund, 0)) },
  code: { orders: thank.length, customers: new Set(thank.map((o) => o.cust)).size, discount: dec(thank.reduce((s, o) => s + o.disc, 0)), before_leak: thank.filter((o) => o.d < LEAK_START).length, from_leak: thank.filter((o) => o.d >= LEAK_START).length, intended: 35, net_sales: dec(thank.reduce((s, o) => s + o.net, 0)) },
  repeat: { customers: custOrders.size, repeaters: nRep, share_customers: (nRep / custOrders.size * 100).toFixed(1), gross_profit: dec(gpAll), repeat_profit: dec(gpRep), share_profit: (gpRep / gpAll * 100).toFixed(1) },
  this_week: wk(25), last_week: wk(24),
  holiday: { week_start: iso(holW * 7), us: usW(holW), us_prev: usW(holW - 1), us_next: usW(holW + 1), non_us: nonUsW(holW), non_us_prev: nonUsW(holW - 1), non_us_next: nonUsW(holW + 1), total: orders.filter((o) => weekOf(o.d) === holW).length, total_prev: orders.filter((o) => weekOf(o.d) === holW - 1).length },
  counts: { orders: orders.length, returns: returns.length, emails: emails.length },
};

const arg = process.argv[2];
if (arg === '--truth') { process.stdout.write(JSON.stringify(truth, null, 2) + '\n'); process.exit(0); }
if (!arg) { console.error('usage: node make.mjs <empty dir> | --truth'); process.exit(1); }
const out = path.resolve(arg);
fs.mkdirSync(out, { recursive: true });
for (const [f, t] of Object.entries(files).sort()) { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); }
