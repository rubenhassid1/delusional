#!/usr/bin/env node
// Writes the folder of a freelance designer doing her 2026 books.
//   node make.mjs <empty dir>   write the folder
//   node make.mjs --truth       print the computed numbers as JSON, write nothing
import fs from 'node:fs';
import path from 'node:path';

// ---------- seeded helpers ----------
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
const R = mulberry32(730211);
const int = (a, b) => a + Math.floor(R() * (b - a + 1));
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const DAY = 86400000;
const Y0 = Date.UTC(2026, 0, 1);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const iso = (d) => new Date(Y0 + d * DAY).toISOString().slice(0, 10);
const parts = (d) => { const t = new Date(Y0 + d * DAY); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, dd: t.getUTCDate(), wd: t.getUTCDay() }; };
const dayOf = (m, dd) => Math.round((Date.UTC(2026, m - 1, dd) - Y0) / DAY);
const isWeekday = (d) => { const w = parts(d).wd; return w > 0 && w < 6; };
const weekdayNear = (d) => { while (!isWeekday(d)) d++; return d; };
const dec = (c) => (c / 100).toFixed(2);
const money = (c) => { const s = (Math.abs(c) / 100).toFixed(2); const [i, f] = s.split('.'); return (c < 0 ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + f; };
const csvf = (v) => { const s = String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csv = (rows) => rows.map((r) => r.map(csvf).join(',')).join('\n') + '\n';
const fmtDate = (d, style) => {
  const p = parts(d);
  const mm = String(p.m).padStart(2, '0'); const dd = String(p.dd).padStart(2, '0');
  if (style === 0) return iso(d);
  if (style === 1) return `${p.dd} ${MON[p.m - 1]} 2026`;
  if (style === 2) return `${MON[p.m - 1]} ${p.dd}, 2026`;
  return `${mm}/${dd}/2026`;
};

// ---------- bank ledger with a guard against accidental look-alike charges ----------
const bank = []; // { d, desc, amt (signed cents), note, kind, ref }
const usedAmt = new Map(); // cents -> [days]
const isFree = (amt, days) => { const arr = usedAmt.get(amt); return !arr || days.every((d) => arr.every((x) => Math.abs(x - d) > 8)); };
const reserve = (amt, d) => { if (!usedAmt.has(amt)) usedAmt.set(amt, []); usedAmt.get(amt).push(d); };
const debit = (d, desc, amt, note, kind, ref) => { reserve(amt, d); const row = { d, desc, amt: -amt, note: note || '', kind, ref }; bank.push(row); return row; };
const credit = (d, desc, amt, note, kind, ref) => { const row = { d, desc, amt, note: note || '', kind, ref }; bank.push(row); return row; };
const freeAmt = (amt, days) => { let n = 0; while (!isFree(amt, days)) { amt += int(1, 37); if (++n > 500) throw new Error('no free amount'); } return amt; };

// ---------- clients and invoices ----------
const CLIENTS = [
  { name: 'Kestrel Media', bank: 'KESTREL MEDIA GROUP LLC', who: 'Ines Barlow', first: 'Ines' },
  { name: 'Halcyon Dental Group', bank: 'HALCYON DENTAL GRP', who: 'Paul Ashe', first: 'Paul' },
  { name: 'Juniper Lane Bakery', bank: 'JUNIPER LANE BAKERY INC', who: 'Rosa Quint', first: 'Rosa' },
  { name: 'Tessellate Architects', bank: 'TESSELLATE ARCHITECTS PC', who: 'Omar Lidell', first: 'Omar' },
  { name: 'Copperfield Outdoor', bank: 'COPPERFIELD OUTDOOR CO', who: 'Bea Strand', first: 'Bea' },
  { name: 'Marigold Events', bank: 'MARIGOLD EVENTS LLC', who: 'Dana Pruitt', first: 'Dana' },
  { name: 'Quayside Brewing', bank: 'QUAYSIDE BREWING CO', who: 'Theo Marsh', first: 'Theo', retainer: 120000 },
  { name: 'Vantor Labs', bank: 'VANTOR LABS INC', who: 'Kim Oduya', first: 'Kim' },
  { name: 'Silverbirch Yoga', bank: 'SILVERBIRCH YOGA STUDIO', who: 'Lou Fenn', first: 'Lou' },
  { name: 'Ember & Oak Furniture', bank: 'EMBER AND OAK FURNITURE', who: 'Gus Halloran', first: 'Gus' },
  { name: 'Riverbend Library Friends', bank: 'FRIENDS OF RIVERBEND LIB', who: 'Wren Abbott', first: 'Wren' },
  { name: 'Pomelo Skincare', bank: 'POMELO SKINCARE LTD', who: 'Ana Velloso', first: 'Ana' },
];
for (const c of CLIENTS) c.email = c.who.toLowerCase().replace(/[^a-z]+/g, '.') + '@' + c.name.toLowerCase().split(/[^a-z]+/)[0] + '.example.com';
const PROJECTS = ['Logo refresh', 'Packaging round 2', 'Website mockups', 'Menu redesign', 'Annual report layout', 'Social templates (12)', 'Brand guidelines PDF', 'Event poster series', 'Label design - 3 SKUs', 'Pitch deck polish', 'Signage concepts', 'Newsletter template', 'Photo art direction (1 day)', 'Icon set', 'Brochure reprint edits', 'Trade show banner', 'Landing page visuals', 'Catalog spreads'];

const invoices = [];
// retainer: Quayside, Jan..Nov
const quay = CLIENTS.find((c) => c.retainer);
for (let m = 1; m <= 11; m++) invoices.push({ d: weekdayNear(dayOf(m, 1)), client: quay, project: `Monthly design retainer - ${MON[m - 1]}`, amt: quay.retainer, terms: 14 });
const others = CLIENTS.filter((c) => !c.retainer);
const usedPerClient = new Map();
while (invoices.length < 60) {
  const c = pick(others);
  const d = weekdayNear(int(5, dayOf(11, 20)));
  let amt;
  do { amt = int(18, 272) * 2500; } while ((usedPerClient.get(c.name) || []).includes(amt));
  if (!usedPerClient.has(c.name)) usedPerClient.set(c.name, []);
  usedPerClient.get(c.name).push(amt);
  invoices.push({ d, client: c, project: pick(PROJECTS), amt, terms: pick([14, 30, 30, 30]) });
}
invoices.sort((a, b) => a.d - b.d || a.client.name.localeCompare(b.client.name));
invoices.forEach((v, i) => { v.no = `INV-${1001 + i}`; v.num = 1001 + i; });

// choose the invoices that never get paid
const pickUnpaid = (clientName, month) => {
  const c = invoices.filter((v) => v.client.name === clientName && parts(v.d).m === month);
  if (!c.length) throw new Error('no invoice for ' + clientName + ' ' + month);
  return c[0];
};
const ensureInvoice = (clientName, month, amt) => {
  const c = CLIENTS.find((x) => x.name === clientName);
  let v = invoices.find((x) => x.client === c && parts(x.d).m === month);
  if (!v) throw new Error('missing');
  return v;
};
// make sure the chosen clients have an invoice in the chosen month by rewriting one of theirs if needed
function forceMonth(clientName, month) {
  const c = CLIENTS.find((x) => x.name === clientName);
  if (invoices.some((x) => x.client === c && parts(x.d).m === month)) return;
  const cand = invoices.filter((x) => x.client === c);
  const v = cand[cand.length - 1];
  v.d = weekdayNear(dayOf(month, int(3, 20)));
}
forceMonth('Halcyon Dental Group', 3); forceMonth('Tessellate Architects', 6); forceMonth('Marigold Events', 10);
invoices.sort((a, b) => a.d - b.d || a.client.name.localeCompare(b.client.name));
invoices.forEach((v, i) => { v.no = `INV-${1001 + i}`; v.num = 1001 + i; });
const unpaid = [pickUnpaid('Halcyon Dental Group', 3), pickUnpaid('Tessellate Architects', 6), pickUnpaid('Quayside Brewing', 7), pickUnpaid('Marigold Events', 10)];
for (const u of unpaid) u.unpaid = true;
// each unpaid client must have at least one paid invoice
for (const u of unpaid) if (!invoices.some((v) => v.client === u.client && !v.unpaid)) throw new Error('client never pays');

// two pairs of invoices paid in one transfer
const combined = [];
for (const c of shuffle(others.slice())) {
  if (combined.length === 2) break;
  const vs = invoices.filter((v) => v.client === c && !v.unpaid && !v.combined);
  for (let i = 0; i + 1 < vs.length; i++) {
    if (vs[i + 1].d - vs[i].d <= 35 && vs[i + 1].d > vs[i].d) { vs[i].combined = vs[i + 1].combined = true; combined.push([vs[i], vs[i + 1]]); break; }
  }
}
if (combined.length < 2) throw new Error('no combined pairs');

// ---------- subscriptions ----------
const SUBS = [
  { key: 'framewell', descs: ['FRAMEWELL.IO', 'FRAMEWELL*SUBSCRIPTION'], amt: 2400, day: 5, cancel: dayOf(2, 20), stops: false },
  { key: 'lumastock', descs: ['LUMASTOCK SUBSCR', 'LUMASTOCK.COM MONTHLY'], amt: 4900, day: 22, cancel: dayOf(4, 2), stops: false },
  { key: 'typecase', descs: ['TYPECASE CLOUD', 'TYPECASE*CLOUD PLAN'], amt: 1299, day: 9, cancel: dayOf(5, 18), stops: false },
  { key: 'mockdeck', descs: ['MOCKDECK APP', 'MOCKDECK*PRO'], amt: 1900, day: 27, cancel: dayOf(6, 9), stops: false },
  { key: 'palettepro', descs: ['PALETTEPRO', 'PALETTEPRO*ANNUAL MO'], amt: 900, day: 16, cancel: dayOf(7, 27), stops: false },
  { key: 'cloudnest', descs: ['CLOUDNEST STORAGE', 'CLOUDNEST*2TB'], amt: 1199, day: 14, cancel: dayOf(3, 11), stops: true },
  { key: 'boardly', descs: ['BOARDLY', 'BOARDLY.APP TEAM'], amt: 1200, day: 19, cancel: dayOf(8, 3), stops: true },
  { key: 'northside', descs: ['NORTHSIDE GYM', 'NORTHSIDE GYM MEMBERSHIP'], amt: 3900, day: 1, cancel: dayOf(1, 30), stops: true },
  { key: 'vectorly', descs: ['VECTORLY SUITE', 'VECTORLY*SUITE MONTHLY'], amt: 5499, day: 3, cancel: null },
  { key: 'meetspace', descs: ['MEETSPACE VIDEO', 'MEETSPACE*PRO'], amt: 1499, day: 12, cancel: null },
  { key: 'streamly', descs: ['STREAMLY', 'STREAMLY*PREMIUM'], amt: 1549, day: 25, cancel: null },
  { key: 'fibrelink', descs: ['FIBRELINK INTERNET', 'FIBRELINK*AUTOPAY'], amt: 5999, day: 8, cancel: null },
  { key: 'tidewater', descs: ['TIDEWATER MOBILE', 'TIDEWATER MOBILE AUTOPAY'], amt: 6500, day: 24, cancel: null },
];
const subAfter = {};
for (const s of SUBS) {
  subAfter[s.key] = { count: 0, cents: 0 };
  for (let m = 1; m <= 12; m++) {
    const d = dayOf(m, s.day);
    if (s.cancel !== null && s.stops && d > s.cancel) continue;
    debit(d, chance(0.8) ? s.descs[0] : s.descs[1], s.amt, '', 'sub', s.key);
    if (s.cancel !== null && d > s.cancel) { subAfter[s.key].count++; subAfter[s.key].cents += s.amt; }
  }
}
// rent
for (let m = 1; m <= 12; m++) debit(dayOf(m, 1), 'WAVERLY RENTALS RENT', 215000, '', 'personal');
for (let m = 1; m <= 12; m++) { const d = dayOf(m, int(16, 20)); debit(d, pick(['SUNPEAK UTILITIES', 'SUNPEAK UTIL AUTOPAY']), freeAmt(int(5800, 14900), [d]), '', 'personal'); }
// estimated tax
for (const [m, dd] of [[1, 15], [4, 15], [6, 15], [9, 15]]) { const d = dayOf(m, dd); debit(d, 'STATE TAX AUTHORITY EST PMT', freeAmt(int(52, 71) * 10000, [d]), '', 'tax'); }

// ---------- business purchases ----------
const BIZ = [
  { key: 'papermill', name: 'Papermill Studio Supply', bank: ['PAPERMILL STUDIO SUPPLY', 'SQ *PAPERMILL STUDIO', 'PAPERMILL STUDIO SUP 0212'], kind: 'supplies', w: 14, addr: '212 Alder St',
    items: [['Bristol pad 9x12', 1499], ['Bristol pad 11x17', 2299], ['Fineliner set 8pc', 1850], ['Marker set 12', 3400], ['Tracing paper roll', 1275], ['Cutting mat A2', 2995], ['Craft knife + blades', 1140], ['Kraft board 10pk', 1690], ['Gouache tube', 895], ['Masking tape 3pk', 725], ['Foam board 20x30', 1150]] },
  { key: 'graphite', name: 'Graphite & Grain Art Store', bank: ['GRAPHITE & GRAIN', 'GRAPHITE AND GRAIN ART', 'SP GRAPHITE GRAIN'], kind: 'supplies', w: 8, addr: '48 Quarry Rd',
    items: [['Sketchbook A4', 1899], ['Pencil set 12', 1450], ['Watercolor paper block', 3150], ['Brush set synthetic', 2275], ['Ink bottle black', 1099], ['Kneaded eraser x2', 498], ['Drafting dots', 650]] },
  { key: 'brightleaf', name: 'Brightleaf Office Mart', bank: ['BRIGHTLEAF OFFICE MART #118', 'BRIGHTLEAF OFFICE', 'BRIGHTLEAF OFC MART'], kind: 'office', w: 8, addr: '1180 Commerce Way',
    items: [['Copy paper 500ct', 999], ['Toner cartridge', 6899], ['Envelopes 50ct', 899], ['Binder clips', 449], ['Archival pens 6pk', 2450], ['USB-C hub', 3999], ['Desk lamp bulb', 1299], ['Sticky notes 6pk', 749], ['Clear sleeves 25', 1125]] },
  { key: 'inkhouse', name: 'Inkhouse Print Co', bank: ['INKHOUSE PRINT CO', 'INKHOUSE PRINT', 'SQ *INKHOUSE PRINT CO'], kind: 'print', w: 12, addr: '9 Tannery Ln',
    items: [['Color proofs A3 x10', 4500], ['Business cards 250', 6800], ['Large format 24x36', 5400], ['Mounting board', 2200], ['Sample booklet x5', 9600], ['Matte proofs x4', 2600], ['Sticker sheet test', 1800]] },
  { key: 'copperline', name: 'Copperline Printers', bank: ['COPPERLINE PRINTERS', 'COPPERLINE PRINTERS INC', 'COPPERLINE PRNT'], kind: 'print', w: 5, addr: '300 Foundry St',
    items: [['Offset proof', 8500], ['Spot color test', 4200], ['Packaging dummy', 11800], ['Booklet proof 24pp', 6400]] },
  { key: 'ostra', name: 'Ostra Cafe', bank: ['OSTRA CAFE', 'TST* OSTRA CAFE', 'OSTRA CAFE & BAR'], kind: 'meal', w: 7, lo: 2400, hi: 9800 },
  { key: 'littlefig', name: 'Little Fig Bistro', bank: ['LITTLE FIG BISTRO', 'TST* LITTLE FIG', 'LITTLEFIG BISTRO'], kind: 'meal', w: 5, lo: 3800, hi: 12400 },
  { key: 'hanover', name: 'Hanover Noodle Bar', bank: ['HANOVER NOODLE BAR', 'SQ *HANOVER NOODLE', 'HANOVER NOODLE'], kind: 'meal', w: 4, lo: 2200, hi: 6400 },
  { key: 'marlow', name: 'Marlow Coffee Roasters', bank: ['MARLOW COFFEE ROASTERS', 'SQ *MARLOW COFFEE', 'MARLOW COFFEE RSTRS'], kind: 'meal', w: 9, lo: 950, hi: 2800 },
  { key: 'northbound', name: 'Northbound Rail', bank: ['NORTHBOUND RAIL TICKETS', 'NORTHBOUND RAIL', 'NBRAIL*TICKET'], kind: 'train', w: 8, lo: 3800, hi: 14600 },
  { key: 'swiftcab', name: 'Swiftcab', bank: ['SWIFTCAB *TRIP', 'SWIFTCAB', 'SWIFTCAB RIDE'], kind: 'cab', w: 13, lo: 1250, hi: 5600 },
  { key: 'skyhop', name: 'Skyhop Air', bank: ['SKYHOP AIR', 'SKYHOP AIRLINES', 'SKYHOP AIR WEB'], kind: 'flight', w: 2, lo: 22000, hi: 48000 },
  { key: 'harborview', name: 'Harborview Inn', bank: ['HARBORVIEW INN', 'HARBORVIEW INN & SUITES', 'HARBORVIEW HTL'], kind: 'hotel', w: 2, lo: 18900, hi: 42000 },
  { key: 'voltline', name: 'Voltline Electronics', bank: ['VOLTLINE ELECTRONICS', 'VOLTLINE ELEC #22', 'VOLTLINE.COM'], kind: 'tech', w: 6, addr: '77 Circuit Ave',
    items: [['USB-C cable 2m', 1999], ['Portable SSD 1TB', 10999], ['HDMI adapter', 2499], ['Wireless mouse', 4499], ['Monitor arm', 8999], ['Drawing glove', 1299], ['Card reader', 1799]] },
  { key: 'typeforge', name: 'Typeforge Foundry', bank: ['TYPEFORGE FOUNDRY', 'TYPEFORGE*LICENSE', 'TYPEFORGE.COM'], kind: 'font', w: 5, lo: 4500, hi: 38000 },
  { key: 'stillframe', name: 'Stillframe Images', bank: ['STILLFRAME IMAGES', 'STILLFRAME*PACK', 'STILLFRAME IMG'], kind: 'stock', w: 4, lo: 2900, hi: 14900 },
  { key: 'ledgerleaf', name: 'Ledgerleaf Books', bank: ['LEDGERLEAF BOOKS', 'LEDGERLEAF BOOKSHOP', 'SQ *LEDGERLEAF'], kind: 'books', w: 4, addr: '15 Market Sq',
    items: [['Grid Systems (used)', 2450], ['Type Specimen Annual', 3800], ['Color & Print handbook', 2995], ['Packaging Now vol 3', 4200], ['Sketching for Designers', 2700]] },
  { key: 'masterstroke', name: 'Masterstroke Courses', bank: ['MASTERSTROKE COURSES', 'MASTERSTROKE*ONLINE', 'MSTRSTROKE COURSES'], kind: 'course', w: 2, lo: 14900, hi: 39900 },
  { key: 'parcelpoint', name: 'Parcelpoint Shipping', bank: ['PARCELPOINT SHIPPING', 'PARCELPOINT #0451', 'PARCELPOINT SHIP'], kind: 'post', w: 7, lo: 1200, hi: 6800 },
];
const COWORK = { key: 'loft', name: 'The Loft Commons', bank: ['LOFT COMMONS', 'THE LOFT COMMONS COWORK', 'LOFTCOMMONS*DAYPASS'], kind: 'cowork', amt: 3500 };
const CONF = { key: 'designweek', name: 'Designweek Conference', bank: ['DESIGNWEEK CONF', 'DESIGNWEEK*TICKETS', 'DESIGNWEEK CONFERENCE'], kind: 'conf' };
const LAPTOP = { key: 'corewell', name: 'Corewell Computers', bank: ['COREWELL COMPUTERS', 'COREWELL COMPUTERS #7', 'COREWELL COMP'], kind: 'computer' };

const cl = () => pick(CLIENTS);
const NOTE = {
  supplies: () => pick(['supplies', 'biz - supplies', `paper etc for ${cl().name.split(' ')[0]} mockups`, 'work', 'art supplies (work)', 'W - supplies', 'studio stuff', `materials ${cl().name.split(' ')[0]} job`]),
  office: () => pick(['office', 'work - office stuff', 'printer stuff', 'biz', 'W office']),
  print: () => { const c = cl(); return pick([`proofs for ${c.name.split(' ')[0]}`, 'printing - work', `${c.name.split(' ')[0]} print test`, 'proofs', 'biz printing', `samples - ${c.name}`]); },
  meal: () => { const c = cl(); return pick([`lunch w/ ${c.first} (${c.name.split(' ')[0]})`, 'client mtg', `coffee w ${c.first} re: brief`, 'biz lunch', `${c.name.split(' ')[0]} kickoff coffee`, `mtg ${c.first}`, 'client coffee']); },
  train: () => pick([`train to ${cl().name.split(' ')[0]} kickoff`, 'train - client visit', 'work travel', 'train, shoot day']),
  cab: () => pick(['cab to client', `cab ${cl().name.split(' ')[0]} mtg`, 'taxi - work', 'cab home from shoot (late)', 'work cab']),
  flight: () => pick([`flight - ${cl().name.split(' ')[0]} job`, 'flight for client workshop']),
  hotel: () => pick(['hotel for shoot', `hotel - ${cl().name.split(' ')[0]} workshop`]),
  tech: () => pick(['work - cables', 'ext drive for archive', 'tech (work)', 'studio gear', 'biz equipment']),
  font: () => pick([`font license ${cl().name.split(' ')[0]} job`, 'fonts', 'font lic - work', `typeface for ${cl().name.split(' ')[0]}`]),
  stock: () => pick(['stock photos (work)', `images for ${cl().name.split(' ')[0]}`, 'image pack - biz']),
  books: () => pick(['design books (work)', 'reference books', 'biz - books']),
  course: () => pick(['course', 'online course - packaging', 'training (work)']),
  post: () => pick([`sent samples to ${cl().name.split(' ')[0]}`, 'postage - work', 'courier proofs', 'shipping (biz)']),
  cowork: () => pick(['cowork day', 'desk day pass', 'cowork', 'loft day - work']),
  conf: () => 'conference ticket',
  computer: () => 'new machine (work)',
};

// plan the purchases: day and vendor
const purchases = [];
const totalW = BIZ.reduce((s, v) => s + v.w, 0);
const pickBiz = () => { let r = R() * totalW; for (const v of BIZ) { r -= v.w; if (r < 0) return v; } return BIZ[BIZ.length - 1]; };
for (let i = 0; i < 132; i++) purchases.push({ vendor: pickBiz(), d: weekdayNear(int(3, 360)) });
// cowork passes, at least 9 days apart
{ let d = 10; for (let i = 0; i < 11; i++) { d = weekdayNear(d + int(18, 34)); if (d > 362) break; purchases.push({ vendor: COWORK, d }); } }
purchases.push({ vendor: CONF, d: dayOf(4, 21), fixedAmt: 64000 });
purchases.push({ vendor: LAPTOP, d: dayOf(5, 12), fixedAmt: 348900, laptop: 'machine' });
purchases.push({ vendor: LAPTOP, d: dayOf(5, 12), fixedAmt: 27900, laptop: 'cover' });
// the receipt the small ask points at
const named = { vendor: BIZ.find((v) => v.key === 'brightleaf'), d: dayOf(9, 14), named: true };
purchases.push(named);
purchases.sort((a, b) => a.d - b.d || (a.vendor.key < b.vendor.key ? -1 : 1));

// flags: which lose their receipt, which get charged twice
const eligible = purchases.filter((p) => !p.named && !p.laptop && p.vendor !== CONF && p.vendor !== COWORK);
const pool = shuffle(eligible.slice());
const dupSet = pool.slice(0, 8); const missSet = pool.slice(8, 23);
for (const p of dupSet) p.dup = true;
for (const p of missSet) p.missing = true;
named.dup = true;
for (const p of purchases) if (p.dup) p.dupGap = int(1, 4);

const round2 = (x) => Math.round(x);
const TAX = 0.0825;
for (const p of purchases) {
  const v = p.vendor;
  const days = p.dup ? [p.d, p.d + p.dupGap] : [p.d];
  if (p.named) {
    p.items = [['Bristol board pad 11x17', 1899], ['Archival ink pens 6pk', 2450], ['Copy paper 500ct', 999], ['Birthday card', 549], ['Gift wrap roll', 799], ['Party balloons 12pk', 649], ['Kids watercolor set', 1299]];
    p.sub = p.items.reduce((s, x) => s + x[1], 0); p.tax = round2(p.sub * TAX); p.amt = p.sub + p.tax;
    if (!isFree(p.amt, days)) throw new Error('named collides');
  } else if (p.fixedAmt) {
    p.amt = p.fixedAmt;
  } else if (v.kind === 'cowork') {
    p.amt = v.amt;
  } else if (v.items) {
    for (let k = 0; ; k++) {
      const n = int(1, 4); const its = shuffle(v.items.slice()).slice(0, n).map(([nm, c]) => [nm, c, chance(0.25) ? 2 : 1]);
      p.items = its.map(([nm, c, q]) => [q > 1 ? `${nm} x${q}` : nm, c * q]);
      p.sub = p.items.reduce((s, x) => s + x[1], 0); p.tax = round2(p.sub * TAX); p.amt = p.sub + p.tax;
      if (isFree(p.amt, days)) break;
      if (k > 200) throw new Error('items');
    }
  } else if (v.kind === 'meal') {
    const food = int(v.lo, v.hi); let tip = Math.round(food * pick([0.15, 0.18, 0.2, 0.2, 0.22]));
    while (!isFree(food + tip, days)) tip += 1;
    p.food = food; p.tip = tip; p.amt = food + tip;
  } else {
    p.amt = freeAmt(int(v.lo, v.hi), days);
  }
  if (!p.fixedAmt && !p.named && v.kind !== 'cowork' && !isFree(p.amt, days)) throw new Error('collision');
  p.variant = 0; if (chance(0.15)) p.variant = int(1, 2);
  p.note = NOTE[v.kind]();
  p.row = debit(p.d, v.bank[p.variant], p.amt, p.note, 'biz', p);
  if (p.dup) {
    let var2 = (p.variant + int(1, 2)) % 3;
    const note2 = chance(0.5) ? '' : (chance(0.5) ? p.note : NOTE[v.kind]());
    p.row2 = debit(p.d + p.dupGap, v.bank[var2], p.amt, note2, 'biz-dup', p);
  }
}

// ---------- invoice payments ----------
const payouts = []; // platform payouts, for fees
const otherCredits = [];
function payDay(v, lo, hi) { return Math.min(364, weekdayNear(v.d + int(lo, hi))); }
for (const pair of combined) {
  const [a, b] = pair; const d = payDay(b, 6, 20);
  const fmt = pick([`TRANSFER FROM ${a.client.bank} REF INV-${a.num} INV-${b.num}`, `ACH CREDIT ${a.client.bank} INV ${a.num}/${b.num}`]);
  credit(d, fmt, a.amt + b.amt, pick(['', `${a.client.first} paid both`]), 'income', [a.no, b.no]);
}
for (const v of invoices) {
  if (v.unpaid || v.combined) continue;
  const c = v.client;
  if (c.retainer) {
    const d = payDay(v, 8, 19);
    credit(d, pick([`TRANSFER FROM ${c.bank} REF ${v.no}`, `ACH CREDIT ${c.bank} ${v.no}`, `${c.bank} PAYMENT ${v.no}`]), v.amt, chance(0.3) ? 'quayside retainer' : '', 'income', [v.no]);
  } else if (chance(0.42)) {
    const d = payDay(v, 2, 21);
    credit(d, pick([`PAYFLO PAYOUT ${v.no}`, `PAYFLO*PAYOUT INV${v.num}`, `PAYFLO TRANSFER ${v.no} ${c.bank.split(' ')[0]}`]), v.amt, '', 'income', [v.no]);
    payouts.push({ d, amt: v.amt });
  } else {
    const d = payDay(v, 6, 44);
    const ref = chance(0.5) ? pick([` REF ${v.no}`, ` INV ${v.num}`, ` #${v.num}`]) : '';
    credit(d, pick([`TRANSFER FROM ${c.bank}`, `ACH CREDIT ${c.bank}`, `${c.bank} PAYMENT`]) + ref, v.amt, chance(0.2) ? `${c.first} pd` : '', 'income', [v.no]);
  }
}
// payments in January for 2025 work
credit(dayOf(1, 9), 'ACH CREDIT VANTOR LABS INC REF INV-0987', 285000, 'dec work', 'income-prior');
credit(dayOf(1, 20), 'TRANSFER FROM EMBER AND OAK FURNITURE #0991', 167500, '', 'income-prior');
// misc credits
credit(dayOf(3, 2), 'REFUND GRAPHITE & GRAIN', 1450, 'returned pencils', 'refund');
credit(dayOf(6, 30), 'INTEREST PAYMENT', 412, '', 'interest');
credit(dayOf(12, 31), 'INTEREST PAYMENT', 538, '', 'interest');
credit(dayOf(8, 12), 'TRANSFER FROM J MORALES', 4200, 'concert tix back', 'personal');
credit(dayOf(11, 3), 'TRANSFER FROM R ADEYEMI', 2650, 'dinner split', 'personal');
credit(dayOf(4, 28), 'TAX AUTHORITY REFUND', 31200, '', 'tax');

// platform fees, charged on the last day of each month
const FEE_DESCS = ['PAYFLO FEES', 'PAYFLO*MERCHANT FEES', 'PAYFLO MONTHLY FEE STMT'];
const feeRows = [];
for (let m = 1; m <= 12; m++) {
  const ps = payouts.filter((p) => parts(p.d).m === m);
  if (!ps.length) continue;
  const fee = ps.reduce((s, p) => s + Math.round(p.amt * 0.029) + 30, 0);
  const last = dayOf(m === 12 ? 12 : m + 1, m === 12 ? 31 : 1) - (m === 12 ? 0 : 1);
  const amt = freeAmt(fee, [last]);
  feeRows.push(debit(last, `${pick(FEE_DESCS)} ${MON[m - 1].toUpperCase()}`, amt, '', 'fee'));
}

// ---------- personal spending ----------
const PERS = [
  { descs: ['GREENBASKET MARKET', 'GREENBASKET MKT #31'], lo: 1800, hi: 13500, w: 16 },
  { descs: ['CORNER BEAN CAFE', 'SQ *CORNER BEAN'], lo: 350, hi: 1450, w: 14 },
  { descs: ['FERNWAY PHARMACY'], lo: 600, hi: 6800, w: 4 },
  { descs: ['CITYLINE TRANSIT RELOAD'], lo: 2000, hi: 5000, w: 4 },
  { descs: ['QUICKBITE DELIVERY', 'QUICKBITE*ORDER'], lo: 1900, hi: 5400, w: 8 },
  { descs: ['SHOPALOO.COM', 'SHOPALOO MKTPLACE'], lo: 1200, hi: 15800, w: 8 },
  { descs: ['RIVERSIDE CINEMA'], lo: 1400, hi: 3600, w: 2 },
  { descs: ['MAPLETON HARDWARE'], lo: 800, hi: 9200, w: 3 },
  { descs: ['FUELSTOP 0021', 'FUELSTOP'], lo: 3000, hi: 7200, w: 5 },
  { descs: ['BLOOM & ROOT FLORIST'], lo: 2500, hi: 7500, w: 1 },
  { descs: ['LANTERN THAI KITCHEN', 'TST* LANTERN THAI'], lo: 2800, hi: 8800, w: 4 },
  { descs: ['PIEDMONT PIZZA CO'], lo: 1800, hi: 4600, w: 3 },
  { descs: ['THREADLINE APPAREL'], lo: 2900, hi: 18900, w: 2 },
  { descs: ['HARBOR PET CLINIC'], lo: 6500, hi: 28000, w: 1 },
  { descs: ['WELLSPRING DENTAL'], lo: 4000, hi: 21000, w: 1 },
  { descs: ['PAGEBOUND BOOKS'], lo: 1200, hi: 4800, w: 1 },
  { descs: ['ATM WITHDRAWAL'], lo: 4000, hi: 10000, w: 3, round: true },
];
const pW = PERS.reduce((s, v) => s + v.w, 0);
const pickP = () => { let r = R() * pW; for (const v of PERS) { r -= v.w; if (r < 0) return v; } return PERS[0]; };
const TARGET = 900;
const savingsMonths = 12;
const TWINS = 6;
let need = TARGET - bank.length - savingsMonths - TWINS;
const persRows = [];
for (let i = 0; i < need; i++) {
  const v = pickP(); const d = int(0, 364);
  let amt = v.round ? int(4, 10) * 1000 : int(v.lo, v.hi);
  if (v.round) { let n = 0; while (!isFree(amt, [d])) { amt += 2000; if (++n > 20) break; } if (!isFree(amt, [d])) { amt = freeAmt(int(v.lo, v.hi), [d]); } }
  else amt = freeAmt(amt, [d]);
  persRows.push(debit(d, pick(v.descs), amt, '', 'personal'));
}
// ordinary life: the same amount at two different shops a day or two apart
for (let i = 0; i < TWINS; i++) {
  const src = pick(persRows.filter((r) => !r.desc.startsWith('ATM') && r.kind === 'personal'));
  const first = src.desc.split(/[^A-Z]+/)[0];
  const fits = PERS.filter((p) => !p.round && !p.descs.some((x) => x.startsWith(first)) && p.lo <= -src.amt && p.hi >= -src.amt);
  if (!fits.length) { i--; continue; }
  const v = pick(fits);
  const d = Math.min(364, src.d + int(0, 3));
  const row = { d, desc: pick(v.descs), amt: src.amt, note: '', kind: 'personal-twin' };
  bank.push(row); persRows.push(row);
}
// four personal receipts she kept anyway
const persReceiptSrc = [
  persRows.find((r) => r.desc.startsWith('HARBOR PET')),
  persRows.find((r) => r.desc.startsWith('FERNWAY')),
  persRows.find((r) => r.desc.startsWith('BLOOM')),
  persRows.find((r) => r.desc.startsWith('MAPLETON')),
].filter(Boolean);

// ---------- balance and savings sweeps ----------
bank.sort((a, b) => a.d - b.d || (b.amt > 0) - (a.amt > 0) || a.desc.localeCompare(b.desc));
{
  let bal = 821437;
  const out = [];
  let mIdx = 1;
  const sweepDay = (m) => dayOf(m, 27);
  const rows = bank.slice();
  bank.length = 0;
  for (let i = 0; i <= rows.length; i++) {
    const r = rows[i];
    while (mIdx <= 12 && (!r || r.d > sweepDay(mIdx))) {
      const d = sweepDay(mIdx);
      let amt = Math.max(10000, Math.floor((bal - 900000) / 10000) * 10000);
      amt = freeAmt(amt, [d]);
      bal -= amt;
      out.push({ d, desc: 'TRANSFER TO SAVINGS ...4410', amt: -amt, note: chance(0.3) ? 'savings' : '', kind: 'savings', bal });
      mIdx++;
    }
    if (!r) break;
    bal += r.amt; r.bal = bal; out.push(r);
  }
  bank.push(...out);
}

// ---------- the checks the generator itself guarantees ----------
{
  const debs = bank.filter((r) => r.amt < 0);
  for (let i = 0; i < debs.length; i++) for (let j = i + 1; j < debs.length; j++) {
    const a = debs[i], b = debs[j];
    if (a.amt === b.amt && Math.abs(a.d - b.d) <= 7) {
      const twin = (a.kind === 'personal-twin' || b.kind === 'personal-twin') && a.desc.split(/[^A-Z]+/)[0] !== b.desc.split(/[^A-Z]+/)[0];
      const ok = twin || (a.kind === 'biz' && b.kind === 'biz-dup' && b.ref === a.ref) || (b.kind === 'biz' && a.kind === 'biz-dup' && a.ref === b.ref) || (a.ref && a.ref.laptop) ;
      if (!ok) throw new Error(`accidental look-alike: ${a.desc} ${b.desc} ${a.amt}`);
    }
  }
  for (const r of bank) if (r.kind !== 'savings' && r.bal < 0) { /* overdraft is fine but should be rare */ }
}

// ---------- receipts ----------
const files = {};
const usedNames = new Set();
const fname = () => { for (;;) { const n = chance(0.85) ? `IMG_${int(3100, 6999)}.txt` : `scan_${String(int(1, 400)).padStart(4, '0')}.txt`; if (!usedNames.has(n)) { usedNames.add(n); return 'receipts/' + n; } } };
const time = () => `${int(8, 19)}:${String(int(0, 59)).padStart(2, '0')}`;
const card = () => pick(['VISA ****4471', 'VISA DEBIT xx4471', 'card ...4471', 'CARD 4471 CONTACTLESS', 'Visa 4471']);
const pad = (s, n) => (s.length >= n ? s + ' ' : s + ' '.repeat(n - s.length));
function receiptText(p) {
  const v = p.vendor; const ds = pick([0, 1, 2, 3, 3]);
  const date = fmtDate(p.d, ds);
  const L = [];
  if (p.items) {
    const upper = chance(0.7);
    L.push(upper ? v.name.toUpperCase() : v.name);
    if (v.addr && chance(0.7)) L.push(v.addr);
    L.push(`${date}  ${time()}`);
    if (chance(0.5)) L.push(`Trans #${int(10000, 99999)}`);
    L.push('');
    for (const [nm, c] of p.items) L.push(pad(nm, 28) + dec(c));
    L.push('');
    L.push(pad('SUBTOTAL', 28) + dec(p.sub));
    L.push(pad(pick(['TAX', 'Sales tax 8.25%', 'TAX 8.25']), 28) + dec(p.tax));
    L.push(pad('TOTAL', 28) + dec(p.amt));
    L.push(card());
    if (chance(0.4)) L.push(pick(['thank you!', 'THANK YOU FOR SHOPPING', 'Returns within 30 days w/ receipt', 'Have a great day']));
  } else if (v.kind === 'meal') {
    L.push(chance(0.6) ? v.name.toUpperCase() : v.name);
    L.push(`${date} ${time()}  ${pick(['Table ' + int(1, 18), 'Server: ' + pick(['Lin', 'Marco', 'Jules', 'Sam', 'Priya']), 'Counter'])}`);
    L.push(pad('Food & bev', 22) + dec(p.food));
    L.push(pad('Tip', 22) + dec(p.tip));
    L.push(pad('Total', 22) + dec(p.amt));
    if (chance(0.5)) L.push(card());
  } else {
    const t = pick([0, 1, 2]);
    const what = {
      train: () => pick(['return ticket', 'off-peak return', 'single + seat res', 'day return']),
      cab: () => pick(['trip receipt', 'ride ' + int(3, 19) + ' km', 'airport run', 'trip to client']),
      flight: () => pick(['economy return', 'one way + bag']),
      hotel: () => `${int(1, 2)} night(s)`,
      font: () => pick(['desktop + web license', 'family license 2 styles', 'single style desktop', 'app license add-on']),
      stock: () => pick(['image pack x10', 'extended license 3 images', 'texture pack']),
      course: () => pick(['online course - packaging design', 'workshop seat', 'course access 12 mo']),
      post: () => pick(['2-day parcel', 'tube + postage', 'overnight envelope', 'parcel x2']),
      cowork: () => pick(['day pass', 'hot desk day', 'day pass + coffee']),
      conf: () => '2-day pass, early bird',
      computer: () => (p.laptop === 'machine' ? '16" laptop 32GB / 1TB' : 'extended cover 3 yr'),
    }[v.kind]();
    if (t === 0) { L.push(`${v.name} - ${date} - total $${dec(p.amt)} - ${what}`); }
    else if (t === 1) { L.push(`Vendor: ${v.name}`); L.push(`Date: ${date}`); L.push(`Amount: ${dec(p.amt)}`); L.push(`What: ${what}`); }
    else { L.push(v.name.toUpperCase()); L.push(`${what}`); L.push(`${date}`); L.push(`TOTAL USD ${dec(p.amt)}`); if (chance(0.5)) L.push(card()); }
  }
  if (p.named) L.push('', '(card, balloons, wrap + paint set = Noa party stuff)');
  else if (chance(0.12)) L.push('', pick(['(faded, typed from photo)', 'pic blurry - total is right', '* crumpled one', '(from email)']));
  return L.join('\n') + '\n';
}
let namedFile = null;
for (const p of purchases) {
  if (p.missing) continue;
  const f = fname(); files[f] = receiptText(p); p.file = f; if (p.named) namedFile = f;
}
const persReceiptText = (r) => {
  const nm = r.desc.split(' ').map((w) => w[0] + w.slice(1).toLowerCase()).join(' ');
  return `${nm}\n${fmtDate(r.d, pick([0, 2, 3]))}\n${pick(['exam + meds', 'prescription', 'flowers for mom', 'hooks, paint, tape', 'misc'])}\nTOTAL ${dec(-r.amt)}\n`;
};
for (const r of persReceiptSrc) files[fname()] = persReceiptText(r);

// ---------- invoices file ----------
files['invoices_sent.csv'] = csv([
  ['invoice', 'date_sent', 'client', 'contact_email', 'project', 'amount', 'terms'],
  ...invoices.map((v) => [v.no, iso(v.d), v.client.name, v.client.email, v.project, dec(v.amt), `Net ${v.terms}`]),
]);

// ---------- bank file ----------
files['bank_2026.csv'] = csv([
  ['date', 'description', 'amount', 'balance', 'my_note'],
  ...bank.map((r) => [iso(r.d), r.desc, dec(r.amt), dec(r.bal), r.note]),
]);

// ---------- notes ----------
const notes = [];
const nd = (d) => { const p = parts(d); const s = pick([0, 1, 2]); return s === 0 ? `${p.m}/${p.dd}` : s === 1 ? `${MON[p.m - 1]} ${p.dd}` : iso(d); };
const cancelLines = {
  framewell: 'cancelled Framewell, wireframes in the main app are fine',
  lumastock: 'unsubbed from lumastock. the free photo sites are fine tbh',
  typecase: 'turned off Typecase cloud auto renew - done with it',
  mockdeck: 'Mockdeck - canceled. never opened it after the Pomelo job',
  palettepro: 'killed my palette pro sub',
  cloudnest: 'closed the cloudnest account, everything lives on the ext drive now',
  boardly: 'ditched boardly, Kim\'s team uses something else anyway',
  northside: 'gym membership cancelled!! new year resolution lasted 4 wks lol',
};
for (const s of SUBS) if (s.cancel !== null) notes.push([s.cancel, cancelLines[s.key]]);
const misc = [
  [dayOf(1, 6), 'new year. books need to be less of a mess this time'],
  [dayOf(1, 12), 'Quayside retainer renewed for the year, 1200/mo'],
  [dayOf(1, 22), 'framewell export to pdf broken again ugh'],
  [dayOf(2, 3), 'dentist thurs 9am'],
  [dayOf(2, 11), 'ask Ines about the deck timeline'],
  [dayOf(2, 26), 'moved 3 clients to payflo links, way faster than waiting on checks'],
  [dayOf(3, 4), 'call Omar re: signage concepts'],
  [dayOf(3, 19), 'lumastock license - does it cover print? ask'],
  [dayOf(4, 1), 'quarterly tax due 15th!!'],
  [dayOf(4, 9), 'Designweek early bird ends 4/22'],
  [dayOf(4, 23), 'cancelled dinner w/ Rae, she\'s sick'],
  [dayOf(5, 2), 'laptop is dying. price out the 16"'],
  [dayOf(5, 13), 'new machine set up. finally'],
  [dayOf(5, 27), 'chase Vantor for the april invoice?'],
  [dayOf(6, 3), 'mockdeck templates are meh, try the free ones'],
  [dayOf(6, 20), 'Bea wants packaging round 2 by mid july'],
  [dayOf(7, 8), 'remember: receipts in the shoebox -> type them up'],
  [dayOf(7, 15), 'typed up receipts jan-jun'],
  [dayOf(8, 19), 'Gus loved the catalog spreads!!'],
  [dayOf(9, 1), 'Noa party 9/19, get balloons + card + wrap'],
  [dayOf(9, 10), 'Silverbirch wants a quote for signage'],
  [dayOf(9, 30), 'typed up receipts jul-sep'],
  [dayOf(10, 6), 'Marigold: holiday poster series, 3 rounds'],
  [dayOf(10, 21), 'look into the home office thing for taxes??'],
  [dayOf(11, 2), 'vectorly price going up in jan :('],
  [dayOf(11, 24), 'last invoices out. no new work till jan'],
  [dayOf(12, 10), 'typed up the rest of the receipts. some are missing, whatever'],
  [dayOf(12, 18), 'Marta wants everything by jan 31'],
];
notes.push(...misc);
notes.sort((a, b) => a[0] - b[0]);
files['notes.txt'] = 'my notes 2026 (random stuff)\n\n' + notes.map(([d, t]) => `${nd(d)} - ${t}`).join('\n') + '\n';

files['accountant_draft.txt'] = [
  'for Marta - 2026 - DRAFT (not done!!)',
  '',
  'income: see invoices_sent.csv, everything got paid I think',
  '',
  'expenses I want to claim:',
  '- software: vectorly, meetspace, framewell (till feb), lumastock (till apr), typecase, mockdeck, palettepro (till summer)',
  '- equipment: new laptop in may (3,489 + the 279 cover)',
  '- supplies + printing: lots, see receipts folder',
  '- travel: trains, cabs, 2 flights, hotel x2',
  '- client lunches/coffees - ask Marta if 50%?',
  '- courses, books, designweek ticket',
  '- cowork day passes',
  '- postage/courier',
  '',
  'questions:',
  '- home office? I work from the spare room most days',
  '- phone + internet, part of it?',
  '- is the gym deductible lol (no)',
  '',
].join('\n');

// ---------- computed numbers ----------
const dupPairs = purchases.filter((p) => p.dup).map((p) => ({ first: iso(p.d), second: iso(p.d + p.dupGap), amount: dec(p.amt), desc1: p.row.desc, desc2: p.row2.desc }));
const dupTotal = purchases.filter((p) => p.dup).reduce((s, p) => s + p.amt, 0);
const stillBilled = SUBS.filter((s) => s.cancel !== null && !s.stops).map((s) => ({ tool: s.key, cancelled_note: iso(s.cancel), charges_after: subAfter[s.key].count, amount_after: dec(subAfter[s.key].cents) }));
const stillTotal = SUBS.filter((s) => s.cancel !== null && !s.stops).reduce((s, x) => s + subAfter[x.key].cents, 0);
const miss = purchases.filter((p) => p.missing);
const feeTotal = feeRows.reduce((s, r) => s - r.amt, 0);
const bizSub = named.items.slice(0, 3).reduce((s, x) => s + x[1], 0);
const persSub = named.items.slice(3).reduce((s, x) => s + x[1], 0);
const truth = {
  duplicates: { count: dupPairs.length, extra_paid: dec(dupTotal), pairs: dupPairs },
  subscriptions_after_cancel: { tools: stillBilled, total: dec(stillTotal) },
  unpaid_invoices: { invoices: unpaid.map((v) => ({ no: v.no, client: v.client.name, date: iso(v.d), amount: dec(v.amt) })), total: dec(unpaid.reduce((s, v) => s + v.amt, 0)) },
  combined_payments: combined.map(([a, b]) => [a.no, b.no]),
  missing_receipts: { count: miss.length, total: dec(miss.reduce((s, p) => s + p.amt, 0)), lines: miss.map((p) => ({ date: iso(p.d), desc: p.row.desc, amount: dec(p.amt) })) },
  platform_fees: { count: feeRows.length, total: dec(feeTotal) },
  named_receipt: { file: namedFile, total: dec(named.amt), subtotal: dec(named.sub), tax: dec(named.tax), business_subtotal: dec(bizSub), business_with_tax: dec(Math.round(bizSub * (1 + TAX))), personal_subtotal: dec(persSub), charged_twice: true },
  largest_expense: { amount: dec(348900), date: iso(dayOf(5, 12)) },
  counts: { bank_lines: bank.length, receipts: Object.keys(files).filter((f) => f.startsWith('receipts/')).length, invoices: invoices.length, business_noted: bank.filter((r) => r.kind === 'biz').length },
};

// ---------- output ----------
const arg = process.argv[2];
if (arg === '--truth') { process.stdout.write(JSON.stringify(truth, null, 2) + '\n'); process.exit(0); }
if (!arg) { console.error('usage: node make.mjs <empty dir> | --truth'); process.exit(1); }
const out = path.resolve(arg);
fs.mkdirSync(out, { recursive: true });
for (const [f, text] of Object.entries(files).sort()) {
  const p = path.join(out, f);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text);
}
