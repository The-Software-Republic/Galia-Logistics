/**
 * Utilidades para badges consistentes en toda la aplicación
 * Aplicables a: estados, tipos, modalidades, prioridades, etc.
 */

// Status badges (Bookings, Quotations, Shipments, etc.)
export const STATUS_BADGE: Record<string, string> = {
  // General
  active: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  inactive: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  completed: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  cancelled: "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300",
  archived: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",

  // Bookings
  confirmed: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  tentative: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  quote_required: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",

  // Quotations
  draft: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  sent: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  accepted: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  rejected: "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300",
  expired: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",

  // Shipments
  in_progress: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  delivered: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  delayed: "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300",
  on_hold: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",

  // Invoices
  draft_invoice: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  issued: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  paid: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  overdue: "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300",
  partially_paid: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",

  // Payments
  scheduled: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  processed: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  failed: "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300",
  refunded: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",

  // Transport
  in_transit: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  customs_cleared: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  waiting_customs: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",

  // Containers
  empty: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  loaded: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  returned: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  damaged: "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300",
};

// Mode badges (Routes, Schedules, Shipments)
export const MODE_BADGE: Record<string, string> = {
  SEA: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  AIR: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
  RAIL: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
  ROAD: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  CABOTAGE: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
};

// Priority badges
export const PRIORITY_BADGE: Record<string, string> = {
  low: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  medium: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  high: "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300",
  urgent: "bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-200",
};

// Incoterm badges
export const INCOTERM_BADGE: Record<string, string> = {
  EXW: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  FCA: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  CPT: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
  CIP: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
  DAP: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  DPU: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  DDP: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  FOB: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  CFR: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  CIF: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
};

// Container type badges
export const CONTAINER_TYPE_BADGE: Record<string, string> = {
  "20ft": "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  "40ft": "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
  "40hc": "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  "45hc": "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
};

// Document type badges
export const DOCUMENT_BADGE: Record<string, string> = {
  MBL: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  HBL: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
  AWB: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
  CMR: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  RAIL: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  SI: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  INV: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  // Containers
  planned: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
  empty_released: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  loaded: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
  gated_in: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  on_board: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
  discharged: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
  returned: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",

  // Bill of Lading release statuses
  original_pending: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
  original_released: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  surrendered: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  telex_released: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
  sea_waybill: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
};

// Helpers
export function getBadgeClass(status: string, type: 'status' | 'mode' | 'priority' | 'incoterm' | 'container' | 'document' = 'status'): string {
  const maps: Record<string, Record<string, string>> = {
    status: STATUS_BADGE,
    mode: MODE_BADGE,
    priority: PRIORITY_BADGE,
    incoterm: INCOTERM_BADGE,
    container: CONTAINER_TYPE_BADGE,
    document: DOCUMENT_BADGE,
  };
  return maps[type][status] || "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300";
}

export function formatStatus(status: string): string {
  return status
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
