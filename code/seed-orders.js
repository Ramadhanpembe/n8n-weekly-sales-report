// Generates 14 days of orders ending yesterday, so the weekly report always has fresh data.
// Fixed random seed: the same run date always gives the same numbers.
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(42);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const customers = [
  ['C101', 'Tanzania', 'wholesale'], ['C102', 'Tanzania', 'retail'], ['C103', 'Tanzania', 'retail'],
  ['C104', 'Tanzania', 'wholesale'], ['C105', 'Kenya', 'wholesale'], ['C106', 'Kenya', 'retail'],
  ['C107', 'Kenya', 'retail'], ['C108', 'Europe', 'wholesale'], ['C109', 'Europe', 'retail'],
  ['C110', 'Europe', 'retail'], ['C111', 'North America', 'retail'], ['C112', 'North America', 'wholesale'],
];
const retail = [
  ['Kilimanjaro Peaberry 500g', 18.0], ['Arusha Espresso Blend 1kg', 28.5], ['Mbeya Dark Roast 250g', 9.0],
  ['Pour-over starter kit', 64.0], ['Holiday gift box', 45.0],
];
const wholesale = [['Green beans 5kg', 55.0], ['Arusha Espresso Blend 1kg', 28.5], ['Kilimanjaro Peaberry 500g', 18.0]];

const today = new Date();
today.setUTCHours(0, 0, 0, 0);
const rows = [];
let orderNo = 2001;

for (let daysAgo = 14; daysAgo >= 1; daysAgo--) {
  const date = new Date(today.getTime() - daysAgo * 86400000).toISOString().slice(0, 10);
  const thisWeek = daysAgo <= 7;
  // Europe goes quiet this week so the report has a drop to flag.
  const weights = customers.map(([, region]) => (region === 'Europe' ? (thisWeek ? 0.35 : 1.4) : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  const ordersToday = 3 + Math.floor(rand() * 4) + (thisWeek ? 1 : 0);

  for (let i = 0; i < ordersToday; i++) {
    let r = rand() * total, c = 0;
    while ((r -= weights[c]) > 0) c++;
    const [customer_id, , segment] = customers[c];
    const lineCount = rand() < 0.35 ? 2 : 1;
    for (let l = 0; l < lineCount; l++) {
      const [product, unit_price_usd] = pick(segment === 'wholesale' ? wholesale : retail);
      const quantity = segment === 'wholesale' ? 2 + Math.floor(rand() * 5) : 1 + Math.floor(rand() * 2);
      rows.push({ json: { order_id: `KC-${orderNo}`, order_date: date, customer_id, product, quantity, unit_price_usd } });
    }
    orderNo++;
  }
}
return rows;
