"use client";
import { Button as FormaButton, Icon } from "@anish-thapa4/forma";
import { Icon as MaterialIcon } from "@iconify/react";
import type { ButtonObject } from "../../types/BasicTypes";
import { reportError } from "@/src/scripts/errors";

export default function Button({
  icon, text, action, tooltip, type, extra, fullWidth, pressed,
  disabled, feedback, htmlType = "button",
}: ButtonObject) {
  const dropdown = type === "dropdown" || type === "dropdown-open";
  return (
    <FormaButton
      type={htmlType}
      disabled={disabled}
      aria-label={tooltip || text}
      aria-pressed={pressed}
      aria-expanded={dropdown ? type === "dropdown-open" : undefined}
      data-feedback={feedback}
      variant={`notes-button ${icon && !dropdown ? "icon" : ""} ${fullWidth ? "w-full" : ""} ${extra || ""}`}
      onClick={() => {
        try { action?.(); } catch (error) { reportError(error); }
      }}>
      {icon ? <MaterialIcon icon={icon} width="1.15em" /> : text}
      {dropdown && <Icon name={type === "dropdown-open" ? "lucide:chevron-up" : "lucide:chevron-down"} size={14} />}
    </FormaButton>
  );
}
