// Turns order lines into this week's numbers vs last week, plus a Slack Block Kit message.
// "This week" = the 7 full days before today (UTC). The report runs Monday morning.
const cfg = $('Config').first().json;
const lines = $input.all().map((i) => i.json);

const DAY = 86400000;
const today = new Date();
today.setUTCHours(0, 0, 0, 0);
const iso = (d) => d.toISOString().slice(0, 10);
const thisStart = iso(new Date(today.getTime() - 7 * DAY));
const prevStart = iso(new Date(today.getTime() - 14 * DAY));
const end = iso(today);

const thisWeek = lines.filter((l) => l.order_date >= thisStart && l.order_date < end);
const prevWeek = lines.filter((l) => l.order_date >= prevStart && l.order_date < thisStart);

const sum = (ls, f) => ls.reduce((a, l) => a + Number(f(l) || 0), 0);
const stats = (ls) => {
  const revenue = sum(ls, (l) => l.line_total);
  const orders = new Set(ls.map((l) => l.order_id)).size;
  return { revenue, orders, units: sum(ls, (l) => l.quantity), aov: orders ? revenue / orders : 0 };
};
const groupRevenue = (ls, key) => {
  const out = {};
  for (const l of ls) out[l[key]] = (out[l[key]] || 0) + Number(l.line_total);
  return out;
};
const pct = (a, b) => (b ? ((a - b) / b) * 100 : null);
const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const change = (p) => (p === null ? 'new' : p >= 0 ? `▲ ${p.toFixed(0)}%` : `▼ ${Math.abs(p).toFixed(0)}%`);
const shortDate = (s) => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

const now = stats(thisWeek);
const before = stats(prevWeek);

const regionNow = groupRevenue(thisWeek, 'region');
const regionBefore = groupRevenue(prevWeek, 'region');
const regions = [...new Set([...Object.keys(regionNow), ...Object.keys(regionBefore)])]
  .map((r) => ({ region: r, revenue: regionNow[r] || 0, change: pct(regionNow[r] || 0, regionBefore[r] || 0) }))
  .sort((a, b) => b.revenue - a.revenue);

const productRevenue = groupRevenue(thisWeek, 'product');
const productUnits = {};
for (const l of thisWeek) productUnits[l.product] = (productUnits[l.product] || 0) + Number(l.quantity);
const topProducts = Object.entries(productRevenue).sort((a, b) => b[1] - a[1]).slice(0, 3);

const customerRevenue = {};
for (const l of thisWeek) customerRevenue[l.name] = (customerRevenue[l.name] || 0) + Number(l.line_total);
const [topCustomer, topCustomerRevenue] = Object.entries(customerRevenue).sort((a, b) => b[1] - a[1])[0] || ['none', 0];
const wholesaleShare = now.revenue ? (sum(thisWeek.filter((l) => l.segment === 'wholesale'), (l) => l.line_total) / now.revenue) * 100 : 0;

const threshold = Number(cfg.alert_drop_pct);
const alerts = [];
const revenueChange = pct(now.revenue, before.revenue);
if (revenueChange !== null && revenueChange <= -threshold) alerts.push(`Total revenue is down ${Math.abs(revenueChange).toFixed(0)}% on last week.`);
for (const r of regions) {
  if (r.change !== null && r.change <= -threshold) alerts.push(`${r.region} revenue is down ${Math.abs(r.change).toFixed(0)}% (${money(r.revenue)} this week).`);
}

const period = `${shortDate(thisStart)} to ${shortDate(iso(new Date(today.getTime() - DAY)))}`;
const blocks = [
  { type: 'header', text: { type: 'plain_text', text: `${cfg.shop_name} weekly sales` } },
  { type: 'context', elements: [{ type: 'mrkdwn', text: `${period}, compared with the week before` }] },
  {
    type: 'section',
    fields: [
      { type: 'mrkdwn', text: `*Revenue*\n${money(now.revenue)}  ${change(revenueChange)}` },
      { type: 'mrkdwn', text: `*Orders*\n${now.orders}  ${change(pct(now.orders, before.orders))}` },
      { type: 'mrkdwn', text: `*Average order*\n${money(now.aov)}  ${change(pct(now.aov, before.aov))}` },
      { type: 'mrkdwn', text: `*Wholesale share*\n${wholesaleShare.toFixed(0)}% of revenue` },
    ],
  },
  { type: 'divider' },
  { type: 'section', text: { type: 'mrkdwn', text: '*By region*\n' + regions.map((r) => `• ${r.region}: ${money(r.revenue)}  ${change(r.change)}`).join('\n') } },
  {
    type: 'section',
    text: { type: 'mrkdwn', text: '*Top products*\n' + topProducts.map(([p, rev], i) => `${i + 1}. ${p}: ${money(rev)} (${productUnits[p]} units)`).join('\n') },
  },
  { type: 'section', text: { type: 'mrkdwn', text: `*Biggest customer*\n${topCustomer}: ${money(topCustomerRevenue)}` } },
];
if (alerts.length) {
  blocks.push({ type: 'section', text: { type: 'mrkdwn', text: `:warning: *Worth a look*\n` + alerts.map((a) => `• ${a}`).join('\n') } });
}
blocks.push({ type: 'context', elements: [{ type: 'mrkdwn', text: `Order lines for the week are in the CSV below. Alerts fire at a ${threshold}% drop.` }] });

const text = `${cfg.shop_name} weekly sales ${period}: ${money(now.revenue)} (${change(revenueChange)}), ${now.orders} orders.` + (alerts.length ? ` ${alerts.length} alert(s).` : '');

return [{
  json: {
    text,
    blocks: JSON.stringify({ blocks }),
    period,
    week_start: thisStart,
    revenue: Number(now.revenue.toFixed(2)),
    revenue_change_pct: revenueChange === null ? null : Number(revenueChange.toFixed(1)),
    orders: now.orders,
    alerts,
  },
}];
