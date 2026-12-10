const STAMP_EDGE =
  "M4 4L8.4 4A2.6 2.6 0 0 0 13.6 4L15.4 4A2.6 2.6 0 0 0 20.6 4L22.4 4A2.6 2.6 0 0 0 27.6 4L29.4 4A2.6 2.6 0 0 0 34.6 4L36.4 4A2.6 2.6 0 0 0 41.6 4L43.4 4A2.6 2.6 0 0 0 48.6 4L50.4 4A2.6 2.6 0 0 0 55.6 4L60 4L60 8.4A2.6 2.6 0 0 0 60 13.6L60 15.4A2.6 2.6 0 0 0 60 20.6L60 22.4A2.6 2.6 0 0 0 60 27.6L60 29.4A2.6 2.6 0 0 0 60 34.6L60 36.4A2.6 2.6 0 0 0 60 41.6L60 43.4A2.6 2.6 0 0 0 60 48.6L60 50.4A2.6 2.6 0 0 0 60 55.6L60 60L55.6 60A2.6 2.6 0 0 0 50.4 60L48.6 60A2.6 2.6 0 0 0 43.4 60L41.6 60A2.6 2.6 0 0 0 36.4 60L34.6 60A2.6 2.6 0 0 0 29.4 60L27.6 60A2.6 2.6 0 0 0 22.4 60L20.6 60A2.6 2.6 0 0 0 15.4 60L13.6 60A2.6 2.6 0 0 0 8.4 60L4 60L4 55.6A2.6 2.6 0 0 0 4 50.4L4 48.6A2.6 2.6 0 0 0 4 43.4L4 41.6A2.6 2.6 0 0 0 4 36.4L4 34.6A2.6 2.6 0 0 0 4 29.4L4 27.6A2.6 2.6 0 0 0 4 22.4L4 20.6A2.6 2.6 0 0 0 4 15.4L4 13.6A2.6 2.6 0 0 0 4 8.4Z";

/**
 * The SukiPass mark: a smiling postage stamp. Below 33px it switches to the favicon cut
 * (thicker strokes, no inner frame or cheeks), as brand/README.md says.
 */
export function Mark({ size = 32 }: { size?: number }) {
  const small = size < 33;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <path d={STAMP_EDGE} fill="#FFB12B" stroke="#1E2347" strokeWidth={small ? 3.2 : 2.5} strokeLinejoin="round" />
      {!small && (
        <>
          <rect x="12" y="12" width="40" height="40" rx="6" fill="none" stroke="#1E2347" strokeWidth="1.5" strokeDasharray="3 3" opacity=".5" />
          <circle cx="18.8" cy="36" r="3.2" fill="#FF7E6B" opacity=".55" />
          <circle cx="45.2" cy="36" r="3.2" fill="#FF7E6B" opacity=".55" />
        </>
      )}
      <circle cx="24.5" cy="28" r={small ? 4.4 : 3.8} fill="#1E2347" />
      <circle cx="39.5" cy="28" r={small ? 4.4 : 3.8} fill="#1E2347" />
      <path d="M22.5 36.5Q32 46.5 41.5 36.5" fill="none" stroke="#1E2347" strokeWidth={small ? 5.4 : 4.4} strokeLinecap="round" />
    </svg>
  );
}

/** The mark plus the "SukiPass" wordmark, for light backgrounds. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2" aria-label="SukiPass" role="img">
      <Mark size={size} />
      <span className="font-display font-bold tracking-tight" style={{ fontSize: size * 0.66 }}>
        SukiPass
      </span>
    </span>
  );
}
