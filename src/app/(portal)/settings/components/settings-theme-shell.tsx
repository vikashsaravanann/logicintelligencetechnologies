"use client";

import { useLogicTheme, useSyncDocumentTheme, type LogicThemeMode } from "@/features/logic-ai/logic-theme";

export function SettingsThemeShell({
  initialTheme = "system",
  className = "",
  children,
}: {
  initialTheme?: LogicThemeMode;
  className?: string;
  children: React.ReactNode;
}) {
  const { resolved } = useLogicTheme(initialTheme);
  useSyncDocumentTheme(resolved);
  return (
    <div data-logic-theme={resolved} className={`${resolved === "dark" ? "dark" : ""} ${className}`}>
      {children}
    </div>
  );
}
