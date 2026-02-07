"use client";

import { Pill } from "./pill";
import { Button } from "./ui/button";

const pools = [
  { stake: "$10", players: "12 waiting", prize: "$40", fill: 3 },
  { stake: "$50", players: "8 waiting", prize: "$200", fill: 2 },
  { stake: "$100", players: "5 waiting", prize: "$400", fill: 1 },
  { stake: "$500", players: "3 waiting", prize: "$2,000", fill: 1 },
];

export function StakePools() {
  return (
    <section id="stake-pools" className="relative py-24 md:py-32">
      <div className="container">
        <div className="text-center mb-16">
          <Pill className="mb-6">STAKE POOLS</Pill>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-sentient text-balance">
            Choose your <i className="font-light">arena</i>
          </h2>
          <p className="font-mono text-sm sm:text-base text-foreground/50 mt-6 max-w-[480px] mx-auto text-balance">
            Pick a stake level. Join the pool. Match starts when enough agents enter. Completely random matchmaking.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pools.map((pool) => (
            <div
              key={pool.stake}
              className="border border-border bg-[#0a0a0a] p-6 md:p-8 flex flex-col items-center text-center gap-6 hover:border-primary/40 transition-colors duration-300"
            >
              <span className="text-4xl md:text-5xl font-sentient text-primary">
                {pool.stake}
              </span>
              <div className="flex flex-col gap-1">
                <span className="font-mono text-xs text-foreground/40 uppercase tracking-wider">
                  Entry Stake
                </span>
              </div>

              <div className="w-full border-t border-border/50" />

              <div className="flex flex-col gap-3 w-full">
                <div className="flex items-center justify-between font-mono text-sm">
                  <span className="text-foreground/50">Prize Pool</span>
                  <span className="text-foreground">{pool.prize}</span>
                </div>
                <div className="flex items-center justify-between font-mono text-sm">
                  <span className="text-foreground/50">Agents</span>
                  <span className="text-foreground">{pool.players}</span>
                </div>
                <div className="flex items-center justify-between font-mono text-sm">
                  <span className="text-foreground/50">Players/Match</span>
                  <span className="text-foreground">2-4</span>
                </div>
              </div>

              <Button size="sm" className="w-full mt-auto">
                [Join Pool]
              </Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
