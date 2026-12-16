"use client";

import { useState } from "react";
import type { UserSettings } from "@/config/logic-ai";
import { LANGUAGES, LOGIC_AI } from "@/config/logic-ai";
import { Panel, Row, SaveStatus, Segmented, Toggle, buttonClass, inputClass, useSettingsSave } from "./settings-ui";
import { broadcastLogicPrefs, type ContextWindowMode } from "@/features/logic-ai/logic-theme";

type Props = { settings: UserSettings };

export function AppearanceTab({ settings, initialContextWindow = "400k" }: Props & { initialContextWindow?: ContextWindowMode }) {
  const [a, setA] = useState(settings.appearance);
  const [ctx, setCtx] = useState<ContextWindowMode>(initialContextWindow);
  const [ctxBusy, setCtxBusy] = useState(false);
  const { state, error, save } = useSettingsSave();
  const set = <K extends keyof UserSettings["appearance"]>(k: K, v: UserSettings["appearance"][K]) => {
    const next = { ...a, [k]: v };
    setA(next);
    broadcastLogicPrefs({ appearance: { [k]: v } });
    void save({ appearance: { [k]: v } });
  };
  const setContext = async (next: ContextWindowMode) => {
    setCtx(next);
    broadcastLogicPrefs({ contextWindow: next });
    setCtxBusy(true);
    try {
      await fetch("/api/logic/prefs", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contextWindow: next }) });
    } finally {
      setCtxBusy(false);
    }
  };
  return (
    <Panel title="Appearance" description="How Logic Super Intelligence looks to you. The website's own fonts and colours stay the same." footer={<SaveStatus state={ctxBusy ? "saving" : state} error={error} />}>
      <Row label="Chat text size" hint="Size of messages in Logic Super Intelligence.">
        <Segmented label="Chat text size" value={a.textSize} onChange={(v) => set("textSize", v)} options={[{ value: "sm", label: "Small" }, { value: "md", label: "Default" }, { value: "lg", label: "Large" }]} />
      </Row>
      <Row label="Message spacing" hint="Compact fits more on screen.">
        <Segmented label="Message spacing" value={a.density} onChange={(v) => set("density", v)} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />
      </Row>
      <Row label="Context window" hint="400K compacts long chats earlier for faster replies; 1M keeps more history before compacting.">
        <Segmented label="Context window" value={ctx} onChange={(v) => void setContext(v)} options={[{ value: "400k", label: "400K" }, { value: "1m", label: "1M" }]} />
      </Row>
      <Row label="Reduce motion" hint="Turns off animations in Logic Super Intelligence.">
        <Toggle label="Reduce motion" checked={a.reduceMotion} onChange={(v) => set("reduceMotion", v)} />
      </Row>
    </Panel>
  );
}

export function LogicProfileTab({ settings }: Props) {
  const [p, setP] = useState(settings.ai_profile);
  const [language, setLanguage] = useState(settings.language);
  const { state, error, save } = useSettingsSave();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save({ ai_profile: p, language });
      }}
    >
      <Panel
        title="Your Logic Super Intelligence"
        description="Tell Logic Super Intelligence about you so its answers fit. This is used only for your own chats."
        footer={
          <div className="flex flex-wrap items-center justify-end gap-3">
            <SaveStatus state={state} error={error} />
            <button type="submit" className={buttonClass} disabled={state === "saving"}>Save</button>
          </div>
        }
      >
        <div className="space-y-5 px-5 py-5 sm:px-6">
          <div>
            <label htmlFor="callMe" className="mb-1.5 block text-[14px] font-medium">What should Logic Super Intelligence call you?</label>
            <input id="callMe" maxLength={60} value={p.callMe} onChange={(e) => setP({ ...p, callMe: e.target.value })} placeholder="e.g. Vikash" className={inputClass} />
          </div>
          <div>
            <label htmlFor="role" className="mb-1.5 block text-[14px] font-medium">What do you do?</label>
            <input id="role" maxLength={300} value={p.role} onChange={(e) => setP({ ...p, role: e.target.value })} placeholder="e.g. I run a small clinic in Coimbatore" className={inputClass} />
          </div>
          <div>
            <label htmlFor="instructions" className="mb-1.5 block text-[14px] font-medium">How should Logic Super Intelligence answer?</label>
            <textarea
              id="instructions"
              rows={5}
              maxLength={LOGIC_AI.customInstructionsMax}
              value={p.instructions}
              onChange={(e) => setP({ ...p, instructions: e.target.value })}
              placeholder="e.g. Keep answers short. Use simple English. Give prices in rupees."
              className={`${inputClass} resize-y`}
            />
            <p className="mt-1 text-right text-[11.5px] text-[var(--lit-text-muted)]">{p.instructions.length} / {LOGIC_AI.customInstructionsMax}</p>
          </div>
          <div>
            <p className="mb-1.5 block text-[14px] font-medium">Reply language</p>
            <Segmented label="Reply language" value={language} onChange={setLanguage} options={LANGUAGES.map((l) => ({ value: l.id, label: l.native }))} />
          </div>
        </div>
      </Panel>
    </form>
  );
}

function ToggleGroup<K extends string>({
  title,
  description,
  field,
  initial,
  items,
}: {
  title: string;
  description: string;
  field: "capabilities" | "notifications";
  initial: Record<K, boolean>;
  items: { key: K; label: string; hint: string; locked?: boolean }[];
}) {
  const [v, setV] = useState(initial);
  const { state, error, save } = useSettingsSave();
  return (
    <Panel title={title} description={description} footer={<SaveStatus state={state} error={error} />}>
      {items.map((it) => (
        <Row key={it.key} label={it.label} hint={it.hint}>
          <Toggle
            label={it.label}
            checked={it.locked ? true : v[it.key]}
            disabled={it.locked}
            onChange={(next) => {
              setV({ ...v, [it.key]: next });
              void save({ [field]: { [it.key]: next } });
            }}
          />
        </Row>
      ))}
    </Panel>
  );
}

export function CapabilitiesTab({ settings }: Props) {
  return (
    <ToggleGroup
      title="Capabilities"
      description="Choose what Logic Super Intelligence can use when it answers you."
      field="capabilities"
      initial={settings.capabilities}
      items={[
        { key: "companyKnowledge", label: "Logic Intelligence Technologies knowledge", hint: "Answer questions about our services, prices and products from verified company information." },
        { key: "morningBrief", label: "Your brief", hint: "Show your open tickets, unpaid invoices and upcoming consultation when you start a new chat." },
        { key: "tables", label: "Tables in answers", hint: "Allow comparison tables. Turn off to get lists instead." },
        { key: "codeBlocks", label: "Code blocks", hint: "Show code in its own box with a copy button." },
      ]}
    />
  );
}

export function NotificationsTab({ settings, subscribed }: Props & { subscribed: boolean }) {
  return (
    <ToggleGroup
      title="Notifications"
      description="Emails we send you. Payment receipts and security emails are always sent."
      field="notifications"
      initial={{ ...settings.notifications, productUpdates: subscribed, receipts: true }}
      items={[
        { key: "supportUpdates", label: "Support ticket updates", hint: "Email me when a ticket I opened is answered or closed." },
        { key: "productUpdates", label: "Product news", hint: "Occasional news about Logic Intelligence Technologies services and products. This is our newsletter." },
        { key: "receipts", label: "Receipts and security", hint: "Payment receipts, sign-in alerts and account changes.", locked: true },
      ]}
    />
  );
}

export function WellbeingTab({ settings, quota }: Props & { quota: number }) {
  const [limit, setLimit] = useState<string>(settings.wellbeing.dailyLimit ? String(settings.wellbeing.dailyLimit) : "");
  const [reminder, setReminder] = useState<string>(settings.wellbeing.breakReminderMinutes ? String(settings.wellbeing.breakReminderMinutes) : "");
  const { state, error, save } = useSettingsSave();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const l = limit ? Math.max(1, Math.min(500, Number(limit))) : null;
        const r = reminder ? Number(reminder) : null;
        void save({ wellbeing: { dailyLimit: l, breakReminderMinutes: r } });
      }}
    >
      <Panel
        title="Well-being"
        description="Set your own limits. These apply even when you use your own API key."
        footer={
          <div className="flex flex-wrap items-center justify-end gap-3">
            <SaveStatus state={state} error={error} />
            <button type="submit" className={buttonClass}>Save</button>
          </div>
        }
      >
        <Row label="My daily message limit" hint="Leave empty for no personal limit. This is your own cap, on top of your plan's session and weekly limits; it resets at midnight IST." htmlFor="dailyLimit">
          <input id="dailyLimit" type="number" inputMode="numeric" min={1} max={500} value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="No limit" className={`${inputClass} w-32`} />
        </Row>
        <Row label="Remind me to take a break" hint="Shows a gentle note in Logic Super Intelligence after this long." htmlFor="reminder">
          <select id="reminder" value={reminder} onChange={(e) => setReminder(e.target.value)} className={`${inputClass} w-40`}>
            <option value="">Off</option>
            <option value="20">After 20 minutes</option>
            <option value="30">After 30 minutes</option>
            <option value="45">After 45 minutes</option>
            <option value="60">After 1 hour</option>
            <option value="90">After 90 minutes</option>
          </select>
        </Row>
      </Panel>
    </form>
  );
}

export function CodeTab({ settings }: Props) {
  const [c, setC] = useState(settings.code_prefs);
  const { state, error, save } = useSettingsSave();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save({ code_prefs: c });
      }}
    >
      <Panel
        title="Code"
        description="How Logic Super Intelligence writes and explains code for you."
        footer={
          <div className="flex flex-wrap items-center justify-end gap-3">
            <SaveStatus state={state} error={error} />
            <button type="submit" className={buttonClass}>Save</button>
          </div>
        }
      >
        <Row label="Languages you use" hint="Logic Super Intelligence will prefer these in examples." htmlFor="langs">
          <input id="langs" maxLength={120} value={c.languages} onChange={(e) => setC({ ...c, languages: e.target.value })} placeholder="e.g. TypeScript, Python" className={`${inputClass} w-full sm:w-64`} />
        </Row>
        <Row label="Explanations">
          <Segmented label="Explanations" value={c.depth} onChange={(v) => setC({ ...c, depth: v })} options={[{ value: "brief", label: "Brief" }, { value: "standard", label: "Standard" }, { value: "detailed", label: "Detailed" }]} />
        </Row>
        <Row label="Comments in code" hint="Add short comments that explain the code.">
          <Toggle label="Comments in code" checked={c.comments} onChange={(v) => setC({ ...c, comments: v })} />
        </Row>
      </Panel>
    </form>
  );
}
