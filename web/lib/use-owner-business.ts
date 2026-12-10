"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, api } from "./api";
import { ownerSession } from "./owner-session";
import type { OwnerBusiness } from "./types";

/**
 * The signed-in owner's Business for this tab, or null while it loads. Sends the tab to sign-in if
 * it has no owner token, and keeps owners on the side of onboarding their Program says they're on.
 */
export function useOwnerBusiness(stage: "onboarding" | "onboarded") {
  const router = useRouter();
  const [business, setBusiness] = useState<OwnerBusiness | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = ownerSession.get();
    if (!token) {
      router.replace("/signin");
      return;
    }
    api<OwnerBusiness>("/business", { token })
      .then((b) => {
        if (stage === "onboarded" && !b.onboarded) router.replace("/onboarding");
        else if (stage === "onboarding" && b.onboarded) router.replace("/counter");
        else setBusiness(b);
      })
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          ownerSession.clear();
          router.replace("/signin");
        } else {
          setError(err instanceof Error ? err.message : "Something went wrong");
        }
      });
  }, [stage, router]);

  return { business, error };
}
