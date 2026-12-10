import { useRef } from "react";

import { HomeHero } from "./home-hero";
import { HowItWorks } from "./how-it-works";
import { StoryRibbon } from "./ribbon/story-ribbon";
import { TransferCallout } from "./transfer-callout";

export function HomePage() {
  const storyRef = useRef<HTMLElement>(null);

  return (
    <main ref={storyRef} className="relative isolate pb-16 sm:pb-20 lg:pb-24">
      <StoryRibbon storyRef={storyRef} />

      <HomeHero />
      <HowItWorks />
      <div className="site-container mt-24 sm:mt-28 lg:mt-36">
        <TransferCallout />
      </div>
    </main>
  );
}
