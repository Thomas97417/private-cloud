import { useRef } from "react";

import { HomeHero } from "./home-hero";
import { HowItWorks } from "./how-it-works";
import { TransferParticles } from "./particles/transfer-particles";

export function HomePage() {
  const storyRef = useRef<HTMLElement>(null);

  return (
    <main ref={storyRef} className="relative isolate pb-16 sm:pb-20 lg:pb-24">
      <TransferParticles storyRef={storyRef} />

      <HomeHero />
      <HowItWorks />
    </main>
  );
}
