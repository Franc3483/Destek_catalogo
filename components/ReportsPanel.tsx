"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Flag,
  Check,
  AlertCircle,
  Pencil,
  ExternalLink,
} from "lucide-react";
import { dismissProductReport } from "@/lib/actions/reports";
import type { ReportReason } from "@/lib/reports";

export interface AdminReportItem {
  id: number;
  product_id: string;
  product_title: string;
  product_slug: string;
  reason: ReportReason;
  note: string | null;
  created_at: string;
}

const REASON_LABELS: Record<
  ReportReason,
  { label: string; badgeClass: string }
> = {
  link_error: {
    label: "Link con error",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
  price_changed: {
    label: "Precio cambió",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  inactive: {
    label: "Ya no está activo",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export default function ReportsPanel({
  reports,
}: {
  reports: AdminReportItem[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleDismiss(id: number) {
    setError(null);
    startTransition(async () => {
      const res = await dismissProductReport(id);
      if (!res.success) {
        setError(res.error || "No se pudo marcar como resuelto.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Flag className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Reportes de visitantes
            </h2>
            <p className="text-sm text-slate-500">
              Avisos sobre enlaces rotos, cambios de precio o publicaciones inactivas.
            </p>
          </div>
        </div>
        <span
          className={`text-xs font-semibold px-3 py-1 rounded-full self-start sm:self-auto ${
            reports.length > 0
              ? "bg-amber-100 text-amber-800"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {reports.length}{" "}
          {reports.length === 1 ? "pendiente" : "pendientes"}
        </span>
      </div>

      {error && (
        <div className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {reports.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500">
          No hay reportes pendientes de revisión.
        </div>
      ) : (
        <div
          className={`divide-y divide-slate-100 ${
            isPending ? "opacity-70 transition-opacity" : ""
          }`}
        >
          {reports.map((report) => {
            const meta = REASON_LABELS[report.reason];
            return (
              <div
                key={report.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-bold rounded-full border ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <span className="font-semibold text-sm text-slate-900 truncate">
                      {report.product_title}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(report.created_at).toLocaleString("es-MX", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>
                  {report.note && (
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200/70 rounded-lg px-2.5 py-1.5 inline-block">
                      &ldquo;{report.note}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/go/${report.product_slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 bg-slate-100 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Probar link
                  </Link>
                  <Link
                    href={`/admin/products/${report.product_id}/edit`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Editar
                  </Link>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDismiss(report.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Resuelto
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
