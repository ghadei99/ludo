"use client";

const BURSTS = [
  { left: "6%", top: "10%", delay: "0s" },
  { left: "88%", top: "12%", delay: "0.15s" },
  { left: "12%", top: "78%", delay: "0.28s" },
  { left: "84%", top: "74%", delay: "0.4s" },
  { left: "48%", top: "6%", delay: "0.22s" },
  { left: "50%", top: "86%", delay: "0.5s" },
  { left: "3%", top: "42%", delay: "0.18s" },
  { left: "93%", top: "46%", delay: "0.35s" },
  { left: "22%", top: "18%", delay: "0.55s" },
  { left: "74%", top: "20%", delay: "0.62s" },
];

export function Fireworks({ active }: { active: boolean }) {
  if (!active) {
    return null;
  }
  return (
    <div className="fireworks" aria-hidden>
      {BURSTS.map((burst) => (
        <span
          key={`${burst.left}-${burst.top}`}
          className="firework"
          style={{ left: burst.left, top: burst.top, animationDelay: burst.delay }}
        />
      ))}
    </div>
  );
}
