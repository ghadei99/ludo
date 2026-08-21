"use client";

import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();
  return (
    <main className="home family-home">
      <section className="home-card">
        <div className="brand-mark" aria-hidden><span>●</span><span>●</span><span>●</span><span>●</span></div>
        <p className="kicker">One device. Everyone together.</p>
        <h1>Natural Ludo</h1>
        <p className="home-lead">A warm, tactile Indian Ludo board made for family game night.</p>
        <div className="home-features" aria-label="Game features">
          <span>2–6 players</span><span>Local play</span><span>Fair dice</span>
        </div>
        <div className="home-actions">
          <button type="button" className="primary primary-large" onClick={() => router.push("/setup")}>
            Start a new game <span aria-hidden>→</span>
          </button>
          <button type="button" className="ghost-btn" onClick={() => router.push("/lab")}>Open Scenario Lab</button>
        </div>
        <p className="home-footnote">Pass the device when the turn changes. No accounts or internet rooms needed.</p>
      </section>
    </main>
  );
}
