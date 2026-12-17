"use client";
import { Dialog } from "@anish-thapa4/forma";
import type { PopupProps } from "@/src/types/BasicTypes";

export default function Popup({ isOpen, onClose, title, children, wide }: PopupProps) {
  if (!isOpen) return null;
  return (
    <Dialog title={title} close={onClose} variant={wide ? "notes-wide" : ""}>
      {children}
    </Dialog>
  );
}
