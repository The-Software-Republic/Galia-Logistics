import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useI18n } from "@/i18n/I18nProvider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import api from "@/lib/api";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Plus } from "lucide-react";
// UI tab -> backend operation_direction choice
const DIRECTION_PARAM = {
    IMPORT: "IMPORT",
    EXPORT: "EXPORT",
    TRANSHIPPING: "CROSS_TRADE",
};
export default function OperationsPage() {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const dirParam = searchParams.get("dir");
    const direction = ["IMPORT", "EXPORT", "TRANSHIPPING"].includes(dirParam)
        ? dirParam
        : "IMPORT";
    const tabParam = searchParams.get("tab");
    const subTab = ["quotations", "bookings", "shipments", "files", "containers"].includes(tabParam)
        ? tabParam
        : "quotations";
    const setDirection = (d) => {
        const next = new URLSearchParams(searchParams);
        next.set("dir", d);
        setSearchParams(next, { replace: true });
    };
    const setSubTab = (tab) => {
        const next = new URLSearchParams(searchParams);
        next.set("tab", tab);
        setSearchParams(next, { replace: true });
    };
    const [quotations, setQuotations] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [shipments, setShipments] = useState([]);
    const [files, setFiles] = useState([]);
    const [containers, setContainers] = useState([]);
    const [loading, setLoading] = useState(false);
    const getDirectionLabel = (d) => {
        const labels = {
            IMPORT: isEs ? "Importación" : "Import",
            EXPORT: isEs ? "Exportación" : "Export",
            TRANSHIPPING: "Transhipping",
        };
        return labels[d];
    };
    const getSubTabLabel = (tab) => {
        const labels = {
            quotations: { es: "Cotizaciones", en: "Quotations" },
            bookings: { es: "Reservas", en: "Bookings" },
            shipments: { es: "Embarques", en: "Shipments" },
            files: { es: "Expedientes", en: "Files" },
            containers: { es: "Contenedores", en: "Containers" },
        };
        return isEs ? labels[tab].es : labels[tab].en;
    };
    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const dir = DIRECTION_PARAM[direction];
                const [quotRes, bookRes, shipRes, fileRes, contRes] = await Promise.all([
                    api.get("/quotations/", { params: { operation_direction: dir, page_size: 100 } }),
                    api.get("/bookings/", { params: { operation_direction: dir, page_size: 100 } }),
                    api.get("/shipments/", { params: { operation_direction: dir, page_size: 100 } }),
                    api.get("/files/", { params: { operation_direction: dir, page_size: 100 } }),
                    api.get("/containers/", { params: { shipment__operation_direction: dir, page_size: 100 } }),
                ]);
                setQuotations(quotRes.data.results || quotRes.data);
                setBookings(bookRes.data.results || bookRes.data);
                setShipments(shipRes.data.results || shipRes.data);
                setFiles(fileRes.data.results || fileRes.data);
                setContainers(contRes.data.results || contRes.data);
            }
            catch (error) {
                console.error("Error fetching operation data:", error);
            }
            finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [direction]);
    const quotationColumns = [
        { key: "quotation_number", label: isEs ? "Cotización #" : "Quotation #", render: (v) => v },
        { key: "customer_party_name", label: isEs ? "Cliente" : "Customer", render: (v) => v || "—" },
        { key: "status", label: isEs ? "Estado" : "Status", render: (v) => v || "—" },
        { key: "transport", label: isEs ? "Transporte" : "Transport", render: (v) => v || "—" },
    ];
    const bookingColumns = [
        { key: "booking_number", label: isEs ? "Reserva #" : "Booking #", render: (v) => v },
        { key: "customer_party_name", label: isEs ? "Cliente" : "Customer", render: (v) => v || "—" },
        { key: "status", label: isEs ? "Estado" : "Status", render: (v) => v || "—" },
        { key: "transport", label: isEs ? "Transporte" : "Transport", render: (v) => v || "—" },
    ];
    const shipmentColumns = [
        { key: "shipment_number", label: isEs ? "Embarque #" : "Shipment #", render: (v) => v },
        { key: "customer_party_name", label: isEs ? "Cliente" : "Customer", render: (v) => v || "—" },
        { key: "status", label: isEs ? "Estado" : "Status", render: (v) => v || "—" },
        { key: "vessel", label: isEs ? "Buque" : "Vessel", render: (v) => v || "—" },
    ];
    const fileColumns = [
        { key: "file_number", label: isEs ? "Expediente #" : "File #", render: (v) => v },
        { key: "customer_party_name", label: isEs ? "Cliente" : "Customer", render: (v) => v || "—" },
        { key: "status", label: isEs ? "Estado" : "Status", render: (v) => v || "—" },
    ];
    const containerColumns = [
        { key: "container_number", label: isEs ? "Contenedor #" : "Container #", render: (v) => v },
        { key: "container_type", label: isEs ? "Tipo" : "Type", render: (v) => v || "—" },
        { key: "status", label: isEs ? "Estado" : "Status", render: (v) => v || "—" },
    ];
    const SUBTAB_ROUTE = {
        quotations: "/quotations",
        bookings: "/bookings",
        shipments: "/shipments",
        files: "/files",
        containers: "/containers",
    };
    const renderTabPanel = (tab, items, columns) => (_jsxs(TabsContent, { value: tab, className: "mt-0", children: [_jsxs("div", { className: "flex justify-between items-center mb-4", children: [_jsxs("h3", { className: "text-lg font-semibold", children: [getSubTabLabel(tab), _jsxs("span", { className: "ml-2 text-sm font-normal text-slate-500", children: ["(", items.length, ")"] })] }), _jsxs("button", { onClick: () => navigate(SUBTAB_ROUTE[tab]), className: "flex items-center gap-2 px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700", children: [_jsx(Plus, { size: 16 }), " ", isEs ? "Gestionar" : "Manage"] })] }), _jsx(PlantillaListaGen, { items: items, columns: columns, hideHeader: false, title: getSubTabLabel(tab) })] }));
    const SUBTAB_COUNT = {
        quotations: quotations.length,
        bookings: bookings.length,
        shipments: shipments.length,
        files: files.length,
        containers: containers.length,
    };
    return (_jsx("div", { className: "w-full p-6 bg-slate-50 dark:bg-slate-950 min-h-screen", children: _jsxs("div", { className: "max-w-7xl mx-auto", children: [_jsxs("div", { className: "mb-6", children: [_jsx("h1", { className: "text-3xl font-bold text-slate-900 dark:text-white", children: isEs ? "Centro de Operaciones" : "Operations Center" }), _jsx("p", { className: "text-slate-600 dark:text-slate-400 mt-1", children: isEs
                                ? "Gestiona importaciones, exportaciones y transhipping en un solo lugar"
                                : "Manage imports, exports, and transhipping in one place" })] }), _jsxs(Tabs, { value: direction, onValueChange: (v) => setDirection(v), className: "w-full", children: [_jsx(TabsList, { className: "grid w-full grid-cols-3 mb-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700", children: ["IMPORT", "EXPORT", "TRANSHIPPING"].map((d) => (_jsx(TabsTrigger, { value: d, className: "text-base font-semibold", children: getDirectionLabel(d) }, d))) }), ["IMPORT", "EXPORT", "TRANSHIPPING"].map((d) => (_jsx(TabsContent, { value: d, className: "mt-0", children: _jsxs(Tabs, { value: subTab, onValueChange: (v) => setSubTab(v), className: "w-full", children: [_jsx(TabsList, { className: "grid w-full grid-cols-5 mb-4 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-1", children: ["quotations", "bookings", "shipments", "files", "containers"].map((tab) => (_jsxs(TabsTrigger, { value: tab, className: "text-sm font-semibold", children: [getSubTabLabel(tab), _jsx("span", { className: "ml-1.5 rounded-full bg-slate-300 dark:bg-slate-600 px-1.5 py-0.5 text-xs font-normal text-slate-700 dark:text-slate-200", children: SUBTAB_COUNT[tab] })] }, tab))) }), _jsx("div", { className: "mt-4 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-4", children: loading ? (_jsx("div", { className: "text-center py-8 text-slate-600", children: isEs ? "Cargando..." : "Loading..." })) : (_jsxs(_Fragment, { children: [renderTabPanel("quotations", quotations, quotationColumns), renderTabPanel("bookings", bookings, bookingColumns), renderTabPanel("shipments", shipments, shipmentColumns), renderTabPanel("files", files, fileColumns), renderTabPanel("containers", containers, containerColumns)] })) })] }) }, d)))] })] }) }));
}
