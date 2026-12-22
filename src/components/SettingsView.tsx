import React, { useState } from "react";
import { Shield, Cpu, CheckCircle2, RotateCcw, Save } from "lucide-react";

const STORAGE_KEY = "testpilot_ai_settings_v1";

interface EngineSettings {
  defaultModel: string;
  defaultMode: string;
  ssrfBlocking: boolean;
  sandboxIsolation: boolean;
  rateLimiting: boolean;
  autoIncludeNegativeTests: boolean;
}

const DEFAULT_SETTINGS: EngineSettings = {
  defaultModel: "gemini-helium",
  defaultMode: "Complete Website Testing",
  ssrfBlocking: true,
  sandboxIsolation: true,
  rateLimiting: true,
  autoIncludeNegativeTests: true,
};

function loadInitialSettings(): EngineSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const SettingsView: React.FC = () => {
  const [settings, setSettings] = useState<EngineSettings>(loadInitialSettings);
  const [savedMessage, setSavedMessage] = useState("");

  const handleSave = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setSavedMessage("Settings saved successfully.");
      setTimeout(() => setSavedMessage(""), 2500);
    } catch {
      setSavedMessage("Unable to save settings in this browser.");
    }
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
    } catch {
      // ignore storage errors
    }
    setSavedMessage("Settings reset to defaults.");
    setTimeout(() => setSavedMessage(""), 2500);
  };

  const toggleField = (key: keyof Pick<EngineSettings, "ssrfBlocking" | "sandboxIsolation" | "rateLimiting" | "autoIncludeNegativeTests">) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="p-6 sm:p-8 max-w-4xl mx-auto space-y-6">
      <div className="border-b border-line pb-5">
        <h2 className="text-2xl font-bold text-ink tracking-tight">Platform Settings</h2>
        <p className="text-sm text-ink-muted mt-1">
          Configure default testing behavior, model selection, and browser safety guardrails.
        </p>
      </div>

      {savedMessage && (
        <div className="px-4 py-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedMessage}</span>
        </div>
      )}

      <div className="bg-surface border border-line p-6 sm:p-8 rounded-xl space-y-8">
        {/* Engine Defaults */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
            <Cpu className="w-4 h-4 text-accent-ink" />
            <span>AI & Testing Defaults</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="default-model" className="block text-xs font-medium text-ink-muted">
                Preferred Assistant Model
              </label>
              <select
                id="default-model"
                value={settings.defaultModel}
                onChange={(e) => setSettings((prev) => ({ ...prev, defaultModel: e.target.value }))}
                className="w-full h-10 px-3 bg-canvas border border-line rounded-lg text-xs text-ink-secondary font-mono focus:border-accent focus:outline-none cursor-pointer"
              >
                <option value="gemini-helium">gemini-helium (General QA)</option>
                <option value="gemini-4-carbon">gemini-4-carbon (Deep Reasoning)</option>
                <option value="gemini-4-neon">gemini-4-neon (Complex Interactive)</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Fast Triage)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="default-mode" className="block text-xs font-medium text-ink-muted">
                Default Testing Scope
              </label>
              <select
                id="default-mode"
                value={settings.defaultMode}
                onChange={(e) => setSettings((prev) => ({ ...prev, defaultMode: e.target.value }))}
                className="w-full h-10 px-3 bg-canvas border border-line rounded-lg text-xs text-ink-secondary focus:border-accent focus:outline-none cursor-pointer"
              >
                <option value="Complete Website Testing">Complete Website Testing</option>
                <option value="Assigned Modules Only">Assigned Modules Only</option>
                <option value="Smoke & Critical Path">Smoke & Critical Path</option>
                <option value="Security & Accessibility Audit">Security & Accessibility Audit</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer text-sm text-ink-secondary pt-1">
            <input
              type="checkbox"
              checked={settings.autoIncludeNegativeTests}
              onChange={() => toggleField("autoIncludeNegativeTests")}
              className="w-4 h-4 rounded bg-canvas border-line-strong accent-teal-700"
            />
            <span>Include negative & boundary test cases automatically</span>
          </label>
        </div>

        {/* Safety Guardrails */}
        <div className="space-y-4 pt-6 border-t border-line">
          <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
            <Shield className="w-4 h-4 text-accent-ink" />
            <span>Security & Isolation Guardrails</span>
          </h3>

          <div className="space-y-3 text-sm text-ink-secondary">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.ssrfBlocking}
                onChange={() => toggleField("ssrfBlocking")}
                className="w-4 h-4 rounded bg-canvas border-line-strong accent-teal-700"
              />
              <span>Strict SSRF & Private Network Destination Blocking</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.sandboxIsolation}
                onChange={() => toggleField("sandboxIsolation")}
                className="w-4 h-4 rounded bg-canvas border-line-strong accent-teal-700"
              />
              <span>Isolated Browser Worker Sandboxing</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.rateLimiting}
                onChange={() => toggleField("rateLimiting")}
                className="w-4 h-4 rounded bg-canvas border-line-strong accent-teal-700"
              />
              <span>Automatic Request Rate Limiting & Timeout Protections</span>
            </label>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-6 border-t border-line flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="h-9 px-4 bg-canvas hover:bg-surface-subtle border border-line text-ink-secondary text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-9 px-4 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
};
