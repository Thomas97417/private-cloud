import { useRef } from "react";

import { HomeFaq } from "./home-faq";
import { HomeHero } from "./home-hero";
import { HowItWorks } from "./how-it-works";
import { TransferParticles } from "./particles/transfer-particles";

export function HomePage() {
  const storyRef = useRef<HTMLDivElement>(null);

  return (
    <main className="relative isolate pb-16 sm:pb-20 lg:pb-24">
      <div ref={storyRef} className="relative">
        <TransferParticles storyRef={storyRef} />

        <HomeHero />
        <HowItWorks />
      </div>
      <HomeFaq />
    </main>
  );
}
