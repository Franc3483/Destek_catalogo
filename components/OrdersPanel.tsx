"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  Mail,
  MessageCircle,
  Phone,
  MapPin,
  Trash2,
  Save,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Store,
  User,
} from "lucide-react";
import {
  updateOrderRequest,
  deleteOrderRequest,
} from "@/lib/actions/orders";
import {
  ORDER_STATUS_LIST,
  ORDER_STATUS_META,
  buildCustomerMailtoHref,
  buildCustomerWhatsAppHref,
  type AdminOrderRequest,
  type OrderStatus,
} from "@/lib/orders";
import { formatPrice } from "@/lib/format";

interface OrdersPanelProps {
  orders: AdminOrderRequest[];
  tableMissing?: boolean;
}

export default function OrdersPanel({
  orders,
  tableMissing = false,
}: OrdersPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const o of orders) {
      initial[o.id] = o.quote_notes || "";
    }
    return initial;
  });
  const [savedId, setSavedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered =
    statusFilter === "all"
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  const pendingCount = orders.filter((o) => o.status === "pending").length;

  function handleStatusChange(order: AdminOrderRequest, nextStatus: OrderStatus) {
    setActionError(null);
    setSavedId(null);
    startTransition(async () => {
      const res = await updateOrderRequest(
        order.id,
        nextStatus,
        draftNotes[order.id] ?? order.quote_notes ?? ""
      );
      if (!res.success) {
        setActionError(res.error || "No se pudo cambiar el estado.");
        return;
      }
      setSavedId(order.id);
      router.refresh();
    });
  }

  function handleSaveNotes(order: AdminOrderRequest) {
    setActionError(null);
    setSavedId(null);
    startTransition(async () => {
      const res = await updateOrderRequest(
        order.id,
        order.status,
        draftNotes[order.id] ?? ""
      );
      if (!res.success) {
        setActionError(res.error || "No se pudo guardar la nota.");
        return;
      }
      setSavedId(order.id);
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    if (!confirm("¿Eliminar esta solicitud de pedido?")) return;
    setActionError(null);
    startTransition(async () => {
      const res = await deleteOrderRequest(id);
      if (!res.success) {
        setActionError(res.error || "No se pudo eliminar el pedido.");
        return;
      }
      router.refresh();
    });
  }

  function formatDate(iso: string) {
    try {
      return new Intl.DateTimeFormat("es-MX", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  return (
    <div
      id="pedidos"
      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
    >
      <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Solicitudes de pedido y cotización
            </h2>
            <p className="text-sm text-slate-500">
              Pedidos de vendedores independientes. Contacta al cliente para enviar
              disponibilidad, costo de envío y seguimiento (sin pago en la página).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {pendingCount > 0 && (
            <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
              {pendingCount}{" "}
              {pendingCount === 1 ? "pendiente" : "pendientes"}
            </span>
          )}
          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
            {orders.length} {orders.length === 1 ? "pedido" : "pedidos"}
          </span>
        </div>
      </div>

      {tableMissing && (
        <div className="m-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Falta crear la tabla <code>order_requests</code> en Supabase.
            Ejecuta <code>sql/add-order-requests.sql</code> en el SQL Editor
            para activar el seguimiento de pedidos.
          </span>
        </div>
      )}

      {actionError && (
        <div className="m-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {!tableMissing && orders.length > 0 && (
        <div className="px-6 py-3 border-b border-slate-100 bg-slate-50/60 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
              statusFilter === "all"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
            }`}
          >
            Todos ({orders.length})
          </button>
          {ORDER_STATUS_LIST.map((st) => {
            const count = orders.filter((o) => o.status === st).length;
            if (count === 0) return null;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  statusFilter === st
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {ORDER_STATUS_META[st].label} ({count})
              </button>
            );
          })}
        </div>
      )}

      {!tableMissing && filtered.length === 0 ? (
        <div className="p-10 text-center text-slate-500">
          <ClipboardList className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
          <p className="text-sm font-medium text-slate-700">
            {orders.length === 0
              ? "Aún no hay solicitudes de pedido"
              : "No hay pedidos en este estado"}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Cuando un cliente solicite un producto de vendedor independiente,
            aparecerá aquí para que le des seguimiento.
          </p>
        </div>
      ) : (
        <div className={`divide-y divide-slate-100 ${isPending ? "opacity-75" : ""}`}>
          {filtered.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            const mailto = buildCustomerMailtoHref(order);
            const whatsapp = buildCustomerWhatsAppHref(order);
            const refPrice = formatPrice(order.product_price_ref, order.currency);
            const noteValue = draftNotes[order.id] ?? order.quote_notes ?? "";

            return (
              <div key={order.id} className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  {/* Info del producto y cliente */}
                  <div className="space-y-2.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatDate(order.created_at)}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        #{order.id.slice(0, 8)}
                      </span>
                    </div>

                    <div>
                      <p className="font-bold text-slate-900 text-sm sm:text-base">
                        {order.quantity}×{" "}
                        {order.product_id ? (
                          <Link
                            href={`/admin/products/${order.product_id}/edit`}
                            className="hover:text-blue-600 underline decoration-slate-300 underline-offset-2"
                          >
                            {order.product_title}
                          </Link>
                        ) : (
                          order.product_title
                        )}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                        {refPrice && (
                          <span>
                            Precio ref.:{" "}
                            <strong className="text-slate-700">
                              {refPrice} {order.currency}
                            </strong>
                          </span>
                        )}
                        {order.seller_store && (
                          <span className="inline-flex items-center gap-1 text-teal-700 font-medium">
                            <Store className="w-3.5 h-3.5" />
                            {order.seller_store}
                          </span>
                        )}
                        {order.seller_email && (
                          <span className="text-slate-500">
                            (Proveedor: {order.seller_email})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Datos del cliente */}
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5 text-xs text-slate-700">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                          <User className="w-3.5 h-3.5 text-slate-500" />
                          {order.customer_name}
                        </span>
                        {order.customer_email && (
                          <span className="inline-flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-blue-600" />
                            <span className="select-all">{order.customer_email}</span>
                          </span>
                        )}
                        {order.customer_phone && (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="select-all">{order.customer_phone}</span>
                          </span>
                        )}
                        {order.shipping_zone && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-rose-500" />
                            Envío: {order.shipping_zone}
                          </span>
                        )}
                      </div>
                      {order.notes && (
                        <p className="text-slate-600 pt-1 border-t border-slate-200/70 whitespace-pre-line">
                          <strong className="text-slate-700">Nota del cliente:</strong>{" "}
                          {order.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Controles de estado y contacto directo */}
                  <div className="flex flex-col gap-2.5 lg:w-60 shrink-0">
                    <div className="flex items-center gap-2">
                      <select
                        aria-label="Cambiar estado del pedido"
                        value={order.status}
                        disabled={isPending}
                        onChange={(e) =>
                          handleStatusChange(order, e.target.value as OrderStatus)
                        }
                        className="flex-1 px-3 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                      >
                        {ORDER_STATUS_LIST.map((st) => (
                          <option key={st} value={st}>
                            {ORDER_STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDelete(order.id)}
                        title="Eliminar pedido"
                        className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {mailto && (
                        <a
                          href={mailto}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          Correo
                        </a>
                      )}
                      {whatsapp && (
                        <a
                          href={whatsapp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                      )}
                      {order.customer_phone && !whatsapp && (
                        <a
                          href={`tel:${order.customer_phone}`}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          Llamar
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Nota interna de presupuesto / envío */}
                <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
                  <div className="flex-1">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Nota de presupuesto / envío / seguimiento (solo admin)
                    </label>
                    <input
                      type="text"
                      value={noteValue}
                      onChange={(e) =>
                        setDraftNotes((prev) => ({
                          ...prev,
                          [order.id]: e.target.value,
                        }))
                      }
                      placeholder="Ej. Envío $150, total cotizado $1,450. Enviado presupuesto el lunes..."
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleSaveNotes(order)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors shrink-0"
                  >
                    {isPending ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : savedId === order.id ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    {savedId === order.id ? "Guardado" : "Guardar nota"}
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
