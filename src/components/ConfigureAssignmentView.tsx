import React, { useMemo, useState } from "react";
import { Play, Globe, FileUp, Loader2, AlertCircle, Plus, Search, X, Trash2 } from "lucide-react";
import * as XLSX from "xlsx";
import {
  TestSession,
  ActiveTab,
  AssignmentConfig,
  UploadedRequirement,
  IndustryDomain,
  ApplicationType,
} from "../types";

interface ConfigureAssignmentViewProps {
  onTestComplete: (session: TestSession) => void;
  setActiveTab: (tab: ActiveTab) => void;
  initialIndustry?: IndustryDomain;
}

const DEFAULT_MODULES_POOL = [
  "Authentication & SSO",
  "Core Dashboard",
  "User Management",
  "Order Management",
  "Scheduling & Booking",
  "Billing & Subscriptions",
  "Inventory & Supply Chain",
  "Product Catalog",
  "Shopping Cart & Checkout",
  "Reports & Analytics",
  "Settings & Configuration",
  "Payment Gateway",
  "Search & Filter",
  "Customer Profile",
];

const INDUSTRIES_LIST: IndustryDomain[] = [
  "Auto-Detect",
  "Banking & Financial Services",
  "Customer Relationship Management",
  "E-commerce & Retail",
  "Education & E-Learning",
  "EdTech",
  "Enterprise Resource Planning",
  "FinTech",
  "Government & Public Services",
  "Healthcare & Hospital Management",
  "Human Resource Management",
  "Information Technology",
  "Insurance",
  "Logistics & Transportation",
  "Manufacturing & Supply Chain",
  "Real Estate",
  "Software as a Service (SaaS)",
  "Telecommunications",
  "Travel & Hospitality",
  "Other Custom Industry",
];

const APP_TYPES_LIST: ApplicationType[] = [
  "Website",
  "Web Application",
  "E-commerce Platform",
  "Enterprise Application",
  "SaaS Application",
  "Customer Portal",
  "Admin Dashboard",
  "Other",
];

export const ConfigureAssignmentView: React.FC<ConfigureAssignmentViewProps> = ({
  onTestComplete,
  setActiveTab,
  initialIndustry,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1
  const [url, setUrl] = useState("https://");
  const [projectName, setProjectName] = useState("");
  const [industry, setIndustry] = useState<IndustryDomain>(initialIndustry || "Auto-Detect");
  const [applicationType, setApplicationType] = useState<ApplicationType>("Web Application");
  const [projectDescription, setProjectDescription] = useState("");
  const [testingEnvironment, setTestingEnvironment] = useState("Staging / Pre-Prod");
  const [mode, setMode] = useState("Complete Website Testing");
  const [browser, setBrowser] = useState("Chromium (Playwright)");
  const [viewport, setViewport] = useState("1440x900");

  // Step 2
  const [testerName, setTesterName] = useState("QA Lead");
  const [modulesPool, setModulesPool] = useState<string[]>(DEFAULT_MODULES_POOL);
  const [selectedModules, setSelectedModules] = useState<string[]>([
    "Authentication & SSO",
    "Core Dashboard",
    "Reports & Analytics",
  ]);
  const [moduleSearch, setModuleSearch] = useState("");
  const [customModuleInput, setCustomModuleInput] = useState("");
  const [testingTasks, setTestingTasks] = useState(
    "Validate authentication flows, verify form validation, test navigation routes"
  );
  const [testingType, setTestingType] = useState("Functional & Regression Testing");
  const [testingCycle, setTestingCycle] = useState("Cycle 1");
  const [priority, setPriority] = useState<"P1" | "P2" | "P3">("P1");
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 86400000 * 7).toISOString().split("T")[0]
  );
  const [specialInstructions, setSpecialInstructions] = useState("");

  // Step 3
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [parseNotice, setParseNotice] = useState("");
  const [parsedRequirements, setParsedRequirements] = useState<UploadedRequirement[]>([]);
  const [newReqDesc, setNewReqDesc] = useState("");
  const [newReqModule, setNewReqModule] = useState("Authentication & SSO");

  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState("");

  const filteredModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    if (!q) return modulesPool;
    return modulesPool.filter((m) => m.toLowerCase().includes(q));
  }, [modulesPool, moduleSearch]);

  const validateUrl = (value: string) => {
    try {
      const parsed = new URL(value.trim());
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
      const host = parsed.hostname.toLowerCase();
      if (
        host === "localhost" ||
        host === "127.0.0.1" ||
        host.startsWith("169.254.") ||
        host.startsWith("10.") ||
        host.startsWith("192.168.")
      ) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  };

  const handleNextFromStep1 = () => {
    if (!url.trim() || url.trim() === "https://" || !validateUrl(url)) {
      setError("Enter a valid public http(s) website URL. Localhost and private IP addresses are blocked.");
      return;
    }
    setError("");
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    if (selectedModules.length === 0) {
      setError("Select or add at least one module to test.");
      return;
    }
    setNewReqModule(selectedModules[0]);
    setError("");
    setStep(3);
  };

  const handleAddCustomModule = () => {
    const trimmed = customModuleInput.trim();
    if (!trimmed) return;
    if (!modulesPool.includes(trimmed)) {
      setModulesPool((prev) => [trimmed, ...prev]);
    }
    if (!selectedModules.includes(trimmed)) {
      setSelectedModules((prev) => [...prev, trimmed]);
    }
    setCustomModuleInput("");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setParseNotice("");
    setUploadedFileName(file.name);

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    try {
      if (ext === "xlsx" || ext === "xls" || ext === "csv") {
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer, { type: "array" });
        const extracted: UploadedRequirement[] = [];
        for (const sheetName of wb.SheetNames) {
          const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[sheetName], {
            defval: "",
          });
          rows.forEach((row, idx) => {
            const values = Object.entries(row);
            if (values.length === 0) return;
            const findVal = (patterns: string[]) => {
              const hit = values.find(([k]) =>
                patterns.some((p) => k.toLowerCase().includes(p))
              );
              return hit ? String(hit[1]).trim() : "";
            };
            const reqId =
              findVal(["req", "requirement id", "id"]) || `REQ-${sheetName.slice(0, 3).toUpperCase()}-${String(idx + 1).padStart(3, "0")}`;
            const desc =
              findVal(["description", "requirement", "scenario", "title", "task", "criteria"]) ||
              values.map(([, v]) => String(v)).filter(Boolean).join(" — ");
            const mod =
              findVal(["module"]) || selectedModules[idx % Math.max(1, selectedModules.length)] || "General";
            if (desc) {
              extracted.push({
                id: reqId,
                description: desc.slice(0, 240),
                sourceFile: `${file.name} (${sheetName})`,
                assignedModule: mod,
                status: "Covered",
              });
            }
          });
        }
        if (extracted.length > 0) {
          setParsedRequirements(extracted.slice(0, 50));
          setParseNotice(`Extracted ${Math.min(extracted.length, 50)} requirements from ${wb.SheetNames.length} worksheet(s).`);
        } else {
          setParseNotice("File loaded, but no structured requirement rows were found.");
        }
      } else if (ext === "txt") {
        const text = await file.text();
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l.length > 5)
          .slice(0, 50);
        const extracted: UploadedRequirement[] = lines.map((line, idx) => ({
          id: `REQ-TXT-${String(idx + 1).padStart(3, "0")}`,
          description: line.slice(0, 240),
          sourceFile: file.name,
          assignedModule: selectedModules[idx % Math.max(1, selectedModules.length)] || "General",
          status: "Covered",
        }));
        setParsedRequirements(extracted);
        setParseNotice(`Extracted ${extracted.length} requirement lines from ${file.name}.`);
      } else {
        setParsedRequirements([
          {
            id: `REQ-${ext.toUpperCase() || "DOC"}-001`,
            description: `Attached document "${file.name}" queued for manual review. You can add specific requirement items below before starting.`,
            sourceFile: file.name,
            assignedModule: selectedModules[0] || "General",
            status: "Partial",
          },
        ]);
        setParseNotice(`Uploaded ${file.name}. Add structured rows below or upload .xlsx/.csv/.txt for automatic row extraction.`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to read uploaded file.");
    }
  };

  const handleLoadSampleRequirements = () => {
    setUploadedFileName("Sample_Requirements.xlsx");
    setParseNotice("Loaded sample requirements mapped to your selected modules.");
    setParsedRequirements(
      selectedModules.map((mod, idx) => ({
        id: `REQ-M${String(idx + 1).padStart(2, "0")}-001`,
        description: `Verify core user flows, input validation, and error handling for ${mod}.`,
        sourceFile: "Sample_Requirements.xlsx",
        assignedModule: mod,
        status: "Covered",
      }))
    );
  };

  const handleAddManualRequirement = () => {
    const desc = newReqDesc.trim();
    if (!desc) return;
    setParsedRequirements((prev) => [
      ...prev,
      {
        id: `REQ-MAN-${String(prev.length + 1).padStart(3, "0")}`,
        description: desc,
        sourceFile: "Manual Entry",
        assignedModule: newReqModule || selectedModules[0] || "General",
        status: "Covered",
      },
    ]);
    setNewReqDesc("");
  };

  const handleStartExecution = async () => {
    if (!validateUrl(url)) {
      setError("Please enter a valid public website URL in Step 1.");
      setStep(1);
      return;
    }

    setError("");
    setIsRunning(true);

    try {
      const assignmentConfig: AssignmentConfig = {
        testerName: testerName.trim() || "QA Engineer",
        projectName: projectName.trim() || `QA Project: ${new URL(url).hostname}`,
        industry,
        applicationType,
        projectDescription: projectDescription.trim() || `Universal QA run for ${industry}`,
        testingEnvironment: testingEnvironment.trim() || "Staging",
        assignedModules: selectedModules,
        assignedTasks: testingTasks
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        testingScope: mode,
        testingType,
        testingCycle: testingCycle.trim() || "Cycle 1",
        specialInstructions: specialInstructions.trim(),
        priority,
        deadline,
      };

      const response = await fetch("/api/tests/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          name: projectName.trim() || undefined,
          industry,
          applicationType,
          mode,
          browser,
          viewport,
          assignment: assignmentConfig,
          uploadedRequirements: parsedRequirements.length > 0 ? parsedRequirements : undefined,
        }),
      });

      const data = await response.json();
      setIsRunning(false);

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to execute test run.");
      }

      onTestComplete(data.session);
      setActiveTab("test-cases");
    } catch (err: unknown) {
      setIsRunning(false);
      setError(err instanceof Error ? err.message : "Failed to start testing run.");
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div className="pb-5 border-b border-line">
        <h1 className="text-2xl font-bold text-ink tracking-tight">Configure Testing Project</h1>
        <p className="text-sm text-ink-muted mt-1">
          Set up target domain, assign modules, and upload requirements to generate your standardized 18-column Excel workbook.
        </p>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 px-4 py-3 rounded-lg flex items-center justify-between gap-3 text-sm">
          <span className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className="text-rose-700 dark:text-rose-300 hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Segmented Stepper */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-surface border border-line rounded-xl">
        {[
          { num: 1 as const, label: "1. Project & Industry" },
          { num: 2 as const, label: "2. Modules & Scope" },
          { num: 3 as const, label: "3. Requirements & Run" },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            onClick={() => setStep(item.num)}
            className={`py-2.5 px-3 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
              step === item.num
                ? "bg-accent text-white"
                : "text-ink-muted hover:text-ink-secondary hover:bg-surface-subtle/50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* STEP 1 */}
      {step === 1 && (
        <div className="bg-surface border border-line p-6 sm:p-8 rounded-xl space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                Website URL <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted pointer-events-none" />
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://your-authorized-app.com"
                  className="w-full h-11 bg-canvas border border-line rounded-lg pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-ink-muted mt-1">
                Only test websites you are authorized to access. Private IPs and localhost are blocked.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Project Name</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g., Global Banking Portal v2"
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Industry Domain</label>
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value as IndustryDomain)}
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {INDUSTRIES_LIST.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Application Type</label>
                <select
                  value={applicationType}
                  onChange={(e) => setApplicationType(e.target.value as ApplicationType)}
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {APP_TYPES_LIST.map((app) => (
                    <option key={app} value={app}>
                      {app}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Environment</label>
                <input
                  type="text"
                  value={testingEnvironment}
                  onChange={(e) => setTestingEnvironment(e.target.value)}
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Testing Mode</label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option>Complete Website Testing</option>
                  <option>Module-Based Targeted Testing</option>
                  <option>Quick Scan</option>
                  <option>Functional & Regression Testing</option>
                  <option>Accessibility & Performance Audit</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Browser Engine</label>
                <select
                  value={browser}
                  onChange={(e) => setBrowser(e.target.value)}
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option>Chromium (Playwright)</option>
                  <option>Firefox (Playwright)</option>
                  <option>WebKit (Playwright)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Viewport</label>
                <select
                  value={viewport}
                  onChange={(e) => setViewport(e.target.value)}
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option>1440x900</option>
                  <option>1920x1080</option>
                  <option>768x1024</option>
                  <option>375x667</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Project Description (Optional)</label>
              <textarea
                rows={2}
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                placeholder="Brief summary of the application purpose and critical workflows..."
                className="w-full bg-canvas border border-line rounded-lg p-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-line">
            <button
              type="button"
              onClick={handleNextFromStep1}
              className="px-5 py-2.5 bg-accent hover:bg-accent-hover text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Continue to Modules
            </button>
          </div>
        </div>
      )}

      {/* STEP 2 */}
      {step === 2 && (
        <div className="bg-surface border border-line p-6 sm:p-8 rounded-xl space-y-6">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Tester Name / ID</label>
                <input
                  type="text"
                  value={testerName}
                  onChange={(e) => setTesterName(e.target.value)}
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Testing Cycle</label>
                <input
                  type="text"
                  value={testingCycle}
                  onChange={(e) => setTestingCycle(e.target.value)}
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as "P1" | "P2" | "P3")}
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option value="P1">P1 – High</option>
                  <option value="P2">P2 – Medium</option>
                  <option value="P3">P3 – Low</option>
                </select>
              </div>
            </div>

            {/* Module selector with search + custom add */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-semibold text-ink-secondary">
                  Assigned Modules ({selectedModules.length} selected)
                </label>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedModules([...modulesPool])}
                    className="text-accent-ink hover:text-accent-ink cursor-pointer"
                  >
                    Select all
                  </button>
                  <span className="text-slate-700">·</span>
                  <button
                    type="button"
                    onClick={() => setSelectedModules([])}
                    className="text-ink-muted hover:text-ink-secondary cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={moduleSearch}
                    onChange={(e) => setModuleSearch(e.target.value)}
                    placeholder="Search modules..."
                    aria-label="Search modules"
                    className="w-full h-9 pl-8 pr-8 bg-canvas border border-line rounded-lg text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                  />
                  {moduleSearch && (
                    <button
                      type="button"
                      onClick={() => setModuleSearch("")}
                      aria-label="Clear module search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-secondary cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customModuleInput}
                    onChange={(e) => setCustomModuleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCustomModule();
                      }
                    }}
                    placeholder="Add custom module..."
                    className="h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none w-48"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomModule}
                    className="h-9 px-3 bg-surface-subtle hover:bg-line text-ink text-xs font-medium rounded-lg flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-52 overflow-y-auto p-3 bg-canvas border border-line rounded-lg">
                {filteredModules.length === 0 ? (
                  <div className="col-span-full py-4 text-center text-xs text-ink-muted">
                    No modules match &ldquo;{moduleSearch}&rdquo;. Use &ldquo;Add&rdquo; above to create it.
                  </div>
                ) : (
                  filteredModules.map((mod) => {
                    const isSelected = selectedModules.includes(mod);
                    return (
                      <button
                        key={mod}
                        type="button"
                        onClick={() =>
                          setSelectedModules((prev) =>
                            prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
                          )
                        }
                        className={`text-left px-3 py-2 rounded-md text-xs font-medium cursor-pointer truncate ${
                          isSelected
                            ? "bg-accent-soft text-accent-ink border border-accent/50"
                            : "bg-surface/70 text-ink-muted hover:text-ink border border-line"
                        }`}
                      >
                        {mod}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  Assigned Tasks (comma separated)
                </label>
                <input
                  type="text"
                  value={testingTasks}
                  onChange={(e) => setTestingTasks(e.target.value)}
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Deadline</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Testing Type</label>
                <select
                  value={testingType}
                  onChange={(e) => setTestingType(e.target.value)}
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option>Functional & Regression Testing</option>
                  <option>Positive & Negative Testing</option>
                  <option>Boundary Value Testing</option>
                  <option>Smoke & Sanity Testing</option>
                  <option>End-to-End Integration Testing</option>
                  <option>Security Configuration Testing</option>
                  <option>Accessibility & UI Testing</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Special Instructions</label>
                <input
                  type="text"
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Optional guidelines or compliance notes..."
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-line">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-5 py-2.5 bg-surface-subtle hover:bg-line text-ink-secondary text-sm font-medium rounded-lg cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleNextFromStep2}
              className="px-5 py-2.5 bg-accent hover:bg-accent-hover text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Continue to Requirements
            </button>
          </div>
        </div>
      )}

      {/* STEP 3 */}
      {step === 3 && (
        <div className="bg-surface border border-line p-6 sm:p-8 rounded-xl space-y-6">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-semibold text-ink-secondary">
                Upload Assignment / Requirements (.xlsx, .xls, .csv, .txt, .pdf, .docx)
              </label>
              <button
                type="button"
                onClick={handleLoadSampleRequirements}
                className="text-xs font-medium text-accent-ink hover:text-accent-ink cursor-pointer whitespace-nowrap text-left"
              >
                Load sample requirements for selected modules
              </button>
            </div>

            <label className="block border border-dashed border-line-strong hover:border-accent rounded-xl p-8 text-center space-y-2 bg-canvas cursor-pointer">
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.txt,.pdf,.doc,.docx"
                onChange={handleFileUpload}
                className="sr-only"
              />
              <FileUp className="w-8 h-8 text-accent-ink mx-auto" />
              <div className="text-sm font-medium text-ink-secondary">
                Click to select a requirements file
              </div>
              <p className="text-xs text-ink-muted">
                Excel, CSV, and TXT files are parsed automatically into requirement items below.
              </p>
              {uploadedFileName && (
                <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400 pt-1">
                  Loaded: {uploadedFileName}
                </div>
              )}
            </label>

            {parseNotice && (
              <div className="text-xs text-accent-ink bg-accent-soft border border-accent/20 px-3.5 py-2.5 rounded-lg">
                {parseNotice}
              </div>
            )}

            {/* Add single requirement manually */}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newReqDesc}
                onChange={(e) => setNewReqDesc(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddManualRequirement();
                  }
                }}
                placeholder="Or add a requirement statement manually..."
                className="flex-1 h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
              <select
                value={newReqModule}
                onChange={(e) => setNewReqModule(e.target.value)}
                aria-label="Requirement module"
                className="h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink-secondary"
              >
                {selectedModules.map((mod) => (
                  <option key={mod} value={mod}>
                    {mod}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddManualRequirement}
                className="h-9 px-3.5 bg-surface-subtle hover:bg-line text-ink text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer"
              >
                Add Req
              </button>
            </div>

            {/* Requirements list */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-ink-secondary">
                Confirmed Requirements ({parsedRequirements.length})
              </div>
              {parsedRequirements.length === 0 ? (
                <div className="bg-canvas border border-line rounded-lg p-6 text-center text-xs text-ink-muted">
                  No requirements uploaded yet. You can still generate test cases directly from your selected modules, or upload a file above.
                </div>
              ) : (
                <div className="bg-canvas border border-line rounded-lg divide-y divide-line max-h-60 overflow-y-auto">
                  {parsedRequirements.map((req, idx) => (
                    <div
                      key={`${req.id}-${idx}`}
                      className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-accent-ink mr-2">{req.id}</span>
                        <span className="text-ink-secondary">{req.description}</span>
                        <div className="text-[11px] text-ink-muted mt-0.5">
                          {req.assignedModule} · {req.sourceFile}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setParsedRequirements((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove ${req.id}`}
                        className="text-ink-muted hover:text-rose-600 dark:text-rose-400 p-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-line">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-5 py-2.5 bg-surface-subtle hover:bg-line text-ink-secondary text-sm font-medium rounded-lg cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleStartExecution}
              disabled={isRunning}
              className="px-5 py-2.5 bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              {isRunning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating Workbook...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  Generate Test Cases &amp; Run
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
