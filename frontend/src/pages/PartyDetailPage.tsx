import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Pencil, Trash2 } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { useI18n } from '@/i18n';
import type { Party, Contract } from '@/lib/types';

export default function PartyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { locale } = useI18n();
  const isEs = locale === 'es';
  const { success, error: showError } = useToast();

  const [party, setParty] = useState<Party | null>(null);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'info' | 'contacts' | 'contracts'>('info');

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        // Load party
        const partyRes = await api.get<any>(`/parties/${id}/`);
        setParty(partyRes.data);

        // Load contracts if is_client
        if (partyRes.data?.is_client) {
          const contractsRes = await api.get<any>(`/contracts/by-party/${id}/`);
          setContracts(Array.isArray(contractsRes.data) ? contractsRes.data : (contractsRes.data?.results ?? []));
        }
      } catch (err) {
        console.error(err);
        showError(isEs ? 'Error cargando datos' : 'Error loading data');
      } finally {
        setLoading(false);
      }
    };

    if (id) loadData();
  }, [id, isEs, showError]);

  if (loading) {
    return <div className="p-6 text-center text-muted-foreground">{isEs ? 'Cargando...' : 'Loading...'}</div>;
  }

  if (!party) {
    return (
      <div className="p-6 text-center text-red-600">
        {isEs ? 'Empresa no encontrada' : 'Party not found'}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-muted rounded-lg">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{party.name}</h1>
          <p className="text-sm text-muted-foreground">{party.legal_name || party.trade_name || '—'}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b flex gap-4">
        {[
          { id: 'info', label: isEs ? 'Información' : 'Information' },
          { id: 'contacts', label: isEs ? 'Contactos' : 'Contacts' },
          ...(party.roles?.includes("customer") ? [{ id: 'contracts', label: isEs ? 'Contratos' : 'Contracts' }] : []),
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 font-medium border-b-2 ${
              activeTab === tab.id
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'info' && (
        <div className="grid grid-cols-2 gap-6 rounded-2xl border bg-card p-6">
          <div>
            <div className="text-xs font-semibold uppercase text-muted-foreground">Legal Name</div>
            <div className="text-sm font-medium">{party.legal_name || '—'}</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-muted-foreground">Trade Name</div>
            <div className="text-sm font-medium">{party.trade_name || '—'}</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-muted-foreground">Country</div>
            <div className="text-sm font-medium">{party.country || '—'}</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-muted-foreground">City</div>
            <div className="text-sm font-medium">{party.city || '—'}</div>
          </div>
          <div className="col-span-2">
            <div className="text-xs font-semibold uppercase text-muted-foreground">Address</div>
            <div className="text-sm font-medium">{party.address || '—'}</div>
          </div>
        </div>
      )}

      {activeTab === 'contacts' && (
        <div className="rounded-2xl border bg-card p-6">
          <p className="text-center text-muted-foreground">
            {isEs ? 'No hay contactos registrados' : 'No contacts registered'}
          </p>
        </div>
      )}

      {activeTab === 'contracts' && party.roles?.includes("customer") && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{isEs ? 'Contratos' : 'Contracts'}</h2>
            <button className="flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-sm text-primary-foreground hover:bg-primary/90">
              <Plus className="w-4 h-4" />
              {isEs ? 'Nuevo' : 'New'}
            </button>
          </div>

          {contracts.length === 0 ? (
            <div className="rounded-2xl border border-dashed py-12 text-center text-muted-foreground">
              {isEs ? 'No hay contratos' : 'No contracts'}
            </div>
          ) : (
            <div className="rounded-2xl border bg-card overflow-hidden">
              <table className="w-full">
                <thead className="border-b bg-muted/30">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-muted-foreground">
                      {isEs ? 'Número' : 'Number'}
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-muted-foreground">
                      {isEs ? 'Título' : 'Title'}
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-muted-foreground">
                      {isEs ? 'Estado' : 'Status'}
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-muted-foreground">
                      {isEs ? 'Vigencia' : 'Validity'}
                    </th>
                    <th className="px-4 py-2 text-right text-xs font-semibold uppercase text-muted-foreground">
                      {isEs ? 'Acciones' : 'Actions'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {contracts.map((contract) => (
                    <tr key={contract.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 text-sm font-mono text-primary">{contract.contract_number}</td>
                      <td className="px-4 py-3 text-sm">{contract.title}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className="inline-flex rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                          {contract.status || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {contract.start_date ? new Date(contract.start_date).toLocaleDateString(isEs ? 'es-ES' : 'en-GB') : '—'}
                      </td>
                      <td className="px-4 py-3 text-right flex items-center justify-end gap-2">
                        <button className="p-1 hover:bg-muted rounded">
                          <Pencil className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                        </button>
                        <button className="p-1 hover:bg-red-50 rounded">
                          <Trash2 className="w-4 h-4 text-muted-foreground hover:text-red-600" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
