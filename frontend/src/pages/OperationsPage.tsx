import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useI18n } from "@/i18n/I18nProvider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import api from "@/lib/api";
import { Quotation, Booking, Shipment, Container } from "@/lib/types";
import { PlantillaListaGen, Column } from "@/components/PlantillaListaGen";
import { Plus } from "lucide-react";

type OperationDirection = "IMPORT" | "EXPORT" | "TRANSHIPPING";
type SubTab = "quotations" | "bookings" | "shipments" | "files" | "containers";

interface FileRow {
  id: string;
  file_number: string;
  customer_party_name?: string | null;
  status: string;
  operation_direction?: string;
}

// UI tab -> backend operation_direction choice
const DIRECTION_PARAM: Record<OperationDirection, string> = {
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
  const direction: OperationDirection = (["IMPORT", "EXPORT", "TRANSHIPPING"] as const).includes(dirParam as OperationDirection)
    ? (dirParam as OperationDirection)
    : "IMPORT";
  const tabParam = searchParams.get("tab");
  const subTab: SubTab = (["quotations", "bookings", "shipments", "files", "containers"] as const).includes(tabParam as SubTab)
    ? (tabParam as SubTab)
    : "quotations";

  const setDirection = (d: OperationDirection) => {
    const next = new URLSearchParams(searchParams);
    next.set("dir", d);
    setSearchParams(next, { replace: true });
  };
  const setSubTab = (tab: SubTab) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", tab);
    setSearchParams(next, { replace: true });
  };

  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [files, setFiles] = useState<FileRow[]>([]);
  const [containers, setContainers] = useState<Container[]>([]);
  const [loading, setLoading] = useState(false);

  const getDirectionLabel = (d: OperationDirection) => {
    const labels = {
      IMPORT: isEs ? "Importación" : "Import",
      EXPORT: isEs ? "Exportación" : "Export",
      TRANSHIPPING: "Transhipping",
    };
    return labels[d];
  };

  const getSubTabLabel = (tab: SubTab) => {
    const labels: Record<SubTab, { es: string; en: string }> = {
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
      } catch (error) {
        console.error("Error fetching operation data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [direction]);

  const quotationColumns: Column<Quotation>[] = [
    { key: "quotation_number", label: isEs ? "Cotización #" : "Quotation #", render: (v) => v },
    { key: "customer_party_name", label: isEs ? "Cliente" : "Customer", render: (v) => v || "—" },
    { key: "status", label: isEs ? "Estado" : "Status", render: (v) => v || "—" },
    { key: "transport", label: isEs ? "Transporte" : "Transport", render: (v) => v || "—" },
  ];

  const bookingColumns: Column<Booking>[] = [
    { key: "booking_number", label: isEs ? "Reserva #" : "Booking #", render: (v) => v },
    { key: "customer_party_name", label: isEs ? "Cliente" : "Customer", render: (v) => v || "—" },
    { key: "status", label: isEs ? "Estado" : "Status", render: (v) => v || "—" },
    { key: "transport", label: isEs ? "Transporte" : "Transport", render: (v) => v || "—" },
  ];

  const shipmentColumns: Column<Shipment>[] = [
    { key: "shipment_number", label: isEs ? "Embarque #" : "Shipment #", render: (v) => v },
    { key: "customer_party_name", label: isEs ? "Cliente" : "Customer", render: (v) => v || "—" },
    { key: "status", label: isEs ? "Estado" : "Status", render: (v) => v || "—" },
    { key: "vessel", label: isEs ? "Buque" : "Vessel", render: (v) => v || "—" },
  ];

  const fileColumns: Column<FileRow>[] = [
    { key: "file_number", label: isEs ? "Expediente #" : "File #", render: (v) => v },
    { key: "customer_party_name", label: isEs ? "Cliente" : "Customer", render: (v) => v || "—" },
    { key: "status", label: isEs ? "Estado" : "Status", render: (v) => v || "—" },
  ];

  const containerColumns: Column<Container>[] = [
    { key: "container_number", label: isEs ? "Contenedor #" : "Container #", render: (v) => v },
    { key: "container_type", label: isEs ? "Tipo" : "Type", render: (v) => v || "—" },
    { key: "status", label: isEs ? "Estado" : "Status", render: (v) => v || "—" },
  ];

  const SUBTAB_ROUTE: Record<SubTab, string> = {
    quotations: "/quotations",
    bookings: "/bookings",
    shipments: "/shipments",
    files: "/files",
    containers: "/containers",
  };

  const renderTabPanel = <T extends { id: string }>(
    tab: SubTab,
    items: T[],
    columns: Column<T>[]
  ) => (
    <TabsContent value={tab} className="mt-0">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">
          {getSubTabLabel(tab)}
          <span className="ml-2 text-sm font-normal text-slate-500">({items.length})</span>
        </h3>
        <button
          onClick={() => navigate(SUBTAB_ROUTE[tab])}
          className="flex items-center gap-2 px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          <Plus size={16} /> {isEs ? "Gestionar" : "Manage"}
        </button>
      </div>
      <PlantillaListaGen items={items} columns={columns} hideHeader={false} title={getSubTabLabel(tab)} />
    </TabsContent>
  );

  const SUBTAB_COUNT: Record<SubTab, number> = {
    quotations: quotations.length,
    bookings: bookings.length,
    shipments: shipments.length,
    files: files.length,
    containers: containers.length,
  };

  return (
    <div className="w-full p-6 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            {isEs ? "Centro de Operaciones" : "Operations Center"}
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            {isEs
              ? "Gestiona importaciones, exportaciones y transhipping en un solo lugar"
              : "Manage imports, exports, and transhipping in one place"}
          </p>
        </div>

        <Tabs value={direction} onValueChange={(v) => setDirection(v as OperationDirection)} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {(["IMPORT", "EXPORT", "TRANSHIPPING"] as const).map((d) => (
              <TabsTrigger key={d} value={d} className="text-base font-semibold">
                {getDirectionLabel(d)}
              </TabsTrigger>
            ))}
          </TabsList>

          {(["IMPORT", "EXPORT", "TRANSHIPPING"] as const).map((d) => (
            <TabsContent value={d} key={d} className="mt-0">
              <Tabs value={subTab} onValueChange={(v) => setSubTab(v as SubTab)} className="w-full">
                <TabsList className="grid w-full grid-cols-5 mb-4 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-1">
                  {(["quotations", "bookings", "shipments", "files", "containers"] as const).map((tab) => (
                    <TabsTrigger key={tab} value={tab} className="text-sm font-semibold">
                      {getSubTabLabel(tab)}
                      <span className="ml-1.5 rounded-full bg-slate-300 dark:bg-slate-600 px-1.5 py-0.5 text-xs font-normal text-slate-700 dark:text-slate-200">
                        {SUBTAB_COUNT[tab]}
                      </span>
                    </TabsTrigger>
                  ))}
                </TabsList>

                <div className="mt-4 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
                  {loading ? (
                    <div className="text-center py-8 text-slate-600">
                      {isEs ? "Cargando..." : "Loading..."}
                    </div>
                  ) : (
                    <>
                      {renderTabPanel("quotations", quotations, quotationColumns)}
                      {renderTabPanel("bookings", bookings, bookingColumns)}
                      {renderTabPanel("shipments", shipments, shipmentColumns)}
                      {renderTabPanel("files", files, fileColumns)}
                      {renderTabPanel("containers", containers, containerColumns)}
                    </>
                  )}
                </div>
              </Tabs>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  );
}
