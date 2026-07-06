import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useCallback, useRef } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, Users, FileText, Receipt, Package, UserCog, LogOut, Menu, X, Sun, Moon, FileCheck, ScrollText, Settings, Search, Bell, Building2, DollarSign, Anchor, MapPin, Route, Tags, Ship, Boxes, Container, Globe, ClipboardList, Map, Radar, ClipboardCheck, FileSignature, Activity, Truck, Gauge, Plane, TrainFront, Stamp, Radio, Mailbox, ShieldAlert, } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { GenericModal } from "@/components/modals/GenericModal";
import { logout, ADMIN_BRANCH_FILTER_KEY } from "@/lib/api";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import Breadcrumb from "@/components/Breadcrumb";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
// ─── Search result type icons ───────────────────────────────────────────────────
const SEARCH_TYPE_CONFIG = {
    parties: { icon: Users, color: "text-cyan-600", label: "Companies / Parties", route: "/masters?tab=parties" },
    ports: { icon: Anchor, color: "text-sky-600", label: "Ports", route: "/masters?tab=ports" },
    locations: { icon: MapPin, color: "text-emerald-600", label: "Locations", route: "/masters?tab=locations" },
    unlocode: { icon: Globe, color: "text-cyan-600", label: "UN/LOCODE", route: "/masters?tab=unlocode" },
    routes: { icon: Route, color: "text-teal-600", label: "Routes", route: "/masters?tab=routes" },
    rate_concepts: { icon: Tags, color: "text-orange-600", label: "Cost concepts", route: "/pricing?tab=rateConcepts" },
    tariffs: { icon: DollarSign, color: "text-green-700", label: "Tariffs", route: "/pricing?tab=tariffs" },
    quotations: { icon: FileText, color: "text-indigo-600", label: "Quotations", route: "/operations?tab=quotations" },
    bookings: { icon: ClipboardList, color: "text-violet-600", label: "Bookings", route: "/operations?tab=bookings" },
    shipments: { icon: Ship, color: "text-blue-700", label: "Shipments", route: "/operations?tab=shipments" },
    containers: { icon: Container, color: "text-muted-foreground", label: "Containers", route: "/operations?tab=containers" },
    bills_of_lading: { icon: ScrollText, color: "text-rose-600", label: "Transport documents", route: "/transport-documents" },
    shipping_instructions: { icon: FileCheck, color: "text-pink-600", label: "Shipping Instructions", route: "/shipping-instructions" },
    invoices: { icon: Receipt, color: "text-green-600", label: "Invoices", route: "/finance?tab=invoices" },
    contracts: { icon: ScrollText, color: "text-amber-600", label: "Contracts / agreements", route: "/contracts" },
    documents: { icon: FileText, color: "text-muted-foreground", label: "Files", route: "/operations?tab=files" },
};
// ─── Theme ──────────────────────────────────────────────────────────────────────
function getInitialTheme() {
    if (typeof window === "undefined")
        return "light";
    const stored = localStorage.getItem("theme");
    if (stored === "dark" || stored === "light")
        return stored;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
// ─── Main Layout ────────────────────────────────────────────────────────────────
export default function Layout() {
    const { locale, setLocale } = useI18n();
    const catalog = useCatalog();
    const isEs = String(locale).toLowerCase().startsWith("es");
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [theme, setTheme] = useState(getInitialTheme);
    const [currentUser, setCurrentUser] = useState(null);
    const [branches, setBranches] = useState([]);
    const [branchFilter, setBranchFilter] = useState(() => localStorage.getItem(ADMIN_BRANCH_FILTER_KEY) ?? "");
    // Search (Cmd+K)
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState(null);
    const [searchLoading, setSearchLoading] = useState(false);
    const searchInputRef = useRef(null);
    const searchDebounceRef = useRef(undefined);
    // Notifications
    const [notifOpen, setNotifOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [openedParty, setOpenedParty] = useState(null);
    const [openedPartyLoading, setOpenedPartyLoading] = useState(false);
    const navGroups = [
        // ─── START ───────────────────────────────────────────────────────
        { title: isEs ? "INICIO" : "START", items: [{ to: "/", label: isEs ? "Panel de control" : "Dashboard", icon: LayoutDashboard }] },
        // ─── MAESTROS & CONFIGURACIÓN (con tabs anidadas) ──────────────────
        {
            title: isEs ? "MAESTROS & CONFIGURACIÓN" : "MASTERS & SETTINGS",
            items: [
                { to: "/masters", label: isEs ? "Centro de Maestros" : "Masters Center", icon: Settings },
                { to: "/customer-contacts", label: catalog.navigation.customerContacts ?? (isEs ? "Contactos comerciales" : "Customer Contacts"), icon: FileText },
            ],
        },
        // ─── PRICING (con tabs anidadas) ──────────────────────────────────
        {
            title: isEs ? "TARIFICACIÓN" : "PRICING",
            items: [
                { to: "/pricing", label: isEs ? "Centro de Tarificación" : "Pricing Center", icon: DollarSign },
            ],
        },
        // ─── OPERACIONES (con tabs anidadas) ──────────────────────────────
        {
            title: isEs ? "OPERACIONES" : "OPERATIONS",
            items: [
                { to: "/operations", label: isEs ? "Centro de Operaciones" : "Operations Center", icon: ClipboardCheck },
            ],
        },
        // ─── DOCUMENTACIÓN ───────────────────────────────────────────────
        {
            title: isEs ? "DOCUMENTACIÓN" : "DOCUMENTATION",
            items: [
                { to: "/cargo", label: isEs ? "Carga" : "Cargo", icon: Package },
                { to: "/packages", label: isEs ? "Bultos" : "Packages", icon: Boxes },
                { to: "/transport-documents", label: isEs ? "Documentos de transporte" : "Transport documents", icon: ScrollText },
                { to: "/shipping-instructions", label: isEs ? "Instrucciones de embarque" : "Shipping instructions", icon: FileSignature },
                { to: "/air-waybills", label: isEs ? "Cartas de porte aéreo (AWB)" : "Air waybills (AWB)", icon: Plane },
                { to: "/road-consignment-notes", label: isEs ? "Cartas de porte (CMR)" : "Road consignment notes (CMR)", icon: Truck },
                { to: "/rail-consignment-notes", label: isEs ? "Cartas de porte ferroviarias (CIM)" : "Rail consignment notes (CIM)", icon: TrainFront },
                { to: "/packing-lists", label: isEs ? "Listas de empaque" : "Packing lists", icon: ClipboardList },
                { to: "/customs-authorizations", label: isEs ? "Autorizaciones aduaneras" : "Customs authorizations", icon: Stamp },
                { to: "/edi-transmissions", label: isEs ? "Transmisiones EDI (AMS/ISF)" : "EDI transmissions (AMS/ISF)", icon: Radio },
                { to: "/agent-communications", label: isEs ? "Comunicaciones con agentes" : "Agent communications", icon: Mailbox },
                { to: "/customs-declarations", label: isEs ? "Declaraciones aduaneras" : "Customs declarations", icon: ShieldAlert },
            ],
        },
        // ─── SEGUIMIENTO ──────────────────────────────────────────────────
        {
            title: isEs ? "SEGUIMIENTO" : "TRACKING",
            items: [
                { to: "/event-trackings", label: isEs ? "Eventos" : "Events", icon: Activity },
                { to: "/operational-timeline", label: isEs ? "Línea de tiempo" : "Timeline", icon: Map },
                { to: "/tracking-dashboard", label: isEs ? "Panel" : "Dashboard", icon: Radar },
                { to: "/operational-kpi", label: "KPI", icon: Gauge },
            ],
        },
        // ─── FINANCIERO (con tabs anidadas) ───────────────────────────────
        {
            title: isEs ? "FINANCIERO" : "FINANCE",
            items: [
                { to: "/finance", label: isEs ? "Centro Financiero" : "Finance Center", icon: Receipt },
            ],
        },
        // ─── COMERCIAL ────────────────────────────────────────────────────
        {
            title: isEs ? "COMERCIAL" : "COMMERCIAL",
            items: [
                { to: "/contracts", label: isEs ? "Contratos/Acuerdos" : "Contracts/Agreements", icon: ScrollText },
            ],
        },
        // ─── ADMIN ──────────────────────────────────────────────────────────
        {
            title: catalog.navigation.adminHr.toUpperCase(),
            items: [
                { to: "/users", label: catalog.navigation.users, icon: UserCog },
                { to: "/profile", label: catalog.navigation.myProfile, icon: UserCog },
                { to: "/settings", label: catalog.navigation.settings, icon: Settings },
            ],
        },
    ];
    // ─── Init ─────────────────────────────────────────────────────────────────
    useEffect(() => {
        api.get("/users/me/")
            .then((res) => setCurrentUser(res.data))
            .catch(() => {
            api.get("/users/")
                .then((res) => {
                const users = res.data.results ?? res.data;
                if (Array.isArray(users) && users.length > 0)
                    setCurrentUser(users[0]);
            })
                .catch(() => { });
        });
    }, []);
    useEffect(() => {
        if (currentUser?.role !== "ADMIN")
            return;
        api.get("/branches/", { params: { page_size: 100, is_active: true } })
            .then((res) => setBranches(res.data.results ?? res.data))
            .catch(() => { });
    }, [currentUser?.role]);
    const handleBranchFilterChange = (value) => {
        setBranchFilter(value);
        if (value) {
            localStorage.setItem(ADMIN_BRANCH_FILTER_KEY, value);
        }
        else {
            localStorage.removeItem(ADMIN_BRANCH_FILTER_KEY);
        }
        window.location.reload();
    };
    useEffect(() => {
        const handler = async (event) => {
            const detail = event.detail;
            if (!detail?.partyId)
                return;
            try {
                setOpenedPartyLoading(true);
                const res = await api.get(`/parties/${detail.partyId}/`);
                setOpenedParty(res.data);
            }
            catch {
                setOpenedParty(null);
            }
            finally {
                setOpenedPartyLoading(false);
            }
        };
        window.addEventListener("galia-open-party", handler);
        return () => window.removeEventListener("galia-open-party", handler);
    }, []);
    useEffect(() => {
        if (theme === "dark") {
            document.documentElement.classList.add("dark");
        }
        else {
            document.documentElement.classList.remove("dark");
        }
        localStorage.setItem("theme", theme);
    }, [theme]);
    // Fetch notifications
    const fetchNotifications = useCallback(async () => {
        try {
            const res = await api.get("/notifications/", { params: { page_size: 20 } });
            const notifs = res.data.results ?? [];
            setNotifications(notifs);
            setUnreadCount(notifs.filter(n => !n.read).length);
        }
        catch {
            // endpoint might not exist
        }
    }, []);
    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 60000); // poll every 60s
        return () => clearInterval(interval);
    }, [fetchNotifications]);
    // ─── Cmd+K keyboard shortcut ──────────────────────────────────────────────
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "k") {
                e.preventDefault();
                setSearchOpen(true);
                setSearchQuery("");
                setSearchResults(null);
            }
            if (e.key === "Escape" && searchOpen) {
                setSearchOpen(false);
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [searchOpen]);
    // Focus input when search opens
    useEffect(() => {
        if (searchOpen) {
            setTimeout(() => searchInputRef.current?.focus(), 100);
        }
    }, [searchOpen]);
    // ─── Search handler ───────────────────────────────────────────────────────
    const handleSearchChange = (value) => {
        setSearchQuery(value);
        if (searchDebounceRef.current)
            clearTimeout(searchDebounceRef.current);
        if (!value.trim()) {
            setSearchResults(null);
            return;
        }
        searchDebounceRef.current = setTimeout(async () => {
            setSearchLoading(true);
            try {
                const res = await api.get("/search/", { params: { q: value.trim() } });
                setSearchResults(res.data);
            }
            catch {
                setSearchResults(null);
            }
            finally {
                setSearchLoading(false);
            }
        }, 300);
    };
    const handleSearchSelect = (type, result) => {
        const config = SEARCH_TYPE_CONFIG[type];
        navigate(result.url || config?.route || "/search");
        setSearchOpen(false);
        setSearchQuery("");
    };
    const openSearchPage = () => {
        const query = searchQuery.trim();
        if (!query)
            return;
        setSearchOpen(false);
        navigate(`/search?q=${encodeURIComponent(query)}`);
    };
    const totalResults = searchResults
        ? Object.values(searchResults).reduce((s, arr) => s + (Array.isArray(arr) ? arr.length : 0), 0)
        : 0;
    // ─── Notification handlers ────────────────────────────────────────────────
    const handleMarkRead = async (notifId) => {
        try {
            await api.patch(`/notifications/${notifId}/`, { read: true });
            fetchNotifications();
        }
        catch { /* */ }
    };
    const handleMarkAllRead = async () => {
        try {
            const unread = notifications.filter(n => !n.read);
            await Promise.all(unread.map(n => api.patch(`/notifications/${n.id}/`, { read: true })));
            fetchNotifications();
        }
        catch { /* */ }
    };
    const toggleTheme = useCallback(() => {
        setTheme((prev) => (prev === "dark" ? "light" : "dark"));
    }, []);
    const handleLogout = useCallback(() => {
        logout();
        navigate("/login");
    }, [navigate]);
    return (_jsxs("div", { className: "flex min-h-screen bg-background", children: [sidebarOpen && (_jsx("div", { className: "fixed inset-0 z-40 bg-primary/50 lg:hidden", onClick: () => setSidebarOpen(false) })), _jsxs("aside", { className: cn("fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-card transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:self-start lg:translate-x-0", sidebarOpen ? "translate-x-0" : "-translate-x-full"), children: [_jsxs("div", { className: "flex h-14 items-center justify-between border-b px-4", children: [_jsx("span", { className: "text-lg font-bold text-primary", children: catalog.navigation.appName }), _jsx(Button, { variant: "ghost", size: "icon", className: "lg:hidden", onClick: () => setSidebarOpen(false), children: _jsx(X, { className: "h-5 w-5" }) })] }), _jsx("nav", { className: "flex-1 overflow-y-auto p-3", children: navGroups.map((group) => (_jsxs("div", { className: "mb-4", children: [_jsx("p", { className: "mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60", children: group.title }), group.items && (_jsx("ul", { className: "space-y-0.5", children: group.items.map((item) => (_jsx("li", { children: _jsxs(NavLink, { to: item.to, end: item.to === "/", onClick: () => setSidebarOpen(false), className: ({ isActive }) => cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors", isActive
                                                ? "bg-primary text-primary-foreground"
                                                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"), children: [_jsx(item.icon, { className: "h-4 w-4 shrink-0" }), item.label] }) }, `${group.title}-${item.to}-${item.label}`))) })), group.groups?.map((subgroup) => (_jsxs("div", { className: "mb-3", children: [_jsx("p", { className: "mb-1 px-3 text-[11px] font-medium text-muted-foreground", children: subgroup.title }), _jsx("ul", { className: "space-y-0.5", children: subgroup.items?.map((item) => (_jsx("li", { children: _jsxs(NavLink, { to: item.to, end: item.to === "/", onClick: () => setSidebarOpen(false), className: ({ isActive }) => cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors", isActive
                                                        ? "bg-primary text-primary-foreground"
                                                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"), children: [_jsx(item.icon, { className: "h-4 w-4 shrink-0" }), item.label] }) }, `${subgroup.title}-${item.to}-${item.label}`))) })] }, `${group.title}-${subgroup.title}`)))] }, group.title))) }), _jsxs("div", { className: "border-t p-3", children: [currentUser && (_jsxs("div", { className: "mb-2 px-3", children: [_jsxs("p", { className: "text-sm font-medium truncate", children: [currentUser.first_name, " ", currentUser.last_name] }), _jsx("p", { className: "text-xs text-muted-foreground truncate", children: currentUser.email }), (currentUser.branch_code || currentUser.department) && (_jsxs("div", { className: "mt-1 flex flex-wrap gap-1", children: [currentUser.branch_code && (_jsx("span", { className: "rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary", children: currentUser.branch_code })), currentUser.department && (_jsx("span", { className: "rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground", children: currentUser.department }))] })), currentUser.role === "ADMIN" && (_jsxs("select", { value: branchFilter, onChange: (e) => handleBranchFilterChange(e.target.value), className: "mt-2 w-full rounded border bg-background px-1.5 py-1 text-[11px]", title: isEs ? "Filtrar por sucursal (solo ADMIN)" : "Filter by branch (ADMIN only)", children: [_jsx("option", { value: "", children: isEs ? "Todas las sucursales" : "All branches" }), branches.map((b) => (_jsxs("option", { value: b.id, children: [b.code, " - ", b.name] }, b.id)))] }))] })), _jsxs(Button, { variant: "ghost", className: "w-full justify-start gap-3 text-muted-foreground hover:text-destructive", onClick: handleLogout, children: [_jsx(LogOut, { className: "h-4 w-4" }), catalog.navigation.logout] })] })] }), _jsxs("div", { className: "flex flex-1 flex-col", children: [_jsxs("header", { className: "flex h-14 items-center justify-between border-b bg-card px-4 gap-4", children: [_jsx(Button, { variant: "ghost", size: "icon", className: "lg:hidden shrink-0", onClick: () => setSidebarOpen(true), children: _jsx(Menu, { className: "h-5 w-5" }) }), _jsxs("button", { onClick: () => { setSearchOpen(true); setSearchQuery(""); setSearchResults(null); }, className: "hidden sm:flex items-center gap-2 h-9 w-full max-w-sm rounded-md border border-input bg-background px-3 text-sm text-muted-foreground hover:bg-accent transition-colors", children: [_jsx(Search, { className: "h-4 w-4 shrink-0" }), _jsx("span", { className: "flex-1 text-left", children: isEs ? "Buscar..." : "Search..." }), _jsx("kbd", { className: "hidden md:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground", children: "Ctrl+K" })] }), _jsxs("div", { className: "flex items-center gap-1", children: [_jsx(Button, { variant: "ghost", size: "icon", className: "sm:hidden", onClick: () => { setSearchOpen(true); setSearchQuery(""); setSearchResults(null); }, children: _jsx(Search, { className: "h-5 w-5" }) }), _jsxs("div", { className: "relative", children: [_jsxs(Button, { variant: "ghost", size: "icon", onClick: () => { setNotifOpen(!notifOpen); if (!notifOpen)
                                                    fetchNotifications(); }, "aria-label": "Notificaciones", children: [_jsx(Bell, { className: "h-5 w-5" }), unreadCount > 0 && (_jsx("span", { className: "absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-primary-foreground", children: unreadCount > 9 ? "9+" : unreadCount }))] }), notifOpen && (_jsxs(_Fragment, { children: [_jsx("div", { className: "fixed inset-0 z-40", onClick: () => setNotifOpen(false) }), _jsxs("div", { className: "absolute right-0 top-full z-50 mt-2 w-80 rounded-lg border bg-card shadow-lg", children: [_jsxs("div", { className: "flex items-center justify-between border-b px-4 py-3", children: [_jsx("span", { className: "text-sm font-semibold", children: isEs ? "Notificaciones" : "Notifications" }), unreadCount > 0 && (_jsx("button", { className: "text-xs text-primary hover:underline", onClick: handleMarkAllRead, children: isEs ? "Marcar todas como leídas" : "Mark all as read" }))] }), _jsx("div", { className: "max-h-80 overflow-y-auto", children: notifications.length === 0 ? (_jsx("div", { className: "py-8 text-center text-sm text-muted-foreground", children: isEs ? "Sin notificaciones" : "No notifications" })) : (notifications.map(n => (_jsxs("div", { className: cn("flex items-start gap-3 px-4 py-3 border-b last:border-0 cursor-pointer hover:bg-muted/50 transition-colors", !n.read && "bg-primary/5"), onClick: () => { handleMarkRead(n.id); setNotifOpen(false); }, children: [_jsx("div", { className: cn("mt-1 w-2 h-2 rounded-full shrink-0", n.read ? "bg-transparent" : "bg-primary") }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: cn("text-sm", !n.read && "font-medium"), children: n.message }), _jsx("p", { className: "text-xs text-muted-foreground mt-0.5", children: new Date(n.created_at).toLocaleDateString("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) })] })] }, n.id)))) })] })] }))] }), _jsx(Button, { variant: "ghost", size: "icon", onClick: toggleTheme, "aria-label": isEs ? "Cambiar tema" : "Toggle theme", children: theme === "dark" ? _jsx(Sun, { className: "h-5 w-5" }) : _jsx(Moon, { className: "h-5 w-5" }) }), _jsxs("select", { className: "h-9 rounded-md border bg-background px-2 text-xs", value: locale, onChange: (e) => setLocale(e.target.value), "aria-label": isEs ? "Idioma" : "Language", children: [_jsx("option", { value: "es", children: "ES" }), _jsx("option", { value: "en", children: "EN" })] }), _jsxs("div", { className: "relative", children: [_jsx(Button, { variant: "ghost", size: "icon", onClick: () => setUserMenuOpen(!userMenuOpen), "aria-label": isEs ? "Menú de usuario" : "User menu", children: _jsx("div", { className: "w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary", children: currentUser?.first_name?.[0]?.toUpperCase() || currentUser?.username?.[0]?.toUpperCase() || "U" }) }), userMenuOpen && (_jsxs(_Fragment, { children: [_jsx("div", { className: "fixed inset-0 z-40", onClick: () => setUserMenuOpen(false) }), _jsxs("div", { className: "absolute right-0 top-full z-50 mt-2 w-56 rounded-lg border bg-card shadow-lg py-1", children: [_jsxs("div", { className: "px-4 py-2 border-b", children: [_jsxs("p", { className: "text-sm font-medium", children: [currentUser?.first_name, " ", currentUser?.last_name || currentUser?.username] }), _jsx("p", { className: "text-xs text-muted-foreground", children: currentUser?.email })] }), _jsxs("button", { className: "w-full text-left px-4 py-2 text-sm hover:bg-accent flex items-center gap-2", onClick: () => { setUserMenuOpen(false); navigate("/profile"); }, children: [_jsx(UserCog, { className: "h-4 w-4" }), " ", catalog.navigation.myProfile] }), currentUser?.role === "ADMIN" && (_jsxs(_Fragment, { children: [_jsxs("button", { className: "w-full text-left px-4 py-2 text-sm hover:bg-accent flex items-center gap-2", onClick: () => { setUserMenuOpen(false); navigate("/settings"); }, children: [_jsx(Settings, { className: "h-4 w-4" }), " ", isEs ? "Configuración" : "Settings"] }), _jsxs("button", { className: "w-full text-left px-4 py-2 text-sm hover:bg-accent flex items-center gap-2", onClick: () => { setUserMenuOpen(false); navigate("/users"); }, children: [_jsx(Building2, { className: "h-4 w-4" }), " ", isEs ? "Gestión de usuarios" : "User management"] })] })), _jsx("div", { className: "border-t my-1" }), _jsxs("button", { className: "w-full text-left px-4 py-2 text-sm hover:bg-accent flex items-center gap-2 text-destructive", onClick: () => { setUserMenuOpen(false); handleLogout(); }, children: [_jsx(LogOut, { className: "h-4 w-4" }), " ", catalog.navigation.logout] })] })] }))] })] })] }), _jsxs("main", { className: "flex-1 min-h-0 p-4 lg:p-6", children: [_jsx(Breadcrumb, {}), _jsx(Outlet, {})] })] }), _jsx(Dialog, { open: searchOpen, onOpenChange: setSearchOpen, children: _jsxs(DialogContent, { className: "sm:max-w-lg p-0 gap-0 overflow-hidden", children: [_jsxs("div", { className: "flex items-center gap-3 border-b px-4 py-3", children: [_jsx(Search, { className: "h-5 w-5 text-muted-foreground shrink-0" }), _jsx("input", { ref: searchInputRef, type: "text", value: searchQuery, onChange: e => handleSearchChange(e.target.value), onKeyDown: e => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            openSearchPage();
                                        }
                                    }, placeholder: `${locale === 'es' ? 'Buscar' : 'Search'} ${catalog.navigation.appName}...`, className: "flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground", autoComplete: "off" }), searchLoading && (_jsx("div", { className: "h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" }))] }), _jsxs("div", { className: "max-h-[400px] overflow-y-auto", children: [!searchQuery.trim() && (_jsx("div", { className: "py-8 text-center text-sm text-muted-foreground", children: catalog.ui.search.placeholder })), searchQuery.trim() && !searchLoading && totalResults === 0 && (_jsxs("div", { className: "py-8 text-center text-sm text-muted-foreground", children: ["No results found for \"", searchQuery, "\""] })), searchResults && Object.entries(searchResults).map(([type, results]) => {
                                    if (!Array.isArray(results) || results.length === 0)
                                        return null;
                                    const config = SEARCH_TYPE_CONFIG[type];
                                    if (!config)
                                        return null;
                                    const TypeIcon = config.icon;
                                    return (_jsxs("div", { children: [_jsx("div", { className: "sticky top-0 bg-muted/80 backdrop-blur px-4 py-1.5", children: _jsxs("p", { className: "text-[11px] font-semibold uppercase tracking-wider text-muted-foreground", children: [config.label, _jsxs("span", { className: "ml-1 text-muted-foreground/60", children: ["(", results.length, ")"] })] }) }), results.map((result) => (_jsxs("button", { className: "flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-accent transition-colors", onClick: () => handleSearchSelect(type, result), children: [_jsx(TypeIcon, { className: cn("h-4 w-4 shrink-0", config.color) }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: "text-sm font-medium truncate", children: result.label }), result.subtitle && (_jsx("p", { className: "text-xs text-muted-foreground truncate", children: result.subtitle }))] })] }, result.id)))] }, type));
                                })] }), _jsxs("div", { className: "border-t px-4 py-2 flex items-center justify-between text-xs text-muted-foreground", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("kbd", { className: "rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px]", children: "Enter" }), _jsx("span", { children: catalog.ui.search.viewAll })] }), _jsxs("div", { children: [_jsx("kbd", { className: "rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px]", children: "Esc" }), _jsx("span", { className: "ml-1", children: catalog.ui.search.close })] })] })] }) }), _jsx(GenericModal, { open: !!openedParty, onOpenChange: (open) => !open && setOpenedParty(null), title: "Party overview", maxWidth: "sm:max-w-4xl", children: openedPartyLoading ? (_jsx("div", { className: "p-6 text-sm text-muted-foreground", children: "Loading party....." })) : openedParty ? (_jsxs("div", { className: "space-y-4", children: [_jsx("div", { className: "rounded-2xl border bg-muted/40 p-4", children: _jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-start md:justify-between", children: [_jsxs("div", { children: [_jsx("div", { className: "text-xs uppercase tracking-wide text-muted-foreground", children: "Operational master" }), _jsx("h2", { className: "mt-1 text-2xl font-semibold", children: openedParty.name }), _jsxs("div", { className: "mt-1 text-sm text-muted-foreground", children: [openedParty.legal_name || openedParty.trade_name || "No legal/trade name", openedParty.parent_party_name ? ` · Branch of ${openedParty.parent_party_name}` : ""] })] }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsx(Badge, { children: openedParty.billing_profile }), _jsx(Badge, { variant: openedParty.is_active ? "default" : "secondary", children: openedParty.is_active ? "Active" : "Inactive" })] })] }) }), _jsxs("div", { className: "grid grid-cols-2 gap-3 md:grid-cols-4", children: [_jsxs("div", { className: "rounded-xl border bg-background p-3", children: [_jsx("div", { className: "text-xs text-muted-foreground", children: "Quotations" }), _jsx("div", { className: "text-xl font-semibold", children: openedParty.quotations_count ?? 0 })] }), _jsxs("div", { className: "rounded-xl border bg-background p-3", children: [_jsx("div", { className: "text-xs text-muted-foreground", children: "Bookings" }), _jsx("div", { className: "text-xl font-semibold", children: openedParty.bookings_count ?? 0 })] }), _jsxs("div", { className: "rounded-xl border bg-background p-3", children: [_jsx("div", { className: "text-xs text-muted-foreground", children: "Shipments" }), _jsx("div", { className: "text-xl font-semibold", children: openedParty.shipments_count ?? 0 })] }), _jsxs("div", { className: "rounded-xl border bg-background p-3", children: [_jsx("div", { className: "text-xs text-muted-foreground", children: "B/Ls" }), _jsx("div", { className: "text-xl font-semibold", children: openedParty.bills_of_lading_count ?? 0 })] })] }), _jsxs("div", { className: "grid grid-cols-1 gap-3 md:grid-cols-2", children: [_jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-sm font-medium", children: "Identity" }), _jsxs("div", { className: "mt-3 grid grid-cols-1 gap-2 text-sm text-muted-foreground", children: [_jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "Tax ID:" }), " ", openedParty.tax_id || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "VAT:" }), " ", openedParty.vat_number || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "EORI:" }), " ", openedParty.eori || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "SCAC:" }), " ", openedParty.scac || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "IATA:" }), " ", openedParty.iata_code || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "Website:" }), " ", openedParty.website || "—"] })] })] }), _jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-sm font-medium", children: "Location and billing" }), _jsxs("div", { className: "mt-3 grid grid-cols-1 gap-2 text-sm text-muted-foreground", children: [_jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "Country:" }), " ", openedParty.country || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "State/Province:" }), " ", openedParty.state_province || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "City:" }), " ", openedParty.city || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "Postal code:" }), " ", openedParty.postal_code || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "Address:" }), " ", openedParty.address || "—"] })] })] })] }), _jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-sm font-medium", children: "Contacts" }), _jsxs("div", { className: "mt-3 space-y-2", children: [(openedParty.contacts ?? []).map((contact) => (_jsxs("div", { className: "rounded-xl border bg-muted/40 p-3", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("div", { className: "font-medium", children: contact.name }), contact.is_primary ? _jsx(Badge, { children: "Primary" }) : null] }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [contact.position || "No position", " \u00B7 ", contact.email || "No email", " \u00B7 ", contact.phone || contact.mobile || "No phone"] })] }, contact.id))), (openedParty.contacts ?? []).length === 0 ? _jsx("div", { className: "text-sm text-muted-foreground", children: "No contacts registered." }) : null] })] })] })) : (_jsx("div", { className: "p-6 text-sm text-muted-foreground", children: "Party not found." })) })] }));
}
