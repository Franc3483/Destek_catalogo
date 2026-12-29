import { Globe, MapPin, AlertCircle } from "lucide-react";
import type { ClickGeoSummary } from "@/lib/geo";

interface ClickLocationsPanelProps {
  summary: ClickGeoSummary;
  columnsMissing?: boolean;
}

export default function ClickLocationsPanel({
  summary,
  columnsMissing = false,
}: ClickLocationsPanelProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Ubicación de los clics
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              País y ciudad aproximada detectados por Vercel (no se guardan IPs personales).
            </p>
          </div>
        </div>
        <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full self-start sm:self-auto">
          {summary.totalTracked.toLocaleString("es-MX")}{" "}
          {summary.totalTracked === 1 ? "clic ubicado" : "clics ubicados"}
        </span>
      </div>

      {columnsMissing ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Faltan las columnas <code>country</code>, <code>region</code> y{" "}
            <code>city</code> en <code>click_events</code>. Ejecuta{" "}
            <code>sql/add-click-geo.sql</code> en el SQL Editor de Supabase para
            empezar a registrar la ubicación de los clics.
          </span>
        </div>
      ) : summary.totalTracked === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-slate-500">
          <MapPin className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700">
            Aún no hay clics con ubicación registrada
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Los nuevos clics que entren por tu sitio en Vercel mostrarán aquí el
            país y la ciudad.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Países */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              Por país
            </h3>
            <div className="space-y-2.5">
              {summary.countries.map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 truncate">
                      {item.label}
                    </span>
                    <span className="text-slate-500 font-medium shrink-0">
                      {item.count} ({item.percent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${Math.max(item.percent, 3)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ciudades */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              Por ciudad
            </h3>
            <div className="space-y-2.5">
              {summary.cities.map((item) => (
                <div key={`${item.label}-${item.sublabel || ""}`} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 truncate">
                      <span className="font-semibold text-slate-800">
                        {item.label}
                      </span>
                      {item.sublabel && (
                        <span className="text-slate-400 ml-1.5">
                          · {item.sublabel}
                        </span>
                      )}
                    </div>
                    <span className="text-slate-500 font-medium shrink-0">
                      {item.count} ({item.percent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${Math.max(item.percent, 3)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
