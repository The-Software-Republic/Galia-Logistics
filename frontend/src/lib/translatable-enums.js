import { useMemo } from "react";
import { FileText, Clock, DollarSign, AlertTriangle, X, CheckCircle, AlertCircle, Shield, ShieldCheck, ShieldAlert, TrendingDown, TrendingUp, Package, Plane, Waves, Truck, Train, Landmark, Users, User, Building2, Briefcase, Headphones, BarChart3, Cog, } from "lucide-react";
// ============================================================================
// ENUM TYPES
// ============================================================================
export var InvoiceStatus;
(function (InvoiceStatus) {
    InvoiceStatus["DRAFT"] = "DRAFT";
    InvoiceStatus["SENT"] = "SENT";
    InvoiceStatus["PAID"] = "PAID";
    InvoiceStatus["OVERDUE"] = "OVERDUE";
    InvoiceStatus["PARTIALLY_PAID"] = "PARTIALLY_PAID";
    InvoiceStatus["CANCELLED"] = "CANCELLED";
    InvoiceStatus["REFUNDED"] = "REFUNDED";
})(InvoiceStatus || (InvoiceStatus = {}));
export var BookingStatus;
(function (BookingStatus) {
    BookingStatus["DRAFT"] = "DRAFT";
    BookingStatus["CONFIRMED"] = "CONFIRMED";
    BookingStatus["COMPLETED"] = "COMPLETED";
    BookingStatus["CANCELLED"] = "CANCELLED";
    BookingStatus["PENDING_CONFIRMATION"] = "PENDING_CONFIRMATION";
    BookingStatus["SHIPPED"] = "SHIPPED";
    BookingStatus["DELIVERED"] = "DELIVERED";
})(BookingStatus || (BookingStatus = {}));
export var ShippingInstructionStatus;
(function (ShippingInstructionStatus) {
    ShippingInstructionStatus["DRAFT"] = "draft";
    ShippingInstructionStatus["RECEIVED"] = "received";
    ShippingInstructionStatus["UNDER_REVIEW"] = "under_review";
    ShippingInstructionStatus["SUBMITTED"] = "submitted";
    ShippingInstructionStatus["ACCEPTED"] = "accepted";
    ShippingInstructionStatus["CANCELLED"] = "cancelled";
})(ShippingInstructionStatus || (ShippingInstructionStatus = {}));
export var RiskLevel;
(function (RiskLevel) {
    RiskLevel["LOW"] = "LOW";
    RiskLevel["MEDIUM"] = "MEDIUM";
    RiskLevel["HIGH"] = "HIGH";
    RiskLevel["CRITICAL"] = "CRITICAL";
})(RiskLevel || (RiskLevel = {}));
export var TransportMode;
(function (TransportMode) {
    TransportMode["AIR"] = "AIR";
    TransportMode["OCEAN"] = "OCEAN";
    TransportMode["LAND"] = "LAND";
    TransportMode["RAIL"] = "RAIL";
    TransportMode["MULTIMODAL"] = "MULTIMODAL";
    TransportMode["SEA"] = "SEA";
    TransportMode["TRUCK"] = "TRUCK";
    TransportMode["TRAIN"] = "TRAIN";
    TransportMode["PLANE"] = "PLANE";
})(TransportMode || (TransportMode = {}));
export var Position;
(function (Position) {
    Position["IMPORT"] = "IMPORT";
    Position["EXPORT"] = "EXPORT";
    Position["DOCUMENTATION"] = "DOCUMENTATION";
    Position["PRICING"] = "PRICING";
    Position["COMMERCIAL"] = "COMMERCIAL";
    Position["MANAGEMENT"] = "MANAGEMENT";
    Position["MARKETING"] = "MARKETING";
    Position["IT"] = "IT";
    Position["OPERATIONS"] = "OPERATIONS";
    Position["CUSTOMER_SERVICE"] = "CUSTOMER_SERVICE";
    Position["FINANCE"] = "FINANCE";
    Position["CUSTOMS"] = "CUSTOMS";
    Position["LOGISTICS"] = "LOGISTICS";
    Position["COMPLIANCE"] = "COMPLIANCE";
    Position["ADMIN"] = "ADMIN";
})(Position || (Position = {}));
export var Role;
(function (Role) {
    Role["ALL"] = "ALL";
    Role["CUSTOMER"] = "CUSTOMER";
    Role["SHIPPER"] = "SHIPPER";
    Role["CONSIGNEE"] = "CONSIGNEE";
    Role["CARRIER"] = "CARRIER";
    Role["AGENT"] = "AGENT";
    Role["WAREHOUSE"] = "WAREHOUSE";
    Role["SUPPLIER"] = "SUPPLIER";
    Role["ADMIN"] = "ADMIN";
    Role["MANAGER"] = "MANAGER";
    Role["USER"] = "USER";
    Role["GUEST"] = "GUEST";
})(Role || (Role = {}));
// ============================================================================
// CONFIG DEFINITIONS
// ============================================================================
const createInvoiceStatusConfig = () => ({
    [InvoiceStatus.DRAFT]: {
        label: "Draft",
        labelEs: "Borrador",
        color: "text-gray-600",
        backgroundColor: "bg-gray-50",
        variant: "secondary",
        icon: FileText,
    },
    [InvoiceStatus.SENT]: {
        label: "Sent",
        labelEs: "Enviada",
        color: "text-blue-600",
        backgroundColor: "bg-blue-50",
        variant: "default",
        icon: Clock,
    },
    [InvoiceStatus.PAID]: {
        label: "Paid",
        labelEs: "Pagada",
        color: "text-emerald-600",
        backgroundColor: "bg-emerald-50",
        variant: "success",
        icon: DollarSign,
    },
    [InvoiceStatus.OVERDUE]: {
        label: "Overdue",
        labelEs: "Vencida",
        color: "text-red-600",
        backgroundColor: "bg-red-50",
        variant: "danger",
        icon: AlertTriangle,
    },
    [InvoiceStatus.PARTIALLY_PAID]: {
        label: "Partially Paid",
        labelEs: "Parcialmente pagada",
        color: "text-amber-600",
        backgroundColor: "bg-amber-50",
        variant: "warning",
        icon: DollarSign,
    },
    [InvoiceStatus.CANCELLED]: {
        label: "Cancelled",
        labelEs: "Cancelada",
        color: "text-red-600",
        backgroundColor: "bg-red-50",
        variant: "destructive",
        icon: X,
    },
    [InvoiceStatus.REFUNDED]: {
        label: "Refunded",
        labelEs: "Reembolsada",
        color: "text-purple-600",
        backgroundColor: "bg-purple-50",
        variant: "default",
        icon: TrendingDown,
    },
});
const createBookingStatusConfig = () => ({
    [BookingStatus.DRAFT]: {
        label: "Draft",
        labelEs: "Borrador",
        color: "text-gray-600",
        backgroundColor: "bg-gray-50",
        variant: "secondary",
        icon: FileText,
    },
    [BookingStatus.CONFIRMED]: {
        label: "Confirmed",
        labelEs: "Confirmada",
        color: "text-emerald-600",
        backgroundColor: "bg-emerald-50",
        variant: "success",
        icon: CheckCircle,
    },
    [BookingStatus.COMPLETED]: {
        label: "Completed",
        labelEs: "Completada",
        color: "text-blue-600",
        backgroundColor: "bg-blue-50",
        variant: "default",
        icon: CheckCircle,
    },
    [BookingStatus.CANCELLED]: {
        label: "Cancelled",
        labelEs: "Cancelada",
        color: "text-red-600",
        backgroundColor: "bg-red-50",
        variant: "destructive",
        icon: X,
    },
    [BookingStatus.PENDING_CONFIRMATION]: {
        label: "Pending Confirmation",
        labelEs: "Pendiente de confirmación",
        color: "text-amber-600",
        backgroundColor: "bg-amber-50",
        variant: "warning",
        icon: AlertCircle,
    },
    [BookingStatus.SHIPPED]: {
        label: "Shipped",
        labelEs: "Enviada",
        color: "text-cyan-600",
        backgroundColor: "bg-cyan-50",
        variant: "default",
        icon: Package,
    },
    [BookingStatus.DELIVERED]: {
        label: "Delivered",
        labelEs: "Entregada",
        color: "text-emerald-600",
        backgroundColor: "bg-emerald-50",
        variant: "success",
        icon: CheckCircle,
    },
});
const createShippingInstructionStatusConfig = () => ({
    [ShippingInstructionStatus.DRAFT]: {
        label: "Draft",
        labelEs: "Borrador",
        color: "text-gray-600",
        backgroundColor: "bg-gray-50",
        variant: "secondary",
        icon: FileText,
    },
    [ShippingInstructionStatus.RECEIVED]: {
        label: "Received",
        labelEs: "Recibida",
        color: "text-blue-600",
        backgroundColor: "bg-blue-50",
        variant: "default",
        icon: CheckCircle,
    },
    [ShippingInstructionStatus.UNDER_REVIEW]: {
        label: "Under review",
        labelEs: "En revisión",
        color: "text-amber-600",
        backgroundColor: "bg-amber-50",
        variant: "warning",
        icon: AlertCircle,
    },
    [ShippingInstructionStatus.SUBMITTED]: {
        label: "Submitted",
        labelEs: "Enviada",
        color: "text-cyan-600",
        backgroundColor: "bg-cyan-50",
        variant: "default",
        icon: CheckCircle,
    },
    [ShippingInstructionStatus.ACCEPTED]: {
        label: "Accepted",
        labelEs: "Aceptada",
        color: "text-emerald-600",
        backgroundColor: "bg-emerald-50",
        variant: "success",
        icon: CheckCircle,
    },
    [ShippingInstructionStatus.CANCELLED]: {
        label: "Cancelled",
        labelEs: "Cancelada",
        color: "text-red-600",
        backgroundColor: "bg-red-50",
        variant: "destructive",
        icon: X,
    },
});
const createRiskLevelConfig = () => ({
    [RiskLevel.LOW]: {
        label: "Low",
        labelEs: "Bajo",
        color: "text-emerald-600",
        backgroundColor: "bg-emerald-50",
        variant: "success",
        icon: ShieldCheck,
    },
    [RiskLevel.MEDIUM]: {
        label: "Medium",
        labelEs: "Medio",
        color: "text-amber-600",
        backgroundColor: "bg-amber-50",
        variant: "warning",
        icon: Shield,
    },
    [RiskLevel.HIGH]: {
        label: "High",
        labelEs: "Alto",
        color: "text-red-600",
        backgroundColor: "bg-red-50",
        variant: "danger",
        icon: ShieldAlert,
    },
    [RiskLevel.CRITICAL]: {
        label: "Critical",
        labelEs: "Crítico",
        color: "text-red-700",
        backgroundColor: "bg-red-100",
        variant: "destructive",
        icon: AlertTriangle,
    },
});
const createTransportModeConfig = () => ({
    [TransportMode.AIR]: {
        label: "Air",
        labelEs: "Aéreo",
        color: "text-sky-600",
        backgroundColor: "bg-sky-50",
        variant: "default",
        icon: Plane,
    },
    [TransportMode.OCEAN]: {
        label: "Ocean",
        labelEs: "Marítimo",
        color: "text-cyan-600",
        backgroundColor: "bg-cyan-50",
        variant: "default",
        icon: Waves,
    },
    [TransportMode.SEA]: {
        label: "Sea",
        labelEs: "Marítimo",
        color: "text-cyan-600",
        backgroundColor: "bg-cyan-50",
        variant: "default",
        icon: Waves,
    },
    [TransportMode.LAND]: {
        label: "Land",
        labelEs: "Terrestre",
        color: "text-amber-600",
        backgroundColor: "bg-amber-50",
        variant: "warning",
        icon: Truck,
    },
    [TransportMode.TRUCK]: {
        label: "Truck",
        labelEs: "Camión",
        color: "text-amber-600",
        backgroundColor: "bg-amber-50",
        variant: "warning",
        icon: Truck,
    },
    [TransportMode.RAIL]: {
        label: "Rail",
        labelEs: "Ferroviario",
        color: "text-slate-600",
        backgroundColor: "bg-slate-50",
        variant: "secondary",
        icon: Train,
    },
    [TransportMode.TRAIN]: {
        label: "Train",
        labelEs: "Tren",
        color: "text-slate-600",
        backgroundColor: "bg-slate-50",
        variant: "secondary",
        icon: Train,
    },
    [TransportMode.PLANE]: {
        label: "Plane",
        labelEs: "Avión",
        color: "text-sky-600",
        backgroundColor: "bg-sky-50",
        variant: "default",
        icon: Plane,
    },
    [TransportMode.MULTIMODAL]: {
        label: "Multimodal",
        labelEs: "Multimodal",
        color: "text-purple-600",
        backgroundColor: "bg-purple-50",
        variant: "default",
        icon: TrendingUp,
    },
});
const createPositionConfig = () => ({
    [Position.IMPORT]: {
        label: "Import",
        labelEs: "Importación",
        color: "text-blue-600",
        backgroundColor: "bg-blue-50",
        variant: "default",
        icon: TrendingDown,
    },
    [Position.EXPORT]: {
        label: "Export",
        labelEs: "Exportación",
        color: "text-emerald-600",
        backgroundColor: "bg-emerald-50",
        variant: "success",
        icon: TrendingUp,
    },
    [Position.DOCUMENTATION]: {
        label: "Documentation",
        labelEs: "Documentación",
        color: "text-slate-600",
        backgroundColor: "bg-slate-50",
        variant: "secondary",
        icon: FileText,
    },
    [Position.PRICING]: {
        label: "Pricing",
        labelEs: "Precios",
        color: "text-purple-600",
        backgroundColor: "bg-purple-50",
        variant: "default",
        icon: DollarSign,
    },
    [Position.COMMERCIAL]: {
        label: "Commercial",
        labelEs: "Comercial",
        color: "text-orange-600",
        backgroundColor: "bg-orange-50",
        variant: "warning",
        icon: Briefcase,
    },
    [Position.MANAGEMENT]: {
        label: "Management",
        labelEs: "Gestión",
        color: "text-red-600",
        backgroundColor: "bg-red-50",
        variant: "destructive",
        icon: BarChart3,
    },
    [Position.MARKETING]: {
        label: "Marketing",
        labelEs: "Marketing",
        color: "text-pink-600",
        backgroundColor: "bg-pink-50",
        variant: "default",
        icon: TrendingUp,
    },
    [Position.IT]: {
        label: "IT",
        labelEs: "TI",
        color: "text-indigo-600",
        backgroundColor: "bg-indigo-50",
        variant: "default",
        icon: Cog,
    },
    [Position.OPERATIONS]: {
        label: "Operations",
        labelEs: "Operaciones",
        color: "text-cyan-600",
        backgroundColor: "bg-cyan-50",
        variant: "default",
        icon: Package,
    },
    [Position.CUSTOMER_SERVICE]: {
        label: "Customer Service",
        labelEs: "Servicio al cliente",
        color: "text-teal-600",
        backgroundColor: "bg-teal-50",
        variant: "default",
        icon: Headphones,
    },
    [Position.FINANCE]: {
        label: "Finance",
        labelEs: "Finanzas",
        color: "text-green-600",
        backgroundColor: "bg-green-50",
        variant: "success",
        icon: DollarSign,
    },
    [Position.CUSTOMS]: {
        label: "Customs",
        labelEs: "Aduanas",
        color: "text-red-600",
        backgroundColor: "bg-red-50",
        variant: "danger",
        icon: Landmark,
    },
    [Position.LOGISTICS]: {
        label: "Logistics",
        labelEs: "Logística",
        color: "text-amber-600",
        backgroundColor: "bg-amber-50",
        variant: "warning",
        icon: Package,
    },
    [Position.COMPLIANCE]: {
        label: "Compliance",
        labelEs: "Cumplimiento",
        color: "text-blue-600",
        backgroundColor: "bg-blue-50",
        variant: "default",
        icon: CheckCircle,
    },
    [Position.ADMIN]: {
        label: "Admin",
        labelEs: "Administración",
        color: "text-gray-600",
        backgroundColor: "bg-gray-50",
        variant: "secondary",
        icon: Cog,
    },
});
const createRoleConfig = () => ({
    [Role.ALL]: {
        label: "All",
        labelEs: "Todos",
        color: "text-gray-600",
        backgroundColor: "bg-gray-50",
        variant: "secondary",
        icon: Users,
    },
    [Role.CUSTOMER]: {
        label: "Customer",
        labelEs: "Cliente",
        color: "text-blue-600",
        backgroundColor: "bg-blue-50",
        variant: "default",
        icon: User,
    },
    [Role.SHIPPER]: {
        label: "Shipper",
        labelEs: "Remitente",
        color: "text-cyan-600",
        backgroundColor: "bg-cyan-50",
        variant: "default",
        icon: Package,
    },
    [Role.CONSIGNEE]: {
        label: "Consignee",
        labelEs: "Destinatario",
        color: "text-emerald-600",
        backgroundColor: "bg-emerald-50",
        variant: "success",
        icon: CheckCircle,
    },
    [Role.CARRIER]: {
        label: "Carrier",
        labelEs: "Transportista",
        color: "text-orange-600",
        backgroundColor: "bg-orange-50",
        variant: "warning",
        icon: Truck,
    },
    [Role.AGENT]: {
        label: "Agent",
        labelEs: "Agente",
        color: "text-purple-600",
        backgroundColor: "bg-purple-50",
        variant: "default",
        icon: Briefcase,
    },
    [Role.WAREHOUSE]: {
        label: "Warehouse",
        labelEs: "Almacén",
        color: "text-slate-600",
        backgroundColor: "bg-slate-50",
        variant: "secondary",
        icon: Building2,
    },
    [Role.SUPPLIER]: {
        label: "Supplier",
        labelEs: "Proveedor",
        color: "text-amber-600",
        backgroundColor: "bg-amber-50",
        variant: "warning",
        icon: Briefcase,
    },
    [Role.ADMIN]: {
        label: "Admin",
        labelEs: "Administrador",
        color: "text-red-600",
        backgroundColor: "bg-red-50",
        variant: "destructive",
        icon: Cog,
    },
    [Role.MANAGER]: {
        label: "Manager",
        labelEs: "Gerente",
        color: "text-red-600",
        backgroundColor: "bg-red-50",
        variant: "destructive",
        icon: BarChart3,
    },
    [Role.USER]: {
        label: "User",
        labelEs: "Usuario",
        color: "text-gray-600",
        backgroundColor: "bg-gray-50",
        variant: "secondary",
        icon: User,
    },
    [Role.GUEST]: {
        label: "Guest",
        labelEs: "Invitado",
        color: "text-gray-400",
        backgroundColor: "bg-gray-100",
        variant: "secondary",
        icon: User,
    },
});
/**
 * Hook that returns all enum configurations with translations.
 * Memoized for performance and returns consistent references across renders.
 *
 * @param locale - Language locale ('en' or 'es'). Defaults to 'en'.
 * @returns StatusConfig object containing all enum configurations
 *
 * @example
 * const config = useStatusConfig({ locale: 'es' });
 * const invoiceConfig = config.invoiceStatus.PAID;
 * console.log(invoiceConfig.label); // "Pagada" (if locale is 'es')
 */
export function useStatusConfig(params) {
    const locale = params?.locale ?? "en";
    return useMemo(() => {
        const invoiceStatusConfig = createInvoiceStatusConfig();
        const bookingStatusConfig = createBookingStatusConfig();
        const shippingInstructionStatusConfig = createShippingInstructionStatusConfig();
        const riskLevelConfig = createRiskLevelConfig();
        const transportModeConfig = createTransportModeConfig();
        const positionConfig = createPositionConfig();
        const roleConfig = createRoleConfig();
        // Return configs with localized labels if needed
        const normalizeLabel = (config) => ({
            ...config,
            label: locale === "es" ? config.labelEs : config.label,
        });
        return {
            invoiceStatus: Object.fromEntries(Object.entries(invoiceStatusConfig).map(([key, value]) => [
                key,
                normalizeLabel(value),
            ])),
            bookingStatus: Object.fromEntries(Object.entries(bookingStatusConfig).map(([key, value]) => [
                key,
                normalizeLabel(value),
            ])),
            shippingInstructionStatus: Object.fromEntries(Object.entries(shippingInstructionStatusConfig).map(([key, value]) => [
                key,
                normalizeLabel(value),
            ])),
            riskLevel: Object.fromEntries(Object.entries(riskLevelConfig).map(([key, value]) => [
                key,
                normalizeLabel(value),
            ])),
            transportMode: Object.fromEntries(Object.entries(transportModeConfig).map(([key, value]) => [
                key,
                normalizeLabel(value),
            ])),
            positions: Object.fromEntries(Object.entries(positionConfig).map(([key, value]) => [
                key,
                normalizeLabel(value),
            ])),
            roles: Object.fromEntries(Object.entries(roleConfig).map(([key, value]) => [
                key,
                normalizeLabel(value),
            ])),
        };
    }, [locale]);
}
// ============================================================================
// HELPER FUNCTIONS
// ============================================================================
/**
 * Get the label for a specific enum value in a given locale.
 * @param enumValue - The enum value to get the label for
 * @param config - The configuration object from useStatusConfig
 * @param locale - The locale ('en' or 'es')
 * @returns The localized label string
 *
 * @example
 * const config = useStatusConfig();
 * const label = getEnumLabel(InvoiceStatus.PAID, config.invoiceStatus, 'es');
 * console.log(label); // "Pagada"
 */
export function getEnumLabel(enumValue, enumConfig, locale = "en") {
    const config = enumConfig[enumValue];
    if (!config)
        return enumValue;
    return locale === "es" ? config.labelEs : config.label;
}
/**
 * Get the icon component for a specific enum value.
 * @param enumValue - The enum value to get the icon for
 * @param enumConfig - The configuration object from useStatusConfig
 * @returns The Lucide icon component or undefined
 *
 * @example
 * const config = useStatusConfig();
 * const IconComponent = getEnumIcon(InvoiceStatus.PAID, config.invoiceStatus);
 * return <IconComponent className="w-4 h-4" />;
 */
export function getEnumIcon(enumValue, enumConfig) {
    return enumConfig[enumValue]?.icon;
}
/**
 * Get the CSS color class for a specific enum value.
 * @param enumValue - The enum value to get the color for
 * @param enumConfig - The configuration object from useStatusConfig
 * @returns The Tailwind color class string
 *
 * @example
 * const config = useStatusConfig();
 * const colorClass = getEnumColor(InvoiceStatus.PAID, config.invoiceStatus);
 * return <span className={colorClass}>Status</span>;
 */
export function getEnumColor(enumValue, enumConfig) {
    return enumConfig[enumValue]?.color ?? "text-gray-600";
}
/**
 * Get the badge variant for a specific enum value.
 * @param enumValue - The enum value to get the variant for
 * @param enumConfig - The configuration object from useStatusConfig
 * @returns The badge variant
 *
 * @example
 * const config = useStatusConfig();
 * const variant = getEnumVariant(InvoiceStatus.PAID, config.invoiceStatus);
 * return <Badge variant={variant}>Paid</Badge>;
 */
export function getEnumVariant(enumValue, enumConfig) {
    return enumConfig[enumValue]?.variant ?? "default";
}
