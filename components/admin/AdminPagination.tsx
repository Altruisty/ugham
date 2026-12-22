"use client";

interface AdminPaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  accentGrad?: string;
  accentHex?: string;
}

export default function AdminPagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  accentGrad = "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)",
  accentHex = "#7C3AED",
}: AdminPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  const pages: number[] = [];
  const maxVisible = 5;
  let from = Math.max(1, safePage - 2);
  let to = Math.min(totalPages, from + maxVisible - 1);
  if (to - from + 1 < maxVisible) {
    from = Math.max(1, to - maxVisible + 1);
  }
  for (let p = from; p <= to; p++) pages.push(p);

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "12px",
        paddingTop: "14px",
        borderTop: "1px solid #e2e8f0",
        marginTop: "10px",
      }}
    >
      <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#64748b" }}>
        Showing <strong style={{ color: "#0f172a" }}>{startIdx}–{endIdx}</strong> of{" "}
        <strong style={{ color: accentHex }}>{totalItems}</strong>
      </span>

      <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          style={{
            padding: "7px 12px",
            borderRadius: "9px",
            border: "1.5px solid #cbd5e1",
            background: safePage <= 1 ? "#f1f5f9" : "#ffffff",
            color: safePage <= 1 ? "#94a3b8" : "#334155",
            fontSize: "12.5px",
            fontWeight: 800,
            cursor: safePage <= 1 ? "not-allowed" : "pointer",
          }}
        >
          ← Prev
        </button>

        {pages.map((p) => {
          const active = p === safePage;
          return (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              style={{
                minWidth: "34px",
                height: "34px",
                padding: "0 10px",
                borderRadius: "9px",
                border: active ? "none" : "1.5px solid #cbd5e1",
                background: active ? accentGrad : "#ffffff",
                color: active ? "#ffffff" : "#334155",
                fontSize: "12.5px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              {p}
            </button>
          );
        })}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          style={{
            padding: "7px 12px",
            borderRadius: "9px",
            border: "1.5px solid #cbd5e1",
            background: safePage >= totalPages ? "#f1f5f9" : "#ffffff",
            color: safePage >= totalPages ? "#94a3b8" : "#334155",
            fontSize: "12.5px",
            fontWeight: 800,
            cursor: safePage >= totalPages ? "not-allowed" : "pointer",
          }}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
