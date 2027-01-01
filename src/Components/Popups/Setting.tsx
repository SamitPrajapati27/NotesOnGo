import { Action, Dropdown, Icon, Toggle, options, accents } from "@anish-thapa4/forma";
import type { SettingState } from "@/src/types/BasicTypes";

const fields = {
  mode: "Mode",
  design: "Design",
  headingFont: "Headings",
  bodyFont: "Body font",
} as const;

export default function Setting({ settings, setSettings }: SettingState) {
  return (
    <div className="notes-settings grid gap-3">
      {(Object.keys(fields) as (keyof typeof fields)[]).map((key) => (
        <Dropdown
          key={key}
          label={fields[key]}
          values={options[key]}
          value={settings.appearance[key]}
          onChange={(value) =>
            setSettings((s) => ({ ...s, appearance: { ...s.appearance, [key]: value } }))
          }
        />
      ))}
      <div role="group" aria-label="Accent" className="accent-row">
        <span>Accent</span>
        <div className="flex">
          {options.accent.map((accent) => {
            const active = settings.appearance.accent === accent;
            return (
              <Action
                key={accent}
                aria-label={accent + " accent"}
                aria-pressed={active}
                onClick={() => setSettings((s) => ({ ...s, appearance: { ...s.appearance, accent } }))}
              >
                <span
                  style={{
                    background: accents[accent],
                    color: accent === "mono" ? "var(--surface)" : "#09090b",
                  }}
                >
                  {active && <Icon name="lucide:check" size={15} />}
                </span>
              </Action>
            );
          })}
        </div>
      </div>
      <div className="grid gap-1 border-t border-primary-border pt-2">
        <div className="flex items-center justify-between">
          Reduce motion
          <Toggle
            label="Reduce motion"
            value={settings.appearance.still}
            onChange={(still) => setSettings((s) => ({ ...s, appearance: { ...s.appearance, still } }))}
          />
        </div>
        <div className="flex items-center justify-between">
          Tooltips
          <Toggle
            label="Tooltips"
            value={settings.toolTip}
            onChange={(toolTip) => setSettings((s) => ({ ...s, toolTip }))}
          />
        </div>
        <div className="flex items-center justify-between">
          Markdown shortcuts
          <Toggle
            label="Markdown shortcuts"
            value={settings.markdownShortcuts}
            onChange={(markdownShortcuts) => setSettings((s) => ({ ...s, markdownShortcuts }))}
          />
        </div>
        <div className="flex items-center justify-between">
          Format Markdown on paste
          <Toggle
            label="Format Markdown on paste"
            value={settings.markdownPaste}
            onChange={(markdownPaste) => setSettings((s) => ({ ...s, markdownPaste }))}
          />
        </div>
      </div>
    </div>
  );
}
