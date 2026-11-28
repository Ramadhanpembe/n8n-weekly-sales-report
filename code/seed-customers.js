// Demo customers: a mix of wholesale cafes and retail buyers across four regions.
const customers = [
  ['C101', 'Moshi Brew Cafe', 'Tanzania', 'wholesale'],
  ['C102', 'Amina Hassan', 'Tanzania', 'retail'],
  ['C103', 'Fatma Said', 'Tanzania', 'retail'],
  ['C104', 'Zanzibar Sunrise Hotel', 'Tanzania', 'wholesale'],
  ['C105', 'Nairobi Roast House', 'Kenya', 'wholesale'],
  ['C106', 'James Okoro', 'Kenya', 'retail'],
  ['C107', 'Grace Wanjiru', 'Kenya', 'retail'],
  ['C108', 'Lisbon Corner Cafe', 'Europe', 'wholesale'],
  ['C109', 'Laura Mendes', 'Europe', 'retail'],
  ['C110', 'Tom Becker', 'Europe', 'retail'],
  ['C111', 'David Kim', 'North America', 'retail'],
  ['C112', 'Portland Bean Co-op', 'North America', 'wholesale'],
];
return customers.map(([customer_id, name, region, segment]) => ({ json: { customer_id, name, region, segment } }));
