export type OrderStatus =
  | "pending"
  | "contacted"
  | "quoted"
  | "completed"
  | "cancelled";

export const ORDER_STATUS_LIST: OrderStatus[] = [
  "pending",
  "contacted",
  "quoted",
  "completed",
  "cancelled",
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: "Pendiente",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  contacted: {
    label: "Contactado",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
  },
  quoted: {
    label: "Cotizado",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200",
  },
  completed: {
    label: "Completado",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  cancelled: {
    label: "Cancelado",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export interface AdminOrderRequest {
  id: string;
  product_id: string | null;
  product_title: string;
  product_price_ref: number | null;
  currency: string;
  seller_store: string | null;
  seller_email: string | null;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  quantity: number;
  shipping_zone: string | null;
  notes: string | null;
  status: OrderStatus;
  quote_notes: string | null;
  created_at: string;
  updated_at: string;
}

export function isOrderRequestProduct(product: {
  store_name?: string | null;
  contact_email?: string | null;
  affiliate_url?: string | null;
}): boolean {
  const hasUrl = Boolean(product.affiliate_url && product.affiliate_url.trim());
  const hasEmail = Boolean(product.contact_email && product.contact_email.trim());
  const isIndep = Boolean(
    product.store_name &&
      product.store_name.toLowerCase().includes("independiente")
  );
  return isIndep || hasEmail || !hasUrl;
}

export function buildCustomerMailtoHref(order: {
  customer_name: string;
  customer_email: string | null;
  product_title: string;
  quantity: number;
  shipping_zone?: string | null;
}): string | null {
  const email = order.customer_email?.trim();
  if (!email) return null;
  const subject = `Cotización de tu pedido: ${order.product_title}`;
  const shippingLine = order.shipping_zone
    ? ` para envío a ${order.shipping_zone}`
    : "";
  const body = `Hola ${order.customer_name},\n\nGracias por tu solicitud de ${order.quantity} unidad(es) de "${order.product_title}"${shippingLine}.\n\nTe comparto la disponibilidad y el presupuesto (incluyendo costo de envío):\n- Disponibilidad: \n- Precio producto: \n- Costo de envío: \n- Total: \n\nQuedo atento a tu confirmación para continuar con el seguimiento.\n\nSaludos,\nDESTEK Soluciones`;
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}

export function buildCustomerWhatsAppHref(order: {
  customer_name: string;
  customer_phone: string | null;
  product_title: string;
  quantity: number;
}): string | null {
  const raw = order.customer_phone?.replace(/\D/g, "") || "";
  if (raw.length < 10) return null;
  const phone = raw.length === 10 ? `52${raw}` : raw;
  const text = `Hola ${order.customer_name}, te escribo de DESTEK Soluciones sobre tu solicitud de ${order.quantity}x "${order.product_title}". Te comparto disponibilidad y presupuesto con envío.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
