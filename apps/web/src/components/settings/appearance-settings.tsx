import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

const themeOptions = [
  { value: "light", label: "Clair", icon: Sun },
  { value: "dark", label: "Sombre", icon: Moon },
  { value: "system", label: "Système", icon: Monitor },
] as const;

export function AppearanceSettings() {
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();
  useEffect(() => setMounted(true), []);

  return (
    <fieldset
      disabled={!mounted}
      className="rounded-2xl border bg-card px-4 pb-5 pt-4 sm:px-6 sm:pb-6"
    >
      <legend className="sr-only">Thème de l’interface</legend>
      <p className="mb-4 text-[0.83rem] leading-relaxed text-muted-foreground">
        Le mode Système suit le réglage de votre appareil.
      </p>
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        {themeOptions.map(({ value, label, icon: Icon }) => (
          <label key={value} className="relative min-w-0 cursor-pointer">
            <input
              type="radio"
              name="theme"
              value={value}
              checked={mounted && theme === value}
              onChange={() => setTheme(value)}
              className="peer sr-only"
            />
            <span className="flex h-full flex-col overflow-hidden rounded-lg border border-input bg-card transition-colors peer-checked:border-primary peer-checked:ring-1 peer-checked:ring-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ring hover:border-primary">
              <ThemePreview theme={value} />
              <span className="flex min-h-10 items-center gap-2 px-2.5 text-xs font-semibold sm:px-3 sm:text-sm">
                <Icon
                  aria-hidden="true"
                  className="hidden size-4 text-muted-foreground min-[420px]:inline-block"
                />
                {label}
              </span>
            </span>
            <Check
              aria-hidden="true"
              className="absolute top-2 right-2 hidden size-5 rounded-full bg-primary p-0.5 text-primary-foreground peer-checked:block"
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ThemePreview({
  theme,
}: {
  theme: (typeof themeOptions)[number]["value"];
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid min-h-16 place-content-center border-b p-2.5 sm:min-h-28 sm:p-4",
        theme === "light" && "bg-[#eee9e5]",
        theme === "dark" && "bg-[#231a33]",
        theme === "system" &&
          "bg-[linear-gradient(125deg,#eee9e5_50%,#231a33_50%)]",
      )}
    >
      <span
        className={cn(
          "block w-[clamp(2.5rem,9vw,6.25rem)] space-y-1.5 rounded-md border p-2 sm:space-y-2 sm:p-3",
          theme === "dark"
            ? "border-[#504060] bg-[#322643]"
            : "border-[#e2dce8] bg-[#fffefa]",
        )}
      >
        <span
          className={cn(
            "block h-1 w-3/4 rounded-full",
            theme === "dark" ? "bg-[#e2d7f0]" : "bg-[#66566d]",
          )}
        />
        <span
          className={cn(
            "block h-1 w-1/2 rounded-full",
            theme === "dark" ? "bg-[#c2adff]" : "bg-[#5c31d4]",
          )}
        />
      </span>
    </span>
  );
}
