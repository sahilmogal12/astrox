"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, FlaskConical } from "lucide-react";
import TopBar from "@/components/navigation/TopBar";
import GlobalSearchModal from "@/components/hud/GlobalSearchModal";

export default function ObservatorySectionLayout({
  code,
  title,
  subtitle,
  dataNote,
  knowledgeMode,
  onChangeKnowledgeMode,
  children,
}) {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <div className="section-shell hud-grid-bg">
      <TopBar onOpenSearch={() => setSearchOpen(true)} />

      <main className="section-container">
        <div
          style={{
            marginBottom: "14px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <Link href="/" className="hud-btn">
              <ArrowLeft size={13} />
              <span>3D SOLAR SYSTEM</span>
            </Link>
            <span className="hud-badge hud-badge--cyan">{`SECTOR ${code} // ACTIVE MODULE`}</span>
          </div>

          {onChangeKnowledgeMode && (
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span className="hud-label">BRIEFING DEPTH:</span>
              <button
                type="button"
                className={`hud-btn ${knowledgeMode === "beginner" ? "hud-btn--active" : ""}`}
                onClick={() => onChangeKnowledgeMode("beginner")}
                style={{ padding: "4px 9px", fontSize: "10px" }}
              >
                <BookOpen size={11} />
                <span>BEGINNER</span>
              </button>
              <button
                type="button"
                className={`hud-btn ${knowledgeMode === "scientific" ? "hud-btn--active" : ""}`}
                onClick={() => onChangeKnowledgeMode("scientific")}
                style={{ padding: "4px 9px", fontSize: "10px" }}
              >
                <FlaskConical size={11} />
                <span>SCIENTIFIC</span>
              </button>
            </div>
          )}
        </div>

        <header
          className="hud-panel hud-brackets"
          style={{ padding: "18px 20px", marginBottom: "16px" }}
        >
          <div className="hud-bracket-inner" />
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <div className="hud-label" style={{ color: "var(--color-solar)" }}>
                {`ASTROX OBSERVATORY // SECTOR ${code}`}
              </div>
              <h1
                className="hud-title"
                style={{
                  fontSize: "24px",
                  marginTop: "4px",
                  color: "var(--text-primary)",
                }}
              >
                {`${code} — ${title}`}
              </h1>
              <p
                style={{
                  marginTop: "6px",
                  maxWidth: "820px",
                  color: "var(--text-secondary)",
                  fontSize: "12px",
                }}
              >
                {subtitle}
              </p>
            </div>

            {dataNote && (
              <div
                style={{
                  maxWidth: "320px",
                  padding: "7px 10px",
                  borderLeft: "2px solid var(--color-cyan)",
                  background: "var(--color-cyan-faint)",
                  fontSize: "10px",
                  color: "var(--text-secondary)",
                }}
              >
                <div className="hud-label" style={{ color: "var(--color-cyan)" }}>
                  TELEMETRY INTEGRITY
                </div>
                <div style={{ marginTop: "3px" }}>{dataNote}</div>
              </div>
            )}
          </div>
        </header>

        {children}
      </main>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
