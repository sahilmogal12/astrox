"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";
import { searchObservatoryCatalog } from "@/lib/astronomy/searchIndex";
import { SOLAR_SYSTEM_BODIES } from "@/lib/astronomy/solarSystemData";

export default function GlobalSearchModal({
  open,
  onClose,
  onSelectBodyOnHome,
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    if (!query.trim()) {
      return SOLAR_SYSTEM_BODIES.slice(0, 6).map((b) => ({
        type: "BODY",
        id: b.id,
        code: b.code,
        title: b.name,
        subtitle: `${b.classification} · ${b.distanceAU === 0 ? "0.00 AU" : `${b.distanceAU.toFixed(2)} AU`}`,
        href: `/?body=${b.id}`,
      }));
    }
    return searchObservatoryCatalog(query);
  }, [query]);

  if (!open) return null;

  const handleSelect = (item) => {
    if (item.type === "BODY" && onSelectBodyOnHome) {
      onSelectBodyOnHome(item.id);
      onClose();
      return;
    }
    router.push(item.href);
    onClose();
  };

  return (
    <div className="hud-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="hud-modal-window hud-brackets"
        style={{ maxWidth: "560px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="hud-bracket-inner" />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "12px 14px",
            borderBottom: "1px solid var(--border-bronze)",
          }}
        >
          <Search size={15} color="var(--color-solar)" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="SEARCH PLANETS, MISSIONS, OR OBSERVATORY SECTORS..."
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              fontSize: "13px",
              color: "var(--text-primary)",
              letterSpacing: "0.06em",
            }}
          />
          <button
            type="button"
            className="hud-collapse-btn"
            onClick={onClose}
            aria-label="Close search"
          >
            <X size={14} />
          </button>
        </div>

        <div style={{ padding: "10px", display: "flex", flexDirection: "column", gap: "6px" }}>
          <div className="hud-label" style={{ padding: "0 4px" }}>
            {query.trim() ? `CATALOG MATCHES (${results.length})` : "QUICK TARGETS"}
          </div>

          {results.length === 0 ? (
            <div style={{ padding: "16px", color: "var(--text-muted)", fontSize: "12px" }}>
              NO ASTRONOMICAL OBJECT OR SECTOR MATCHED &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((item) => (
              <button
                key={`${item.type}-${item.id}`}
                type="button"
                className="hud-btn"
                onClick={() => handleSelect(item)}
                style={{
                  width: "100%",
                  justifyContent: "space-between",
                  padding: "9px 10px",
                  textAlign: "left",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "9px", minWidth: 0 }}>
                  <span className="hud-badge hud-badge--solar">{item.code}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ color: "var(--text-primary)", fontSize: "12px" }}>
                      {item.title}
                    </div>
                    <div
                      style={{
                        color: "var(--text-muted)",
                        fontSize: "10px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <ArrowRight size={13} color="var(--color-cyan)" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
