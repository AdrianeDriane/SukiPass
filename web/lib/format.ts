export const formatNumber = (n: number) => n.toLocaleString("en-PH");
export const peso = (n: number) => `₱${formatNumber(n)}`;

/** "Gupit Kanto" → "GK" */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase())
    .join("")
    .slice(0, 2);
