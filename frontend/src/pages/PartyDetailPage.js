import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Pencil, Trash2 } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { useI18n } from '@/i18n';
export default function PartyDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { locale } = useI18n();
    const isEs = locale === 'es';
    const { success, error: showError } = useToast();
    const [party, setParty] = useState(null);
    const [contracts, setContracts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('info');
    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                // Load party
                const partyRes = await api.get(`/parties/${id}/`);
                setParty(partyRes.data);
                // Load contracts if is_client
                if (partyRes.data?.is_client) {
                    const contractsRes = await api.get(`/contracts/by-party/${id}/`);
                    setContracts(Array.isArray(contractsRes.data) ? contractsRes.data : (contractsRes.data?.results ?? []));
                }
            }
            catch (err) {
                console.error(err);
                showError(isEs ? 'Error cargando datos' : 'Error loading data');
            }
            finally {
                setLoading(false);
            }
        };
        if (id)
            loadData();
    }, [id, isEs, showError]);
    if (loading) {
        return _jsx("div", { className: "p-6 text-center text-muted-foreground", children: isEs ? 'Cargando...' : 'Loading...' });
    }
    if (!party) {
        return (_jsx("div", { className: "p-6 text-center text-red-600", children: isEs ? 'Empresa no encontrada' : 'Party not found' }));
    }
    return (_jsxs("div", { className: "max-w-4xl mx-auto p-6 space-y-6", children: [_jsxs("div", { className: "flex items-center gap-4", children: [_jsx("button", { onClick: () => navigate(-1), className: "p-2 hover:bg-muted rounded-lg", children: _jsx(ArrowLeft, { className: "w-5 h-5" }) }), _jsxs("div", { className: "flex-1", children: [_jsx("h1", { className: "text-2xl font-bold", children: party.name }), _jsx("p", { className: "text-sm text-muted-foreground", children: party.legal_name || party.trade_name || '—' })] })] }), _jsx("div", { className: "border-b flex gap-4", children: [
                    { id: 'info', label: isEs ? 'Información' : 'Information' },
                    { id: 'contacts', label: isEs ? 'Contactos' : 'Contacts' },
                    ...(party.roles?.includes("customer") ? [{ id: 'contracts', label: isEs ? 'Contratos' : 'Contracts' }] : []),
                ].map((tab) => (_jsx("button", { onClick: () => setActiveTab(tab.id), className: `px-4 py-2 font-medium border-b-2 ${activeTab === tab.id
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'}`, children: tab.label }, tab.id))) }), activeTab === 'info' && (_jsxs("div", { className: "grid grid-cols-2 gap-6 rounded-2xl border bg-card p-6", children: [_jsxs("div", { children: [_jsx("div", { className: "text-xs font-semibold uppercase text-muted-foreground", children: "Legal Name" }), _jsx("div", { className: "text-sm font-medium", children: party.legal_name || '—' })] }), _jsxs("div", { children: [_jsx("div", { className: "text-xs font-semibold uppercase text-muted-foreground", children: "Trade Name" }), _jsx("div", { className: "text-sm font-medium", children: party.trade_name || '—' })] }), _jsxs("div", { children: [_jsx("div", { className: "text-xs font-semibold uppercase text-muted-foreground", children: "Country" }), _jsx("div", { className: "text-sm font-medium", children: party.country || '—' })] }), _jsxs("div", { children: [_jsx("div", { className: "text-xs font-semibold uppercase text-muted-foreground", children: "City" }), _jsx("div", { className: "text-sm font-medium", children: party.city || '—' })] }), _jsxs("div", { className: "col-span-2", children: [_jsx("div", { className: "text-xs font-semibold uppercase text-muted-foreground", children: "Address" }), _jsx("div", { className: "text-sm font-medium", children: party.address || '—' })] })] })), activeTab === 'contacts' && (_jsx("div", { className: "rounded-2xl border bg-card p-6", children: _jsx("p", { className: "text-center text-muted-foreground", children: isEs ? 'No hay contactos registrados' : 'No contacts registered' }) })), activeTab === 'contracts' && party.roles?.includes("customer") && (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "text-lg font-semibold", children: isEs ? 'Contratos' : 'Contracts' }), _jsxs("button", { className: "flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-sm text-primary-foreground hover:bg-primary/90", children: [_jsx(Plus, { className: "w-4 h-4" }), isEs ? 'Nuevo' : 'New'] })] }), contracts.length === 0 ? (_jsx("div", { className: "rounded-2xl border border-dashed py-12 text-center text-muted-foreground", children: isEs ? 'No hay contratos' : 'No contracts' })) : (_jsx("div", { className: "rounded-2xl border bg-card overflow-hidden", children: _jsxs("table", { className: "w-full", children: [_jsx("thead", { className: "border-b bg-muted/30", children: _jsxs("tr", { children: [_jsx("th", { className: "px-4 py-2 text-left text-xs font-semibold uppercase text-muted-foreground", children: isEs ? 'Número' : 'Number' }), _jsx("th", { className: "px-4 py-2 text-left text-xs font-semibold uppercase text-muted-foreground", children: isEs ? 'Título' : 'Title' }), _jsx("th", { className: "px-4 py-2 text-left text-xs font-semibold uppercase text-muted-foreground", children: isEs ? 'Estado' : 'Status' }), _jsx("th", { className: "px-4 py-2 text-left text-xs font-semibold uppercase text-muted-foreground", children: isEs ? 'Vigencia' : 'Validity' }), _jsx("th", { className: "px-4 py-2 text-right text-xs font-semibold uppercase text-muted-foreground", children: isEs ? 'Acciones' : 'Actions' })] }) }), _jsx("tbody", { className: "divide-y", children: contracts.map((contract) => (_jsxs("tr", { className: "hover:bg-muted/30", children: [_jsx("td", { className: "px-4 py-3 text-sm font-mono text-primary", children: contract.contract_number }), _jsx("td", { className: "px-4 py-3 text-sm", children: contract.title }), _jsx("td", { className: "px-4 py-3 text-sm", children: _jsx("span", { className: "inline-flex rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800", children: contract.status || '—' }) }), _jsx("td", { className: "px-4 py-3 text-xs text-muted-foreground", children: contract.start_date ? new Date(contract.start_date).toLocaleDateString(isEs ? 'es-ES' : 'en-GB') : '—' }), _jsxs("td", { className: "px-4 py-3 text-right flex items-center justify-end gap-2", children: [_jsx("button", { className: "p-1 hover:bg-muted rounded", children: _jsx(Pencil, { className: "w-4 h-4 text-muted-foreground hover:text-foreground" }) }), _jsx("button", { className: "p-1 hover:bg-red-50 rounded", children: _jsx(Trash2, { className: "w-4 h-4 text-muted-foreground hover:text-red-600" }) })] })] }, contract.id))) })] }) }))] }))] }));
}
