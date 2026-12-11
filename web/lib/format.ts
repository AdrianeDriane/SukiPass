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

/** A YYYY-MM-DD date as local midnight. */
export const localDate = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};

/** "Dec 4" */
export const shortDate = (d: Date) => d.toLocaleDateString("en-PH", { month: "short", day: "numeric" });

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** When something happened, for a feed: "Just now", "5 min ago", "3 h ago", "Yesterday" or "Dec 4". */
export function timeAgo(at: string) {
  const now = new Date();
  const then = new Date(at);
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const days = Math.round((startOfDay(now).getTime() - startOfDay(then).getTime()) / 86_400_000);
  if (days === 0) return `${Math.floor(minutes / 60)} h ago`;
  if (days === 1) return "Yesterday";
  return shortDate(then);
}
