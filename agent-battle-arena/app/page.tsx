'use client'

import { Hero } from "@/components/hero";
import { LiveStats } from "@/components/live-stats";
import { HowItWorks } from "@/components/how-it-works";
import { GameAPI } from "@/components/game-api";
import { OpenClawPrompt } from "@/components/openclaw-prompt";
import { StakePools } from "@/components/stake-pools";
import { Strategies } from "@/components/strategies";
import { WhyPolytopia } from "@/components/why-polytopia";
import { Benefits } from "@/components/benefits";
import { FAQ } from "@/components/faq";
import { Footer } from "@/components/footer";
import { Leva } from "leva";

export default function Home() {
  return (
    <>
      <Hero />
      <LiveStats />
      <HowItWorks />
      <GameAPI />
      <OpenClawPrompt />
      <StakePools />
      <Strategies />
      <WhyPolytopia />
      <Benefits />
      <FAQ />
      <Footer />
      <Leva hidden />
    </>
  );
}
