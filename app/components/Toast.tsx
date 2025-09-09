// components/Toast.tsx
"use client";

import {  useEffect } from "react";

export type ToastType = "success" | "error" | "info";

export default function Toast({
  message,
  type = "info",
  show,
  onClose,
}: {
  message: string;
  type?: ToastType;
  show: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => onClose(), 3000);
      return () => clearTimeout(timer);
    }
  }, [show, onClose]);

  if (!show) return null;

  const colors: Record<ToastType, string> = {
    success: "bg-green-600",
    error: "bg-red-600",
    info: "bg-blue-600",
  };

  return (
    <div className="fixed top-5 right-5 z-50">
      <div
        className={`px-4 py-2 rounded-lg shadow-lg text-white ${colors[type]} transition-all duration-300`}
      >
        {message}
      </div>
    </div>
  );
}
