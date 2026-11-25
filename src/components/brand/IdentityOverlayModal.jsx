"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

const AstroxParticleLogo = dynamic(() => import("./AstroxParticleLogo"), {
  ssr: false,
  loading: () => <div style={{ width: "100%", height: "100%", background: "#000000" }} />,
});

export default function IdentityOverlayModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          role="dialog"
          aria-modal="true"
          aria-label="ASTROX Visual Identity"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            background: "#000000",
          }}
        >
          <AstroxParticleLogo interactive />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close ASTROX visual identity"
            className="hud-btn"
            style={{
              position: "fixed",
              top: "18px",
              right: "18px",
              zIndex: 85,
              background: "rgba(5, 5, 5, 0.72)",
              borderColor: "rgba(0, 220, 203, 0.35)",
              color: "var(--text-secondary)",
              padding: "6px 10px",
              fontSize: "10px",
              letterSpacing: "0.14em",
            }}
          >
            <X size={13} color="var(--color-cyan)" />
            <span>ESC</span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
