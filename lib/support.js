// Payments are intentionally off until the project owner approves a provider.
// A future provider must supply HTTPS hosted payment links, not API secrets.
const checkout = null;
// Example shape: { origin: 'https://verified-provider.example', links: {
//   1: '<approved exact hosted URL>', 5: ..., 10: ..., custom: ... } }
// Custom checkout must allow the supporter to choose their amount on that page.

export function amountInCents(value) {
  if (typeof value !== 'string') return null;
  value = value.trim().replace(',', '.');
  if (!/^\d{1,5}(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return cents >= 100 && cents <= 1000000 ? cents : null;
}

export function checkoutLink(choice) {
  if (!checkout || !['1', '5', '10', 'custom'].includes(choice)) return null;
  try {
    const link = new URL(checkout.links[choice]);
    if (link.protocol !== 'https:' || link.origin !== checkout.origin || link.username || link.password) return null;
    return link.href;
  } catch { return null; }
}
