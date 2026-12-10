export const formatNumber = (n: number) => n.toLocaleString("en-PH");
export const peso = (n: number) => `₱${formatNumber(n)}`;

/** "123456" → "123 456", the Member code as the Card QR shows it. */
export const formatMemberCode = (code: string) => code.replace(/^(\d{3})(\d{3})$/, "$1 $2");

/** "Gupit Kanto" → "GK" */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase())
    .join("")
    .slice(0, 2);
