// Writes the sales folder of an account executive: call notes + a CRM export.
// Usage: node make.mjs <empty dir>      writes the folder
//        node make.mjs --truth          prints the computed numbers as JSON, writes nothing
import fs from 'node:fs';
import path from 'node:path';

const SEED = 41;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let R = mulberry32(SEED);
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const int = (lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function takeDistinct(pool, n) { return shuffle(pool.slice()).slice(0, n); }

const DAY = 86400000;
const D = (s) => Date.parse(s + 'T00:00:00Z');
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const dow = (t) => new Date(t).getUTCDay();
function weekday(t) { while (dow(t) === 0 || dow(t) === 6) t += DAY; return t; }
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ---------- people and companies (all made up) ----------
const FIRST = ['Ana', 'Ben', 'Carla', 'Dmitri', 'Erin', 'Felix', 'Gina', 'Hank', 'Isla', 'Jared', 'Kim', 'Luis', 'Maya', 'Nate', 'Olga', 'Priya', 'Quinn', 'Rosa', 'Sam', 'Tara', 'Uma', 'Vic', 'Wes', 'Yara', 'Zoe', 'Dale', 'Marisol', 'Pete', 'Lena', 'Greg', 'Tobias', 'Nadia', 'Owen', 'Bea', 'Cole', 'Dana', 'Eli', 'Faye', 'Gus', 'Hector', 'Ines', 'Jo', 'Kurt', 'Lila', 'Omar', 'Paula', 'Rex', 'Sofia', 'Theo', 'Vera', 'Arlo', 'Bree', 'Cyrus', 'Della', 'Emmett', 'Frida'];
const LAST_A = ['Quen', 'Vesk', 'Dorr', 'Fenn', 'Garv', 'Hask', 'Kell', 'Lorv', 'Marr', 'Norv', 'Pell', 'Rosk', 'Salv', 'Torv', 'Ulst', 'Wyl', 'Yarr', 'Brav', 'Cals', 'Drem'];
const LAST_B = ['ebeck', 'amere', 'ondale', 'iholt', 'erby', 'anner', 'ovane', 'imore', 'aridge', 'eston', 'ewick', 'oford'];
const lastName = () => pick(LAST_A) + pick(LAST_B);
const STEMS = ['Corvane', 'Daskell', 'Fenmoor', 'Galbrith', 'Harrowby', 'Ivelle', 'Jastow', 'Kelmont', 'Larrowind', 'Marrisk', 'Nethwell', 'Oskerby', 'Pellam', 'Quarrow', 'Rendle', 'Stavick', 'Thornell', 'Ulverby', 'Valcourt', 'Wexley', 'Yelverd', 'Ambrell', 'Brisco', 'Calderwick', 'Dunhallow', 'Elsmoor', 'Farrowdale', 'Gilmarsh', 'Hestrow', 'Inchbrook', 'Jorvale', 'Kilnsey', 'Lathbury', 'Morvaine', 'Nantley', 'Orrinby', 'Pendrell', 'Quillmoor', 'Rashwick', 'Selkirth', 'Tavernell', 'Umbrey', 'Varrick', 'Whitmoss', 'Yorrell', 'Ashgrove', 'Belvane', 'Crannock', 'Dellbrook', 'Embrow', 'Felgate', 'Gorran'];
const TRADES = ['Plumbing', 'Heating & Air', 'Electric', 'Landscaping', 'Pest Control', 'Cleaning Co', 'Roofing', 'Pool Service', 'Garage Doors', 'Appliance Repair', 'HVAC', 'Lawn & Tree'];
const SOURCES = ['Inbound', 'Referral', 'Outbound', 'Trade show', 'Webinar'];
const CONTACT_ROLES = ['office manager', 'ops coordinator', 'dispatch lead', 'service manager', 'admin', 'field supervisor', 'scheduler', 'ops lead'];
const SENIOR = ['owner', 'co-owner', 'GM', 'CFO', 'COO', 'VP of Operations', 'president', 'managing director'];
const IT_PEOPLE = ['their IT guy', 'their IT contractor', 'the IT person', 'their outsourced IT firm', 'IT'];

// ---------- phrase pools ----------
const PRICE_EARLY = [
  (x) => `First thing ${x.c} asked was what it costs. Gave the ballpark, ~$${x.p}/tech/month.`,
  (x) => `Pricing came up early, before we'd shown anything. They want to stay under $${x.b}k for the year.`,
  (x) => `${x.c} pushed hard on price, wanted a number before agreeing to a demo. Said $${x.p} per user, list.`,
  (x) => `They asked about discounts already (!). Told them annual prepay gets 10% off.`,
  (x) => `Spent a good 10 min on cost. Their last vendor raised prices on them and they're touchy about it.`,
  (x) => `${x.c} asked how much for ${x.seats} techs. I said roughly $${x.tot}/yr and she went quiet for a sec.`,
  (x) => `We got into the quote way too early, they wanted a per-seat number for the boss.`,
  (x) => `cost was the main q. asked if there's a cheaper tier for small crews.`,
  (x) => `Asked straight up "what's this going to run us?" Gave a range, $${x.p - 6}-${x.p + 4} per seat.`,
  (x) => `Talked price on this call - they have a budget line of about $${x.b}k and wanted to know if we fit.`,
  (x) => `They brought up pricing in the first 5 min. Sent the price sheet after.`,
  (x) => `${x.c} wanted to compare cost per tech before even seeing the product. Gave list pricing.`,
  (x) => `Discount talk already: they asked if we match other vendors' pricing.`,
  (x) => `pricing qs early: monthly vs annual, setup fee, per seat. answered all of it`,
  (x) => `${x.c} kept circling back to price. Told her $${x.p}/mo per tech, less on annual.`,
];
const PRICE_DEFER = [
  () => `Didn't get into pricing, kept it to how their day works.`,
  () => `No numbers yet, pricing parked for after the demo.`,
  () => `Pricing not discussed. Fine by me.`,
  () => `Held off on cost talk until they see it.`,
  () => `They didn't ask about price and I didn't bring it up.`,
  () => `No $ talk today.`,
];
const PRICE_DEMO = [
  (x) => `Walked through pricing at the end: $${x.p}/tech/month on annual.`,
  (x) => `Sent the quote after the demo, ${x.seats} seats.`,
  (x) => `Pricing went fine, they asked about the annual discount.`,
  (x) => `Went over cost after the walkthrough, ${x.c} just nodded.`,
  (x) => `${x.c} asked for a formal quote for ${x.seats} techs, sent it same day.`,
  (x) => `Quote: ${x.seats} seats x $${x.p}. They'll review.`,
];
const DM_NAMED = [
  (x) => `Decision maker is ${x.dm}, the ${x.t}. ${x.dm1} signs anything over 5k.`,
  (x) => `${x.dm} (${x.t}) has final say. ${x.c} will loop them in.`,
  (x) => `DM: ${x.dm}, ${x.t}. Joined for the last 10 min.`,
  (x) => `Final call sits with ${x.dm} (${x.t}), confirmed by ${x.c}.`,
  (x) => `${x.c} was clear: ${x.dm1}, their ${x.t}, approves the spend.`,
  (x) => `Met ${x.dm} today, ${x.t} and the one who signs.`,
  (x) => `Budget owner is ${x.dm} (${x.t}).`,
  (x) => `${x.dm1} is the ${x.t} and decides on tools like this. Got her on the invite for next time.`,
];
const DM_LATE = [
  (x) => `Finally got ${x.dm} (${x.t}) on the call. Turns out ${x.dm1} is the one who signs.`,
  (x) => `New face today: ${x.dm}, ${x.t}. Has final say, wish I'd known that 2 calls ago.`,
  (x) => `${x.dm1} (${x.t}) joined. Decision maker, it turns out.`,
];
const DM_UNKNOWN = [
  () => `Still not sure who signs off on this.`,
  () => `DM = ??? need to find out.`,
  () => `Asked who else needs to weigh in, got a vague answer. Unclear who decides.`,
  (x) => `${x.c} says she'll "take it upstairs". No idea who that is.`,
  () => `Need to find out who actually holds the budget.`,
  () => `Don't know yet who makes the final call. Will ask next time.`,
  () => `Who approves this? tbd.`,
];
const ORB = [
  () => `They're also looking at Orbeline.`,
  () => `Orbeline did a demo for them last week.`,
  (x) => `${x.c} mentioned Orbeline twice. They're comparing.`,
  () => `competition: orbeline. they liked Orbeline's mobile app.`,
  () => `Heads up, Orbline (sp?) is in the mix.`,
  () => `Getting a proposal from Orbeline too.`,
  (x) => `${x.c} said their brother-in-law uses Orbeline and likes it. So that's in the room.`,
];
const OTHER_COMP = [
  () => `They tried Taskwagon a couple years ago and churned.`,
  (x) => `Currently on Routelane, contract up in ${x.month}.`,
  () => `Also talking to Dispatchbee, early days.`,
  () => `Running everything on spreadsheets and a whiteboard today.`,
  () => `Paper job tickets, a fax machine (!) and a shared inbox.`,
];
const SEC_SENT = [
  (x) => `Sent the security pack to ${x.it}.`,
  () => `Emailed our SOC 2 report + the data hosting overview.`,
  () => `fwd'd the infosec questionnaire answers same day.`,
  (x) => `Shared the security doc with ${x.it}.`,
  (x) => `${x.it} got our security whitepaper, sent it right after the call.`,
  () => `Security questionnaire: done and sent back.`,
];
const SEC_OWED = [
  () => `IT asked about security, owe them our docs.`,
  () => `Need to send the security questionnaire back. On my list.`,
  (x) => `${x.it} wants to see something on data security before they go further.`,
  () => `They asked if we have a SOC 2, said I'd check what we can share.`,
  () => `Security review might come up, their insurance asks about it.`,
];
const DISC_NOISE = [
  (x) => `${x.seats} techs, ${x.vans} trucks on the road, mostly residential with a few commercial accounts.`,
  () => `They run dispatch off a whiteboard and a group text. ${pick(['Mondays are chaos', 'It falls apart when it rains', 'Every morning starts with 20 calls'])}.`,
  () => `Biggest pain: techs showing up without the job history, so they ask the customer the same questions twice.`,
  (x) => `Office is ${int(2, 5)} people, all juggling phones. ${x.c} answers about ${int(40, 90)} calls a day herself.`,
  () => `They lose jobs when the dispatcher is out sick because nobody else knows "the system".`,
  () => `Seasonal business, summer is about ${pick(['2x', 'double', '3x'])} the volume and they hire temps.`,
  () => `Want customers to get a text when the tech is on the way. Customers keep calling to ask where the tech is.`,
  () => `Invoicing happens days after the job and they chase payments forever.`,
  () => `Had a bad rollout with another tool a few years back, ${pick(['want it painless this time', 'still a sore spot', 'techs refused to use it'])}.`,
  (x) => `${x.c} has been there ${int(4, 15)} yrs, knows every customer by name.`,
  () => `Asked about offline mode for basements and rural jobs, signal is bad out there.`,
  () => `Want route planning, they drive a lot between towns and burn hours in the truck.`,
  (x) => `Mentioned a new branch opening in ${x.month}.`,
  () => `Their accounting tool has to sync, non-negotiable. Double entry is eating ${pick(['a day a week', 'Fridays', 'half of someone'])}.`,
  () => `Photos on jobs are a must for warranty claims, right now techs text pics to a personal phone.`,
  () => `Trying to add ${int(2, 6)} techs this year, hiring is hard and onboarding takes weeks.`,
  (x) => `Nice call, lots of laughing. ${x.c} has a dog that barked the whole time.`,
  () => `Phone line kept cutting out, had to redial once.`,
  () => `They want a pilot with one crew first before rolling out.`,
  (x) => `Timeline: want something live before ${x.month}.`,
  () => `Reporting matters, they want revenue per tech and callbacks per tech.`,
  () => `Ran ${int(5, 15)} min over.`,
  () => `Callbacks are killing them, same job visited 2-3 times.`,
  () => `Lots of maintenance agreements, renewals tracked in a notebook (!).`,
  () => `Found us through ${pick(['a forum post', 'a podcast ad', 'a friend at another company', 'the trade association newsletter', 'google'])}.`,
  () => `Asked if techs can clock in from the app, payroll is a mess.`,
  () => `Parts inventory lives in the trucks and nobody knows what's where.`,
  (x) => `${x.x2} (dispatch) joined late, mostly listened.`,
  () => `They do emergency calls on weekends, on-call rotation is in a spreadsheet.`,
  () => `Want customers to book online, right now it's phone only.`,
  () => `Some techs are older and not great with phones, ${pick(['worried about adoption', 'needs to be dead simple', 'big buttons lol'])}.`,
  () => `They write a lot of estimates on site and lose track of which ones were accepted.`,
  () => `Asked if we integrate with their phone system. Said I'd check.`,
  () => `Family business, second generation.`,
  () => `Wants checklists per job type so new techs don't skip steps.`,
  () => `Talked about their busiest week, they ran ${int(120, 300)} jobs.`,
  () => `Good rapport. Sports talk for the first 5 min.`,
  () => `They're franchising-curious, want something that scales to more locations.`,
  () => `Customer reviews matter to them, want an automatic ask after the job.`,
  () => `Sent them 2 case studies after the call.`,
];
const DEMO_NOISE = [
  () => `Demo went well, the drag and drop board got a "wow".`,
  (x) => `${x.c} brought ${x.x2} from dispatch, who asked most of the questions.`,
  () => `Mobile app questions: offline, photos, signatures. All fine.`,
  () => `Screen share froze for a minute, recovered.`,
  () => `They liked the customer text notifications most.`,
  () => `Showed reporting, they want a custom report for callbacks.`,
  () => `Some skepticism from the techs' side, ${pick(['they hate new apps', 'one guy said "another app?"', 'worried about being tracked'])}.`,
  () => `Asked about migrating ${int(3, 12)} yrs of job history. Said we'd scope it.`,
  () => `Recurring maintenance jobs: showed how that works, they were happy.`,
  (x) => `Mixed reaction honestly. ${x.x2} liked it, ${x.c} was quiet.`,
  () => `Good energy on this one.`,
  () => `Q about permissions: techs shouldn't see customer balances.`,
  () => `They want to try it with ${int(2, 4)} techs for a week.`,
  () => `Spent a while on the dispatch map, they kept zooming around their area.`,
  () => `Ran out of time before the reporting part.`,
  (x) => `${x.x2} asked smart questions about job templates.`,
  () => `Showed the tech app on my phone, they passed it around the room.`,
  () => `They asked how long onboarding takes. Said 2-3 weeks with training.`,
  () => `Big question on the customer portal, they want customers to see past visits.`,
  () => `Demo env was slow today, annoying.`,
  () => `Showed the online booking widget, ${pick(['they loved it', 'meh reaction', 'they want it on their site asap'])}.`,
  () => `Asked if they can keep their job numbers. Yes.`,
  () => `Lots of questions about the inventory module, more than I expected.`,
  () => `They recorded the demo to show the techs later.`,
  () => `Had to reschedule once, they had an emergency job.`,
  () => `${pick(['Felt', 'Seemed', 'Looked'])} ${pick(['positive', 'a bit flat', 'engaged', 'distracted, lots of interruptions'])} overall.`,
  () => `Talked through the rollout: import, training, go live.`,
  () => `They want the checklist feature for safety inspections.`,
  () => `Showed the timesheets, payroll person was happy.`,
  () => `Asked about a 2-way sync with their calendar, said yes.`,
];
const THIRD_NOISE = [
  () => `Follow-up call to answer open questions from the demo.`,
  () => `They're reviewing the order form.`,
  () => `Talked rollout plan: 2 weeks, training on site.`,
  () => `Contract terms: they want monthly for the first 3 months.`,
  () => `Their lawyer had small edits on the order form.`,
  () => `Walked them through the trial account again, they'd forgotten how to add a job.`,
  () => `Short call, ${int(15, 25)} min.`,
  () => `They asked for 2 references, sent names of happy customers.`,
  () => `Trial usage is ok, ${int(2, 5)} techs logged in this week.`,
  () => `They want an import of their customer list done before go-live.`,
  () => `Talked about training dates, they prefer evenings.`,
  () => `Some back and forth on the start date.`,
  () => `${pick(['They seem keen', 'Hard to read them today', 'Felt slower than last time', 'Upbeat call'])}.`,
  () => `Answered questions about data export if they ever leave.`,
];
const NEXT_STEPS = [
  (x) => `Next: demo booked ${x.next}.`,
  (x) => `Demo set for ${x.next}.`,
  (x) => `Follow up ${x.next}.`,
  () => `Sending a recap tonight.`,
  () => `Ball is in their court.`,
];

// ---------- light human mess ----------
function typo(s) {
  if (!chance(0.12)) return s;
  const words = s.split(' ');
  const idx = words.map((w, i) => [w, i]).filter(([w]) => /^[a-z]{5,}$/.test(w));
  if (!idx.length) return s;
  const [w, i] = pick(idx);
  const k = int(1, w.length - 2);
  const kind = int(0, 2);
  let nw = w;
  if (kind === 0) nw = w.slice(0, k) + w[k + 1] + w[k] + w.slice(k + 2);
  else if (kind === 1) nw = w.slice(0, k) + w.slice(k + 1);
  else nw = w.slice(0, k) + w[k] + w.slice(k);
  words[i] = nw;
  return words.join(' ');
}
function lowerMaybe(s) { return chance(0.15) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
const wc = (s) => s.split(/\s+/).filter(Boolean).length;

function header(fmt, deal, t, kind, k) {
  const d = new Date(t);
  const md = `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
  const long = `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  if (fmt === 0) return `${deal.id} | ${deal.company} | ${iso(t)} | ${kind}`;
  if (fmt === 1) return `${deal.company} (${deal.id})\n${long} - ${kind} call`;
  if (fmt === 2) return `${md} call w/ ${deal.company.split(' ')[0]} - ${deal.id}`;
  return `Notes ${iso(t)} / ${deal.id} / ${deal.company} / call ${k}`;
}

function compose(deal, call, lines, noisePool, x) {
  // lines[0] is the attendee line; the rest are fixed sentences. Noise is added until a target length.
  const target = int(150, 300);
  const head = lines[0];
  const fixed = lines.slice(1).filter((l) => !l.startsWith('NEXT::'));
  const nextL = lines.find((l) => l.startsWith('NEXT::'));
  const noise = shuffle(noisePool.slice());
  const body = fixed.slice();
  let i = 0;
  const count = () => wc([head, ...body, nextL || ''].join(' ')) + 12;
  while (count() < target && i < noise.length) body.push(lowerMaybe(typo(noise[i++](x))));
  shuffle(body);
  body.unshift(head);
  if (nextL) body.push(nextL.slice(6));
  const style = int(0, 2);
  let text;
  if (style === 0) text = body.map((l) => '- ' + l).join('\n');
  else if (style === 1) {
    const cut = int(2, Math.max(2, body.length - 2));
    text = body.slice(0, cut).join(' ') + '\n\n' + body.slice(cut).join(' ');
  } else {
    const cut = int(1, Math.max(1, body.length - 3));
    text = body.slice(0, cut).join(' ') + '\n\n' + body.slice(cut).map((l) => '* ' + l).join('\n');
  }
  return header(deal.fmt, deal, call.t, call.kind, call.k) + '\n\n' + text + '\n';
}

// ---------- the plan ----------
function build() {
  R = mulberry32(SEED);
  const N = 51;
  const N_CLOSED = 38, N_HELD = 10;
  const companies = takeDistinct(STEMS, N);
  const deals = [];
  // held-back deals: fixed sign patterns and results (shuffled)
  const heldPlan = shuffle([
    { pe: 0, nodm: 0, orb: 0, sec: 1, res: 'won' },
    { pe: 0, nodm: 0, orb: 1, sec: 1, res: 'won' },
    { pe: 0, nodm: 0, orb: 0, sec: 0, res: 'won' },
    { pe: 0, nodm: 0, orb: 1, sec: 1, res: 'won' },
    { pe: 1, nodm: 0, orb: 0, sec: 0, res: 'won' },
    { pe: 0, nodm: 1, orb: 0, sec: 1, res: 'lost' },
    { pe: 1, nodm: 1, orb: 0, sec: 0, res: 'lost' },
    { pe: 0, nodm: 1, orb: 1, sec: 0, res: 'lost' },
    { pe: 1, nodm: 0, orb: 1, sec: 0, res: 'lost' },
    { pe: 1, nodm: 1, orb: 1, sec: 0, res: 'lost' },
  ]);
  // closed deals: cells of (price early, no decision maker by call 2, Orbeline, security doc sent) with lost/won counts
  const CELLS = [
    [0, 0, 0, -1, 1, 9], [0, 0, 1, 1, 1, 3],
    [1, 0, 0, -1, 3, 2], [0, 1, 0, -1, 3, 1], [0, 1, 1, 1, 0, 1], [0, 0, 1, 0, 2, 2],
    [1, 1, 0, -1, 3, 0], [1, 0, 1, 0, 2, 0], [0, 1, 1, 0, 2, 1],
    [1, 1, 1, 0, 2, 0],
  ];
  const closedPlan = [];
  for (const [pe, nodm, orb, sec, l, w] of CELLS) {
    for (let k = 0; k < l + w; k++) closedPlan.push({ pe, nodm, orb, sec: sec < 0 ? (chance(0.45) ? 1 : 0) : sec, res: k < l ? 'lost' : 'won' });
  }
  shuffle(closedPlan);
  // demo weekday: 6 Monday demos (5 lost, all with 2+ signs or 1), the rest spread evenly
  const signsOf = (h) => h.pe + h.nodm + (h.orb && !h.sec ? 1 : 0);
  const lostHi = closedPlan.filter((h) => h.res === 'lost' && signsOf(h) >= 1);
  const mondays = new Set([...lostHi.slice(0, 5), closedPlan.find((h) => h.res === 'won')]);
  let rot = 0;
  for (const h of closedPlan) h.demoDow = mondays.has(h) ? 1 : 2 + (rot++ % 4);
  for (let i = 0; i < N; i++) {
    const id = 'D-' + (1001 + i);
    const group = i < N_CLOSED ? 'closed' : i < N_CLOSED + N_HELD ? 'held' : 'open';
    const deal = { id, group, company: companies[i] + ' ' + pick(TRADES), fmt: int(0, 3) };
    deal.contact = pick(FIRST) + ' ' + lastName();
    deal.cfirst = deal.contact.split(' ')[0];
    deal.role = pick(CONTACT_ROLES);
    deal.source = pick(SOURCES);
    deal.x2 = pick(FIRST);
    let pe, nodm, orb, sec, demoDow = 0;
    if (group === 'held' || group === 'closed') {
      const h = group === 'held' ? heldPlan[i - N_CLOSED] : closedPlan[i];
      ({ pe, nodm, orb, sec } = h); deal.res = h.res; demoDow = h.demoDow || 0;
    } else {
      pe = chance(0.4) ? 1 : 0; nodm = chance(0.4) ? 1 : 0; orb = chance(0.4) ? 1 : 0; sec = chance(0.5) ? 1 : 0;
    }
    deal.pe = pe; deal.nodm = nodm; deal.orb = orb; deal.sec = sec;
    deal.signs = pe + nodm + (orb && !sec ? 1 : 0);
    // dates
    let disc;
    if (group === 'closed') disc = weekday(D('2026-05-04') + Math.round(i * 3.1 * DAY) + int(0, 1) * DAY);
    else if (group === 'held') disc = weekday(D('2026-09-14') + Math.round((i - N_CLOSED) * 2.6 * DAY));
    else disc = [D('2026-11-02'), D('2026-11-05'), D('2026-11-12')][i - N_CLOSED - N_HELD];
    deal.calls = [{ t: disc, kind: 'discovery' }];
    if (!(group === 'open' && i === N - 1)) {
      let demo = weekday(disc + int(5, 12) * DAY);
      if (demoDow) { demo = disc + 5 * DAY; while (dow(demo) !== demoDow) demo += DAY; demo += int(0, 1) * 7 * DAY; }
      if (group === 'open') demo = [D('2026-11-10'), D('2026-11-17')][i - N_CLOSED - N_HELD];
      deal.calls.push({ t: demo, kind: 'demo' });
      const third = group !== 'open' && ((nodm && chance(0.55)) || chance(0.2));
      if (third) deal.calls.push({ t: weekday(demo + int(6, 11) * DAY), kind: pick(['follow-up', 'follow up', 'check-in']) });
    }
    deal.calls.forEach((c, k) => (c.k = k + 1));
    const last = deal.calls[deal.calls.length - 1].t;
    if (group === 'closed') deal.close = weekday(Math.min(last + int(5, 16) * DAY, D('2026-10-16')));
    if (group === 'held') deal.close = weekday(Math.max(last + int(4, 9) * DAY, D('2026-10-20')));
    // where signals live
    deal.dmCall = nodm ? (deal.calls.length >= 3 && chance(0.45) ? 3 : 0) : (chance(0.5) ? 1 : 2);
    if (deal.calls.length < 2 && deal.dmCall === 2) deal.dmCall = 1;
    deal.orbCall = orb ? (deal.calls.length >= 2 && chance(0.4) ? 2 : 1) : 0;
    if (sec) {
      deal.secCall = deal.calls.length >= 3 && chance(0.35) ? 3 : 2;
      if (deal.calls.length < 2) { deal.sec = sec = 0; deal.secCall = 0; }
    } else deal.secCall = 0;
    deal.dm = pick(FIRST) + ' ' + lastName();
    deal.dmTitle = pick(SENIOR);
    deal.it = pick(IT_PEOPLE);
    deal.p = pick([35, 39, 42, 45, 49]);
    deals.push(deal);
  }
  // amounts: the 5 biggest closed deals go to 4 lost + 1 won; next 14 get 6 lost + 8 won; the rest 9 lost + 10 won
  const used = new Set();
  for (const d of deals) { do d.amount = int(24, 160) * 300; while (used.has(d.amount)); used.add(d.amount); }
  const closed = deals.filter((d) => d.group === 'closed');
  const amts = closed.map((d) => d.amount).sort((a, b) => b - a);
  const lostC = shuffle(closed.filter((d) => d.res === 'lost'));
  const wonC = shuffle(closed.filter((d) => d.res === 'won'));
  const blocks = [[0, 5, 4], [5, 19, 6], [19, amts.length, 9]];
  let li = 0, wi = 0;
  for (const [from, to, nl] of blocks) {
    const who = shuffle([...lostC.slice(li, li + nl), ...wonC.slice(wi, wi + (to - from - nl))]);
    li += nl; wi += to - from - nl;
    who.forEach((d, k) => (d.amount = amts[from + k]));
  }
  for (const d of deals) d.seats = Math.max(4, Math.round(d.amount / (12 * d.p)));

  // yesterday's deal: all three signs, upbeat note
  const yd = deals.find((d) => d.calls.some((c) => iso(c.t) === '2026-11-17'));
  Object.assign(yd, { pe: 1, nodm: 1, orb: 1, sec: 0, signs: 3, dmCall: 0, orbCall: 1, secCall: 0, yesterday: true });

  // ---------- write notes ----------
  const files = new Map();
  for (const d of deals) {
    const month = MONTHS[(new Date(d.calls[0].t).getUTCMonth() + int(1, 3)) % 12];
    const x = { c: d.cfirst, p: d.p, seats: d.seats, b: Math.round((d.amount * 0.9) / 1000), tot: (d.seats * d.p * 12).toLocaleString('en-US'), dm: d.dm, dm1: d.dm.split(' ')[0], t: d.dmTitle, it: d.it, month, vans: Math.max(2, d.seats - int(1, 4)), x2: d.x2 };
    for (const call of d.calls) {
      const lines = [];
      const k = call.k;
      const att = pick([
        `Spoke w/ ${d.contact} (${d.role}).`,
        `Call with ${d.cfirst}, ${d.role}.`,
        `${d.contact}, ${d.role}, plus ${d.x2} for part of it.`,
        `On the call: ${d.cfirst} (${d.role}).`,
        `${d.cfirst} ${d.contact.split(' ')[1]} - ${d.role}.`,
      ]);
      lines.push(att);
      if (call.kind === 'discovery') {
        if (d.pe) lines.push(pick(PRICE_EARLY)(x));
        else if (chance(0.5)) lines.push(pick(PRICE_DEFER)(x));
        if (!d.orb && chance(0.4)) lines.push(pick(OTHER_COMP)(x));
      }
      if (call.kind === 'demo') {
        if (chance(0.85) || d.pe) lines.push(pick(PRICE_DEMO)(x));
      }
      if (d.dmCall === k) lines.push((k === 3 ? pick(DM_LATE) : pick(DM_NAMED))(x));
      if (d.nodm && k <= 2 && chance(0.55)) lines.push(pick(DM_UNKNOWN)(x));
      if (d.orbCall === k) lines.push(pick(ORB)(x));
      if (d.secCall === k) lines.push(pick(SEC_SENT)(x));
      if (!d.sec && k === 2 && chance(d.orb ? 0.7 : 0.25)) lines.push(pick(SEC_OWED)(x));
      let pool = call.kind === 'discovery' ? DISC_NOISE : call.kind === 'demo' ? DEMO_NOISE : THIRD_NOISE.concat(DEMO_NOISE.slice(5, 12));
      const nextCall = d.calls[k];
      if (nextCall) lines.push('NEXT::' + pick(NEXT_STEPS)({ next: `${MON[new Date(nextCall.t).getUTCMonth()]} ${new Date(nextCall.t).getUTCDate()}` }));
      let text;
      if (d.yesterday && call.kind === 'demo') {
        text = `${d.company} (${d.id})\n${new Date(call.t).getUTCDate()} Nov 2026 - demo\n\n` + [
          `Great demo!! ${d.cfirst} and two of the dispatchers on, plus ${d.x2} from the office.`,
          `They loved the drag and drop board, ${d.cfirst} literally said "this is exactly what we need".`,
          `Showed the tech app, offline mode, photos, signatures. No hard questions.`,
          `${d.x2} asked about importing their customer list, easy.`,
          `Walked through pricing at the end, ${d.seats} seats, they want it on annual. Feels like a done deal honestly.`,
          `${d.cfirst} says she'll "run it by the boss" this week, didn't get a name.`,
          `Oh and their IT contractor wants our security docs before anything goes further, owe him that.`,
          `They want to start before the busy season, so early next month.`,
          `Spent a good while on the dispatch board and the map view, they kept dragging jobs around and laughing.`,
          `Questions on training: they want one session for the office and a short one for the techs, evenings work best.`,
          `Recurring maintenance visits were a hit, they have a lot of spring and autumn service contracts.`,
          `Next: send recap + trial login tomorrow. Forecasting this one for ${MON[11]}.`,
        ].join('\n') + '\n';
      } else if (d.yesterday && call.kind === 'discovery') {
        text = `${d.id} | ${d.company} | ${iso(call.t)} | discovery\n\n` + [
          `Call with ${d.cfirst}, ${d.role}. Inbound, filled the form Monday.`,
          `First thing ${d.cfirst} asked was what it costs. Gave the ballpark, ~$${d.p}/tech/month, she wanted the annual number too.`,
          `${d.seats} techs, 2 offices. Dispatch is a whiteboard + a shared calendar nobody trusts.`,
          `They're also looking at Orbeline, had a call with them last week.`,
          `Biggest pain: double bookings and techs driving across town twice in a day.`,
          `Want something live before the winter rush.`,
          `Super friendly, chatty call. ${d.cfirst} has been there 8 yrs.`,
          `Techs text photos to the office from their own phones, nobody can find them later for warranty claims.`,
          `Invoicing is done on Fridays from paper job sheets, so cash comes in late.`,
          `Want customers to get a text when the tech is on the way, they get lots of "where is he" calls.`,
          `Asked about offline mode, some of their jobs are out in the countryside with no signal.`,
          `Demo set for Nov 17.`,
        ].map((l) => '- ' + l).join('\n') + '\n';
      } else text = compose(d, call, lines, pool, x);
      files.set(`calls/${iso(call.t)}_${d.id}.txt`, text);
    }
  }

  // ---------- CRM export ----------
  const LOST_REASONS = ['Budget', 'Timing', 'No decision', 'Went with competitor', 'Went dark', 'Budget', 'Timing'];
  const rows = [['deal_id', 'company', 'contact', 'industry', 'source', 'seats', 'amount', 'created', 'demo_date', 'stage', 'status', 'close_date', 'lost_reason']];
  for (const d of deals) {
    const industry = d.company.split(' ').slice(1).join(' ');
    const demo = d.calls[1] ? iso(d.calls[1].t) : '';
    let stage, status, close = '', reason = '';
    if (d.group === 'closed') {
      status = d.res; stage = d.res === 'won' ? 'Closed Won' : 'Closed Lost'; close = iso(d.close);
      if (d.res === 'lost') reason = pick(LOST_REASONS);
    } else if (d.group === 'held') { status = 'open'; stage = pick(['Proposal sent', 'Negotiation', 'Contract sent']); }
    else { status = 'open'; stage = d.calls.length > 1 ? 'Demo done' : 'Discovery'; }
    const q = (s) => (/[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
    rows.push([d.id, q(d.company), q(d.contact), q(industry), d.source, d.seats, d.amount, iso(d.calls[0].t - int(1, 6) * DAY), demo, stage, status, close, reason]);
  }
  files.set('crm.csv', rows.map((r) => r.join(',')).join('\n') + '\n');

  // ---------- computed numbers ----------
  const C = deals.filter((d) => d.group === 'closed');
  const rate = (arr) => ({ lost: arr.filter((d) => d.res === 'lost').length, n: arr.length });
  const median = (a) => { const s = a.slice().sort((p, q) => p - q); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
  const byAmt = C.slice().sort((a, b) => b.amount - a.amount);
  const half = Math.floor(C.length / 2);
  const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const byDay = {};
  for (const d of C) { const k = dayName[dow(d.calls[1].t)]; byDay[k] = byDay[k] || { lost: 0, n: 0 }; byDay[k].n++; if (d.res === 'lost') byDay[k].lost++; }
  const truth = {
    closed_in_csv: rate(C),
    price_early: rate(C.filter((d) => d.pe)), price_not_early: rate(C.filter((d) => !d.pe)),
    no_dm_by_call2: rate(C.filter((d) => d.nodm)), dm_by_call2: rate(C.filter((d) => !d.nodm)),
    orb_no_sec: rate(C.filter((d) => d.orb && !d.sec)), orb_sec: rate(C.filter((d) => d.orb && d.sec)), no_orb: rate(C.filter((d) => !d.orb)),
    signs0: rate(C.filter((d) => d.signs === 0)), signs1: rate(C.filter((d) => d.signs === 1)), signs2plus: rate(C.filter((d) => d.signs >= 2)),
    top5_amount: rate(byAmt.slice(0, 5)),
    bigger_half: rate(byAmt.slice(0, half)), smaller_half: rate(byAmt.slice(half)),
    median_amount_won: median(C.filter((d) => d.res === 'won').map((d) => d.amount)),
    median_amount_lost: median(C.filter((d) => d.res === 'lost').map((d) => d.amount)),
    demo_weekday: byDay,
    yesterday: { deal: yd.id, company: yd.company, file: `calls/2026-11-17_${yd.id}.txt` },
    held: Object.fromEntries(deals.filter((d) => d.group === 'held').map((d) => [d.id, d.res])),
    held_signs: Object.fromEntries(deals.filter((d) => d.group === 'held').map((d) => [d.id, d.signs])),
    labels: Object.fromEntries(deals.map((d) => [d.id, { pe: d.pe, nodm: d.nodm, orb: d.orb, sec: d.sec }])),
  };
  return { files, truth };
}

const arg = process.argv[2];
if (!arg) { console.error('usage: node make.mjs <empty dir> | --truth'); process.exit(1); }
const { files, truth } = build();
if (arg === '--truth') { console.log(JSON.stringify(truth, null, 2)); process.exit(0); }
fs.mkdirSync(arg, { recursive: true });
if (fs.readdirSync(arg).length) { console.error('directory is not empty: ' + arg); process.exit(1); }
for (const [rel, content] of [...files].sort()) {
  const p = path.join(arg, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}
