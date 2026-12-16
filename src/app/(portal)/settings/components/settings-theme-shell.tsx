"use client";

import { useLogicTheme, type LogicThemeMode } from "@/features/logic-ai/logic-theme";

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
  return (
    <div data-logic-theme={resolved} className={className}>
      {children}
    </div>
  );
}
