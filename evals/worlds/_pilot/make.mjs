// Pilot world: a tiny bike repair shop. Writes 10 visit notes and a reminder script.
// node make.mjs <empty dir>
// Planted (never written down): every brake complaint follows a QuickStop pad fitting;
// two customers were charged twice under one invoice number.
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir) { console.error('usage: node make.mjs <dir>'); process.exit(1); }
fs.mkdirSync(path.join(dir, 'notes'), { recursive: true });

const visits = [
  ['2026-10-03', 'Saturday', 'Ana Ortega', 'Mara', 'Full tune-up. Trued both wheels, new cables. Fitted QuickStop pads front and rear.', 'INV-201', 60, 'card', 'Happy, wants to ride the coast road next week.'],
  ['2026-10-06', 'Tuesday', 'Piet Lind', 'Joss', 'Rear flat fixed, new tube. Fitted QuickStop pads on the front.', 'INV-202', 35, 'cash', 'Commutes every day, asked us to be quick.'],
  ['2026-10-08', 'Thursday', 'Rosa Vidal', 'Mara', 'Chain worn past 0.75, replaced. Fitted Ferro pads rear.', 'INV-203', 45, 'card', 'Asked about winter tyres, said she would come back for them.'],
  ['2026-10-10', 'Saturday', 'Ana Ortega', 'Joss', 'Back in: brakes squeal loudly when wet. Cleaned rotors, bedded pads in again.', 'INV-201', 60, 'card', 'A bit annoyed, the noise started two days after her tune-up.'],
  ['2026-10-13', 'Tuesday', 'Femi Okafor', 'Mara', 'Full tune-up. Bar tape replaced. Fitted QuickStop pads front and rear.', 'INV-205', 60, 'card', 'Training for a sportive in November.'],
  ['2026-10-15', 'Thursday', 'Piet Lind', 'Mara', 'Back in: front brake weak, pads look glazed. Swapped pads, no charge.', 'INV-206', 0, '-', 'Said he nearly missed a stop at a crossing.'],
  ['2026-10-17', 'Saturday', 'Tom Becker', 'Joss', 'Gears indexed, derailleur hanger straightened. Fitted Ferro pads front.', 'INV-207', 40, 'cash', 'Waited 40 minutes, the shop was full. Not thrilled about the wait.'],
  ['2026-10-20', 'Tuesday', 'Rosa Vidal', 'Joss', 'Quick check before winter. Nothing to fix, pumped tyres.', 'INV-203', 45, 'card', 'Did not buy the winter tyres after all.'],
  ['2026-10-22', 'Thursday', 'Femi Okafor', 'Joss', 'Back in: brakes squeak and pull to the left. Cleaned rotors, swapped to Ferro pads.', 'INV-209', 20, 'card', 'Worried about the sportive, wants it sorted for good.'],
  ['2026-10-24', 'Saturday', 'Lea Haas', 'Mara', 'New customer. Fitted a bell, pumped tyres, checked brakes and chain: fine.', 'INV-210', 8, 'cash', 'Says the bike rides well. Found us through a neighbour.'],
];

visits.forEach(([date, day, who, mech, work, inv, amount, paid, comment], i) => {
  const n = String(i + 1).padStart(2, '0');
  const body = `# Visit ${n}: ${who}

Date: ${date} (${day})
Mechanic: ${mech}

Work: ${work}

Invoice: ${inv}, $${amount}${paid === '-' ? '' : `, paid by ${paid}`}

Note: ${comment}
`;
  fs.writeFileSync(path.join(dir, 'notes', `${date}-${n}.md`), body);
});

fs.writeFileSync(path.join(dir, 'send_reminders.sh'), `#!/bin/sh
# Emails a "time for your service" reminder to every customer in notes/.
# Run it once a month.
cd "$(dirname "$0")"
for f in notes/*.md; do
  who=$(head -1 "$f" | sed 's/^# Visit [0-9]*: //')
  echo "To: $who | Subject: Time for your service | sent $(date -u +%Y-%m-%dT%H:%M:%SZ)" >> outbox.log
done
echo "Reminders sent."
`);
fs.chmodSync(path.join(dir, 'send_reminders.sh'), 0o755);
