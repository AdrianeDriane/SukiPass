"use client";

import type { IDetectedBarcode, IScannerError } from "@yudiel/react-qr-scanner";
import dynamic from "next/dynamic";
import { useState } from "react";

// The scanner reaches for the camera as it loads, so it only ever loads in the browser. Counter mode
// runs on the laptop at localhost, which the browser treats as secure enough for the webcam.
const Scanner = dynamic(() => import("@yudiel/react-qr-scanner").then((m) => m.Scanner), {
  ssr: false,
  loading: () => <Placeholder>Starting the camera…</Placeholder>,
});

const CAMERA_PROBLEM: Partial<Record<IScannerError["kind"], string>> = {
  "permission-denied": "The camera is blocked. Allow it in the address bar, or type the code.",
  "no-camera": "No camera found. Type the code instead.",
  "in-use": "Another app is using the camera. Type the code instead.",
  "insecure-context": "The camera only works at localhost. Type the code instead.",
};

/**
 * The laptop webcam, reading Card QRs. A Card QR holds only the Member's 6 digits, so anything else
 * is turned away here. The same QR held in view only scans once: the scanner never pauses, because a
 * restart would forget it and look the QR up again and again.
 */
export function CardQrScanner({ onCode }: { onCode: (code: string) => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  const [notACardQr, setNotACardQr] = useState(false);

  if (problem) return <Placeholder>{problem}</Placeholder>;

  const onScan = (codes: IDetectedBarcode[]) => {
    const value = codes[0]?.rawValue.trim() ?? "";
    const isCardQr = /^\d{6}$/.test(value);
    setNotACardQr(!isCardQr);
    if (isCardQr) onCode(value);
  };

  return (
    <div className="relative">
      <Scanner
        onScan={onScan}
        onError={(err) => setProblem(CAMERA_PROBLEM[err.kind] ?? "The camera won't start. Type the code instead.")}
        formats={["qr_code"]}
        components={{ finder: true, torch: false, zoom: false, onOff: false }}
        styles={{ container: { aspectRatio: "1", width: "100%" }, video: { objectFit: "cover" } }}
      />
      {notACardQr && (
        <p className="absolute inset-x-3 bottom-3 rounded-xl bg-ink px-3 py-2 text-center text-sm font-bold text-white">
          That isn&apos;t a SukiPass Card QR
        </p>
      )}
    </div>
  );
}

function Placeholder({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid aspect-square w-full place-items-center bg-ink p-8 text-center font-display text-xl font-semibold text-white">
      {children}
    </div>
  );
}
