"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useHumSafar } from "@/lib/store";

export default function SplashPage() {
  const router = useRouter();
  const { hydrated, introDone, me } = useHumSafar();

  useEffect(() => {
    if (!hydrated) return;
    const t = window.setTimeout(() => {
      if (me?.role === "admin") router.replace("/admin");
      else if (me) router.replace("/");
      else if (!introDone) router.replace("/intro");
      else router.replace("/login");
    }, 1400);
    return () => window.clearTimeout(t);
  }, [hydrated, introDone, me, router]);

  return (
    <div className="start-splash">
      <div className="start-splash-glow" aria-hidden />
      <div className="start-splash-inner animate-rise">
        <p className="start-kicker">Pakistan carpool</p>
        <h1 className="start-brand">HumSafar</h1>
        <p className="start-tagline">
          Empty seats on a road you already take.
        </p>
      </div>
    </div>
  );
}
