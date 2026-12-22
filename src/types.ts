export type IndustryDomain =
  | "Auto-Detect"
  | "Healthcare & Hospital Management"
  | "Banking & Financial Services"
  | "Insurance"
  | "E-commerce & Retail"
  | "Manufacturing & Supply Chain"
  | "Education & E-Learning"
  | "Human Resource Management"
  | "Customer Relationship Management"
  | "Enterprise Resource Planning"
  | "Logistics & Transportation"
  | "Travel & Hospitality"
  | "Telecommunications"
  | "Government & Public Services"
  | "Real Estate"
  | "Software as a Service (SaaS)"
  | "Information Technology"
  | "FinTech"
  | "EdTech"
  | "Other Custom Industry";

export type ApplicationType =
  | "Website"
  | "Web Application"
  | "E-commerce Platform"
  | "Enterprise Application"
  | "SaaS Application"
  | "Customer Portal"
  | "Admin Dashboard"
  | "Other";

export interface AssignmentConfig {
  testerName: string;
  projectName: string;
  industry: IndustryDomain;
  applicationType: ApplicationType;
  projectDescription: string;
  testingEnvironment: string;
  assignedModules: string[];
  assignedTasks: string[];
  testingScope: string;
  testingType: string;
  testingCycle: string;
  specialInstructions: string;
  priority: "P1" | "P2" | "P3";
  deadline: string;
}

export interface UploadedRequirement {
  id: string;
  description: string;
  sourceFile: string;
  assignedModule: string;
  status: "Covered" | "Partial" | "Uncovered";
}

export interface ModuleSummaryItem {
  moduleID: string;
  moduleName: string;
  assignedTester: string;
  total: number;
  passed: number;
  failed: number;
  blocked: number;
  pending: number;
}

export interface RequirementTraceItem {
  requirementId: string;
  description: string;
  sourceFile: string;
  assignedModule: string;
  relatedTestCases: string[];
  coverageStatus: "Covered" | "Partial" | "Uncovered";
}

// EXACT 18 COLUMNS REQUIRED FOR EXCEL SHEET 1
export interface StandardTestCase18 {
  "Module ID": string;
  "Module Name": string;
  "Test Case Title": string;
  "Test Type": string;
  "Priority": "P1" | "P2" | "P3";
  "Severity": "Critical" | "High" | "Medium" | "Low";
  "Assigned Tester": string;
  "Requirement ID": string;
  "Status": "NOT EXECUTED" | "IN PROGRESS" | "PASS" | "FAIL" | "BLOCKED" | "NEEDS MANUAL VERIFICATION";
  "Cycle": string;
  "Execution Date": string;
  "Executed By": string;
  "Actual Result": string;
  "Defect ID": string;
  "Retest Date": string;
  "Retest Result": "NOT REQUIRED" | "PENDING" | "PASS" | "FAIL";
  "BA Clarification": "YES" | "NO" | "PENDING";
  "Comments": string;
}

export interface BugItem {
  id: string;
  module: string;
  relatedTestCaseId: string;
  title: string;
  description: string;
  reproductionSteps: string[];
  expectedResult: string;
  actualResult: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  priority: "P1" | "P2" | "P3";
  status: "Open" | "Confirmed" | "Resolved" | "Suspected";
  screenshot: string;
  suggestedFix: string;
}

export interface TestSession {
  id: string;
  url: string;
  name: string;
  industry: IndustryDomain;
  applicationType: ApplicationType;
  mode: string;
  browser: string;
  viewport: string;
  status: "completed" | "running" | "failed";
  createdAt: string;
  durationMs: number;
  assignment: AssignmentConfig;
  requirements: UploadedRequirement[];
  moduleDiscovery: {
    assignedAndFound: string[];
    assignedButNotFound: string[];
    discoveredButNotAssigned: string[];
  };
  stats: {
    totalModules: number;
    totalRequirements: number;
    totalTestCases: number;
    passed: number;
    failed: number;
    blocked: number;
    pending: number;
    confirmedBugs: number;
    criticalDefects: number;
    passRate: number;
    testCoverage: number;
  };
  sitemap: Array<{ path: string; title: string; interactiveElements: number; status: number }>;
  testCases: StandardTestCase18[];
  moduleSummary: ModuleSummaryItem[];
  requirementsTraceability: RequirementTraceItem[];
  bugs: BugItem[];
  performance: {
    fcp: number;
    lcp: number;
    tbt: number;
    cls: number;
    speedIndex: number;
    score: number;
  };
  accessibility: {
    violationsCount: number;
    passedChecks: number;
    wcagLevel: string;
    violations: Array<{ id: string; impact: string; description: string; node: string }>;
  };
}

export type ActiveTab =
  | "overview"
  | "my-assignments"
  | "new-test"
  | "module-discovery"
  | "test-cases"
  | "manual-execution"
  | "execution"
  | "bugs"
  | "performance"
  | "accessibility"
  | "traceability"
  | "ai-assistant"
  | "history"
  | "reports"
  | "settings"
  | "auth-testing";

export type AuthSessionStatus =
  | "idle"
  | "connecting"
  | "awaiting_verification"
  | "authenticated"
  | "auth_failed"
  | "expired"
  | "disconnected";

export interface AdditionalLoginField {
  label: string;
  selector?: string;
  value: string;
  secret?: boolean;
}

export interface SelectorOverrides {
  username?: string;
  password?: string;
  tenantCode?: string;
  submit?: string;
  otp?: string;
}

export interface DetectedLoginField {
  role: "username" | "password" | "tenantCode" | "otp" | "submit" | "other";
  selector: string;
  type: string;
  label: string;
}

export interface DiscoveredModule {
  id: string;
  name: string;
  path: string;
  access: "accessible" | "restricted" | "unknown";
  forms: number;
  buttons: number;
  tables: number;
  selects: number;
  source: "discovered" | "manual";
  selector?: string;
  notes?: string;
}

export interface WorkflowStepInput {
  id: string;
  title: string;
  action: "navigate" | "click" | "fill" | "select" | "assert_visible" | "assert_text" | "wait";
  selector?: string;
  fallbackText?: string;
  value?: string;
  expectedResult: string;
  requiresApproval?: boolean;
  isCritical?: boolean;
  isSecret?: boolean;
}

export interface WorkflowStepResult {
  id: string;
  title: string;
  action: WorkflowStepInput["action"];
  status: "pending" | "awaiting_approval" | "running" | "PASS" | "FAIL" | "BLOCKED" | "skipped";
  expectedResult: string;
  actualResult: string;
  screenshot?: string;
  timestamp: string;
  durationMs: number;
  locatorUsed?: string;
  requiresApproval: boolean;
}

export interface WorkflowRunState {
  runId: string;
  name: string;
  module: string;
  status: "idle" | "running" | "awaiting_approval" | "completed" | "failed" | "stopped";
  preconditions: string;
  testDataSummary: string;
  currentStepIndex: number;
  steps: WorkflowStepInput[];
  results: WorkflowStepResult[];
  pendingApprovalStep?: WorkflowStepInput;
  startedAt: string;
  finishedAt?: string;
}

export interface AuthSessionSnapshot {
  id: string;
  origin: string;
  targetUrl: string;
  status: AuthSessionStatus;
  statusMessage: string;
  currentUrl: string;
  pageTitle: string;
  verificationReason?: string;
  detectedLoginFields: DetectedLoginField[];
  discoveredModules: DiscoveredModule[];
  logs: Array<{ time: string; level: "INFO" | "SUCCESS" | "WARN" | "ERROR"; message: string }>;
  latestScreenshot?: string;
  saveCredentialsOptIn: boolean;
  hasEncryptedCredentials: boolean;
  activeWorkflow?: WorkflowRunState;
  createdAt: string;
  lastActivityAt: string;
}
