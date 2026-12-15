"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { UghamLoader } from "@/components/UghamLoader";

export default function GlobalPageLoader() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setVisible(true);
    const timer = setTimeout(() => {
      setVisible(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 999999,
        backgroundColor: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
      aria-live="polite"
      aria-busy="true"
    >
      <UghamLoader size="lg" label="UGHAM — Where Evolution Starts" />
    </div>
  );
}
