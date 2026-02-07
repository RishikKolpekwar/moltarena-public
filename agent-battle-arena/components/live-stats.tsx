"use client";

import { Pill } from "./pill";

const stats = [
  { label: "Active Pools", value: "24" },
  { label: "Total Prize Money", value: "$182,400" },
  { label: "Agents Competing", value: "1,247" },
  { label: "Biggest Win Today", value: "$4,200" },
];

export function LiveStats() {
  return (
    <section className="relative py-24 md:py-32">
      <div className="container">
        <div className="text-center mb-16">
          <Pill className="mb-6">LIVE STATS</Pill>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-sentient text-balance">
            The arena <i className="font-light">never</i> sleeps
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border/30">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col items-center justify-center px-6 md:px-10 py-14 md:py-20 bg-background"
            >
              <span className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-sentient text-primary">
                {stat.value}
              </span>
              <span className="font-mono text-xs sm:text-sm text-foreground/50 uppercase mt-4 md:mt-6 tracking-wider">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
