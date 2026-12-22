import React, { useState } from "react";
import { FileText, Download, FileSpreadsheet, Bug, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { TestSession } from "../types";
import jsPDF from "jspdf";
import Papa from "papaparse";

interface ReportsViewProps {
  session: TestSession;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ session }) => {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const downloadBlobEndpoint = async (endpoint: string, filename: string, key: string) => {
    setBusyKey(key);
    setStatusMessage(null);
    try {
      const response = await fetch(endpoint);
      if (!response.ok) {
        throw new Error(`Export failed (HTTP ${response.status}).`);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setStatusMessage({ type: "success", text: `Downloaded ${filename}` });
    } catch (err: any) {
      setStatusMessage({ type: "error", text: err?.message || "Unable to download report." });
    } finally {
      setBusyKey(null);
    }
  };

  const downloadExcelWorkbook = () =>
    downloadBlobEndpoint(
      `/api/tests/${session.id}/export-excel`,
      `TestPilot_AI_Master_${session.id}.xlsx`,
      "master-xlsx"
    );

  const downloadBugReportWorkbook = () =>
    downloadBlobEndpoint(
      `/api/tests/${session.id}/export-bugs-excel`,
      `TestPilot_AI_Bugs_${session.id}.xlsx`,
      "bugs-xlsx"
    );

  const downloadPDFReport = () => {
    setBusyKey("pdf");
    setStatusMessage(null);
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const maxWidth = pageWidth - 32;
      let y = 20;

      const ensureSpace = (needed = 16) => {
        if (y + needed > 280) {
          doc.addPage();
          y = 20;
        }
      };

      const addWrapped = (text: string, x = 16, lineHeight = 6) => {
        const lines = doc.splitTextToSize(text, maxWidth - (x - 16));
        lines.forEach((line: string) => {
          ensureSpace(lineHeight + 2);
          doc.text(line, x, y);
          y += lineHeight;
        });
      };

      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("TestPilot AI - Executive QA Report", 16, y);
      y += 10;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      addWrapped(`Project: ${session.assignment.projectName}`);
      addWrapped(`Session ID: ${session.id}`);
      addWrapped(`Industry: ${session.industry} | Application Type: ${session.applicationType}`);
      addWrapped(`Target URL: ${session.url}`);
      addWrapped(`Lead Tester: ${session.assignment.testerName} | Cycle: ${session.assignment.testingCycle}`);
      addWrapped(
        `Summary: ${session.stats.totalTestCases} Test Cases | ${session.stats.passed} Passed | ${session.stats.failed} Failed | ${session.stats.blocked} Blocked | Pass Rate: ${session.stats.passRate}%`
      );
      y += 6;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      ensureSpace(12);
      doc.text("Module Summary", 16, y);
      y += 7;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      session.moduleSummary.forEach((mod) => {
        addWrapped(
          `${mod.moduleID} - ${mod.moduleName}: ${mod.passed}/${mod.total} Passed (${mod.failed} Failed, ${mod.blocked} Blocked, ${mod.pending} Pending)`,
          20
        );
      });

      y += 6;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      ensureSpace(12);
      doc.text(`Confirmed Defects (${session.bugs.length})`, 16, y);
      y += 7;
      doc.setFontSize(10);
      if (session.bugs.length === 0) {
        doc.setFont("helvetica", "normal");
        addWrapped("No defects logged for this session.", 20);
      } else {
        session.bugs.forEach((bug) => {
          ensureSpace(20);
          doc.setFont("helvetica", "bold");
          addWrapped(`${bug.id}: ${bug.title}`, 16);
          doc.setFont("helvetica", "normal");
          addWrapped(`Module: ${bug.module} | Severity: ${bug.severity} | Status: ${bug.status}`, 20);
          addWrapped(`Suggested Fix: ${bug.suggestedFix}`, 20);
          y += 3;
        });
      }

      const filename = `TestPilot_AI_Report_${session.id}.pdf`;
      doc.save(filename);
      setStatusMessage({ type: "success", text: `Downloaded ${filename}` });
    } catch (err: any) {
      setStatusMessage({ type: "error", text: err?.message || "Unable to generate PDF report." });
    } finally {
      setBusyKey(null);
    }
  };

  const downloadCSVReport = () => {
    setBusyKey("csv");
    setStatusMessage(null);
    try {
      const csv = Papa.unparse(session.testCases);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const filename = `TestPilot_AI_18Column_TestCases_${session.id}.csv`;
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setStatusMessage({ type: "success", text: `Downloaded ${filename}` });
    } catch (err: any) {
      setStatusMessage({ type: "error", text: err?.message || "Unable to generate CSV export." });
    } finally {
      setBusyKey(null);
    }
  };

  const cards = [
    {
      key: "master-xlsx",
      title: "Master 6-Sheet Workbook",
      format: ".xlsx",
      icon: FileSpreadsheet,
      iconColor: "text-emerald-700 dark:text-emerald-400",
      description:
        "Complete workbook with Test Cases (exact 18 columns), Project Information, Module Summary, Requirements Traceability, Execution Summary, and Defect Summary.",
      buttonLabel: "Download Master Excel",
      onClick: downloadExcelWorkbook,
    },
    {
      key: "bugs-xlsx",
      title: "Defect Report Workbook",
      format: ".xlsx",
      icon: Bug,
      iconColor: "text-amber-700 dark:text-amber-400",
      description:
        "Dedicated defect register including bug IDs, modules, severity, priority, status, reproduction steps, expected vs. actual results, and suggested fixes.",
      buttonLabel: "Download Bug Report",
      onClick: downloadBugReportWorkbook,
    },
    {
      key: "pdf",
      title: "Executive Summary Report",
      format: ".pdf",
      icon: FileText,
      iconColor: "text-rose-600 dark:text-rose-400",
      description:
        "Formatted executive PDF covering project scope, module pass rates, and detailed defect summaries ready for stakeholder sign-off.",
      buttonLabel: "Download PDF Report",
      onClick: downloadPDFReport,
    },
    {
      key: "csv",
      title: "Standardized Test Cases",
      format: ".csv",
      icon: FileText,
      iconColor: "text-accent-ink",
      description:
        "Raw UTF-8 CSV export containing all 18 standardized test management columns for Jira, Azure DevOps, or TestRail import.",
      buttonLabel: "Download CSV Export",
      onClick: downloadCSVReport,
    },
  ];

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="border-b border-line pb-5">
        <h2 className="text-2xl font-bold text-ink tracking-tight">Reports & Workbook Exports</h2>
        <p className="text-sm text-ink-muted mt-1">
          Export structured QA deliverables for{" "}
          <span className="text-accent-ink font-medium">{session.assignment.projectName}</span>{" "}
          <span className="font-mono text-ink-muted">({session.id})</span>.
        </p>
      </div>

      {/* Snapshot Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-surface border border-line rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-line">
        <div className="p-5">
          <div className="text-xs text-ink-muted uppercase tracking-wider">Test Cases</div>
          <div className="text-2xl font-bold font-mono text-ink tabular-nums mt-1">
            {session.testCases.length}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-ink-muted uppercase tracking-wider">Modules</div>
          <div className="text-2xl font-bold font-mono text-ink tabular-nums mt-1">
            {session.moduleSummary.length}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-ink-muted uppercase tracking-wider">Requirements</div>
          <div className="text-2xl font-bold font-mono text-ink tabular-nums mt-1">
            {session.requirementsTraceability.length}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-ink-muted uppercase tracking-wider">Logged Bugs</div>
          <div className="text-2xl font-bold font-mono text-amber-700 dark:text-amber-400 tabular-nums mt-1">
            {session.bugs.length}
          </div>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`px-4 py-3 rounded-lg text-xs flex items-center gap-2 border ${
            statusMessage.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
              : "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          const isBusy = busyKey === card.key;
          return (
            <div
              key={card.key}
              className="bg-surface border border-line p-6 rounded-xl flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-lg bg-canvas border border-line flex items-center justify-center">
                    <Icon className={`w-5 h-5 ${card.iconColor}`} />
                  </div>
                  <span className="text-xs font-mono text-ink-muted">{card.format}</span>
                </div>
                <h3 className="text-base font-semibold text-ink">{card.title}</h3>
                <p className="text-xs text-ink-muted leading-relaxed">{card.description}</p>
              </div>
              <button
                type="button"
                onClick={card.onClick}
                disabled={isBusy}
                className="w-full h-10 flex items-center justify-center gap-2 px-4 bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>{isBusy ? "Preparing Download..." : card.buttonLabel}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
