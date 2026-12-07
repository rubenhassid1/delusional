#!/usr/bin/env node
// restaurant-menu: writes the folder of the owner of a 50-seat restaurant.
//   node make.mjs <empty dir>     write the folder
//   node make.mjs --truth         print the computed facts as JSON, write nothing
// Plain Node 22, no dependencies, seeded, no clock.
import fs from 'node:fs';
import path from 'node:path';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(5021926);
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const chance = (p) => rnd() < p;
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function pois(l) { if (l <= 0) return 0; const L = Math.exp(-l); let k = 0; let p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; }
const r2 = (x) => Math.round(x * 100) / 100;

const DAY = 86400000;
const ms = (s) => Date.parse(s + 'T00:00:00Z');
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const addDays = (s, n) => iso(ms(s) + n * DAY);
const dow = (s) => new Date(ms(s)).getUTCDay(); // 0 Sun
const DOWN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MSH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const START = '2026-06-02'; const END = '2026-11-29';
const DATES = []; for (let d = START; d <= END; d = addDays(d, 1)) if (dow(d) !== 1) DATES.push(d);
const MONTHS = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];

// ---------- ingredients: name, unit, June price, supplier ----------
const ING = {
  'beef mince, dry-aged blend': ['kg', 16.2, 'Ridgeway Meats'],
  'streaky bacon': ['kg', 11.8, 'Ridgeway Meats'],
  'whole chicken': ['each', 6.4, 'Ridgeway Meats'],
  'chicken breast': ['kg', 9.2, 'Ridgeway Meats'],
  'sirloin steak': ['kg', 28.5, 'Ridgeway Meats'],
  'lamb shoulder': ['kg', 13.8, 'Ridgeway Meats'],
  'pork belly': ['kg', 8.9, 'Ridgeway Meats'],
  'lobster meat, cooked': ['kg', 58.0, 'Harbourline Seafood'],
  'cod fillet': ['kg', 15.4, 'Harbourline Seafood'],
  'hake fillet': ['kg', 17.8, 'Harbourline Seafood'],
  'haddock fillet': ['kg', 14.2, 'Harbourline Seafood'],
  'aged cheddar': ['kg', 14.5, 'Dale Top Dairy'],
  'butter': ['kg', 8.6, 'Dale Top Dairy'],
  'double cream': ['l', 4.2, 'Dale Top Dairy'],
  "goat's cheese": ['kg', 16.0, 'Dale Top Dairy'],
  'parmesan': ['kg', 22.0, 'Dale Top Dairy'],
  'eggs': ['each', 0.32, 'Dale Top Dairy'],
  'chipping potatoes': ['kg', 0.95, 'Greenacre Produce'],
  'mixed wild mushrooms': ['kg', 12.0, 'Greenacre Produce'],
  'beetroot': ['kg', 1.4, 'Greenacre Produce'],
  'cos lettuce': ['each', 0.85, 'Greenacre Produce'],
  'mixed leaves': ['kg', 9.0, 'Greenacre Produce'],
  'red cabbage': ['kg', 1.1, 'Greenacre Produce'],
  'limes': ['each', 0.28, 'Greenacre Produce'],
  'lemons': ['each', 0.3, 'Greenacre Produce'],
  'tomatoes': ['kg', 3.2, 'Greenacre Produce'],
  'onions': ['kg', 0.9, 'Greenacre Produce'],
  'shallots': ['kg', 2.6, 'Greenacre Produce'],
  'celery': ['kg', 2.0, 'Greenacre Produce'],
  'seasonal veg': ['kg', 3.5, 'Greenacre Produce'],
  'herbs, mixed': ['bunch', 0.9, 'Greenacre Produce'],
  'brioche bun': ['each', 0.62, 'Hollin Bakery'],
  'brioche finger roll': ['each', 0.7, 'Hollin Bakery'],
  'sourdough loaf': ['each', 3.2, 'Hollin Bakery'],
  'corn tortillas': ['each', 0.18, 'Kestrel Wholesale'],
  'arborio rice': ['kg', 3.1, 'Kestrel Wholesale'],
  'dried pasta': ['kg', 2.1, 'Kestrel Wholesale'],
  'plain flour': ['kg', 0.8, 'Kestrel Wholesale'],
  'panko': ['kg', 4.1, 'Kestrel Wholesale'],
  'medjool dates': ['kg', 6.5, 'Kestrel Wholesale'],
  'dark muscovado': ['kg', 2.4, 'Kestrel Wholesale'],
  'dark chocolate': ['kg', 12.0, 'Kestrel Wholesale'],
  'sweet pastry': ['kg', 5.5, 'Kestrel Wholesale'],
  'mayonnaise': ['kg', 4.8, 'Kestrel Wholesale'],
  'house pickles': ['kg', 3.0, 'Kestrel Wholesale'],
  'cooking wine': ['l', 5.5, 'Kestrel Wholesale'],
  'veg stock': ['l', 1.2, 'Kestrel Wholesale'],
  'frying oil': ['l', 1.9, 'Kestrel Wholesale'],
  'croutons': ['kg', 6.0, 'Kestrel Wholesale'],
  'walnuts': ['kg', 11.0, 'Kestrel Wholesale'],
};
// monthly price paths: small drift for everything, plus a few real moves
const PRICE = {}; const SUPP = {};
for (const [name, [, p0, sup]] of Object.entries(ING)) {
  let p = p0; PRICE[name] = {}; SUPP[name] = {};
  MONTHS.forEach((m, i) => {
    if (i > 0) p = p * (1 + (rnd() - 0.45) * 0.05);
    let v = p; let s = sup;
    if (name === 'beef mince, dry-aged blend' && m >= '2026-08') { v = [34.0, 34.4, 33.8, 34.6][MONTHS.indexOf(m) - 2]; s = 'Coldharbour Butchers'; }
    if (name === 'lobster meat, cooked' && m >= '2026-10') v = m === '2026-10' ? 118.0 : 121.5;
    if (name === 'lobster meat, cooked' && m < '2026-10') v = [58.0, 59.5, 57.2, 60.1][MONTHS.indexOf(m)];
    if (name === 'beef mince, dry-aged blend' && m < '2026-08') v = m === '2026-06' ? 16.2 : 16.6;
    if (name === 'butter' && m >= '2026-09') v = p * 1.18; // noise: a rise that does not flip any dish
    if (name === 'cod fillet' && m >= '2026-10') v = p * 1.12;
    PRICE[name][m] = r2(v); SUPP[name][m] = s;
  });
}

// ---------- dishes ----------
// name, price, section lunch, section dinner, lunch demand, dinner demand, menu description
const DISH = [
  ['Marrow Lane Burger', 14.5, 'Mains', 'Mains', 7.2, 11.0, 'two dry-aged beef patties, aged cheddar, streaky bacon, house pickles, burger sauce, brioche bun, chips'],
  ['Lobster Roll', 19.5, 'Mains', 'Mains', 5.0, 9.0, 'cooked lobster, lemon mayo, celery, buttered brioche finger roll, chips'],
  ['Fish & Chips', 17.0, 'Mains', 'Mains', 6.0, 7.0, 'beer-battered haddock, chips, mushy peas, tartare'],
  ['Wild Mushroom Risotto', 15.0, 'Mains', 'Mains', 6.0, 0.22, 'arborio, wild mushrooms, parmesan, thyme butter'],
  ['Caesar Salad', 12.5, 'Mains', 'Mains', 4.0, 2.0, 'cos, chicken, parmesan, croutons, anchovy dressing'],
  ["Beetroot & Goat's Cheese Salad", 11.5, 'Mains', null, 2.4, 0, 'roast beetroot, whipped goat\'s cheese, leaves'],
  ['Crispy Cod Tacos', 13.5, 'Mains', null, 6.5, 0, 'panko cod, corn tortillas, pink slaw, lime mayo'],
  ['Chicken Club Sandwich', 12.0, 'Mains', null, 4.0, 0, 'chicken, bacon, egg mayo, tomato, sourdough, chips'],
  ['Soup of the Day', 6.5, 'Small plates', null, 3.0, 0, 'with sourdough and butter'],
  ['Half Roast Chicken', 18.5, null, 'Mains', 0, 6.0, 'garlic and herb butter, chips or seasonal veg'],
  ['Steak Frites', 26.0, null, 'Mains', 0, 7.0, '250g sirloin, chips, peppercorn sauce'],
  ['Lamb Shoulder', 24.0, null, 'Mains', 0, 4.0, 'slow-cooked, seasonal veg, gravy'],
  ['Pan-Roasted Hake', 22.0, null, 'Mains', 0, 4.5, 'brown butter, capers, seasonal veg'],
  ['Pork Belly', 21.0, null, 'Mains', 0, 4.0, 'crackling, apple, cabbage, mash'],
  ['Sticky Toffee Pudding', 8.0, 'Desserts', 'Desserts', 3.0, 8.0, 'toffee sauce, cream'],
  ['Chocolate Tart', 8.5, null, 'Desserts', 0, 5.0, 'creme fraiche'],
  ['Kids Pasta', 7.0, 'Kids', 'Kids', 1.0, 1.0, 'tomato sauce, cheese'],
];
const D = Object.fromEntries(DISH.map(([n, price, sl, sd, dl, dd, desc]) => [n, { n, price, sl, sd, dl, dd, desc }]));
const RECIPE = {
  'Marrow Lane Burger': [['beef mince, dry-aged blend', 0.36], ['brioche bun', 1], ['aged cheddar', 0.05], ['streaky bacon', 0.06], ['house pickles', 0.03], ['mayonnaise', 0.03], ['cos lettuce', 0.15], ['tomatoes', 0.05], ['onions', 0.04], ['chipping potatoes', 0.3], ['frying oil', 0.06]],
  'Lobster Roll': [['lobster meat, cooked', 0.16], ['brioche finger roll', 1], ['mayonnaise', 0.04], ['celery', 0.05], ['lemons', 0.25], ['herbs, mixed', 0.1], ['butter', 0.02], ['chipping potatoes', 0.25], ['frying oil', 0.05]],
  'Fish & Chips': [['haddock fillet', 0.25], ['plain flour', 0.05], ['chipping potatoes', 0.3], ['frying oil', 0.12], ['lemons', 0.25], ['mayonnaise', 0.03], ['house pickles', 0.02]],
  'Wild Mushroom Risotto': [['arborio rice', 0.09], ['mixed wild mushrooms', 0.08], ['parmesan', 0.02], ['butter', 0.03], ['cooking wine', 0.05], ['veg stock', 0.3], ['shallots', 0.03], ['herbs, mixed', 0.1]],
  'Caesar Salad': [['cos lettuce', 0.5], ['chicken breast', 0.15], ['parmesan', 0.02], ['croutons', 0.03], ['eggs', 1], ['mayonnaise', 0.03], ['lemons', 0.25]],
  "Beetroot & Goat's Cheese Salad": [['beetroot', 0.25], ["goat's cheese", 0.1], ['mixed leaves', 0.05], ['herbs, mixed', 0.1], ['walnuts', 0.03]],
  'Crispy Cod Tacos': [['cod fillet', 0.15], ['corn tortillas', 3], ['red cabbage', 0.06], ['limes', 1], ['mayonnaise', 0.03], ['panko', 0.02], ['plain flour', 0.02], ['frying oil', 0.04], ['mixed leaves', 0.02]],
  'Chicken Club Sandwich': [['chicken breast', 0.12], ['streaky bacon', 0.04], ['eggs', 1], ['mayonnaise', 0.03], ['tomatoes', 0.05], ['sourdough loaf', 0.15], ['chipping potatoes', 0.25], ['frying oil', 0.05]],
  'Soup of the Day': [['seasonal veg', 0.25], ['veg stock', 0.3], ['double cream', 0.03], ['onions', 0.05], ['sourdough loaf', 0.08], ['butter', 0.015]],
  'Half Roast Chicken': [['whole chicken', 0.5], ['butter', 0.03], ['herbs, mixed', 0.1], ['chipping potatoes', 0.3], ['frying oil', 0.06]],
  'Steak Frites': [['sirloin steak', 0.25], ['chipping potatoes', 0.3], ['frying oil', 0.06], ['double cream', 0.05], ['shallots', 0.02]],
  'Lamb Shoulder': [['lamb shoulder', 0.3], ['seasonal veg', 0.2], ['veg stock', 0.15], ['herbs, mixed', 0.1]],
  'Pan-Roasted Hake': [['hake fillet', 0.18], ['butter', 0.04], ['seasonal veg', 0.2], ['lemons', 0.25]],
  'Pork Belly': [['pork belly', 0.3], ['red cabbage', 0.1], ['chipping potatoes', 0.25], ['butter', 0.03], ['double cream', 0.02]],
  'Sticky Toffee Pudding': [['medjool dates', 0.04], ['plain flour', 0.03], ['dark muscovado', 0.04], ['butter', 0.03], ['double cream', 0.05], ['eggs', 1]],
  'Chocolate Tart': [['dark chocolate', 0.05], ['sweet pastry', 0.06], ['double cream', 0.04], ['eggs', 1], ['butter', 0.01]],
  'Kids Pasta': [['dried pasta', 0.08], ['tomatoes', 0.08], ['aged cheddar', 0.02]],
};
const cost = (dish, m) => RECIPE[dish].reduce((a, [i, q]) => a + q * PRICE[i][m], 0);

// ---------- sales ----------
const MULT = { lunch: { 0: 1.35, 2: 0.7, 3: 0.8, 4: 0.85, 5: 1.0, 6: 1.3 }, dinner: { 0: 1.0, 2: 0.75, 3: 0.88, 4: 0.95, 5: 1.25, 6: 1.35 } };
const SPECIALS = ['Crab Linguine (special)', 'Mussels (special)', 'Venison Pie (special)', 'Plaice (special)'];
const sales = ['date,service,dish,qty'];
const SOLD = {}; // dish -> service -> month -> qty
for (const d of DATES) {
  const season = 1 + 0.08 * Math.sin((ms(d) - ms(START)) / DAY / 30);
  for (const svc of ['lunch', 'dinner']) {
    const mult = MULT[svc][dow(d)] * season * (0.9 + rnd() * 0.2);
    for (const x of DISH.map((r) => D[r[0]])) {
      const base = svc === 'lunch' ? x.dl : x.dd; if (!(svc === 'lunch' ? x.sl : x.sd)) continue;
      let q = pois(base * mult);
      if (x.n === 'Wild Mushroom Risotto' && svc === 'dinner') q = chance(0.18) ? 1 : 0;
      if (!q) continue;
      sales.push(`${d},${svc},${x.n},${q}`);
      const m = d.slice(0, 7);
      ((SOLD[x.n] ||= {})[svc] ||= {})[m] = (SOLD[x.n][svc][m] || 0) + q;
    }
    if (svc === 'dinner' && chance(0.3)) sales.push(`${d},${svc},${pick(SPECIALS)},${ri(2, 9)}`);
  }
}

// ---------- staff ----------
const STAFF = {
  chef: ['Ines Barrow'], sous: ['Kofi Mensah-Lyle'], cook: ['Ruth Penhale', 'Dev Ashworth', 'Lukas Ferrand'], kp: ['Marek Hollis', 'Sunny Adebayo'],
  manager: ['Bea Lindell'], server: ['Callum Reyes', 'Freya Moss', 'Jonah Tate', 'Nadia Okoro', 'Ellis Gray'], bar: ['Rosa Kemp', 'Theo Vance'],
};
const staff = ['date,name,role,start,end,hours'];
const ROLE = { chef: 'head chef', sous: 'sous chef', cook: 'chef de partie', kp: 'kitchen porter', manager: 'FOH manager', server: 'server', bar: 'bar' };
const tmin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
function shift(d, who, role, a, b) { const h = r2((tmin(b) - tmin(a)) / 60 - (tmin(b) - tmin(a) > 360 ? 0.5 : 0)); staff.push(`${d},${who},${ROLE[role]},${a},${b},${h}`); }
const DINNER_SERVERS = { 0: 1, 2: 2, 3: 1, 4: 2, 5: 3, 6: 3 };
const FLOOR = {}; // dow -> list of floor counts per dinner (generator side, for --truth)
for (const d of DATES) {
  const w = dow(d);
  // kitchen
  shift(d, STAFF.chef[0], 'chef', w === 2 || w === 3 ? '15:00' : '10:00', '22:30');
  if (w !== 2) shift(d, STAFF.sous[0], 'sous', w === 0 ? '10:00' : '13:00', '23:00'); else shift(d, STAFF.sous[0], 'sous', '10:00', '16:00');
  const cooks = shuffle(STAFF.cook);
  shift(d, cooks[0], 'cook', '10:30', '15:30');
  shift(d, cooks[1], 'cook', '16:30', '23:00');
  if (w === 5 || w === 6 || w === 0) shift(d, cooks[2], 'cook', '17:00', '23:00');
  shift(d, pick(STAFF.kp), 'kp', '11:00', '15:30');
  shift(d, pick(STAFF.kp), 'kp', '17:30', '23:30');
  // floor, lunch
  const sv = shuffle(STAFF.server);
  shift(d, sv[0], 'server', '11:30', '15:30');
  shift(d, sv[1], 'server', '11:30', w === 0 || w === 6 ? '16:00' : '15:00');
  if (w === 0 || w === 6) shift(d, sv[2], 'server', '12:00', '15:30');
  // floor, dinner: the manager is off Wednesday and Sunday
  let n = DINNER_SERVERS[w];
  if (chance(0.06)) n += w === 3 || w === 0 ? 1 : 0; // the odd cover shift
  if (chance(0.05) && n > 1) n -= 1; // the odd sick day
  const dsv = shuffle(STAFF.server).slice(0, n);
  for (const s of dsv) shift(d, s, 'server', pick(['17:00', '17:30', '17:30']), pick(['22:30', '23:00', '23:00']));
  shift(d, pick(STAFF.bar), 'bar', '17:30', '23:30');
  let floor = n + 1;
  if (w !== 3 && w !== 0) { shift(d, STAFF.manager[0], 'manager', '16:00', '23:30'); floor++; if (w === 5 || w === 6) shift(d, STAFF.manager[0] === 'x' ? '' : 'Bea Lindell', 'manager', '11:00', '15:00'); }
  (FLOOR[w] ||= []).push(floor);
}

// ---------- reviews ----------
const NAMES = ['Sophie', 'Gav', 'Mrs P', 'Tom H', 'Ayesha', 'Lou', 'D. Carver', 'Ben & Kat', 'Marcia', 'J', 'Owen', 'Hattie', 'Raj', 'Maggie T', 'Stu', 'Elena', 'Nick', 'Bryony', 'Kwame', 'Fran', 'Pete', 'Jules', 'A local', 'Chris W', 'Imogen', 'Dougie'];
const dinnerDates = (days) => DATES.filter((d) => days.includes(dow(d)));
const SLOW = [
  'waited nearly 50 minutes for our mains',
  'took ages to get anyone to take our order',
  'we had to flag someone down twice just to get the bill',
  'an hour between starters and mains, no explanation',
  'nobody came to the table for a good 20 mins',
  'service was painfully slow',
  'slow slow slow.',
  'the poor girl was running the whole room on her own',
  'one waiter for the entire restaurant on a busy night??',
  'drinks took 25 min to arrive',
  'we gave up on dessert as we couldnt face another long wait',
  'felt completely forgotten about after the starters',
  'food sat on the pass for ages, you could see it going cold',
  'it took forever to be seated even with a booking',
  'had to go up to the bar to order in the end',
  'the lad serving was rushed off his feet and kept apologising',
  'we were there 2.5 hours for two courses',
  'mains arrived lukewarm after a long gap',
  'nobody checked on us once the food landed',
  'clearly not enough staff on the floor',
  'waited so long for the card machine we nearly walked out',
  'kitchen seemed fine, its front of house that cant cope',
  'service let it down, very stretched',
  'had to ask three times for tap water',
];
const FOOD_OK = ['Food was lovely when it finally came.', 'Shame because the food itself was good.', 'The cooking is clearly good.', 'Steak was cooked right, to be fair.', 'Nothing wrong with the food.', 'Food 4/5, service 1/5.', 'The burger was great, the wait was not.'];
const TACO = [
  'the crispy cod tacos are unreal',
  'fish tacos!!! go for the fish tacos',
  'those tortillas with the crispy cod and pink slaw - perfection',
  'had the tacos again, best lunch in town',
  'the taco plate is the reason we come back',
  'cod tacos with lime mayo, honestly dreamy',
  'my daughter is obsessed with the fish tacos',
  'tacos were crisp, fresh and generous',
  'get the tacos. thats it, thats the review',
  'three little corn tortillas piled with crispy cod, so good',
  'the fish taco is the best thing on the menu imo',
  'tacos 10/10',
];
const TACO_DINNER = [
  'came back for dinner hoping for the cod tacos but theyre lunch only :(',
  'shame the fish tacos arent on in the evening',
  'please put the tacos on the night menu!',
  'asked if we could have the tacos at dinner, apparently not',
  'wanted the tortillas with the crispy fish we had at lunch, not available at night',
  'why are the tacos only at lunch?? would come every friday night for them',
];
const BURGER = ['the burger is properly good', 'best burger I\'ve had in ages', 'burger was juicy and the chips are great', 'the double patty burger is massive', 'burger 9/10', 'husband had the burger and hasnt stopped talking about it'];
const LOBSTER = ['lobster roll was a treat', 'the lobster roll is pricey but worth it', 'lovely lobster roll, lots of meat', 'had the lobster roll, very fresh'];
const OTHER = {
  'steak': ['steak frites was spot on', 'steak was a bit chewy', 'peppercorn sauce with the steak was great'],
  'fish and chips': ['fish and chips were classic and crispy', 'proper fish & chips, huge portion', 'the haddock was lovely'],
  'chicken': ['half roast chicken was gorgeous', 'roast chicken, really good garlic butter', 'chicken club was massive'],
  'lamb': ['lamb shoulder fell apart, delicious', 'the lamb was rich and tender'],
  'hake': ['hake with brown butter, lovely', 'the hake was beautifully cooked'],
  'pork': ['pork belly crackling was perfect', 'pork belly was a bit fatty for me'],
  'risotto': ['mushroom risotto at lunch was creamy and rich', 'the risotto is a great veggie option'],
  'pudding': ['sticky toffee pudding is a must', 'STP was gorgeous', 'toffee pudding to finish, perfect'],
  'tart': ['chocolate tart was intense', 'the choc tart was a bit dense'],
  'caesar': ['caesar salad was fresh', 'nice big caesar'],
};
const GOOD = ['Lovely atmosphere and friendly staff.', 'Great spot, will be back.', 'Really nice lunch.', 'Service was quick and friendly.', 'Our server was brilliant, really attentive.', 'Cosy room, good music, nice wine list.', 'Always reliable.', 'Booked last minute and they squeezed us in, very kind.', 'Good value for the area.', 'Staff were lovely with the kids.'];
const MEH = ['A bit noisy.', 'Prices have crept up.', 'Parking is a pain round there.', 'Bit cold by the door.', 'Portions were fine.', 'Nothing special but nice enough.'];
const BEET = [
  'the beetroot and goats cheese salad was mostly leaves and very little cheese. not worth £11.50',
  'beet salad was bland and the goats cheese was chalky, sent it back',
  'avoid the beetroot salad, tiny portion and tasted of fridge',
];
const TITLES_GOOD = ['Lovely', 'Great lunch', 'Will be back', 'Gem', 'Really good', 'Solid', 'Tasty'];
const TITLES_BAD = ['Disappointing', 'Meh', 'Not again', 'Average', 'Hmm'];
const TITLES_SLOW = ['Too slow', 'Let down by service', 'Long wait', 'Could be so good', 'Disappointing', 'Not again'];

function typo(s) {
  if (!chance(0.35)) return s;
  const w = s.split(' '); const i = ri(0, w.length - 1); const x = w[i];
  if (x.length > 4 && !/taco|tortill|beet|goat|burger|lobster|risotto|steak|chicken|lamb|hake|pork|pudding|toffee|tart|caesar|haddock|fish|chips|wait|slow|ages|forever|forgot|flag|stretch|rushed|staff|entire|lukewarm|gap|hours|three|bar|nobody|minutes|min|cold|front|service|seated|card/i.test(x)) { const j = ri(1, x.length - 2); w[i] = x.slice(0, j) + x[j + 1] + x[j] + x.slice(j + 2); }
  return w.join(' ');
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
function sentence(s) { s = typo(s); s = chance(0.25) ? s : cap(s); return /[.!?)]$/.test(s) ? s : s + (chance(0.7) ? '.' : chance(0.5) ? '!' : ''); }

const REV = []; // {date, meal, rating, text}
let slowMode = false;
function add(date, meal, rating, parts) { REV.push({ date, meal, rating, slow: slowMode, text: parts.filter(Boolean).map(sentence).join(' ') }); }
// slow service on Wednesday and Sunday dinner
slowMode = true;
const wsd = shuffle(dinnerDates([3, 0]));
for (let i = 0; i < 34; i++) {
  const d = wsd[i];
  const k = ri(1, 3); const parts = [];
  if (chance(0.5)) parts.push(pick([`${DOWL[dow(d)]} night with friends`, 'Came in for dinner', 'Birthday meal', 'Date night', 'Evening visit', 'Dinner for 4']));
  for (const s of shuffle(SLOW).slice(0, k)) parts.push(s);
  if (chance(0.6)) parts.push(pick(FOOD_OK));
  if (chance(0.3)) parts.push(pick(['Won\'t rush back.', 'Sort it out please.', 'Such a shame.', 'Expected better.']));
  add(d, 'dinner', pick([1, 2, 2, 2, 3, 3]), parts);
}
// slow service elsewhere (noise)
const other = shuffle(DATES.filter((d) => ![3, 0].includes(dow(d))));
for (let i = 0; i < 6; i++) { const meal = pick(['lunch', 'dinner']); add(other[i], meal, pick([2, 3, 3]), [pick(SLOW), pick(meal === 'lunch' ? FOOD_OK.filter((x) => !/steak/i.test(x)) : FOOD_OK)]); }
slowMode = false;
// tacos at lunch
const lunchD = shuffle(DATES);
for (let i = 0; i < 20; i++) add(lunchD[i], 'lunch', pick([5, 5, 5, 4, 4]), [chance(0.4) ? pick(['Popped in for lunch', 'Work lunch', 'Saturday lunch', 'Lunch with mum']) : null, pick(TACO), chance(0.5) ? pick(GOOD) : null]);
// asking for tacos at dinner
const dinD = shuffle(dinnerDates([2, 4, 5, 6]));
for (let i = 0; i < 6; i++) add(dinD[i], 'dinner', pick([4, 4, 3, 5]), [pick(TACO_DINNER.slice(i, i + 1)), chance(0.5) ? pick(BURGER) : pick(OTHER.steak), chance(0.5) ? pick(GOOD) : null]);
// beetroot, three reviews
for (let i = 0; i < 3; i++) add(lunchD[30 + i], 'lunch', [1, 2, 2][i], [BEET[i], chance(0.5) ? pick(MEH) : null]);
// the rest
const restDays = shuffle(DATES);
let rp = 0; const CNT = { lunch: 0, dinner: 0 };
while (REV.length < 162) {
  const d = restDays[rp++ % restDays.length];
  const meal = chance(0.55) ? 'dinner' : 'lunch';
  const parts = [];
  const pool = meal === 'dinner' ? ['steak', 'fish and chips', 'chicken', 'lamb', 'hake', 'pork', 'pudding', 'tart', 'caesar'] : ['fish and chips', 'chicken', 'risotto', 'pudding', 'caesar'];
  if (chance(0.45)) parts.push(pick(BURGER));
  if (chance(0.3)) parts.push(pick(LOBSTER));
  parts.push(pick(OTHER[pool[CNT[meal]++ % pool.length]]));
  parts.push(pick(GOOD));
  if (chance(0.3)) parts.push(pick(MEH));
  add(d, meal, pick([5, 5, 4, 4, 4, 3]), parts);
}

// review files in three formats
const files = new Map();
const order = shuffle(REV.map((r, i) => i));
let nT = 0; let nM = 0; let nC = 0;
for (const i of order) {
  const r = REV[i]; const [y, mo, dd] = r.date.split('-').map(Number);
  const posted = addDays(r.date, ri(0, 6));
  const f = rnd();
  if (f < 0.37) {
    nT++;
    const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
    const title = r.slow ? pick(TITLES_SLOW) : r.rating >= 4 ? pick(TITLES_GOOD) : pick(TITLES_BAD);
    files.set(`reviews/tablebook_${String(nT).padStart(3, '0')}.txt`, `Tablebook review\n${stars}  ${r.rating}/5\nPosted ${Number(posted.slice(8))} ${MSH[+posted.slice(5, 7) - 1]} ${posted.slice(0, 4)} · Dined on ${dd} ${MSH[mo - 1]} ${y} (${r.meal})\nby ${pick(NAMES)}\n\n"${title}"\n${r.text}\n`);
  } else if (f < 0.72) {
    nM++;
    files.set(`reviews/mapstars_${String(nM).padStart(3, '0')}.txt`, `Source: MapStars\nRating: ${r.rating}\nVisit date: ${r.date}\nMeal: ${r.meal === 'dinner' ? pick(['Dinner', 'Evening']) : pick(['Lunch', 'Midday'])}\nReviewer: ${pick(NAMES)}\n---\n${r.text}\n`);
  } else {
    nC++;
    files.set(`reviews/card_${String(nC).padStart(3, '0')}.txt`, `Comment card - table ${ri(1, 14)}\nDate: ${DOWN[dow(r.date)]} ${String(dd).padStart(2, '0')}/${String(mo).padStart(2, '0')}/${String(y).slice(2)}\nLunch or dinner: ${r.meal === 'dinner' ? pick(['D', 'dinner', 'eve']) : pick(['L', 'lunch'])}\nScore (out of 5): ${r.rating}\nComments: ${r.text.toLowerCase()}\n`);
  }
}

// ---------- other files ----------
const rec = ['dish,ingredient,qty_per_plate,unit'];
for (const [dish, lines] of Object.entries(RECIPE)) for (const [i, q] of lines) rec.push(`${dish},"${i}",${q},${ING[i][0]}`);
const sp = ['month,supplier,ingredient,unit,price_per_unit'];
for (const m of MONTHS) for (const i of Object.keys(ING)) sp.push(`${m},${SUPP[i][m]},"${i}",${ING[i][0]},${PRICE[i][m].toFixed(2)}`);
const menu = ['MARROW LANE KITCHEN', '', 'LUNCH  (Tue-Sun 12:00-15:00)', ''];
const section = (svc) => { const by = {}; for (const r of DISH) { const x = D[r[0]]; const s = svc === 'lunch' ? x.sl : x.sd; if (s) (by[s] ||= []).push(x); } return by; };
for (const [svc, title] of [['lunch', null], ['dinner', 'DINNER  (Tue-Sun 18:00-22:00)']]) {
  if (title) menu.push('', title, '');
  for (const [s, list] of Object.entries(section(svc))) { menu.push(s.toUpperCase()); for (const x of list) menu.push(`  ${x.n} - ${x.desc}  ${x.price.toFixed(2)}`); menu.push(''); }
}
menu.push('Specials on the board. Please tell us about any allergies.');
files.set('menu.txt', menu.join('\n') + '\n');
files.set('sales.csv', sales.join('\n') + '\n');
files.set('recipes.csv', rec.join('\n') + '\n');
files.set('supplier_prices.csv', sp.join('\n') + '\n');
files.set('staff_hours.csv', staff.join('\n') + '\n');

// ---------- computed facts ----------
function facts() {
  const out = { margins: {}, losing: [], risotto: {}, slow: {}, floor_per_dinner: {}, tacos: {}, beet: {} };
  for (const x of Object.values(D)) out.margins[x.n] = Object.fromEntries(MONTHS.map((m) => [m, r2(x.price - cost(x.n, m))]));
  const tot = (n) => Object.values(SOLD[n] || {}).reduce((a, o) => a + Object.values(o).reduce((b, c) => b + c, 0), 0);
  const rank = Object.keys(D).sort((a, b) => tot(b) - tot(a));
  for (const n of Object.keys(D)) {
    const m = out.margins[n]; const first = MONTHS.find((mm) => m[mm] < 0);
    if (!first) continue;
    const since = MONTHS.filter((mm) => mm >= first);
    const qty = since.reduce((a, mm) => a + (SOLD[n].lunch?.[mm] || 0) + (SOLD[n].dinner?.[mm] || 0), 0);
    const loss = since.reduce((a, mm) => a + ((SOLD[n].lunch?.[mm] || 0) + (SOLD[n].dinner?.[mm] || 0)) * (D[n].price - cost(n, mm)), 0);
    out.losing.push({ dish: n, rank: rank.indexOf(n) + 1, sold_total: tot(n), from: first, margin_before: m[MONTHS[MONTHS.indexOf(first) - 1]], margin_now: m['2026-11'], cost_now: r2(cost(n, '2026-11')), price: D[n].price, sold_since: qty, loss_since: r2(loss) });
  }
  const rs = SOLD['Wild Mushroom Risotto'];
  const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
  out.risotto = { margin_nov: out.margins['Wild Mushroom Risotto']['2026-11'], pct: r2(out.margins['Wild Mushroom Risotto']['2026-11'] / 15 * 100), lunch: sum(rs.lunch), dinner: sum(rs.dinner), dinners: DATES.length };
  const byKey = {};
  for (const r of REV) if (SLOW.some((s) => r.text.toLowerCase().includes(s.slice(0, 18).toLowerCase()))) { const k = `${DOWN[dow(r.date)]} ${r.meal}`; byKey[k] = (byKey[k] || 0) + 1; }
  out.slow = byKey;
  for (const [w, l] of Object.entries(FLOOR)) out.floor_per_dinner[DOWN[w]] = r2(l.reduce((a, b) => a + b, 0) / l.length);
  out.tacos = { reviews: REV.filter((r) => /taco|tortilla/i.test(r.text)).length, dinner_asks: 6, dinner_sales: sum(SOLD['Crispy Cod Tacos'].dinner), lunch_sales: sum(SOLD['Crispy Cod Tacos'].lunch) };
  out.beet = { reviews: 3, avg: r2(5 / 3) };
  out.reviews = REV.length;
  return out;
}

const arg = process.argv[2];
if (arg === '--truth') { console.log(JSON.stringify(facts(), null, 2)); process.exit(0); }
if (!arg) { console.error('usage: node make.mjs <empty dir> | --truth'); process.exit(2); }
const dir = path.resolve(arg);
fs.mkdirSync(dir, { recursive: true });
for (const [f, c] of [...files.entries()].sort()) { const p = path.join(dir, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, c); }
