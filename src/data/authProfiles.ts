import { ApplicationType, IndustryDomain, WorkflowStepInput } from "../types";

export interface AuthAppProfile {
  id: string;
  label: string;
  description: string;
  defaultUrl: string;
  defaultTenantCode: string;
  industry: IndustryDomain;
  applicationType: ApplicationType;
  modules: string[];
  workflows: Array<{
    id: string;
    name: string;
    module: string;
    preconditions: string;
    testDataSummary: string;
    steps: WorkflowStepInput[];
  }>;
}

// Reusable multi-industry profiles with ZERO hardcoded credentials.
// Testers must always supply authorized login details at runtime.
export const AUTH_APP_PROFILES: AuthAppProfile[] = [
  {
    id: "custom-universal",
    label: "Any Authorized Web App (Custom)",
    description: "Universal login discovery & workflow runner for any industry.",
    defaultUrl: "https://",
    defaultTenantCode: "",
    industry: "Auto-Detect",
    applicationType: "Web Application",
    modules: ["Authentication", "Dashboard", "User Management", "Reports", "Settings"],
    workflows: [
      {
        id: "wf-generic-nav",
        name: "Post-Login Navigation & Access Verification",
        module: "Dashboard",
        preconditions: "User authenticated with authorized test credentials.",
        testDataSummary: "Read-only navigation verification; no business records modified.",
        steps: [
          {
            id: "step-1",
            title: "Verify dashboard container is visible",
            action: "assert_visible",
            selector: "main, [role='main'], body",
            expectedResult: "Authenticated workspace renders without login redirect.",
            requiresApproval: false,
            isCritical: true,
          },
          {
            id: "step-2",
            title: "Wait for dynamic widgets to settle",
            action: "wait",
            value: "1200",
            expectedResult: "Page remains authenticated after settling.",
            requiresApproval: false,
            isCritical: false,
          },
        ],
      },
    ],
  },
  {
    id: "sabiksoft-his-demo",
    label: "Sabiksoft HIS Demo (Optional Template)",
    description:
      "Pre-configured URL, hospital code SBK, 9 HIS modules, Appointment lifecycle & Doctor Indent workflows. No credentials included.",
    defaultUrl: "https://his.sabiksoft.com",
    defaultTenantCode: "SBK",
    industry: "Healthcare & Hospital Management",
    applicationType: "Enterprise Application",
    modules: [
      "Authentication",
      "Reception",
      "Patient Registration",
      "Appointments",
      "Doctor Consultation",
      "Laboratory",
      "Pharmacy",
      "Billing",
      "IPD",
    ],
    workflows: [
      {
        id: "wf-his-appointment-lifecycle",
        name: "Appointment Lifecycle: Booked → Check In → Consultation Complete → Completed",
        module: "Appointments",
        preconditions:
          "Authorized Reception / Doctor test account logged into Sabiksoft HIS (Hospital code: SBK). Locate an existing test appointment in Booked status.",
        testDataSummary:
          "Test patient appointment record in 'Booked' status. Adjust fallback text or CSS selectors to match the live screen before executing.",
        steps: [
          {
            id: "his-1",
            title: "Navigate to Appointments module",
            action: "click",
            fallbackText: "Appointments",
            expectedResult: "Appointments queue opens displaying booked patient records.",
            requiresApproval: false,
            isCritical: true,
          },
          {
            id: "his-2",
            title: "Verify 'Booked' status entry is visible",
            action: "assert_text",
            value: "Booked",
            expectedResult: "At least one appointment in 'Booked' state is listed.",
            requiresApproval: false,
            isCritical: true,
          },
          {
            id: "his-3",
            title: "Check In the test appointment",
            action: "click",
            fallbackText: "Check In",
            expectedResult: "Appointment transitions from Booked to Checked In status.",
            requiresApproval: true,
            isCritical: true,
          },
          {
            id: "his-4",
            title: "Open Doctor Consultation and mark Consultation Complete",
            action: "click",
            fallbackText: "Consultation Complete",
            expectedResult: "Consultation status updates to Consultation Complete.",
            requiresApproval: true,
            isCritical: true,
          },
          {
            id: "his-5",
            title: "Verify appointment displays 'Completed'",
            action: "assert_text",
            value: "Completed",
            expectedResult: "Appointment lifecycle reaches final Completed state.",
            requiresApproval: false,
            isCritical: true,
          },
        ],
      },
      {
        id: "wf-his-doctor-indent",
        name: "Optional: Doctor Indent Dropdown Visibility Check",
        module: "Doctor Consultation",
        preconditions:
          "Another authorized user (e.g., Nurse / Pharmacy / Ward User) has already submitted a test indent request for the selected patient.",
        testDataSummary:
          "Cross-user indent request reference. Replace fallback text or dropdown selector with the live element selector.",
        steps: [
          {
            id: "indent-1",
            title: "Open Doctor Consultation module",
            action: "click",
            fallbackText: "Doctor Consultation",
            expectedResult: "Doctor Consultation workspace loads.",
            requiresApproval: false,
            isCritical: true,
          },
          {
            id: "indent-2",
            title: "Open Indent section / panel",
            action: "click",
            fallbackText: "Indent",
            expectedResult: "Indent panel displays request form and dropdown selector.",
            requiresApproval: false,
            isCritical: true,
          },
          {
            id: "indent-3",
            title: "Verify Indent dropdown element is visible and populated",
            action: "assert_visible",
            selector: "select",
            expectedResult: "Doctor indent dropdown is visible and lists pending indent requests created by the other user.",
            requiresApproval: false,
            isCritical: true,
          },
        ],
      },
    ],
  },
  {
    id: "generic-saas",
    label: "SaaS & Admin Console",
    description: "Template for multi-tenant SaaS, CRM, ERP, or admin dashboards.",
    defaultUrl: "https://",
    defaultTenantCode: "",
    industry: "Software as a Service (SaaS)",
    applicationType: "SaaS Application",
    modules: ["Authentication", "Dashboard", "Users & Roles", "Billing & Subscriptions", "Reports", "Settings"],
    workflows: [
      {
        id: "wf-saas-smoke",
        name: "Admin Dashboard & Settings Smoke Flow",
        module: "Dashboard",
        preconditions: "Authorized admin or QA test user logged in.",
        testDataSummary: "Read-only verification across dashboard and settings.",
        steps: [
          {
            id: "saas-1",
            title: "Confirm main dashboard heading visible",
            action: "assert_visible",
            selector: "main, h1, h2",
            expectedResult: "Dashboard loads successfully.",
            requiresApproval: false,
            isCritical: true,
          },
          {
            id: "saas-2",
            title: "Open Settings page",
            action: "click",
            fallbackText: "Settings",
            expectedResult: "Settings module opens cleanly without permission error.",
            requiresApproval: false,
            isCritical: false,
          },
        ],
      },
    ],
  },
  {
    id: "generic-ecommerce",
    label: "E-Commerce & Retail Portal",
    description: "Template for catalog, cart, order management, and checkout apps.",
    defaultUrl: "https://",
    defaultTenantCode: "",
    industry: "E-commerce & Retail",
    applicationType: "E-commerce Platform",
    modules: ["Authentication", "Product Catalog", "Search & Filter", "Shopping Cart", "Orders", "Payments"],
    workflows: [
      {
        id: "wf-ecom-smoke",
        name: "Catalog & Order Queue Verification",
        module: "Orders",
        preconditions: "Authorized merchant or customer test account logged in.",
        testDataSummary: "Safe read-only navigation check.",
        steps: [
          {
            id: "ec-1",
            title: "Verify primary storefront or admin grid renders",
            action: "assert_visible",
            selector: "main, table, [role='grid']",
            expectedResult: "Catalog or order records display properly.",
            requiresApproval: false,
            isCritical: true,
          },
        ],
      },
    ],
  },
];
