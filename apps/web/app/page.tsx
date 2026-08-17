"use client";

import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();
  return (
    <main className="home family-home">
      <p className="kicker">One iPad. The whole family.</p>
      <h1>Natural Ludo</h1>
      <p>A shared Indian Ludo board. Pass the tablet when your turn is done.</p>
      <button type="button" className="primary" onClick={() => router.push("/setup")}>
        New game
      </button>
    </main>
  );
}
