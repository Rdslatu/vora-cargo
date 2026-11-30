"use client";

import { useState } from "react";

export function DeleteButton({ label = "Delete request" }: { label?: string }) {
  const [arm, setArm] = useState(false);

  if (!arm) {
    return (
      <button className="a-btn danger" type="button" onClick={() => setArm(true)}>
        {label}
      </button>
    );
  }

  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <button className="a-btn danger" type="submit">
        Yes, delete permanently
      </button>
      <button className="a-btn" type="button" onClick={() => setArm(false)}>
        Cancel
      </button>
    </div>
  );
}
