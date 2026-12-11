import { HomeFaq } from "./home-faq";
import { HomeHero } from "./home-hero";
import { HowItWorks } from "./how-it-works";

export function HomePage() {
  return (
    <main className="relative isolate pb-16 sm:pb-20 lg:pb-24">
      <HomeHero />
      <HowItWorks />
      <HomeFaq />
    </main>
  );
}
