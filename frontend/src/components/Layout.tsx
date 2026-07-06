import { useState, useEffect, useCallback, useRef } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  FileText,
  Receipt,
  CreditCard,
  Package,
  UserCog,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  FileCheck,
  ScrollText,
  CalendarDays,
  Settings,
  Search,
  Bell,
  Building2,
  DollarSign,
  Anchor,
  MapPin,
  Route,
  Tags,
  Ship,
  Boxes,
  Container,
  Globe,
  Link2,
  ClipboardList,
  Map,
  Briefcase,
  TrendingUp,
  LineChart,
  Percent,
  BarChart3,
  Radar,
  ClipboardCheck,
  FileSignature,
  Flag,
  Activity,
  Truck,
  Gauge,
  UserPlus,
  CalendarOff,
  Clock,
  FolderKanban,
  Wallet,
  Plane,
  TrainFront,
  Stamp,
  Radio,
  Mailbox,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GenericModal } from "@/components/modals/GenericModal";
import SearchModal from "@/components/modals/SearchModal";
import { logout, ADMIN_BRANCH_FILTER_KEY } from "@/lib/api";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import type { User, Notification, SearchResults, SearchResult, Party, Branch } from "@/lib/types";
import Breadcrumb from "@/components/Breadcrumb";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";

// ─── Navigation Config ──────────────────────────────────────────────────────────
interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
}

interface NavGroup {
  title: string;
  items?: NavItem[];
  groups?: NavGroup[];
}

// ─── Search result type icons ───────────────────────────────────────────────────
const SEARCH_TYPE_CONFIG: Record<string, { icon: React.ElementType; color: string; label: string; route: string }> = {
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
function getInitialTheme(): "dark" | "light" {
  if (typeof window === "undefined") return "light";
  const stored = localStorage.getItem("theme");
  if (stored === "dark" || stored === "light") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// ─── Main Layout ────────────────────────────────────────────────────────────────
export default function Layout() {
  const { locale, setLocale } = useI18n();
  const catalog = useCatalog();
  const isEs = String(locale).toLowerCase().startsWith("es");
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">(getInitialTheme);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchFilter, setBranchFilter] = useState<string>(
    () => localStorage.getItem(ADMIN_BRANCH_FILTER_KEY) ?? ""
  );

  // Search (Cmd+K)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Notifications
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [openedParty, setOpenedParty] = useState<Party | null>(null);
  const [openedPartyLoading, setOpenedPartyLoading] = useState(false);

  const navGroups: NavGroup[] = [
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
            if (Array.isArray(users) && users.length > 0) setCurrentUser(users[0]);
          })
          .catch(() => {});
      });
  }, []);

  useEffect(() => {
    if (currentUser?.role !== "ADMIN") return;
    api.get("/branches/", { params: { page_size: 100, is_active: true } })
      .then((res) => setBranches(res.data.results ?? res.data))
      .catch(() => {});
  }, [currentUser?.role]);

  const handleBranchFilterChange = (value: string) => {
    setBranchFilter(value);
    if (value) {
      localStorage.setItem(ADMIN_BRANCH_FILTER_KEY, value);
    } else {
      localStorage.removeItem(ADMIN_BRANCH_FILTER_KEY);
    }
    window.location.reload();
  };

  useEffect(() => {
    const handler = async (event: Event) => {
      const detail = (event as CustomEvent<{ partyId?: string }>).detail;
      if (!detail?.partyId) return;
      try {
        setOpenedPartyLoading(true);
        const res = await api.get<Party>(`/parties/${detail.partyId}/`);
        setOpenedParty(res.data);
      } catch {
        setOpenedParty(null);
      } finally {
        setOpenedPartyLoading(false);
      }
    };
    window.addEventListener("galia-open-party", handler as EventListener);
    return () => window.removeEventListener("galia-open-party", handler as EventListener);
  }, []);

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get<{ results: Notification[] }>("/notifications/", { params: { page_size: 20 } });
      const notifs = res.data.results ?? [];
      setNotifications(notifs);
      setUnreadCount(notifs.filter(n => !n.read).length);
    } catch {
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
    const handleKeyDown = (e: KeyboardEvent) => {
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
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    if (!value.trim()) {
      setSearchResults(null);
      return;
    }
    searchDebounceRef.current = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await api.get<SearchResults>("/search/", { params: { q: value.trim() } });
        setSearchResults(res.data);
      } catch {
        setSearchResults(null);
      } finally {
        setSearchLoading(false);
      }
    }, 300);
  };

  const handleSearchSelect = (type: string, result: SearchResult) => {
    const config = SEARCH_TYPE_CONFIG[type];
    navigate(config?.route || "/search");
    setSearchOpen(false);
    setSearchQuery("");
  };

  const openSearchPage = () => {
    const query = searchQuery.trim();
    if (!query) return;
    setSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  const totalResults = searchResults
    ? Object.values(searchResults).reduce((s, arr) => s + (Array.isArray(arr) ? arr.length : 0), 0)
    : 0;

  // ─── Notification handlers ────────────────────────────────────────────────
  const handleMarkRead = async (notifId: string) => {
    try {
      await api.patch(`/notifications/${notifId}/`, { read: true });
      fetchNotifications();
    } catch { /* */ }
  };

  const handleMarkAllRead = async () => {
    try {
      const unread = notifications.filter(n => !n.read);
      await Promise.all(unread.map(n => api.patch(`/notifications/${n.id}/`, { read: true })));
      fetchNotifications();
    } catch { /* */ }
  };

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    navigate("/login");
  }, [navigate]);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-primary/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Sidebar ────────────────────────────────────────────────────── */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-card transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:self-start lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-14 items-center justify-between border-b px-4">
          <span className="text-lg font-bold text-primary">{catalog.navigation.appName}</span>
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          {navGroups.map((group) => (
            <div key={group.title} className="mb-4">
              <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60">
                {group.title}
              </p>
              {group.items && (
                <ul className="space-y-0.5">
                  {group.items.map((item) => (
                    <li key={`${group.title}-${item.to}-${item.label}`}>
                      <NavLink
                        to={item.to}
                        end={item.to === "/"}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                            isActive
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                          )
                        }
                      >
                        <item.icon className="h-4 w-4 shrink-0" />
                        {item.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
              {group.groups?.map((subgroup) => (
                <div key={`${group.title}-${subgroup.title}`} className="mb-3">
                  <p className="mb-1 px-3 text-[11px] font-medium text-muted-foreground">
                    {subgroup.title}
                  </p>
                  <ul className="space-y-0.5">
                    {subgroup.items?.map((item) => (
                      <li key={`${subgroup.title}-${item.to}-${item.label}`}>
                        <NavLink
                          to={item.to}
                          end={item.to === "/"}
                          onClick={() => setSidebarOpen(false)}
                          className={({ isActive }) =>
                            cn(
                              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                              isActive
                                ? "bg-primary text-primary-foreground"
                                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                            )
                          }
                        >
                          <item.icon className="h-4 w-4 shrink-0" />
                          {item.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ))}
        </nav>

        <div className="border-t p-3">
          {currentUser && (
            <div className="mb-2 px-3">
              <p className="text-sm font-medium truncate">
                {currentUser.first_name} {currentUser.last_name}
              </p>
              <p className="text-xs text-muted-foreground truncate">{currentUser.email}</p>
              {(currentUser.branch_code || currentUser.department) && (
                <div className="mt-1 flex flex-wrap gap-1">
                  {currentUser.branch_code && (
                    <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                      {currentUser.branch_code}
                    </span>
                  )}
                  {currentUser.department && (
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {currentUser.department}
                    </span>
                  )}
                </div>
              )}
              {currentUser.role === "ADMIN" && (
                <select
                  value={branchFilter}
                  onChange={(e) => handleBranchFilterChange(e.target.value)}
                  className="mt-2 w-full rounded border bg-background px-1.5 py-1 text-[11px]"
                  title={isEs ? "Filtrar por sucursal (solo ADMIN)" : "Filter by branch (ADMIN only)"}
                >
                  <option value="">{isEs ? "Todas las sucursales" : "All branches"}</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} - {b.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            {catalog.navigation.logout}
          </Button>
        </div>
      </aside>

      {/* ── Main area ──────────────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col">
        {/* Top header */}
        <header className="flex h-14 items-center justify-between border-b bg-card px-4 gap-4">
          <Button variant="ghost" size="icon" className="lg:hidden shrink-0" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>

          {/* Search trigger */}
          <button
            onClick={() => { setSearchOpen(true); setSearchQuery(""); setSearchResults(null); }}
            className="hidden sm:flex items-center gap-2 h-9 w-full max-w-sm rounded-md border border-input bg-background px-3 text-sm text-muted-foreground hover:bg-accent transition-colors"
          >
            <Search className="h-4 w-4 shrink-0" />
            <span className="flex-1 text-left">{isEs ? "Buscar..." : "Search..."}</span>
            <kbd className="hidden md:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              Ctrl+K
            </kbd>
          </button>

          <div className="flex items-center gap-1">
            {/* Search mobile */}
            <Button variant="ghost" size="icon" className="sm:hidden" onClick={() => { setSearchOpen(true); setSearchQuery(""); setSearchResults(null); }}>
              <Search className="h-5 w-5" />
            </Button>

            {/* Notifications */}
            <div className="relative">
              <Button variant="ghost" size="icon" onClick={() => { setNotifOpen(!notifOpen); if (!notifOpen) fetchNotifications(); }} aria-label="Notificaciones">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-primary-foreground">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Button>

              {/* Notification dropdown */}
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-lg border bg-card shadow-lg">
                    <div className="flex items-center justify-between border-b px-4 py-3">
                      <span className="text-sm font-semibold">{isEs ? "Notificaciones" : "Notifications"}</span>
                      {unreadCount > 0 && (
                        <button className="text-xs text-primary hover:underline" onClick={handleMarkAllRead}>
                          {isEs ? "Marcar todas como leídas" : "Mark all as read"}
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="py-8 text-center text-sm text-muted-foreground">
                          {isEs ? "Sin notificaciones" : "No notifications"}
                        </div>
                      ) : (
                        notifications.map(n => (
                          <div
                            key={n.id}
                            className={cn(
                              "flex items-start gap-3 px-4 py-3 border-b last:border-0 cursor-pointer hover:bg-muted/50 transition-colors",
                              !n.read && "bg-primary/5"
                            )}
                            onClick={() => { handleMarkRead(n.id); setNotifOpen(false); }}
                          >
                            <div className={cn("mt-1 w-2 h-2 rounded-full shrink-0", n.read ? "bg-transparent" : "bg-primary")} />
                            <div className="flex-1 min-w-0">
                              <p className={cn("text-sm", !n.read && "font-medium")}>{n.message}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {new Date(n.created_at).toLocaleDateString("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Theme toggle */}
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={isEs ? "Cambiar tema" : "Toggle theme"}>
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>

            <select
              className="h-9 rounded-md border bg-background px-2 text-xs"
              value={locale}
              onChange={(e) => setLocale(e.target.value as "es" | "en")}
              aria-label={isEs ? "Idioma" : "Language"}
            >
              <option value="es">ES</option>
              <option value="en">EN</option>
            </select>

            {/* User menu */}
            <div className="relative">
                <Button variant="ghost" size="icon" onClick={() => setUserMenuOpen(!userMenuOpen)} aria-label={isEs ? "Menú de usuario" : "User menu"}>
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                  {currentUser?.first_name?.[0]?.toUpperCase() || currentUser?.username?.[0]?.toUpperCase() || "U"}
                </div>
              </Button>
              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                  <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-lg border bg-card shadow-lg py-1">
                    <div className="px-4 py-2 border-b">
                      <p className="text-sm font-medium">{currentUser?.first_name} {currentUser?.last_name || currentUser?.username}</p>
                      <p className="text-xs text-muted-foreground">{currentUser?.email}</p>
                    </div>
                    <button className="w-full text-left px-4 py-2 text-sm hover:bg-accent flex items-center gap-2" onClick={() => { setUserMenuOpen(false); navigate("/profile"); }}>
                      <UserCog className="h-4 w-4" /> {catalog.navigation.myProfile}
                    </button>
                    {currentUser?.role === "ADMIN" && (
                      <>
                        <button className="w-full text-left px-4 py-2 text-sm hover:bg-accent flex items-center gap-2" onClick={() => { setUserMenuOpen(false); navigate("/settings"); }}>
                          <Settings className="h-4 w-4" /> {isEs ? "Configuración" : "Settings"}
                        </button>
                        <button className="w-full text-left px-4 py-2 text-sm hover:bg-accent flex items-center gap-2" onClick={() => { setUserMenuOpen(false); navigate("/users"); }}>
                          <Building2 className="h-4 w-4" /> {isEs ? "Gestión de usuarios" : "User management"}
                        </button>
                      </>
                    )}
                    <div className="border-t my-1" />
                    <button className="w-full text-left px-4 py-2 text-sm hover:bg-accent flex items-center gap-2 text-destructive" onClick={() => { setUserMenuOpen(false); handleLogout(); }}>
                      <LogOut className="h-4 w-4" /> {catalog.navigation.logout}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 min-h-0 p-4 lg:p-6">
          <Breadcrumb />
          <Outlet />
        </main>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════
          SEARCH COMMAND PALETTE (Cmd+K)
      ═══════════════════════════════════════════════════════════════════ */}
      <SearchModal
        open={searchOpen}
        onOpenChange={setSearchOpen}
        locale={locale}
        onSelect={(type, result) => {
          setSearchOpen(false);
          const entityType = String(type).toLowerCase();
          const detailRoutes: Record<string, string> = {
            quotation: `/quotations?detail=${encodeURIComponent(result.id)}`,
            quotations: `/quotations?detail=${encodeURIComponent(result.id)}`,
            booking: `/bookings?detail=${encodeURIComponent(result.id)}`,
            bookings: `/bookings?detail=${encodeURIComponent(result.id)}`,
            shipment: `/shipments?detail=${encodeURIComponent(result.id)}`,
            shipments: `/shipments?detail=${encodeURIComponent(result.id)}`,
            party: `/parties?search=${encodeURIComponent(result.label)}`,
            parties: `/parties?search=${encodeURIComponent(result.label)}`,
            tariff: `/tariffs?search=${encodeURIComponent(result.label)}`,
            tariffs: `/tariffs?search=${encodeURIComponent(result.label)}`,
          };
          navigate(detailRoutes[entityType] || `/search?q=${encodeURIComponent(result.label)}`);
        }}
      />

      <GenericModal open={!!openedParty} onOpenChange={(open) => !open && setOpenedParty(null)} title="Party overview" maxWidth="sm:max-w-4xl">
        {openedPartyLoading ? (
          <div className="p-6 text-sm text-muted-foreground">Loading party.....</div>
        ) : openedParty ? (
          <div className="space-y-4">
            <div className="rounded-2xl border bg-muted/40 p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Operational master</div>
                  <h2 className="mt-1 text-2xl font-semibold">{openedParty.name}</h2>
                  <div className="mt-1 text-sm text-muted-foreground">
                    {openedParty.legal_name || openedParty.trade_name || "No legal/trade name"}
                    {openedParty.parent_party_name ? ` · Branch of ${openedParty.parent_party_name}` : ""}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge>{openedParty.billing_profile}</Badge>
                  <Badge variant={openedParty.is_active ? "default" : "secondary"}>{openedParty.is_active ? "Active" : "Inactive"}</Badge>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-xl border bg-background p-3"><div className="text-xs text-muted-foreground">Quotations</div><div className="text-xl font-semibold">{openedParty.quotations_count ?? 0}</div></div>
              <div className="rounded-xl border bg-background p-3"><div className="text-xs text-muted-foreground">Bookings</div><div className="text-xl font-semibold">{openedParty.bookings_count ?? 0}</div></div>
              <div className="rounded-xl border bg-background p-3"><div className="text-xs text-muted-foreground">Shipments</div><div className="text-xl font-semibold">{openedParty.shipments_count ?? 0}</div></div>
              <div className="rounded-xl border bg-background p-3"><div className="text-xs text-muted-foreground">B/Ls</div><div className="text-xl font-semibold">{openedParty.bills_of_lading_count ?? 0}</div></div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-2xl border bg-background p-4">
                <div className="text-sm font-medium">Identity</div>
                <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-muted-foreground">
                  <div><span className="font-medium text-foreground">Tax ID:</span> {openedParty.tax_id || "—"}</div>
                  <div><span className="font-medium text-foreground">VAT:</span> {openedParty.vat_number || "—"}</div>
                  <div><span className="font-medium text-foreground">EORI:</span> {openedParty.eori || "—"}</div>
                  <div><span className="font-medium text-foreground">SCAC:</span> {openedParty.scac || "—"}</div>
                  <div><span className="font-medium text-foreground">IATA:</span> {openedParty.iata_code || "—"}</div>
                  <div><span className="font-medium text-foreground">Website:</span> {openedParty.website || "—"}</div>
                </div>
              </div>
              <div className="rounded-2xl border bg-background p-4">
                <div className="text-sm font-medium">Location and billing</div>
                <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-muted-foreground">
                  <div><span className="font-medium text-foreground">Country:</span> {openedParty.country || "—"}</div>
                  <div><span className="font-medium text-foreground">State/Province:</span> {openedParty.state_province || "—"}</div>
                  <div><span className="font-medium text-foreground">City:</span> {openedParty.city || "—"}</div>
                  <div><span className="font-medium text-foreground">Postal code:</span> {openedParty.postal_code || "—"}</div>
                  <div><span className="font-medium text-foreground">Address:</span> {openedParty.address || "—"}</div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border bg-background p-4">
              <div className="text-sm font-medium">Contacts</div>
              <div className="mt-3 space-y-2">
                {(openedParty.contacts ?? []).map((contact) => (
                  <div key={contact.id} className="rounded-xl border bg-muted/40 p-3">
                    <div className="flex items-center justify-between">
                      <div className="font-medium">{contact.name}</div>
                      {contact.is_primary ? <Badge>Primary</Badge> : null}
                    </div>
                    <div className="text-sm text-muted-foreground">{contact.position || "No position"} · {contact.email || "No email"} · {contact.phone || contact.mobile || "No phone"}</div>
                  </div>
                ))}
                {(openedParty.contacts ?? []).length === 0 ? <div className="text-sm text-muted-foreground">No contacts registered.</div> : null}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 text-sm text-muted-foreground">Party not found.</div>
        )}
      </GenericModal>
    </div>
  );
}
