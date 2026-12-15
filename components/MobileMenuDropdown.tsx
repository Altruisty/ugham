"use client";

import CustomSelect from "@/components/CustomSelect";

export interface MenuTabOption {
  id: string;
  label: string;
  badge?: string | number;
}

interface MobileMenuDropdownProps {
  options: MenuTabOption[];
  value: string;
  onChange: (id: string) => void;
  label?: string;
}

export default function MobileMenuDropdown({
  options,
  value,
  onChange,
  label = "Select Section",
}: MobileMenuDropdownProps) {
  return (
    <div className="ugham-mobile-menu-dropdown" style={{ width: "100%", marginBottom: "14px" }}>
      <label
        style={{
          fontSize: "10.5px",
          fontWeight: 800,
          color: "#64748b",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          display: "block",
          marginBottom: "6px",
        }}
      >
        {label}
      </label>
      <CustomSelect
        compact
        options={options.map((o) => ({
          value: o.id,
          label: o.badge !== undefined ? `${o.label} (${o.badge})` : o.label,
        }))}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}
