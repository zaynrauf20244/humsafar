"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { useHumSafar } from "@/lib/store";

const slides = [
  {
    kicker: "Not a taxi",
    title: "Empty seats. Same road.",
    body: "Someone is already driving your way. Share the seat, split the cost, keep it verified.",
  },
  {
    kicker: "For owners",
    title: "Offer what you’d leave empty",
    body: "Post your car or bike route. Riders pay from wallet. You earn on trips you already make.",
  },
  {
    kicker: "For passengers",
    title: "Find a seat, pay in-app",
    body: "Pick car or bike, match a verified HumSafar, ride with a pickup code — no cash between you.",
  },
];

export default function IntroPage() {
  const { setIntroDone, locale, setLocale } = useHumSafar();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const slide = slides[step];

  function finish() {
    setIntroDone();
    router.replace("/login");
  }

  return (
    <main className="start-intro">
      <div className="start-intro-top">
        <div className="flex gap-1.5" aria-hidden>
          {slides.map((_, i) => (
            <span
              key={i}
              className={`start-dot ${i === step ? "on" : ""}`}
            />
          ))}
        </div>
        <button type="button" className="start-skip" onClick={finish}>
          Skip
        </button>
      </div>

      <div key={step} className="start-intro-body animate-rise">
        <p className="start-kicker">{slide.kicker}</p>
        <h1 className="start-brand start-brand-sm">HumSafar</h1>
        <h2 className="start-slide-title">{slide.title}</h2>
        <p className="start-slide-body">{slide.body}</p>
      </div>

      <div className="start-intro-actions">
        {step === 0 ? (
          <div className="flex gap-2">
            <Button
              variant={locale === "en" ? "primary" : "secondary"}
              className="flex-1"
              onClick={() => setLocale("en")}
            >
              English
            </Button>
            <Button
              variant={locale === "ur" ? "primary" : "secondary"}
              className="flex-1"
              onClick={() => setLocale("ur")}
            >
              اردو
            </Button>
          </div>
        ) : null}
        <Button
          className="w-full"
          onClick={() => {
            if (step < 2) setStep(step + 1);
            else finish();
          }}
        >
          {step < 2 ? "Next" : "Continue to HumSafar"}
        </Button>
      </div>
    </main>
  );
}
