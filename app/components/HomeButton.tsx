"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House } from "lucide-react";

export default function HomeButton() {
  const pathname = usePathname();
  if (pathname === "/") return null;

  return (
    <Link
      href="/"
      aria-label="Go to home page"
      style={{
        position: "fixed",
        left: 16,
        bottom: 18,
        zIndex: 1000,
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        minHeight: 46,
        padding: "0 16px",
        borderRadius: 999,
        border: "1px solid #655bd0",
        background: "#292548",
        color: "#f5f3ff",
        fontSize: 14,
        fontWeight: 700,
        textDecoration: "none",
        boxShadow: "0 8px 24px #0006",
      }}
    >
      <House size={18} /> Home
    </Link>
  );
}
