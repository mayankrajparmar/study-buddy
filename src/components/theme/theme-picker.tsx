"use client";

import { useEffect, useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import { applyTheme, readThemePreference, type ThemePreference } from "./theme";

export function ThemePicker() {
  const [preference, setPreference] = useState<ThemePreference | null>(null);

  useEffect(() => {
    // localStorage only exists in the browser, so read it after mounting.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreference(readThemePreference());
  }, []);

  if (!preference) return <div className="h-11" />;

  return (
    <Segmented
      label="Theme"
      value={preference}
      onChange={(value) => {
        setPreference(value);
        applyTheme(value);
      }}
      options={[
        { value: "dark", label: "Dark" },
        { value: "light", label: "Light" },
        { value: "system", label: "System" },
      ]}
    />
  );
}
