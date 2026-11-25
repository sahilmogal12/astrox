"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

const AstroxParticleLogo = dynamic(
  () => import("@/components/brand/AstroxParticleLogo"),
  {
    ssr: false,
    loading: () => <div style={{ width: "100vw", height: "100vh", background: "#000000" }} />,
  }
);

export default function IdentityPage() {
  return (
    <main
      style={{
        position: "fixed",
        inset: 0,
        background: "#000000",
        overflow: "hidden",
      }}
    >
      <AstroxParticleLogo interactive />

      <Link
        href="/"
        className="hud-btn"
        style={{
          position: "fixed",
          top: "18px",
          left: "18px",
          zIndex: 30,
          background: "rgba(5, 5, 5, 0.72)",
          borderColor: "rgba(0, 220, 203, 0.32)",
          color: "var(--text-secondary)",
          padding: "6px 10px",
          fontSize: "10px",
          letterSpacing: "0.14em",
        }}
      >
        <ArrowLeft size={13} color="var(--color-cyan)" />
        <span>OBSERVATORY</span>
      </Link>
    </main>
  );
}
