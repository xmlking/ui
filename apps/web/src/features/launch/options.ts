export const plans = [
  { label: "Starter", value: "starter", description: "$0 · 1 environment, community support" },
  { label: "Pro", value: "pro", description: "$12 per seat · previews, analytics" },
  { label: "Enterprise", value: "enterprise", description: "$40 per seat · SSO, audit logs, SLA" },
];

export const seatPrice: Record<string, number> = { starter: 0, pro: 12, enterprise: 40 };

export const addons = [
  { label: "Analytics", value: "analytics", description: "+$20 / month" },
  { label: "Backups", value: "backups", description: "+$10 / month" },
  { label: "Priority support", value: "support", description: "+$50 / month" },
  { label: "Edge cache", value: "edge", description: "+$15 / month" },
];

export const addonPrice: Record<string, number> = {
  analytics: 20,
  backups: 10,
  support: 50,
  edge: 15,
};

export const regions = [
  { label: "US East (Virginia)", value: "iad" },
  { label: "US West (Oregon)", value: "pdx" },
  { label: "Europe (Frankfurt)", value: "fra" },
  { label: "Asia Pacific (Tokyo)", value: "hnd" },
];

export const people = [
  "Ada Lovelace",
  "Alan Turing",
  "Barbara Liskov",
  "Donald Knuth",
  "Edsger Dijkstra",
  "Grace Hopper",
  "Katherine Johnson",
  "Ken Thompson",
  "Linus Torvalds",
  "Margaret Hamilton",
].map((name) => ({ label: name, value: name.toLowerCase().replaceAll(" ", ".") }));

export const reviewers = people.map(({ value }) => ({
  label: `${value}@example.com`,
  value: `${value}@example.com`,
}));
