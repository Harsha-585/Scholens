import React, { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { BookOpen, Clock, Info, FileText, Menu, X } from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Review", icon: FileText, exact: true },
  { to: "/history", label: "History", icon: Clock },
  { to: "/about", label: "About", icon: Info },
];

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      {/* Header */}
      <header style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "rgba(250,250,248,0.92)",
        backdropFilter: "blur(12px)",
        borderBottom: "0.5px solid var(--border)",
        padding: "0 1.5rem",
        height: 60,
        display: "flex", alignItems: "center", gap: "1rem",
      }}>
        <NavLink to="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
          <div style={{
            width: 34, height: 34, borderRadius: 8,
            background: "var(--accent)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <BookOpen size={18} color="white" strokeWidth={2} />
          </div>
          <div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, fontWeight: 600, color: "var(--text-primary)", lineHeight: 1.2 }}>
              Scholens
            </div>
            <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 300, letterSpacing: "0.03em" }}>
              Paper Review System
            </div>
          </div>
        </NavLink>

        {/* Desktop nav */}
        <nav style={{ display: "flex", gap: 4, marginLeft: "auto", alignItems: "center" }}>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              style={({ isActive }) => ({
                display: "flex", alignItems: "center", gap: 6,
                padding: "6px 14px", borderRadius: "var(--radius-md)",
                fontSize: 13, fontWeight: isActive ? 500 : 400,
                color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
                background: isActive ? "var(--bg-surface)" : "transparent",
                border: isActive ? "0.5px solid var(--border)" : "0.5px solid transparent",
                textDecoration: "none", transition: "all 0.15s",
              })}
            >
              <Icon size={14} />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      {/* Main content */}
      <main style={{ flex: 1 }}>
        {children}
      </main>

      {/* Footer */}
      <footer style={{
        borderTop: "0.5px solid var(--border)",
        padding: "1rem 1.5rem",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        fontSize: 12, color: "var(--text-muted)",
      }}>
        <span>Scholens — Intelligent Pre-Submission Paper Review</span>
        <span>Powered by Claude + RAG</span>
      </footer>
    </div>
  );
}
