import React, { useMemo, useState } from "react";
import {
  ShieldCheck,
  Lock,
  Play,
  Power,
  Loader2,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Compass,
  GitBranch,
  FileUp,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  PauseCircle,
  FileSpreadsheet,
  Search,
  ChevronDown,
  ChevronUp,
  Save,
} from "lucide-react";
import {
  ActiveTab,
  AdditionalLoginField,
  AuthSessionSnapshot,
  DiscoveredModule,
  SelectorOverrides,
  TestSession,
  UploadedRequirement,
  WorkflowStepInput,
} from "../types";
import { AUTH_APP_PROFILES } from "../data/authProfiles";

interface AuthTestingViewProps {
  onProjectSynced: (newSession: TestSession) => void;
  setActiveTab: (tab: ActiveTab) => void;
}

type SubTab = "connect" | "discovery" | "workflow" | "assignment";

export const AuthTestingView: React.FC<AuthTestingViewProps> = ({
  onProjectSynced,
  setActiveTab,
}) => {
  const [subTab, setSubTab] = useState<SubTab>("connect");
  const [selectedProfileId, setSelectedProfileId] = useState<string>("custom-universal");
  const activeProfile =
    AUTH_APP_PROFILES.find((p) => p.id === selectedProfileId) || AUTH_APP_PROFILES[0];

  // Login form state (NO hardcoded credentials ever)
  const [url, setUrl] = useState<string>(activeProfile.defaultUrl);
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [tenantCode, setTenantCode] = useState<string>(activeProfile.defaultTenantCode);
  const [viewport, setViewport] = useState<string>("1440x900");
  const [additionalFields, setAdditionalFields] = useState<AdditionalLoginField[]>([]);
  const [showOverrides, setShowOverrides] = useState<boolean>(false);
  const [selectorOverrides, setSelectorOverrides] = useState<SelectorOverrides>({});
  const [saveCredsOptIn, setSaveCredsOptIn] = useState<boolean>(false);
  const [authorizedConfirmed, setAuthorizedConfirmed] = useState<boolean>(false);

  // Live session state
  const [session, setSession] = useState<AuthSessionSnapshot | null>(null);
  const [busyAction, setBusyAction] = useState<string>("");
  const [errorBanner, setErrorBanner] = useState<string>("");
  const [infoBanner, setInfoBanner] = useState<string>("");

  // OTP verification pause state
  const [otpCode, setOtpCode] = useState<string>("");
  const [otpSelector, setOtpSelector] = useState<string>("");

  // Module discovery state
  const [moduleSearch, setModuleSearch] = useState<string>("");
  const [accessFilter, setAccessFilter] = useState<string>("all");
  const [editableModules, setEditableModules] = useState<DiscoveredModule[]>([]);
  const [newModName, setNewModName] = useState<string>("");
  const [newModPath, setNewModPath] = useState<string>("");
  const [newModAccess, setNewModAccess] = useState<DiscoveredModule["access"]>("accessible");

  // Workflow builder & runner state
  const [wfName, setWfName] = useState<string>(activeProfile.workflows[0].name);
  const [wfModule, setWfModule] = useState<string>(activeProfile.workflows[0].module);
  const [wfPreconditions, setWfPreconditions] = useState<string>(
    activeProfile.workflows[0].preconditions
  );
  const [wfTestData, setWfTestData] = useState<string>(
    activeProfile.workflows[0].testDataSummary
  );
  const [wfSteps, setWfSteps] = useState<WorkflowStepInput[]>(activeProfile.workflows[0].steps);
  const [approvalSelectorOverride, setApprovalSelectorOverride] = useState<string>("");

  // Assignment & requirements state
  const [projectName, setProjectName] = useState<string>("");
  const [testerName, setTesterName] = useState<string>("QA Engineer");
  const [testingCycle, setTestingCycle] = useState<string>("Cycle 1");
  const [assignedModules, setAssignedModules] = useState<string[]>(activeProfile.modules);
  const [customAssignedModule, setCustomAssignedModule] = useState<string>("");
  const [assignedTasks, setAssignedTasks] = useState<string>("");
  const [requirements, setRequirements] = useState<UploadedRequirement[]>([]);
  const [uploadNotice, setUploadNotice] = useState<string>("");

  const handleSelectProfile = (profileId: string) => {
    setSelectedProfileId(profileId);
    const profile = AUTH_APP_PROFILES.find((p) => p.id === profileId);
    if (!profile) return;
    setUrl(profile.defaultUrl);
    setTenantCode(profile.defaultTenantCode);
    setUsername("");
    setPassword("");
    setProjectName(profile.id === "custom-universal" ? "" : profile.label.replace(" (Optional Template)", ""));
    setAssignedModules(profile.modules);
    if (profile.workflows[0]) {
      setWfName(profile.workflows[0].name);
      setWfModule(profile.workflows[0].module);
      setWfPreconditions(profile.workflows[0].preconditions);
      setWfTestData(profile.workflows[0].testDataSummary);
      setWfSteps(profile.workflows[0].steps.map((s) => ({ ...s })));
    }
    setErrorBanner("");
    setInfoBanner(`Loaded "${profile.label}" template. No credentials are pre-filled.`);
  };

  const handleLoadWorkflowTemplate = (wfId: string) => {
    const found = activeProfile.workflows.find((w) => w.id === wfId);
    if (!found) return;
    setWfName(found.name);
    setWfModule(found.module);
    setWfPreconditions(found.preconditions);
    setWfTestData(found.testDataSummary);
    setWfSteps(found.steps.map((s) => ({ ...s })));
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner("");
    setInfoBanner("");
    if (!authorizedConfirmed) {
      setErrorBanner("Please confirm authorization to test this application and account.");
      return;
    }
    setBusyAction("connect");
    try {
      const res = await fetch("/api/auth-sessions/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          username,
          password,
          tenantCode: tenantCode || undefined,
          additionalFields,
          selectorOverrides,
          viewport,
          saveCredentialsOptIn: saveCredsOptIn,
          authorizedConfirmed,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Unable to connect to target application.");
      }
      setSession(data.session);
      setEditableModules(data.session.discoveredModules || []);
      // Wipe password input immediately unless user opted into encrypted session retention
      if (!saveCredsOptIn) {
        setPassword("");
      }
      if (data.session.status === "authenticated") {
        setInfoBanner("Authenticated browser session verified. Proceed to Module Discovery or Workflow Runner.");
      } else if (data.session.status === "awaiting_verification") {
        setInfoBanner(data.session.verificationReason || "Verification required to continue.");
      } else {
        setErrorBanner(data.session.statusMessage || "Authentication could not be verified.");
      }
    } catch (err: any) {
      setErrorBanner(err?.message || "Failed to launch isolated browser session.");
    } finally {
      setBusyAction("");
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setBusyAction("otp");
    setErrorBanner("");
    try {
      const res = await fetch(`/api/auth-sessions/${session.id}/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: otpCode, otpSelector: otpSelector || undefined }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Verification failed.");
      setSession(data.session);
      setOtpCode("");
      if (data.session.status === "authenticated") {
        setInfoBanner("Verification succeeded. Session is authenticated.");
      } else {
        setErrorBanner(data.session.statusMessage);
      }
    } catch (err: any) {
      setErrorBanner(err?.message || "OTP verification failed.");
    } finally {
      setBusyAction("");
    }
  };

  const handleDisconnect = async () => {
    if (!session) return;
    setBusyAction("disconnect");
    setErrorBanner("");
    try {
      await fetch(`/api/auth-sessions/${session.id}/disconnect`, { method: "POST" });
      setSession(null);
      setEditableModules([]);
      setPassword("");
      setOtpCode("");
      setInfoBanner("Browser session closed and all in-memory session data cleared.");
    } catch (err: any) {
      setErrorBanner(err?.message || "Failed to disconnect session.");
    } finally {
      setBusyAction("");
    }
  };

  const handleDiscoverModules = async () => {
    if (!session) return;
    setBusyAction("discover");
    setErrorBanner("");
    try {
      const res = await fetch(`/api/auth-sessions/${session.id}/discover`, { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Discovery failed.");
      setSession(data.session);
      setEditableModules(data.session.discoveredModules || []);
      setInfoBanner(`Discovered ${data.session.discoveredModules.length} navigation modules.`);
    } catch (err: any) {
      setErrorBanner(err?.message || "Module discovery failed.");
    } finally {
      setBusyAction("");
    }
  };

  const handleSaveModules = async () => {
    if (!session) return;
    setBusyAction("save-modules");
    setErrorBanner("");
    try {
      const res = await fetch(`/api/auth-sessions/${session.id}/modules`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modules: editableModules }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to save module edits.");
      setSession(data.session);
      setInfoBanner("Module inventory corrections saved.");
    } catch (err: any) {
      setErrorBanner(err?.message || "Unable to save module corrections.");
    } finally {
      setBusyAction("");
    }
  };

  const handleAddManualModule = () => {
    if (!newModName.trim()) return;
    setEditableModules((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}`,
        name: newModName.trim(),
        path: newModPath.trim() || "(manual entry)",
        access: newModAccess,
        forms: 0,
        buttons: 0,
        tables: 0,
        selects: 0,
        source: "manual",
      },
    ]);
    setNewModName("");
    setNewModPath("");
  };

  const handleRunWorkflow = async () => {
    if (!session) {
      setErrorBanner("Launch and authenticate a browser session first.");
      return;
    }
    setBusyAction("workflow");
    setErrorBanner("");
    setApprovalSelectorOverride("");
    try {
      const res = await fetch(`/api/auth-sessions/${session.id}/workflows/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: wfName,
          module: wfModule,
          preconditions: wfPreconditions,
          testDataSummary: wfTestData,
          steps: wfSteps,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Workflow execution failed.");
      setSession(data.session);
      setApprovalSelectorOverride(data.session.activeWorkflow?.pendingApprovalStep?.selector || "");
      if (data.session.activeWorkflow?.status === "awaiting_approval") {
        setInfoBanner("Workflow paused at manual approval checkpoint before a modifying action.");
      }
    } catch (err: any) {
      setErrorBanner(err?.message || "Failed to execute workflow.");
    } finally {
      setBusyAction("");
    }
  };

  const handleApprovalDecision = async (decision: "approve" | "skip" | "stop") => {
    if (!session) return;
    setBusyAction(`decision-${decision}`);
    setErrorBanner("");
    try {
      const res = await fetch(`/api/auth-sessions/${session.id}/workflows/decide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          updatedSelector: approvalSelectorOverride.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Decision failed.");
      setSession(data.session);
      setApprovalSelectorOverride(data.session.activeWorkflow?.pendingApprovalStep?.selector || "");
    } catch (err: any) {
      setErrorBanner(err?.message || "Failed to continue workflow.");
    } finally {
      setBusyAction("");
    }
  };

  const handleUploadDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadNotice("");
    setErrorBanner("");
    setBusyAction("upload");
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || "");
          resolve(result.includes(",") ? result.split(",")[1] : result);
        };
        reader.onerror = () => reject(new Error("Failed to read file."));
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/documents/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentBase64: base64,
          defaultModule: assignedModules[0] || "General",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Document parsing failed.");
      setRequirements((prev) => [...prev, ...(data.requirements || [])]);
      setUploadNotice(
        data.warning || `Imported ${data.requirements.length} requirement items from ${file.name}.`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || "Failed to parse assignment document.");
    } finally {
      setBusyAction("");
      e.target.value = "";
    }
  };

  const handleSyncToProject = async () => {
    if (!session) {
      setErrorBanner("Authenticate a session before syncing results.");
      return;
    }
    setBusyAction("sync");
    setErrorBanner("");
    try {
      const res = await fetch(`/api/auth-sessions/${session.id}/sync-to-project`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName:
            projectName.trim() ||
            (selectedProfileId === "custom-universal"
              ? `Authenticated QA (${session.origin})`
              : activeProfile.label.replace(" (Optional Template)", "")),
          industry: activeProfile.industry,
          applicationType: activeProfile.applicationType,
          testerName: testerName.trim() || "QA Engineer",
          testingCycle,
          assignedModules,
          assignedTasks: assignedTasks
            .split(/\r?\n|,/)
            .map((t) => t.trim())
            .filter(Boolean),
          requirements,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Sync failed.");
      onProjectSynced(data.session);
      setInfoBanner("Real session results synced into the 18-column Test Cases table and Excel export.");
      setActiveTab("test-cases");
    } catch (err: any) {
      setErrorBanner(err?.message || "Unable to sync results.");
    } finally {
      setBusyAction("");
    }
  };

  const filteredModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    return editableModules.filter((m) => {
      if (accessFilter !== "all" && m.access !== accessFilter) return false;
      if (q && !`${m.name} ${m.path} ${m.selector || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [editableModules, moduleSearch, accessFilter]);

  const gapAnalysis = useMemo(() => {
    const discoveredNames = editableModules
      .filter((m) => m.access === "accessible")
      .map((m) => m.name);
    const matched = assignedModules.filter((a) =>
      discoveredNames.some(
        (d) => d.toLowerCase().includes(a.toLowerCase()) || a.toLowerCase().includes(d.toLowerCase())
      )
    );
    const missing = assignedModules.filter((a) => !matched.includes(a));
    const unassigned = discoveredNames.filter(
      (d) =>
        !assignedModules.some(
          (a) => d.toLowerCase().includes(a.toLowerCase()) || a.toLowerCase().includes(d.toLowerCase())
        )
    );
    return { matched, missing, unassigned };
  }, [assignedModules, editableModules]);

  const statusMeta: Record<string, { label: string; color: string }> = {
    connecting: { label: "Connecting", color: "text-accent-ink" },
    awaiting_verification: { label: "Verification Needed", color: "text-amber-700 dark:text-amber-400" },
    authenticated: { label: "Authenticated", color: "text-emerald-700 dark:text-emerald-400" },
    auth_failed: { label: "Auth Failed", color: "text-rose-600 dark:text-rose-400" },
    expired: { label: "Session Expired", color: "text-amber-700 dark:text-amber-400" },
    disconnected: { label: "Disconnected", color: "text-ink-muted" },
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">
            Authenticated Enterprise Testing
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Isolated Playwright browser login, live module discovery, manual-approval workflows, and redacted 18-column Excel reporting for any authorized application.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="text-xs font-mono text-ink-muted">
            Session:{" "}
            <span className={`font-semibold ${session ? statusMeta[session.status]?.color : "text-ink-muted"}`}>
              {session ? statusMeta[session.status]?.label : "Not Connected"}
            </span>
          </div>
          {session && (
            <button
              type="button"
              onClick={handleDisconnect}
              disabled={busyAction === "disconnect"}
              className="h-9 px-3.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Power className="w-3.5 h-3.5" />
              <span>Disconnect Session</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-surface border border-line rounded-xl w-fit">
        {(
          [
            { id: "connect", label: "1. Connect & Login", icon: Lock },
            { id: "discovery", label: "2. Module Discovery", icon: Compass },
            { id: "workflow", label: "3. Workflow Runner", icon: GitBranch },
            { id: "assignment", label: "4. Assignment & Sync", icon: FileSpreadsheet },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`h-9 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                active
                  ? "bg-accent text-white"
                  : "text-ink-secondary hover:text-ink hover:bg-surface-subtle"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {errorBanner && (
        <div className="px-4 py-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}
      {infoBanner && (
        <div className="px-4 py-3 bg-accent-soft border border-accent/30 rounded-lg text-xs text-accent-ink flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{infoBanner}</span>
        </div>
      )}

      {/* TAB 1: CONNECT & LOGIN */}
      {subTab === "connect" && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <form
            onSubmit={handleConnect}
            className="lg:col-span-3 bg-surface border border-line rounded-xl p-6 space-y-5"
          >
            <div className="space-y-1.5">
              <label htmlFor="profile-select" className="block text-xs font-semibold text-ink">
                Reusable Application Profile (Optional)
              </label>
              <select
                id="profile-select"
                value={selectedProfileId}
                onChange={(e) => handleSelectProfile(e.target.value)}
                className="w-full h-10 px-3 bg-surface-raised border border-line rounded-lg text-sm text-ink cursor-pointer"
              >
                {AUTH_APP_PROFILES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-ink-muted">{activeProfile.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-ink">Application URL *</label>
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://app.example.com/login"
                  className="w-full h-10 px-3 bg-surface-raised border border-line rounded-lg text-sm font-mono text-ink"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Username or Email *</label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Authorized test username"
                  className="w-full h-10 px-3 bg-surface-raised border border-line rounded-lg text-sm text-ink"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password (redacted from logs)"
                    className="w-full h-10 pl-3 pr-10 bg-surface-raised border border-line rounded-lg text-sm text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">
                  Organization / Hospital / Tenant Code
                </label>
                <input
                  type="text"
                  value={tenantCode}
                  onChange={(e) => setTenantCode(e.target.value)}
                  placeholder="Optional (e.g. SBK)"
                  className="w-full h-10 px-3 bg-surface-raised border border-line rounded-lg text-sm font-mono text-ink"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Browser Viewport</label>
                <select
                  value={viewport}
                  onChange={(e) => setViewport(e.target.value)}
                  className="w-full h-10 px-3 bg-surface-raised border border-line rounded-lg text-sm text-ink cursor-pointer"
                >
                  <option value="1440x900">Desktop (1440 × 900)</option>
                  <option value="1280x720">Laptop (1280 × 720)</option>
                  <option value="390x844">Mobile (390 × 844)</option>
                </select>
              </div>
            </div>

            {/* Optional additional fields */}
            <div className="space-y-2 pt-2 border-t border-line">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">Optional Additional Login Fields</span>
                <button
                  type="button"
                  onClick={() =>
                    setAdditionalFields((prev) => [
                      ...prev,
                      { label: "", selector: "", value: "", secret: false },
                    ])
                  }
                  className="text-xs font-semibold text-accent-ink hover:opacity-80 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Field
                </button>
              </div>
              {additionalFields.map((field, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    placeholder="Field label"
                    value={field.label}
                    onChange={(e) =>
                      setAdditionalFields((prev) =>
                        prev.map((f, i) => (i === idx ? { ...f, label: e.target.value } : f))
                      )
                    }
                    className="sm:col-span-3 h-9 px-2.5 bg-surface-raised border border-line rounded-lg text-xs text-ink"
                  />
                  <input
                    type="text"
                    placeholder="CSS selector (optional)"
                    value={field.selector || ""}
                    onChange={(e) =>
                      setAdditionalFields((prev) =>
                        prev.map((f, i) => (i === idx ? { ...f, selector: e.target.value } : f))
                      )
                    }
                    className="sm:col-span-4 h-9 px-2.5 bg-surface-raised border border-line rounded-lg text-xs font-mono text-ink"
                  />
                  <input
                    type={field.secret ? "password" : "text"}
                    placeholder="Value"
                    value={field.value}
                    onChange={(e) =>
                      setAdditionalFields((prev) =>
                        prev.map((f, i) => (i === idx ? { ...f, value: e.target.value } : f))
                      )
                    }
                    className="sm:col-span-3 h-9 px-2.5 bg-surface-raised border border-line rounded-lg text-xs text-ink"
                  />
                  <label className="sm:col-span-1 flex items-center justify-center gap-1 text-[10px] text-ink-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(field.secret)}
                      onChange={(e) =>
                        setAdditionalFields((prev) =>
                          prev.map((f, i) => (i === idx ? { ...f, secret: e.target.checked } : f))
                        )
                      }
                      className="accent-teal-700"
                    />
                    Mask
                  </label>
                  <button
                    type="button"
                    onClick={() => setAdditionalFields((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove additional field"
                    className="sm:col-span-1 h-9 flex items-center justify-center text-ink-muted hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Optional selector overrides */}
            <div className="pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setShowOverrides((v) => !v)}
                className="text-xs font-semibold text-ink-secondary hover:text-ink flex items-center gap-1.5 cursor-pointer"
              >
                {showOverrides ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>Manual Login Selector Overrides (Optional)</span>
              </button>
              {showOverrides && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  {(["username", "password", "tenantCode", "submit", "otp"] as const).map((key) => (
                    <input
                      key={key}
                      type="text"
                      placeholder={`${key} CSS selector`}
                      value={selectorOverrides[key] || ""}
                      onChange={(e) =>
                        setSelectorOverrides((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="h-9 px-3 bg-surface-raised border border-line rounded-lg text-xs font-mono text-ink"
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Security acknowledgements */}
            <div className="space-y-2.5 pt-3 border-t border-line text-xs text-ink-secondary">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveCredsOptIn}
                  onChange={(e) => setSaveCredsOptIn(e.target.checked)}
                  className="mt-0.5 accent-teal-700"
                />
                <span>
                  Retain encrypted credentials in memory for this session only (AES-256-GCM, off by default; wiped on disconnect).
                </span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={authorizedConfirmed}
                  onChange={(e) => setAuthorizedConfirmed(e.target.checked)}
                  className="mt-0.5 accent-teal-700"
                />
                <span>
                  I confirm I am authorized to test this application with this test account. CAPTCHA and MFA challenges will never be bypassed.
                </span>
              </label>
            </div>

            <div className="flex items-center justify-between pt-2 gap-3">
              <span className="text-[11px] text-ink-muted flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-accent-ink" />
                Passwords, cookies, and tokens are never logged or exported.
              </span>
              <button
                type="submit"
                disabled={busyAction === "connect"}
                className="h-10 px-5 bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-2 shrink-0 cursor-pointer"
              >
                {busyAction === "connect" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 fill-white" />
                )}
                <span>{busyAction === "connect" ? "Launching Browser..." : "Launch Browser & Sign In"}</span>
              </button>
            </div>
          </form>

          {/* Live Session Panel (Screenshot + OTP + Redacted Logs) */}
          <div className="lg:col-span-2 space-y-5">
            {session?.status === "awaiting_verification" && (
              <form
                onSubmit={handleVerifyOtp}
                className="bg-surface border border-amber-500/40 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-sm font-semibold">
                  <PauseCircle className="w-4 h-4" />
                  <span>Verification Required</span>
                </div>
                <p className="text-xs text-ink-secondary">{session.verificationReason}</p>
                <input
                  type="password"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter OTP / verification code"
                  className="w-full h-9 px-3 bg-surface-raised border border-line rounded-lg text-sm font-mono text-ink"
                />
                <input
                  type="text"
                  value={otpSelector}
                  onChange={(e) => setOtpSelector(e.target.value)}
                  placeholder="Optional OTP input CSS selector"
                  className="w-full h-8 px-3 bg-surface-raised border border-line rounded-lg text-xs font-mono text-ink"
                />
                <button
                  type="submit"
                  disabled={busyAction === "otp"}
                  className="w-full h-9 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {busyAction === "otp" ? "Verifying..." : "Submit Verification Code"}
                </button>
              </form>
            )}

            <div className="bg-surface border border-line rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-line flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">Live Masked Browser Screenshot</span>
                {session && (
                  <span className="font-mono text-ink-muted truncate max-w-[180px]">
                    {session.currentUrl}
                  </span>
                )}
              </div>
              <div className="p-3 bg-surface-raised min-h-[200px] flex items-center justify-center">
                {session?.latestScreenshot ? (
                  <img
                    src={session.latestScreenshot}
                    alt="Masked live browser screenshot"
                    className="w-full rounded-lg border border-line object-contain max-h-72"
                  />
                ) : (
                  <div className="text-xs text-ink-muted text-center px-6 py-10">
                    Launch an isolated browser session to view real captured page screenshots here. Password inputs are automatically masked.
                  </div>
                )}
              </div>
            </div>

            <div className="bg-surface border border-line rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-line text-xs font-semibold text-ink">
                Redacted Session Logs ({session?.logs.length || 0})
              </div>
              <div className="p-3 max-h-60 overflow-y-auto font-mono text-[11px] space-y-1.5 bg-surface-raised">
                {!session || session.logs.length === 0 ? (
                  <div className="text-ink-muted font-sans text-xs py-4 text-center">
                    No logs recorded yet.
                  </div>
                ) : (
                  session.logs.map((log, i) => (
                    <div key={i} className="flex items-start gap-2 leading-relaxed">
                      <span className="text-ink-muted shrink-0 tabular-nums">{log.time}</span>
                      <span
                        className={`shrink-0 font-semibold ${
                          log.level === "SUCCESS"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : log.level === "ERROR"
                            ? "text-rose-600 dark:text-rose-400"
                            : log.level === "WARN"
                            ? "text-amber-700 dark:text-amber-400"
                            : "text-accent-ink"
                        }`}
                      >
                        {log.level}
                      </span>
                      <span className="text-ink-secondary break-words">{log.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MODULE DISCOVERY */}
      {subTab === "discovery" && (
        <div className="space-y-5">
          <div className="bg-surface border border-line rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-ink">Authenticated Navigation & Module Discovery</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Inspect accessible menus, forms, buttons, tables, and dropdowns inside the authenticated session without clicking destructive actions.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDiscoverModules}
                disabled={!session || session.status !== "authenticated" || busyAction === "discover"}
                className="h-9 px-4 bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                {busyAction === "discover" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Compass className="w-3.5 h-3.5" />
                )}
                <span>Discover Accessible Modules</span>
              </button>
              <button
                type="button"
                onClick={handleSaveModules}
                disabled={!session || busyAction === "save-modules"}
                className="h-9 px-3.5 bg-surface-subtle hover:bg-line disabled:opacity-50 text-ink text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Corrections</span>
              </button>
            </div>
          </div>

          <div className="bg-surface border border-line rounded-xl overflow-hidden">
            <div className="p-4 border-b border-line flex flex-col sm:flex-row gap-3 justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={moduleSearch}
                  onChange={(e) => setModuleSearch(e.target.value)}
                  placeholder="Search discovered modules, routes, or selectors..."
                  className="w-full h-9 pl-8 pr-3 bg-surface-raised border border-line rounded-lg text-xs text-ink"
                />
              </div>
              <select
                value={accessFilter}
                onChange={(e) => setAccessFilter(e.target.value)}
                className="h-9 px-3 bg-surface-raised border border-line rounded-lg text-xs text-ink cursor-pointer"
              >
                <option value="all">All Access Levels</option>
                <option value="accessible">Accessible</option>
                <option value="restricted">Restricted</option>
                <option value="unknown">Unknown</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-raised border-b border-line text-ink-muted font-semibold">
                  <tr>
                    <th className="px-4 py-3">Module Name</th>
                    <th className="px-4 py-3">Navigation Path</th>
                    <th className="px-4 py-3">Access</th>
                    <th className="px-4 py-3">Locator / Selector</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredModules.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-ink-muted">
                        No modules discovered yet. Authenticate a session and click Discover Accessible Modules, or add modules manually below.
                      </td>
                    </tr>
                  ) : (
                    filteredModules.map((mod) => (
                      <tr key={mod.id} className="hover:bg-surface-subtle">
                        <td className="px-4 py-2.5">
                          <input
                            type="text"
                            value={mod.name}
                            onChange={(e) =>
                              setEditableModules((prev) =>
                                prev.map((item) =>
                                  item.id === mod.id ? { ...item, name: e.target.value } : item
                                )
                              )
                            }
                            className="w-full h-8 px-2 bg-surface-raised border border-line rounded text-xs text-ink"
                          />
                        </td>
                        <td className="px-4 py-2.5 font-mono text-ink-muted">{mod.path}</td>
                        <td className="px-4 py-2.5">
                          <select
                            value={mod.access}
                            onChange={(e) =>
                              setEditableModules((prev) =>
                                prev.map((item) =>
                                  item.id === mod.id
                                    ? { ...item, access: e.target.value as DiscoveredModule["access"] }
                                    : item
                                )
                              )
                            }
                            className="h-8 px-2 bg-surface-raised border border-line rounded text-xs text-ink"
                          >
                            <option value="accessible">Accessible</option>
                            <option value="restricted">Restricted</option>
                            <option value="unknown">Unknown</option>
                          </select>
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            type="text"
                            value={mod.selector || ""}
                            onChange={(e) =>
                              setEditableModules((prev) =>
                                prev.map((item) =>
                                  item.id === mod.id ? { ...item, selector: e.target.value } : item
                                )
                              )
                            }
                            className="w-full h-8 px-2 bg-surface-raised border border-line rounded text-xs font-mono text-ink"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-ink-muted capitalize">{mod.source}</td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setEditableModules((prev) => prev.filter((item) => item.id !== mod.id))
                            }
                            aria-label={`Remove ${mod.name}`}
                            className="p-1.5 text-ink-muted hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-line bg-surface-raised flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Add module manually (e.g. Pharmacy)"
                value={newModName}
                onChange={(e) => setNewModName(e.target.value)}
                className="h-9 px-3 bg-surface border border-line rounded-lg text-xs text-ink flex-1 min-w-[180px]"
              />
              <input
                type="text"
                placeholder="Route path (e.g. /pharmacy)"
                value={newModPath}
                onChange={(e) => setNewModPath(e.target.value)}
                className="h-9 px-3 bg-surface border border-line rounded-lg text-xs font-mono text-ink w-48"
              />
              <select
                value={newModAccess}
                onChange={(e) => setNewModAccess(e.target.value as DiscoveredModule["access"])}
                className="h-9 px-2.5 bg-surface border border-line rounded-lg text-xs text-ink"
              >
                <option value="accessible">Accessible</option>
                <option value="restricted">Restricted</option>
              </select>
              <button
                type="button"
                onClick={handleAddManualModule}
                className="h-9 px-3.5 bg-surface-subtle hover:bg-line text-ink text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Module
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: WORKFLOW RUNNER */}
      {subTab === "workflow" && (
        <div className="space-y-6">
          {/* Manual Approval Checkpoint Banner */}
          {session?.activeWorkflow?.status === "awaiting_approval" &&
            session.activeWorkflow.pendingApprovalStep && (
              <div className="bg-surface border border-amber-500/50 rounded-xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-sm">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Manual Approval Required Before Modifying Action</span>
                    </div>
                    <p className="text-sm font-semibold text-ink">
                      {session.activeWorkflow.pendingApprovalStep.title}
                    </p>
                    <p className="text-xs text-ink-muted">
                      Action: <span className="font-mono">{session.activeWorkflow.pendingApprovalStep.action}</span> · Expected:{" "}
                      {session.activeWorkflow.pendingApprovalStep.expectedResult}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-ink">
                    Locator Selector Override (adjust if needed before approving)
                  </label>
                  <input
                    type="text"
                    value={approvalSelectorOverride}
                    onChange={(e) => setApprovalSelectorOverride(e.target.value)}
                    placeholder={
                      session.activeWorkflow.pendingApprovalStep.fallbackText
                        ? `Fallback visible text: "${session.activeWorkflow.pendingApprovalStep.fallbackText}"`
                        : "Enter CSS selector"
                    }
                    className="w-full h-9 px-3 bg-surface-raised border border-line rounded-lg text-xs font-mono text-ink"
                  />
                </div>

                {session.latestScreenshot && (
                  <img
                    src={session.latestScreenshot}
                    alt="Current page state awaiting approval"
                    className="w-full max-h-64 object-contain rounded-lg border border-line bg-surface-raised"
                  />
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleApprovalDecision("approve")}
                    disabled={Boolean(busyAction)}
                    className="h-9 px-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Approve & Execute Step
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApprovalDecision("skip")}
                    disabled={Boolean(busyAction)}
                    className="h-9 px-4 bg-surface-subtle hover:bg-line text-ink text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Skip Step
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApprovalDecision("stop")}
                    disabled={Boolean(busyAction)}
                    className="h-9 px-4 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Stop Workflow
                  </button>
                </div>
              </div>
            )}

          <div className="bg-surface border border-line rounded-xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <label className="block text-xs font-semibold text-ink">
                  Load Workflow Template ({activeProfile.label})
                </label>
                <select
                  onChange={(e) => handleLoadWorkflowTemplate(e.target.value)}
                  className="w-full max-w-xl h-9 px-3 bg-surface-raised border border-line rounded-lg text-xs text-ink cursor-pointer"
                  defaultValue={activeProfile.workflows[0]?.id}
                >
                  {activeProfile.workflows.map((wf) => (
                    <option key={wf.id} value={wf.id}>
                      {wf.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleRunWorkflow}
                disabled={!session || session.status !== "authenticated" || busyAction === "workflow"}
                className="h-10 px-5 bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-2 shrink-0 cursor-pointer"
              >
                {busyAction === "workflow" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 fill-white" />
                )}
                <span>Execute Workflow</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={wfName}
                onChange={(e) => setWfName(e.target.value)}
                placeholder="Workflow Name"
                className="h-9 px-3 bg-surface-raised border border-line rounded-lg text-xs text-ink"
              />
              <input
                type="text"
                value={wfModule}
                onChange={(e) => setWfModule(e.target.value)}
                placeholder="Module Name"
                className="h-9 px-3 bg-surface-raised border border-line rounded-lg text-xs text-ink"
              />
              <textarea
                rows={2}
                value={wfPreconditions}
                onChange={(e) => setWfPreconditions(e.target.value)}
                placeholder="Preconditions..."
                className="p-2.5 bg-surface-raised border border-line rounded-lg text-xs text-ink"
              />
              <textarea
                rows={2}
                value={wfTestData}
                onChange={(e) => setWfTestData(e.target.value)}
                placeholder="Required test data..."
                className="p-2.5 bg-surface-raised border border-line rounded-lg text-xs text-ink"
              />
            </div>

            {/* Editable sequential steps */}
            <div className="space-y-3 pt-2 border-t border-line">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-ink">Sequential Steps ({wfSteps.length})</h3>
                <button
                  type="button"
                  onClick={() =>
                    setWfSteps((prev) => [
                      ...prev,
                      {
                        id: `step-${Date.now()}`,
                        title: "New verification step",
                        action: "assert_visible",
                        selector: "",
                        fallbackText: "",
                        value: "",
                        expectedResult: "Element is visible.",
                        requiresApproval: false,
                        isCritical: true,
                      },
                    ])
                  }
                  className="text-xs font-semibold text-accent-ink flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Step
                </button>
              </div>

              {wfSteps.map((step, idx) => (
                <div
                  key={step.id}
                  className="p-3.5 bg-surface-raised border border-line rounded-lg space-y-2.5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] text-ink-muted w-6">{idx + 1}.</span>
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) =>
                        setWfSteps((prev) =>
                          prev.map((s) => (s.id === step.id ? { ...s, title: e.target.value } : s))
                        )
                      }
                      className="flex-1 min-w-[200px] h-8 px-2.5 bg-surface border border-line rounded text-xs text-ink"
                    />
                    <select
                      value={step.action}
                      onChange={(e) =>
                        setWfSteps((prev) =>
                          prev.map((s) =>
                            s.id === step.id
                              ? { ...s, action: e.target.value as WorkflowStepInput["action"] }
                              : s
                          )
                        )
                      }
                      className="h-8 px-2 bg-surface border border-line rounded text-xs font-mono text-ink"
                    >
                      <option value="navigate">navigate</option>
                      <option value="click">click</option>
                      <option value="fill">fill</option>
                      <option value="select">select</option>
                      <option value="assert_visible">assert_visible</option>
                      <option value="assert_text">assert_text</option>
                      <option value="wait">wait</option>
                    </select>
                    <label className="flex items-center gap-1.5 text-[11px] text-ink-secondary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(step.requiresApproval)}
                        onChange={(e) =>
                          setWfSteps((prev) =>
                            prev.map((s) =>
                              s.id === step.id ? { ...s, requiresApproval: e.target.checked } : s
                            )
                          )
                        }
                        className="accent-teal-700"
                      />
                      Approval gate
                    </label>
                    <button
                      type="button"
                      onClick={() => setWfSteps((prev) => prev.filter((s) => s.id !== step.id))}
                      aria-label="Remove step"
                      className="p-1 text-ink-muted hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 pl-8">
                    <input
                      type="text"
                      placeholder="CSS selector override"
                      value={step.selector || ""}
                      onChange={(e) =>
                        setWfSteps((prev) =>
                          prev.map((s) =>
                            s.id === step.id ? { ...s, selector: e.target.value } : s
                          )
                        )
                      }
                      className="h-8 px-2.5 bg-surface border border-line rounded text-xs font-mono text-ink"
                    />
                    <input
                      type="text"
                      placeholder="Fallback visible text"
                      value={step.fallbackText || ""}
                      onChange={(e) =>
                        setWfSteps((prev) =>
                          prev.map((s) =>
                            s.id === step.id ? { ...s, fallbackText: e.target.value } : s
                          )
                        )
                      }
                      className="h-8 px-2.5 bg-surface border border-line rounded text-xs text-ink"
                    />
                    <input
                      type="text"
                      placeholder="Value / URL / assertion text"
                      value={step.value || ""}
                      onChange={(e) =>
                        setWfSteps((prev) =>
                          prev.map((s) => (s.id === step.id ? { ...s, value: e.target.value } : s))
                        )
                      }
                      className="h-8 px-2.5 bg-surface border border-line rounded text-xs text-ink"
                    />
                    <input
                      type="text"
                      placeholder="Expected result"
                      value={step.expectedResult}
                      onChange={(e) =>
                        setWfSteps((prev) =>
                          prev.map((s) =>
                            s.id === step.id ? { ...s, expectedResult: e.target.value } : s
                          )
                        )
                      }
                      className="h-8 px-2.5 bg-surface border border-line rounded text-xs text-ink"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Workflow Evidence Results */}
          {session?.activeWorkflow && session.activeWorkflow.results.length > 0 && (
            <div className="bg-surface border border-line rounded-xl overflow-hidden divide-y divide-line">
              <div className="px-5 py-3.5 bg-surface-raised flex items-center justify-between text-xs font-semibold text-ink">
                <span>Workflow Execution Evidence ({session.activeWorkflow.results.length} steps)</span>
                <span className="font-mono uppercase">{session.activeWorkflow.status}</span>
              </div>
              {session.activeWorkflow.results.map((res) => (
                <div key={res.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-ink">{res.title}</div>
                    <span
                      className={`text-xs font-mono font-bold ${
                        res.status === "PASS"
                          ? "text-emerald-700 dark:text-emerald-400"
                          : res.status === "FAIL"
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {res.status} · {res.durationMs}ms
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-ink-muted font-medium">Expected: </span>
                      <span className="text-ink-secondary">{res.expectedResult}</span>
                    </div>
                    <div>
                      <span className="text-ink-muted font-medium">Actual: </span>
                      <span className="text-ink-secondary">{res.actualResult}</span>
                    </div>
                  </div>
                  {res.screenshot && (
                    <img
                      src={res.screenshot}
                      alt={`Screenshot evidence for ${res.title}`}
                      className="w-full max-w-2xl rounded-lg border border-line object-contain max-h-60"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ASSIGNMENT & SYNC TO 18-COLUMN EXCEL */}
      {subTab === "assignment" && (
        <div className="space-y-6">
          <div className="bg-surface border border-line rounded-xl p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Project Name</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. Sabiksoft HIS Demo QA"
                  className="w-full h-9 px-3 bg-surface-raised border border-line rounded-lg text-xs text-ink"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Assigned Tester</label>
                <input
                  type="text"
                  value={testerName}
                  onChange={(e) => setTesterName(e.target.value)}
                  className="w-full h-9 px-3 bg-surface-raised border border-line rounded-lg text-xs text-ink"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Testing Cycle</label>
                <input
                  type="text"
                  value={testingCycle}
                  onChange={(e) => setTestingCycle(e.target.value)}
                  className="w-full h-9 px-3 bg-surface-raised border border-line rounded-lg text-xs text-ink"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-ink">Assigned Modules</label>
              <div className="flex flex-wrap gap-2">
                {assignedModules.map((mod) => (
                  <span
                    key={mod}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-surface-subtle border border-line rounded-md text-xs text-ink"
                  >
                    {mod}
                    <button
                      type="button"
                      onClick={() => setAssignedModules((prev) => prev.filter((m) => m !== mod))}
                      className="text-ink-muted hover:text-rose-600 cursor-pointer"
                      aria-label={`Remove ${mod}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2 max-w-md">
                <input
                  type="text"
                  value={customAssignedModule}
                  onChange={(e) => setCustomAssignedModule(e.target.value)}
                  placeholder="Add assigned module..."
                  className="flex-1 h-9 px-3 bg-surface-raised border border-line rounded-lg text-xs text-ink"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (customAssignedModule.trim()) {
                      setAssignedModules((prev) => [...prev, customAssignedModule.trim()]);
                      setCustomAssignedModule("");
                    }
                  }}
                  className="h-9 px-3.5 bg-surface-subtle hover:bg-line text-ink text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Assigned Tasks (one per line)</label>
              <textarea
                rows={3}
                value={assignedTasks}
                onChange={(e) => setAssignedTasks(e.target.value)}
                placeholder={"Verify appointment Booked to Completed flow\nConfirm doctor indent dropdown visibility"}
                className="w-full p-3 bg-surface-raised border border-line rounded-lg text-xs text-ink"
              />
            </div>

            <div className="pt-3 border-t border-line space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-bold text-ink">
                    Upload Assignment / Requirements (.xlsx, .xls, .csv, .docx, .pdf, .txt)
                  </h3>
                  <p className="text-[11px] text-ink-muted">
                    Requirements are imported directly as pending test cases without fabricating execution passes.
                  </p>
                </div>
                <label className="h-9 px-4 bg-surface-subtle hover:bg-line text-ink text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer">
                  <FileUp className="w-3.5 h-3.5 text-accent-ink" />
                  <span>{busyAction === "upload" ? "Parsing..." : "Upload Document"}</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv,.docx,.pdf,.txt,.md"
                    onChange={handleUploadDocument}
                    className="sr-only"
                  />
                </label>
              </div>

              {uploadNotice && (
                <div className="text-xs text-accent-ink bg-accent-soft border border-accent/30 px-3 py-2 rounded-lg">
                  {uploadNotice}
                </div>
              )}

              {requirements.length > 0 && (
                <div className="text-xs text-ink-secondary font-mono">
                  {requirements.length} requirements queued from uploaded assignment files.
                </div>
              )}
            </div>
          </div>

          {/* Gap Analysis */}
          <div className="grid grid-cols-1 md:grid-cols-3 bg-surface border border-line rounded-xl divide-y md:divide-y-0 md:divide-x divide-line">
            <div className="p-5 space-y-2">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Assigned & Accessible ({gapAnalysis.matched.length})
              </div>
              <div className="text-xs text-ink-secondary leading-relaxed">
                {gapAnalysis.matched.join(" · ") || "Run discovery to verify."}
              </div>
            </div>
            <div className="p-5 space-y-2">
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                Missing / Inaccessible ({gapAnalysis.missing.length})
              </div>
              <div className="text-xs text-ink-secondary leading-relaxed">
                {gapAnalysis.missing.join(" · ") || "None"}
              </div>
            </div>
            <div className="p-5 space-y-2">
              <div className="text-xs font-semibold text-accent-ink">
                Discovered Unassigned ({gapAnalysis.unassigned.length})
              </div>
              <div className="text-xs text-ink-secondary leading-relaxed">
                {gapAnalysis.unassigned.join(" · ") || "None"}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSyncToProject}
              disabled={!session || busyAction === "sync"}
              className="h-10 px-5 bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
            >
              {busyAction === "sync" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-4 h-4" />
              )}
              <span>Sync Real Results to 18-Column Excel Project</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
