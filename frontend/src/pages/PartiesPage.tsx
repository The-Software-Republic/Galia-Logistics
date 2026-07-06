import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Copy, Eye, Save, Trash2, UserMinus, UserPlus, Users, X } from "lucide-react";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { GenericModal } from "@/components/modals/GenericModal";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { PaginatedResponse, Party, PartyContact, PartyRole } from "@/lib/types";
import { useI18n, catalogs } from "@/i18n";

type PartyForm = {
  parent_party: string;
  name: string;
  legal_name: string;
  trade_name: string;
  tax_id: string;
  vat_number: string;
  eori: string;
  scac: string;
  iata_code: string;
  website: string;
  email: string;
  phone: string;
  country: string;
  state_province: string;
  city: string;
  postal_code: string;
  address: string;
  billing_profile: Party["billing_profile"];
  is_branch: boolean;
  notes: string;
  is_active: boolean;
  role_ids: string[];
  contacts: PartyContact[];
};

type PartyDraft = Partial<Omit<Party, "contacts">> & {
  role_ids?: string[];
  contacts?: PartyContact[];
};

const emptyForm: PartyForm = {
  parent_party: "",
  name: "",
  legal_name: "",
  trade_name: "",
  tax_id: "",
  vat_number: "",
  eori: "",
  scac: "",
  iata_code: "",
  website: "",
  email: "",
  phone: "",
  country: "",
  state_province: "",
  city: "",
  postal_code: "",
  address: "",
  billing_profile: "STANDARD",
  is_branch: false,
  notes: "",
  is_active: true,
  role_ids: [],
  contacts: [],
};

const roleFilters = [
  { key: "__all__", es: "Todos", en: "All types" },
  { key: "customer", es: "Clientes", en: "Customers" },
  { key: "shipper", es: "Embarcadores", en: "Shippers" },
  { key: "consignee", es: "Consignatarios", en: "Consignees" },
  { key: "carrier", es: "Transportistas", en: "Carriers" },
  { key: "agent", es: "Agentes", en: "Agents" },
  { key: "warehouse", es: "Almacenes", en: "Warehouses" },
  { key: "supplier", es: "Proveedores", en: "Suppliers" },
  { key: "customs_broker", es: "Agentes de aduanas", en: "Customs brokers" },
  { key: "trucker", es: "Transportistas terrestres", en: "Truckers" },
  { key: "internal_company", es: "Compañías internas", en: "Internal companies" },
] as const;

const backendPageSize = 25;
const pageSizeOptions = [25, 50, 100] as const;

function unwrap<T>(data: PaginatedResponse<T> | T[] | { results: T[] }): T[] {
  if (Array.isArray(data)) return data;
  if ('results' in data) return data.results;
  return [];
}

function errorMessage(e: any, fallback: string) {
  const data = e?.response?.data;
  if (!data) return e?.message ?? fallback;
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.join(", ");
  if (typeof data.detail === "string") return data.detail;
  return Object.entries(data)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`)
    .join(" · ");
}

function chipClass(active: boolean) {
  return active ? "bg-emerald-100 text-emerald-800" : "bg-muted/60 text-foreground";
}

function roleLabel(party: Party) {
  const matched = party.roles_detail ?? [];
  return matched.length ? matched.map((role) => role.name || role.code).join(", ") : "No roles assigned";
}

type RoleGroupKey = "maritime" | "air" | "road" | "rail" | "cabotage" | "other";
type PartyTab = "identity" | "billing" | "fiscal" | "location" | "roles" | "contacts";

function roleGroup(role: PartyRole): RoleGroupKey {
  const code = `${role.code} ${role.name}`.toLowerCase();
  if (code.includes("air") || code.includes("iata")) return "air";
  if (code.includes("rail") || code.includes("train") || code.includes("wagon")) return "rail";
  if (code.includes("road") || code.includes("truck") || code.includes("trucker") || code.includes("haul")) return "road";
  if (code.includes("cabotage") || code.includes("feeder") || code.includes("coastal")) return "cabotage";
  return "maritime";
}

export default function PartiesPage({ embedded = false }: { embedded?: boolean }) {
  const { locale } = useI18n();
  const isEs = locale === 'es';
  const cat = catalogs[isEs ? 'es' : 'en'];
  const catalog = {
    pages: {
      parties: (typeof cat.parties === 'object' ? cat.parties : {}) as Record<string, string>,
    },
    actions: {
      save: isEs ? "Guardar" : "Save",
      cancel: isEs ? "Cancelar" : "Cancel",
      add: isEs ? "Añadir" : "Add",
      delete: isEs ? "Eliminar" : "Delete",
    }
  };
  const [searchParams, setSearchParams] = useSearchParams();
  const [parties, setParties] = useState<Party[]>([]);
  const [roles, setRoles] = useState<PartyRole[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<(typeof pageSizeOptions)[number]>(25);
  const [roleFilter, setRoleFilter] = useState<(typeof roleFilters)[number]["key"]>("__all__");
  const [onlyBranches, setOnlyBranches] = useState(false);
  const [editing, setEditing] = useState<Party | null>(null);
  const [cloningSource, setCloningSource] = useState<Party | null>(null);
  const [viewing, setViewing] = useState<Party | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setEliminarTarget] = useState<Party | null>(null);
  const [contactPickerOpen, setContactPickerOpen] = useState(false);
  const [contactPickerQuery, setContactPickerQuery] = useState("");
  const [contactPickerPool, setContactPickerPool] = useState<PartyContact[]>([]);
  const [countryQuery, setCountryQuery] = useState("");
  const [stateQuery, setStateQuery] = useState("");
  const [cityQuery, setCityQuery] = useState("");
  const [contactRemovalTarget, setContactRemovalTarget] = useState<PartyContact | null>(null);
  const [viewingContact, setViewingContact] = useState<PartyContact | null>(null);
  const [form, setForm] = useState<PartyForm>(emptyForm);
  const [parentPartyQuery, setParentPartyQuery] = useState("");
  const [roleSearch, setRoleSearch] = useState("");
  const [cloneOrigin, setCloneOrigin] = useState<Party | null>(null);
  const [partyTab, setPartyTab] = useState<PartyTab>("identity");
  const [unlocodeCountryCodes, setUnlocodeCountryCodes] = useState<string[]>([]);
  const [stateOptionsByCountry, setStateOptionsByCountry] = useState<Record<string, string[]>>({});
  const [cityOptionsByKey, setCityOptionsByKey] = useState<Record<string, string[]>>({});
  const [postalOptionsByKey, setPostalOptionsByKey] = useState<Record<string, string[]>>({});
  const geoCache = useRef(new Map<string, string[]>());

  const countryDisplay = useMemo(() => new Intl.DisplayNames([isEs ? "es" : "en"], { type: "region" }), [isEs]);
  const countryOptions = useMemo(
    () => unlocodeCountryCodes.map((code) => ({ code, label: countryDisplay.of(code) ?? code })),
    [countryDisplay, unlocodeCountryCodes],
  );
  const stateOptions = useMemo(() => stateOptionsByCountry[form.country] ?? [], [form.country, stateOptionsByCountry]);
  const cityKey = `${form.country}|${form.state_province}`;
  const postalKey = `${form.country}|${form.state_province}|${form.city}`;
  const cityOptions = useMemo(() => cityOptionsByKey[cityKey] ?? [], [cityKey, cityOptionsByKey]);
  const postalSuggestions = useMemo(() => postalOptionsByKey[postalKey] ?? [], [postalKey, postalOptionsByKey]);
  const countryNameByCode = useMemo(() => new Map(countryOptions.map((country) => [country.code, country.label])), [countryOptions]);
  const stateNameByCode = useMemo(() => new Map(stateOptions.map((state) => [state, state])), [stateOptions]);

  useEffect(() => {
    setCountryQuery(countryNameByCode.get(form.country) ?? form.country);
  }, [countryNameByCode, form.country]);

  useEffect(() => {
    setStateQuery(stateNameByCode.get(form.state_province) ?? form.state_province);
  }, [form.state_province, stateNameByCode]);

  useEffect(() => {
    setCityQuery(form.city);
  }, [form.city]);

  useEffect(() => {
    if (!form.country || !form.state_province || !form.postal_code) return;
    let cancelled = false;
    const cacheKey = `cities:${form.country}:${form.state_province}:${form.postal_code}`;
    const cached = geoCache.current.get(cacheKey);
    const applyCities = (cities: string[]) => {
      setCityOptionsByKey((prev) => ({ ...prev, [cityKey]: cities }));
      if (cities.length === 1) {
        const city = cities[0];
        setForm((prev) => (prev.city === city ? prev : { ...prev, city }));
        setCityQuery(cities[0]);
      }
    };
    if (cached) {
      applyCities(cached);
      return;
    }
    void (async () => {
      try {
        const res = await api.get("/locations/cities/", {
          params: { country: form.country, state_province: form.state_province, postal_code: form.postal_code },
        });
        const results = unwrap<string>(res.data);
        geoCache.current.set(cacheKey, results);
        if (!cancelled) applyCities(results);
      } catch {
        if (!cancelled) setCityOptionsByKey((prev) => ({ ...prev, [cityKey]: [] }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [cityKey, form.country, form.postal_code, form.state_province]);

  useEffect(() => {
    if (!form.country) return;
    let cancelled = false;
    const cacheKey = `states:${form.country}`;
    const cached = geoCache.current.get(cacheKey);
    if (cached) {
      setStateOptionsByCountry((prev) => ({ ...prev, [form.country]: cached }));
      return;
    }
    void (async () => {
      try {
        const res = await api.get<{ results: string[] } | string[]>("/locations/states/", { params: { country: form.country } });
        const results = unwrap(res.data);
        geoCache.current.set(cacheKey, results);
        if (!cancelled) setStateOptionsByCountry((prev) => ({ ...prev, [form.country]: results }));
      } catch {
        if (!cancelled) setStateOptionsByCountry((prev) => ({ ...prev, [form.country]: [] }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [form.country]);

  useEffect(() => {
    if (!form.country || !form.state_province) return;
    let cancelled = false;
    const cacheKey = `cities:${form.country}:${form.state_province}`;
    const cached = geoCache.current.get(cacheKey);
    if (cached) {
      setCityOptionsByKey((prev) => ({ ...prev, [cityKey]: cached }));
      return;
    }
    void (async () => {
      try {
        const res = await api.get<{ results: string[] } | string[]>("/locations/cities/", { params: { country: form.country, state_province: form.state_province } });
        const results = unwrap(res.data);
        geoCache.current.set(cacheKey, results);
        if (!cancelled) setCityOptionsByKey((prev) => ({ ...prev, [cityKey]: results }));
      } catch {
        if (!cancelled) setCityOptionsByKey((prev) => ({ ...prev, [cityKey]: [] }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [cityKey, form.country, form.state_province]);

  useEffect(() => {
    if (!form.country || !form.state_province || !form.city) return;
    let cancelled = false;
    const cacheKey = `postcodes:${form.country}:${form.state_province}:${form.city}`;
    const cached = geoCache.current.get(cacheKey);
    if (cached) {
      setPostalOptionsByKey((prev) => ({ ...prev, [postalKey]: cached }));
      return;
    }
    void (async () => {
      try {
        const res = await api.get<{ results: string[] } | string[]>("/locations/postcodes/", { params: { country: form.country, state_province: form.state_province, city: form.city } });
        const results = unwrap(res.data);
        geoCache.current.set(cacheKey, results);
        if (!cancelled) setPostalOptionsByKey((prev) => ({ ...prev, [postalKey]: results }));
      } catch {
        if (!cancelled) setPostalOptionsByKey((prev) => ({ ...prev, [postalKey]: [] }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [form.city, form.country, form.state_province, postalKey]);

  function roleGroupLabel(group: RoleGroupKey) {
    return {
      maritime: catalog.pages.parties.groupMaritime,
      air: catalog.pages.parties.groupAir,
      road: catalog.pages.parties.groupRoad,
      rail: catalog.pages.parties.groupRail,
      cabotage: catalog.pages.parties.groupCabotage,
      other: catalog.pages.parties.groupOther,
    }[group];
  }

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [partiesRes, rolesRes, countriesRes] = await Promise.all([
        api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: backendPageSize } }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<PartyRole> | PartyRole[]>("/party-roles/", { params: { page_size: backendPageSize } }).catch(() => ({ data: [] as any })),
        api.get<{ results: string[]; count: number } | string[]>("/locations/countries/").catch(() => ({ data: [] as any })),
      ]);
      setParties(unwrap(partiesRes.data));
      setRoles(unwrap(rolesRes.data));
      setUnlocodeCountryCodes(unwrap(countriesRes.data));
    } catch (e: any) {
      setError(errorMessage(e, "Error loading parties"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [searchInput, roleFilter, onlyBranches, pageSize]);
  useEffect(() => {
    if (!formOpen || !form.country) return;
  }, [form.country, formOpen]);


  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ partyId: string }>).detail;
      if (!detail?.partyId) return;
      const target = parties.find((party) => party.id === detail.partyId);
      if (target) setViewing(target);
    };
    window.addEventListener("galia-open-party", handler as EventListener);
    return () => window.removeEventListener("galia-open-party", handler as EventListener);
  }, [parties]);

  useEffect(() => {
    const openId = searchParams.get("open");
    if (!openId || parties.length === 0) return;
    const target = parties.find((party) => party.id === openId);
    if (target) {
      setViewing(target);
      setSearchParams((prev) => {
        prev.delete("open");
        return prev;
      }, { replace: true });
    }
  }, [parties, searchParams, setSearchParams]);

  const filteredParties = useMemo(() => {
    const term = searchInput.trim().toLowerCase();
    return parties.filter((party) => {
      const matchesRole = roleFilter === "__all__" ? true : (party.roles_detail ?? []).some((role) => role.code === roleFilter);
      const matchesBranch = onlyBranches ? party.is_branch : true;
      if (!matchesRole || !matchesBranch) return false;
      if (!term) return true;
      const haystack = [
        party.name, party.legal_name, party.trade_name, party.tax_id, party.vat_number, party.eori, party.scac, party.iata_code,
        party.email, party.phone, party.country, party.city, party.postal_code, party.address, party.notes,
        party.parent_party_name ?? "",
        ...(party.roles_detail ?? []).map((role) => `${role.code} ${role.name}`),
        ...(party.contacts ?? []).flatMap((contact) => [contact.name, contact.position, contact.email, contact.phone, contact.mobile, contact.address]),
      ].join(" ").toLowerCase();
      return haystack.includes(term);
    });
  }, [parties, searchInput, roleFilter, onlyBranches]);

  function downloadBlob(filename: string, mime: string, content: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportParties(format: "json" | "csv" | "xlsx", exportItems: Party[] = filteredParties) {
    const stamp = new Date().toISOString().slice(0, 10);
    const rows = exportItems.map((party) => ({
      name: party.name,
      legal_name: party.legal_name,
      trade_name: party.trade_name,
      billing_profile: party.billing_profile,
      country: party.country,
      state_province: party.state_province,
      city: party.city,
      tax_id: party.tax_id,
      is_branch: party.is_branch,
      roles: (party.roles_detail ?? []).map((role) => role.code).join(" · "),
      contacts: (party.contacts ?? []).length,
    }));
    if (format === "json") {
      downloadBlob(`parties-${stamp}.json`, "application/json;charset=utf-8", JSON.stringify(rows, null, 2));
      return;
    }
    if (format === "csv") {
      const headers = Object.keys(rows[0] ?? {});
      const csv = [headers.join(","), ...rows.map((row) => headers.map((key) => JSON.stringify(row[key as keyof typeof row] ?? "")).join(","))].join("\n");
      downloadBlob(`parties-${stamp}.csv`, "text/csv;charset=utf-8", csv);
      return;
    }
    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, sheet, "Parties");
    XLSX.writeFile(workbook, `parties-${stamp}.xlsx`);
  }

  function openCreate(prefill?: PartyDraft) {
    setViewing(null);
    setEliminarTarget(null);
    setContactRemovalTarget(null);
    setEditing(null);
    setCloningSource(null);
    setCloneOrigin(null);
    setForm({
      ...emptyForm,
      ...prefill,
      contacts: prefill?.contacts ?? [],
      role_ids: prefill?.role_ids ?? [],
    } as PartyForm);
    setParentPartyQuery("");
    setRoleSearch("");
    setViewingContact(null);
    setPartyTab("identity");
    setFormOpen(true);
  }

  async function loadPartyDetail(party: Party) {
    try {
      const res = await api.get<Party>(`/parties/${party.id}/`);
      return res.data;
    } catch {
      return party;
    }
  }

  async function startEdit(party: Party) {
    const detail = await loadPartyDetail(party);
    openCreate({
      parent_party: detail.parent_party ?? "",
      name: detail.name ?? "",
      legal_name: detail.legal_name ?? "",
      trade_name: detail.trade_name ?? "",
      tax_id: detail.tax_id ?? "",
      vat_number: detail.vat_number ?? "",
      eori: detail.eori ?? "",
      scac: detail.scac ?? "",
      iata_code: detail.iata_code ?? "",
      website: detail.website ?? "",
      email: detail.email ?? "",
      phone: detail.phone ?? "",
      country: detail.country ?? "",
      state_province: detail.state_province ?? "",
      city: detail.city ?? "",
      postal_code: detail.postal_code ?? "",
      address: detail.address ?? "",
      billing_profile: detail.billing_profile,
      is_branch: detail.is_branch,
      notes: detail.notes ?? "",
      is_active: detail.is_active,
      role_ids: (detail.roles_detail ?? []).map((role) => role.id),
      contacts: detail.contacts ?? [],
    });
    setEditing(detail);
  }

  async function startClone(party: Party) {
    const detail = await loadPartyDetail(party);
    setCloneOrigin(detail);
    openCreate({
      parent_party: detail.parent_party ?? "",
      name: "",
      legal_name: detail.legal_name ?? "",
      trade_name: detail.trade_name ?? "",
      tax_id: "",
      vat_number: "",
      eori: detail.eori ?? "",
      scac: detail.scac ?? "",
      iata_code: detail.iata_code ?? "",
      website: detail.website ?? "",
      email: detail.email ?? "",
      phone: detail.phone ?? "",
      country: detail.country ?? "",
      state_province: detail.state_province ?? "",
      city: detail.city ?? "",
      postal_code: detail.postal_code ?? "",
      address: detail.address ?? "",
      billing_profile: detail.billing_profile,
      is_branch: detail.is_branch,
      notes: detail.notes ?? "",
      is_active: detail.is_active,
      role_ids: (detail.roles_detail ?? []).map((role) => role.id),
      contacts: (detail.contacts ?? []).map((contact) => ({
        ...contact,
        id: crypto.randomUUID(),
        party: "",
        party_name: undefined,
        created_at: "",
        updated_at: "",
      })),
    });
    setCloningSource(detail);
  }

  function resetForm() {
    setEditing(null);
    setCloningSource(null);
    setCloneOrigin(null);
    setForm(emptyForm);
    setFormOpen(false);
    setParentPartyQuery("");
    setRoleSearch("");
    setEliminarTarget(null);
    setContactRemovalTarget(null);
    setContactPickerOpen(false);
    setContactPickerQuery("");
    setViewingContact(null);
    setPartyTab("identity");
  }

  async function saveParty() {
    setError(null);
    if (!form.name.trim()) {
      setError(isEs ? "El nombre es obligatorio" : "Name is required");
      return;
    }
    try {
      const payload = {
        parent_party: form.parent_party || null,
        name: form.name.trim(),
        legal_name: form.legal_name.trim(),
        trade_name: form.trade_name.trim(),
        tax_id: form.tax_id.trim(),
        vat_number: form.vat_number.trim(),
        eori: form.eori.trim(),
        scac: form.scac.trim(),
        iata_code: form.iata_code.trim(),
        website: form.website.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        country: form.country.trim().toUpperCase(),
        state_province: form.state_province.trim(),
        city: form.city.trim(),
        postal_code: form.postal_code.trim(),
        address: form.address.trim(),
        billing_profile: form.billing_profile,
        is_branch: form.is_branch,
        notes: form.notes.trim(),
        is_active: form.is_active,
        role_ids: form.role_ids,
      };
      const partyRes = editing
        ? await api.patch<Party>(`/parties/${editing.id}/`, payload)
        : await api.post<Party>("/parties/", payload);
      const saved = partyRes.data;
      const currentContacts = form.contacts.filter((contact) => contact.name.trim());
      const partyId = saved.id;
      const knownContacts = new Map(
        [...parties.flatMap((party) => party.contacts ?? []), ...contactPickerPool, ...viewingContacts]
          .map((contact) => [contact.id, contact]),
      );
      const desiredContactIds = new Set(currentContacts.map((contact) => contact.id));
      const shouldSyncRemovedContacts = Boolean(editing);

      await Promise.all(currentContacts.map(async (contact) => {
        const existing = !cloningSource ? knownContacts.get(contact.id) : undefined;
        const contactOwner = existing?.party && existing.party !== partyId ? existing.party : partyId;
        const contactPayload = {
          party: contactOwner,
          name: contact.name.trim(),
          position: contact.position.trim(),
          shared_party_ids: [...new Set((contact.shared_party_ids ?? []).filter((linkedPartyId) => linkedPartyId !== contactOwner))],
          email: contact.email.trim(),
          phone: contact.phone.trim(),
          mobile: contact.mobile.trim(),
          address: contact.address.trim(),
          notes: contact.notes.trim(),
          is_primary: contact.is_primary,
        };
        if (existing) {
          await api.patch(`/party-contacts/${existing.id}/`, contactPayload);
        } else {
          await api.post("/party-contacts/", contactPayload);
        }
      }));

      if (shouldSyncRemovedContacts) {
        // Get the Unassigned Contacts pool ID
        const unassignedPool = parties.find((p) => p.name === "[Unassigned Contacts]");
        await Promise.all(
          viewingContacts
            .filter((contact) => !desiredContactIds.has(contact.id))
            .map(async (contact) => {
              const sharedPartyIds = (contact.shared_party_ids ?? []).filter((partyIdToRemove) => partyIdToRemove !== partyId);
              if (contact.party === partyId && sharedPartyIds.length === 0) {
                // Move unassociated contact to the Unassigned pool instead of setting party to null
                await api.patch(`/party-contacts/${contact.id}/`, {
                  party: unassignedPool?.id ?? contact.party,
                  shared_party_ids: [],
                });
                return;
              }
              if (contact.party === partyId) {
                await api.patch(`/party-contacts/${contact.id}/`, {
                  party: sharedPartyIds[0] ?? contact.party,
                  shared_party_ids: sharedPartyIds.slice(1),
                });
                return;
              }
              await api.patch(`/party-contacts/${contact.id}/`, {
                party: contact.party,
                shared_party_ids: sharedPartyIds,
              });
            }),
        );
      }

      resetForm();
      await load();
    } catch (e: any) {
      setError(errorMessage(e, isEs ? "Error guardando party" : "Error saving party"));
    }
  }

  async function deleteParty(party: Party) {
    setError(null);
    try {
      await api.delete(`/parties/${party.id}/`);
      setEliminarTarget(null);
      await load();
    } catch (e: any) {
      setError(errorMessage(e, isEs ? "Error eliminando party" : "Error deleting party"));
    }
  }

  const activeParty = viewing ?? editing ?? cloningSource;

  const viewingFamilyPartyIds = useMemo(() => {
    if (!activeParty) return [];
    const root = activeParty.parent_party
      ? parties.find((party) => party.id === activeParty.parent_party) ?? activeParty
      : activeParty;
    const branchIds = parties.filter((party) => party.parent_party === root.id).map((party) => party.id);
    return [root.id, ...branchIds];
  }, [activeParty, parties]);

  const viewingContacts = useMemo(() => {
    if (!activeParty) return [];
    const linked = new Map<string, PartyContact>();
    (activeParty.contacts ?? []).forEach((contact) => {
      const isLinkedToActive = contact.party === activeParty.id || (contact.shared_party_ids ?? []).includes(activeParty.id);
      if (isLinkedToActive) linked.set(contact.id, contact);
    });
    parties.flatMap((party) => party.contacts ?? []).forEach((contact) => {
      const isLinkedToActive = contact.party === activeParty.id || (contact.shared_party_ids ?? []).includes(activeParty.id);
      if (isLinkedToActive) linked.set(contact.id, contact);
    });
    return Array.from(linked.values());
  }, [activeParty, parties]);

  const viewingFamilyContacts = useMemo(() => {
    if (!activeParty) return [];
    const currentIds = new Set(viewingContacts.map((contact) => contact.id));
    // Show all contacts from the pool that aren't already assigned to this party
    return contactPickerPool.filter((contact) => !currentIds.has(contact.id));
  }, [activeParty, contactPickerPool, viewingContacts]);

  const filteredContactPickerContacts = useMemo(() => {
    const term = contactPickerQuery.trim().toLowerCase();
    return viewingFamilyContacts.filter((contact) => {
      const haystack = [
        contact.id,
        contact.name,
        contact.position,
        contact.email,
        contact.phone,
        contact.mobile,
        contact.address,
        contact.notes,
        contact.party_name ?? "",
        contact.party ?? "",
        (contact.shared_party_ids ?? []).join(" "),
      ].join(" ").toLowerCase();
      return !term || haystack.includes(term);
    });
  }, [contactPickerQuery, viewingFamilyContacts]);

  const availableRoles = useMemo(
    () => roles
      .filter((role) => !form.role_ids.includes(role.id))
      .filter((role) => {
        const term = roleSearch.trim().toLowerCase();
        if (!term) return true;
        return `${role.code} ${role.name}`.toLowerCase().includes(term);
      }),
    [form.role_ids, roleSearch, roles],
  );

  const selectedRoles = useMemo(
    () => roles.filter((role) => form.role_ids.includes(role.id)),
    [form.role_ids, roles],
  );

  function addRole(roleId: string) {
    setForm((prev) => (prev.role_ids.includes(roleId) ? prev : { ...prev, role_ids: [...prev.role_ids, roleId] }));
  }

  function removeRole(roleId: string) {
    setForm((prev) => ({ ...prev, role_ids: prev.role_ids.filter((id) => id !== roleId) }));
  }

  async function openAddContactPicker() {
    if (!activeParty) return;
    setError(null);
    try {
      const res = await api.get<PaginatedResponse<PartyContact> | PartyContact[]>("/party-contacts/", {
        params: { page_size: 500 },  // ponytail: load reasonable pool; if >500 contacts needed, add backend filter endpoint
      });
      setContactPickerPool(unwrap(res.data));
      setContactPickerOpen(true);
      setContactPickerQuery("");
    } catch (e: any) {
      setError(errorMessage(e, isEs ? "Error cargando contactos" : "Error loading contacts"));
    }
  }

  async function openViewingParty(party: Party) {
    setViewing(await loadPartyDetail(party));
  }

  async function refreshViewingParty(partyId: string) {
    try {
      const res = await api.get<Party>(`/parties/${partyId}/`);
      setViewing(res.data);
    } catch {
      // keep current modal state if refresh fails
    }
  }

  async function addContactToViewing(contact: PartyContact) {
    if (!activeParty) return;
    const familyIds = new Set(viewingFamilyPartyIds);
    if (contact.party && !familyIds.has(contact.party)) {
      setError(isEs ? "Ese contacto no pertenece a esta familia de parties." : "That contact does not belong to this party family.");
      return;
    }
    if (editing || cloningSource) {
      setForm((prev) => {
        const exists = (prev.contacts ?? []).some((item) => item.id === contact.id);
        if (exists) return prev;
        return {
          ...prev,
          contacts: [
            ...(prev.contacts ?? []),
            {
              ...contact,
              shared_party_ids: [...new Set([...(contact.shared_party_ids ?? []), activeParty.id])],
            },
          ],
        };
      });
      setContactPickerOpen(false);
      return;
    }
    try {
      if (!contact.party) {
        await api.patch(`/party-contacts/${contact.id}/`, {
          party: activeParty.id,
          shared_party_ids: [],
        });
      } else {
        await api.patch(`/party-contacts/${contact.id}/`, {
          party: contact.party,
          shared_party_ids: Array.from(new Set([...(contact.shared_party_ids ?? []), activeParty.id])),
        });
      }
      setContactPickerOpen(false);
      await load();
      await refreshViewingParty(activeParty.id);
    } catch (e: any) {
      setError(errorMessage(e, isEs ? "Error añadiendo contacto" : "Error adding contact"));
    }
  }

  async function removeContactFromViewing(contact: PartyContact) {
    if (!activeParty) return;
    if (editing || cloningSource) {
      setForm((prev) => ({
        ...prev,
        contacts: (prev.contacts ?? []).filter((item) => item.id !== contact.id),
      }));
      setContactRemovalTarget(null);
      return;
    }
    try {
      const sharedPartyIds = (contact.shared_party_ids ?? []).filter((partyId) => partyId !== activeParty.id);
      if (contact.party === activeParty.id && sharedPartyIds.length === 0) {
        await api.patch(`/party-contacts/${contact.id}/`, {
          party: null,
          shared_party_ids: [],
        });
      } else if (contact.party === activeParty.id) {
        await api.patch(`/party-contacts/${contact.id}/`, {
          party: sharedPartyIds[0] ?? contact.party,
          shared_party_ids: sharedPartyIds.slice(1),
        });
      } else {
        await api.patch(`/party-contacts/${contact.id}/`, {
          party: contact.party,
          shared_party_ids: sharedPartyIds,
        });
      }
      setContactRemovalTarget(null);
      await load();
      await refreshViewingParty(activeParty.id);
    } catch (e: any) {
      setError(errorMessage(e, isEs ? "Error eliminando contacto" : "Error removing contact"));
    }
  }

  const totalContacts = parties.reduce((sum, party) => sum + (party.contacts?.length ?? 0), 0);
  const branchCount = parties.filter((party) => party.is_branch).length;

  return (
    <div className="space-y-4 p-6">
      {error && <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

      {!embedded && (
        <div className="rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="flex items-start gap-3">
              <Users className="mt-1 h-7 w-7 shrink-0 text-cyan-600" />
              <div>
                <h1 className="text-2xl font-bold tracking-tight">{isEs ? "Empresas/Entidades" : "Companies/Parties"}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {isEs ? "Maestro unificado para clientes, embarcadores, consignatarios, transportistas, agentes, almacenes y compañías internas." : "Unified master for customers, shippers, consignees, carriers, agents, warehouses and internal companies."}
                </p>
              </div>
            </div>
            <div className="rounded-full border bg-background px-4 py-2 text-sm font-semibold text-foreground shadow-sm">
              {parties.length} {isEs ? "total" : "total"}
            </div>
          </div>
        </div>
      )}

      {/* External filters not covered by PlantillaListaGen */}
      <div className="flex flex-wrap items-center gap-3">
        <select className="rounded-lg border bg-background px-3 py-2 text-sm" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}>
          {roleFilters.map((f) => <option key={f.key} value={f.key}>{isEs ? f.es : f.en}</option>)}
        </select>
        <label className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer">
          <input type="checkbox" checked={onlyBranches} onChange={(e) => setOnlyBranches(e.target.checked)} />
          {isEs ? "Solo sucursales" : "Branches only"}
        </label>
        <select
          className="ml-auto w-28 rounded-lg border bg-background px-3 py-2 text-sm"
          value={pageSize}
          onChange={(e) => setPageSize(Number(e.target.value) as typeof pageSize)}
          aria-label={isEs ? "Registros por página" : "Rows per page"}
        >
          {pageSizeOptions.map((size) => (
            <option key={size} value={size}>{size}</option>
          ))}
        </select>
        {(roleFilter !== "__all__" || onlyBranches) && (
          <button className="text-sm text-muted-foreground hover:text-foreground underline" onClick={() => { setRoleFilter("__all__"); setOnlyBranches(false); }} type="button">
            {isEs ? "Limpiar filtros" : "Clear filters"}
          </button>
        )}
      </div>

      <PlantillaListaGen<Party>
        items={filteredParties}
        loading={loading}
        columns={[
          {
            key: "name", label: isEs ? "Nombre" : "Name", sortable: true,
            render: (v, party) => (
              <div>
                <div className="font-medium leading-tight">{v || "—"}</div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {party.roles_detail?.map((r: any) => r.code).join(" · ") || (isEs ? "Sin roles" : "No roles")}
                </div>
              </div>
            ),
          },
          { key: "legal_name", label: isEs ? "Razón social" : "Legal name", sortable: true },
          { key: "trade_name", label: isEs ? "Comercial" : "Trade name", sortable: true },
          { key: "billing_profile", label: isEs ? "Facturación" : "Billing", sortable: true, width: 110 },
          { key: "country", label: isEs ? "País" : "Country", sortable: true, width: 70 },
          { key: "city", label: isEs ? "Ciudad" : "City", sortable: true, width: 120 },
          {
            key: "is_active", label: isEs ? "Estado" : "Status", width: 80,
            render: (v) => <span className={`text-xs font-medium ${v ? "text-emerald-700" : "text-muted-foreground"}`}>{v ? (isEs ? "Activo" : "Active") : (isEs ? "Inactivo" : "Inactive")}</span>,
          },
        ]}
        title=""
        description=""
        hideHeader
        onSearch={(q) => setSearchInput(q)}
        onCreate={() => openCreate()}
        onEdit={startEdit}
        onView={openViewingParty}
        onClone={startClone}
        onDelete={setEliminarTarget}
        onExport={exportParties}
        getItemId={(p) => p.id}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        labels={{ search: isEs ? "Buscar empresas/entidades..." : "Search companies/parties...", create: isEs ? "Nuevo" : "New" }}
      />

      <GenericModal
        open={formOpen}
        onOpenChange={(open) => { if (!open) resetForm(); else setFormOpen(true); }}
        title={editing ? catalog.pages.parties.editTitle : cloningSource ? catalog.pages.parties.cloneTitle : catalog.pages.parties.createTitle}
        maxWidth="sm:max-w-6xl"
      >
        <div className="space-y-5 pr-1">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => {
                const base = editing ?? cloningSource ?? cloneOrigin ?? viewing;
                if (base) startClone(base);
              }}
              disabled={!editing && !cloningSource && !cloneOrigin && !viewing}
              aria-label={isEs ? "Clonar empresa/entidad" : "Clone company/party"}
            >
              <Copy className="h-4 w-4" />
            </Button>
            <label className="flex items-center gap-3 rounded-full border bg-background px-4 py-2 text-sm font-medium text-foreground">
              <input type="checkbox" checked={form.is_active} onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))} />
              {isEs ? "Activo" : "Active"}
            </label>
          </div>
          <div className="flex flex-wrap gap-2 border-b pb-2">
            {[
              ["identity", isEs ? "Identidad" : "Identity"],
              ["billing", isEs ? "Jerarquía y facturación" : "Hierarchy & billing"],
              ["fiscal", isEs ? "Fiscal / comercial" : "Fiscal / commercial"],
              ["location", isEs ? "Ubicación" : "Location"],
              ["roles", isEs ? "Roles" : "Roles"],
              ["contacts", isEs ? "Contactos" : "Contacts"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPartyTab(key as PartyTab)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${partyTab === key ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted/50 text-muted-foreground hover:text-foreground"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <div className={`${partyTab !== "identity" ? "hidden" : ""}`}>
                <div className="space-y-3">
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {isEs ? "Nombre" : "Name"}
                    <Input className="mt-1" value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {isEs ? "Razón social" : "Legal name"}
                    <Input className="mt-1" value={form.legal_name} onChange={(e) => setForm((prev) => ({ ...prev, legal_name: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {isEs ? "Nombre comercial" : "Trade name"}
                    <Input className="mt-1" value={form.trade_name} onChange={(e) => setForm((prev) => ({ ...prev, trade_name: e.target.value }))} />
                  </label>
                </div>
              </div>

              <div className={`${partyTab !== "billing" ? "hidden" : ""}`}>
                <div className="space-y-4">
                  <label className="flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm">
                    <input type="checkbox" checked={form.is_branch} onChange={(e) => setForm((prev) => ({ ...prev, is_branch: e.target.checked, parent_party: e.target.checked ? prev.parent_party : "" }))} />
                    {isEs ? "Sucursal" : "Branch"}
                  </label>
                  {form.is_branch ? (
                    <div className="rounded-2xl border bg-muted/40 p-4">
                      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{isEs ? "Party madre" : "Mother party"}</div>
                      <Input
                        placeholder={isEs ? "Buscar por cualquier campo..." : "Search by any field..."}
                        value={parentPartyQuery}
                        onChange={(e) => setParentPartyQuery(e.target.value)}
                      />
                      <div className="mt-3 max-h-56 overflow-y-auto space-y-2">
                        {parties
                          .filter((party) => !party.is_branch)
                          .filter((party) => party.id !== editing?.id)
                          .filter((party) => {
                            const family = [party.name, party.legal_name, party.trade_name, party.tax_id, party.vat_number, party.eori, party.scac, party.iata_code, party.country, party.state_province, party.city, party.address, party.email, party.phone].join(" ").toLowerCase();
                            return !parentPartyQuery.trim() || family.includes(parentPartyQuery.trim().toLowerCase());
                          })
                          .map((party) => (
                            <button
                              key={party.id}
                              type="button"
                              className={`flex w-full items-start justify-between rounded-2xl border px-4 py-3 text-left transition hover:bg-muted/60 ${form.parent_party === party.id ? "border-cyan-500 bg-cyan-50" : "bg-background"}`}
                              onClick={() => setForm((prev) => ({ ...prev, parent_party: party.id }))}
                            >
                              <div>
                                <div className="font-medium text-foreground">{party.name}</div>
                                <div className="text-xs text-muted-foreground">{party.legal_name || party.trade_name || (isEs ? "Sin razón social" : "No legal name")} · {party.country || "—"} {party.city || ""}</div>
                              </div>
                              {form.parent_party === party.id ? <Badge>{isEs ? "Seleccionado" : "Selected"}</Badge> : null}
                            </button>
                          ))}
                      </div>
                    </div>
                  ) : null}
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {isEs ? "Perfil de facturación" : "Billing profile"}
                    <select className="mt-1 w-full rounded-2xl border bg-background px-4 py-3 font-sans text-[15px]" value={form.billing_profile} onChange={(e) => setForm((prev) => ({ ...prev, billing_profile: e.target.value as PartyForm["billing_profile"] }))}>
                      <option value="STANDARD">{"Standard"}</option>
                      <option value="PREPAID">{"Prepaid"}</option>
                      <option value="COLLECT">{"Collect"}</option>
                      <option value="THIRD_PARTY">{isEs ? "Tercero" : "Third party"}</option>
                      <option value="CONSOLIDATED">{isEs ? "Consolidado" : "Consolidated"}</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className={`${partyTab !== "fiscal" ? "hidden" : ""}`}>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {isEs ? "NIF / Tax ID" : "Tax ID"}
                    <Input className="mt-1" value={form.tax_id} onChange={(e) => setForm((prev) => ({ ...prev, tax_id: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {isEs ? "Número VAT" : "VAT number"}
                    <Input className="mt-1" value={form.vat_number} onChange={(e) => setForm((prev) => ({ ...prev, vat_number: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    EORI
                    <Input className="mt-1" value={form.eori} onChange={(e) => setForm((prev) => ({ ...prev, eori: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    SCAC
                    <Input className="mt-1" value={form.scac} onChange={(e) => setForm((prev) => ({ ...prev, scac: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    IATA code
                    <Input className="mt-1" value={form.iata_code} onChange={(e) => setForm((prev) => ({ ...prev, iata_code: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {isEs ? "Web" : "Website"}
                    <Input className="mt-1" value={form.website} onChange={(e) => setForm((prev) => ({ ...prev, website: e.target.value }))} />
                  </label>
                </div>
              </div>

              <div className={`${partyTab !== "location" ? "hidden" : ""}`}>
                <div className="space-y-3 [&_input]:block [&_input]:w-full [&_select]:block [&_select]:w-full">
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {isEs ? "País" : "Country"}
                    <input
                      className="mt-1 w-full rounded-2xl border bg-background px-4 py-3 font-sans text-[15px]"
                      list="party-country-options"
                      placeholder={isEs ? "Buscar país" : "Search country"}
                      value={countryQuery}
                      onChange={(e) => setCountryQuery(e.target.value)}
                      onBlur={() => {
                        const next = countryQuery.trim().toLowerCase();
                        if (!next) {
                          setForm((prev) => ({ ...prev, country: "", state_province: "", city: "", postal_code: "" }));
                          return;
                        }
                        const match = countryOptions.find((country) => country.label.toLowerCase() === next || country.code.toLowerCase() === next);
                        if (!match) {
                          setCountryQuery(countryNameByCode.get(form.country) ?? form.country);
                          return;
                        }
                        setForm((prev) => ({ ...prev, country: match.code, state_province: "", city: "", postal_code: "" }));
                        setCountryQuery(match.label);
                      }}
                    />
                    <datalist id="party-country-options">
                      {countryOptions.map((country) => <option key={country.code} value={country.label} />)}
                    </datalist>
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {isEs ? "Estado / provincia" : "State / province"}
                    <input
                      className="mt-1 w-full rounded-2xl border bg-background px-4 py-3 font-sans text-[15px] disabled:cursor-not-allowed disabled:bg-muted/40"
                      list="party-state-options"
                      placeholder={form.country ? (isEs ? "Buscar estado / provincia" : "Search state / province") : (isEs ? "Selecciona un país primero" : "Select a country first")}
                      value={stateQuery}
                      disabled={!form.country}
                      onChange={(e) => setStateQuery(e.target.value)}
                      onBlur={() => {
                        if (!form.country) return;
                        const next = stateQuery.trim().toLowerCase();
                        if (!next) {
                          setForm((prev) => ({ ...prev, state_province: "", city: "", postal_code: "" }));
                          return;
                        }
                        const match = stateOptions.find((state) => state.toLowerCase() === next);
                        if (!match) {
                          setStateQuery(stateNameByCode.get(form.state_province) ?? form.state_province);
                          return;
                        }
                        setForm((prev) => ({ ...prev, state_province: match, city: "", postal_code: "" }));
                        setStateQuery(match);
                      }}
                    />
                    <datalist id="party-state-options">
                      {stateOptions.map((state) => <option key={state} value={state} />)}
                    </datalist>
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {isEs ? "Ciudad / localidad" : "City / locality"}
                    <input
                      className="mt-1 w-full rounded-2xl border bg-background px-4 py-3 font-sans text-[15px] disabled:cursor-not-allowed disabled:bg-muted/40"
                      list="party-city-options"
                      placeholder={form.state_province ? (isEs ? "Buscar ciudad / localidad" : "Search city / locality") : (isEs ? "Selecciona un estado / provincia primero" : "Select a state / province first")}
                      value={cityQuery}
                      disabled={!form.state_province}
                      onChange={(e) => {
                        const next = e.target.value;
                        setCityQuery(next);
                        setForm((prev) => ({ ...prev, city: next }));
                      }}
                      onBlur={() => {
                        if (!form.state_province) return;
                        const next = cityQuery.trim().toLowerCase();
                        if (!next) {
                          setForm((prev) => ({ ...prev, city: "", postal_code: "" }));
                          return;
                        }
                        const match = cityOptions.find((city) => city.toLowerCase() === next);
                        if (!match) {
                          setCityQuery(form.city);
                          return;
                        }
                        const postal = postalSuggestions[0] ?? "";
                        setForm((prev) => ({ ...prev, city: match, postal_code: postal || prev.postal_code }));
                        setCityQuery(match);
                      }}
                    />
                    <datalist id="party-city-options">
                      {cityOptions.map((city) => <option key={city} value={city} />)}
                    </datalist>
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {isEs ? "Código postal" : "Postal code"}
                    <input
                      className="mt-1 w-full rounded-2xl border bg-background px-4 py-3 font-sans text-[15px]"
                      list="party-postal-options"
                      placeholder={isEs ? "Buscar código postal" : "Search postal code"}
                      value={form.postal_code}
                      onChange={(e) => setForm((prev) => ({ ...prev, postal_code: e.target.value }))}
                    />
                    <datalist id="party-postal-options">
                      {postalSuggestions.map((postal) => <option key={postal} value={postal} />)}
                    </datalist>
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {isEs ? "Dirección" : "Address"}
                <textarea className="mt-1 min-h-32 rounded-3xl border bg-background px-4 py-3" value={form.address} onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))} />
              </label>
              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {isEs ? "Notas" : "Notes"}
                <textarea className="mt-1 min-h-32 rounded-3xl border bg-background px-4 py-3" value={form.notes} onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))} />
              </label>
            </div>
          </div>

          <div className={`grid gap-5 lg:grid-cols-2 ${partyTab !== "roles" ? "hidden" : ""}`}>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{catalog.pages.parties.availableRoles}</div>
                <Badge variant="outline">{availableRoles.length}</Badge>
              </div>
              <Input placeholder={isEs ? "Buscar roles..." : "Search roles..."} value={roleSearch} onChange={(e) => setRoleSearch(e.target.value)} />
              <div className="max-h-[26rem] space-y-4 overflow-y-auto rounded-2xl border bg-background p-4 pr-3">
                {(["maritime", "air", "road", "rail", "cabotage", "other"] as RoleGroupKey[]).map((group) => {
                  const grouped = availableRoles.filter((role) => roleGroup(role) === group);
                  if (grouped.length === 0) return null;
                  return (
                    <div key={group}>
                      <div className="mb-2 flex items-center justify-between">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">{roleGroupLabel(group)}</div>
                        <span className="text-xs text-muted-foreground">{grouped.length}</span>
                      </div>
                      <div className="space-y-2">
                        {grouped.map((role) => {
                          return (
                            <button
                              key={role.id}
                              type="button"
                              className="flex w-full items-start justify-between rounded-2xl border bg-muted/40 px-4 py-3 text-left text-sm transition hover:bg-muted/60"
                              onClick={() => addRole(role.id)}
                            >
                              <span className="min-w-0">
                                <span className="block text-sm font-medium leading-tight text-foreground">{role.name}</span>
                              </span>
                              <ArrowRight className="ml-3 h-4 w-4 shrink-0 text-muted-foreground" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{catalog.pages.parties.selectedRoles}</div>
                <Badge variant="outline">{selectedRoles.length}</Badge>
              </div>
              <div className="max-h-[26rem] space-y-2 overflow-y-auto rounded-2xl border bg-background p-4 pr-3">
                {selectedRoles.map((role) => {
                  return (
                    <button
                      key={role.id}
                      type="button"
                      className="flex w-full items-start justify-between rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-left text-sm transition hover:bg-cyan-100"
                      onClick={() => removeRole(role.id)}
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-medium leading-tight text-foreground">{role.name}</span>
                      </span>
                      <ArrowLeft className="ml-3 h-4 w-4 shrink-0 text-cyan-600" />
                    </button>
                  );
                })}
                {selectedRoles.length === 0 ? <div className="rounded-2xl border border-dashed px-4 py-6 text-sm text-muted-foreground">{isEs ? "Todavía no hay roles seleccionados." : "No roles selected yet."}</div> : null}
              </div>
            </div>
          </div>

          <div className={`${partyTab !== "contacts" ? "hidden" : ""}`}>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-base font-semibold text-foreground">{isEs ? "Contactos" : "Contacts"}</h3>
                <p className="text-sm text-muted-foreground">
                  {isEs ? "Añade o quita contactos vinculados a esta empresa/entidad sin salir de la ficha." : "Add or remove contacts linked to this company/party without leaving the record."}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={openAddContactPicker}
                disabled={!activeParty}
                aria-label={isEs ? "Agregar contacto" : "Add contact"}
                >
                  <UserPlus className="h-4 w-4" />
                </Button>
              </div>
            <div className="mt-4 space-y-3">
              {(form.contacts?.length ?? 0) > 0 ? (
                <div className="space-y-3">
                  {form.contacts.map((contact) => (
                    <div key={contact.id} className="rounded-2xl border bg-background p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-medium text-foreground">{contact.name}</div>
                          <div className="mt-2 text-sm text-muted-foreground">{contact.position || (isEs ? "Sin posición" : "No position")}</div>
                          <div className="mt-1 text-sm text-muted-foreground">
                            {contact.email || (isEs ? "Sin email" : "No email")} · {contact.phone || contact.mobile || (isEs ? "Sin teléfono" : "No phone")}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {contact.is_primary ? <Badge>Primary</Badge> : <Badge variant="outline">Contact</Badge>}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-foreground"
                            onClick={() => setViewingContact(contact)}
                            aria-label={isEs ? "Ver contacto" : "View contact"}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setContactRemovalTarget(contact)}
                            aria-label={isEs ? "Eliminar contacto" : "Remove contact"}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">{isEs ? "No hay contactos incrustados en este party." : "No embedded contacts on this party."}</div>
              )}
            </div>
          </div>

        </div>

        {/* Action Buttons Footer */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-t border-border bg-card">
          {/* Delete Button - Left Side */}
          <Button
            type="button"
            variant="destructive"
            size="default"
            onClick={() => editing && setEliminarTarget(editing)}
            disabled={!editing}
            className="flex items-center gap-2"
            aria-label={isEs ? "Eliminar empresa/entidad" : "Delete company/party"}
          >
            <Trash2 className="h-4 w-4" />
            <span>{isEs ? "Eliminar" : "Delete"}</span>
          </Button>

          {/* Action Buttons - Right Side */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="default"
              onClick={resetForm}
              type="button"
              className="flex items-center gap-2"
              aria-label={isEs ? "Cancelar" : "Cancel"}
            >
              <X className="h-4 w-4" />
              <span>{catalog.actions.cancel}</span>
            </Button>
            <Button
              onClick={() => void saveParty()}
              type="button"
              size="default"
              className="flex items-center gap-2"
              aria-label={editing ? (isEs ? "Guardar cambios" : "Save changes") : isEs ? "Crear empresa/entidad" : "Create company/party"}
            >
              <Save className="h-4 w-4" />
              <span>{catalog.actions.save}</span>
            </Button>
          </div>
        </div>

      </div>
    </div>
      </GenericModal>

      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={catalog.pages.parties.partyOverview} maxWidth="sm:max-w-4xl">
        {viewing ? (
          <div className="space-y-4">
            <div className="rounded-2xl border bg-muted/40 p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">{isEs ? "Maestro operativo" : "Operational master"}</div>
                  <h2 className="mt-1 text-2xl font-semibold">{viewing.name}</h2>
                  <div className="mt-1 text-sm text-muted-foreground">{viewing.legal_name || viewing.trade_name || (isEs ? "Sin razón social / comercial" : "No legal/trade name")} {viewing.parent_party_name ? `· ${isEs ? "Sucursal de" : "Branch of"} ${viewing.parent_party_name}` : ""}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge>{viewing.billing_profile}</Badge>
                  <Badge className={chipClass(viewing.is_active)}>{viewing.is_active ? (isEs ? "Activo" : "Active") : (isEs ? "Inactivo" : "Inactive")}</Badge>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-xl border bg-background p-3"><div className="text-xs text-muted-foreground">{isEs ? "Cotizaciones" : "Quotations"}</div><div className="text-xl font-semibold">{viewing.quotations_count ?? 0}</div></div>
              <div className="rounded-xl border bg-background p-3"><div className="text-xs text-muted-foreground">{"Bookings"}</div><div className="text-xl font-semibold">{viewing.bookings_count ?? 0}</div></div>
              <div className="rounded-xl border bg-background p-3"><div className="text-xs text-muted-foreground">{isEs ? "Expedientes" : "Files"}</div><div className="text-xl font-semibold">{viewing.shipments_count ?? 0}</div></div>
              <div className="rounded-xl border bg-background p-3"><div className="text-xs text-muted-foreground">{"B/Ls"}</div><div className="text-xl font-semibold">{viewing.bills_of_lading_count ?? 0}</div></div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-2xl border bg-background p-4">
                <div className="text-sm font-medium">{isEs ? "Identidad" : "Identity"}</div>
                <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-muted-foreground">
                  <div><span className="font-medium text-foreground">Tax ID:</span> {viewing.tax_id || "—"}</div>
                  <div><span className="font-medium text-foreground">VAT:</span> {viewing.vat_number || "—"}</div>
                  <div><span className="font-medium text-foreground">EORI:</span> {viewing.eori || "—"}</div>
                  <div><span className="font-medium text-foreground">SCAC:</span> {viewing.scac || "—"}</div>
                  <div><span className="font-medium text-foreground">IATA:</span> {viewing.iata_code || "—"}</div>
                  <div><span className="font-medium text-foreground">Website:</span> {viewing.website || "—"}</div>
                </div>
              </div>
              <div className="rounded-2xl border bg-background p-4">
                <div className="text-sm font-medium">{isEs ? "Ubicación y facturación" : "Location and billing"}</div>
                <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-muted-foreground">
                  <div><span className="font-medium text-foreground">{isEs ? "País:" : "Country:"}</span> {viewing.country || "—"}</div>
                  <div><span className="font-medium text-foreground">{isEs ? "Estado/Provincia:" : "State/Province:"}</span> {viewing.state_province || "—"}</div>
                  <div><span className="font-medium text-foreground">{isEs ? "Ciudad:" : "City:"}</span> {viewing.city || "—"}</div>
                  <div><span className="font-medium text-foreground">{isEs ? "Código postal:" : "Postal code:"}</span> {viewing.postal_code || "—"}</div>
                  <div><span className="font-medium text-foreground">{isEs ? "Dirección:" : "Address:"}</span> {viewing.address || "—"}</div>
                  <div><span className="font-medium text-foreground">Roles:</span> {roleLabel(viewing)}</div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border bg-background p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">{isEs ? "Contactos" : "Contacts"}</div>
                  <div className="text-sm text-muted-foreground">{viewingContacts.length} {isEs ? "contactos" : "contacts"}</div>
                </div>
              </div>
              <div className="mt-3 space-y-2">
                {viewingContacts.map((contact) => (
                  <div key={contact.id} className="rounded-xl border bg-muted/40 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-medium">{contact.name}</div>
                      <div className="flex items-center gap-2">
                        {contact.is_primary ? <Badge>Primary</Badge> : null}
                        {contact.party_name ? <span className="text-xs text-muted-foreground">{contact.party_name}</span> : null}
                        <button
                          type="button"
                          className="rounded-full border bg-background p-1 text-muted-foreground hover:bg-muted/60"
                          onClick={(event) => {
                            event.stopPropagation();
                            setContactRemovalTarget(contact);
                          }}
                          aria-label={isEs ? "Eliminar contacto" : "Remove contact"}
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">{contact.position || (isEs ? "Sin posición" : "No position")} · {contact.email || (isEs ? "Sin email" : "No email")} · {contact.phone || contact.mobile || (isEs ? "Sin teléfono" : "No phone")}</div>
                  </div>
                ))}
                {viewingContacts.length === 0 ? <div className="text-sm text-muted-foreground">{isEs ? "No hay contactos registrados." : "No contacts registered."}</div> : null}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <Link className="group flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-4 text-sm font-semibold text-foreground shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md" to={`/quotations?search=${encodeURIComponent(viewing.name)}`}>
                <span>{isEs ? "Cotizaciones" : "Quotations"}</span>
                <span className="rounded-full bg-background px-3 py-1 text-[11px] font-semibold text-cyan-700 shadow-sm">{isEs ? "Abrir" : "Open"}</span>
              </Link>
              <Link className="group flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-4 text-sm font-semibold text-foreground shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md" to={`/bookings?search=${encodeURIComponent(viewing.name)}`}>
                <span>{"Bookings"}</span>
                <span className="rounded-full bg-background px-3 py-1 text-[11px] font-semibold text-cyan-700 shadow-sm">{isEs ? "Abrir" : "Open"}</span>
              </Link>
              <Link className="group flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-4 text-sm font-semibold text-foreground shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md" to={`/shipments?search=${encodeURIComponent(viewing.name)}`}>
                <span>{isEs ? "Expedientes" : "Files"}</span>
                <span className="rounded-full bg-background px-3 py-1 text-[11px] font-semibold text-cyan-700 shadow-sm">{isEs ? "Abrir" : "Open"}</span>
              </Link>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setViewing(null)}>{catalog.pages.parties.cancel}</Button>
              <Button onClick={() => { setViewing(null); startEdit(viewing); }}>{catalog.pages.parties.edit}</Button>
            </div>
          </div>
        ) : null}
      </GenericModal>

      <GenericModal
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setEliminarTarget(null)}
        title={catalog.pages.parties.deleteParty}
        confirmLabel="Eliminar"
        confirmVariant="destructive"
        onConfirm={() => deleteTarget && void deleteParty(deleteTarget)}
        description={deleteTarget ? `Eliminar ${deleteTarget.name}? This cannot be undone.` : undefined}
      />

      <GenericModal
        open={!!viewingContact}
        onOpenChange={(open) => !open && setViewingContact(null)}
        title={isEs ? "Contacto" : "Contact"}
        maxWidth="sm:max-w-2xl"
      >
        {viewingContact ? (
          <div className="space-y-4">
            <div className="rounded-2xl border bg-muted/40 p-4">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">{isEs ? "Ficha de contacto" : "Contact record"}</div>
              <h3 className="mt-1 text-2xl font-semibold">{viewingContact.name}</h3>
              <div className="mt-1 text-sm text-muted-foreground">{viewingContact.position || (isEs ? "Sin posición" : "No position")}</div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl border bg-background p-4">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{isEs ? "Contacto" : "Contact"}</div>
                <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                  <div><span className="font-medium text-foreground">Email:</span> {viewingContact.email || "—"}</div>
                  <div><span className="font-medium text-foreground">{isEs ? "Teléfono:" : "Phone:"}</span> {viewingContact.phone || "—"}</div>
                  <div><span className="font-medium text-foreground">{isEs ? "Móvil:" : "Mobile:"}</span> {viewingContact.mobile || "—"}</div>
                </div>
              </div>
              <div className="rounded-2xl border bg-background p-4">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{isEs ? "Vinculación" : "Linking"}</div>
                <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                  <div><span className="font-medium text-foreground">Party:</span> {viewingContact.party_name || "—"}</div>
                  <div><span className="font-medium text-foreground">{isEs ? "Dirección:" : "Address:"}</span> {viewingContact.address || "—"}</div>
                  <div><span className="font-medium text-foreground">{isEs ? "Notas:" : "Notes:"}</span> {viewingContact.notes || "—"}</div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </GenericModal>

      <GenericModal
        open={contactPickerOpen}
        onOpenChange={(open) => {
          if (!open) {
            setContactPickerOpen(false);
            setContactPickerQuery("");
          }
        }}
        title={isEs ? "Añadir contacto" : "Add contact"}
        maxWidth="sm:max-w-4xl"
      >
        <div className="space-y-4">
          <div className="rounded-2xl border bg-muted/40 p-4">
            <div className="text-sm font-medium text-foreground">{isEs ? "Contactos disponibles" : "Available contacts"}</div>
            <div className="mt-1 text-sm text-muted-foreground">
              {isEs ? "Aquí aparecen los contactos huérfanos y los contactos de esta familia de parties. Los de otras familias no se pueden reasignar desde aquí." : "This list includes orphan contacts and contacts from this party family. Contacts from other families cannot be reassigned here."}
            </div>
          </div>
          <Input placeholder={isEs ? "Buscar por nombre, posición, email o party..." : "Search by name, position, email or party..."} value={contactPickerQuery} onChange={(e) => setContactPickerQuery(e.target.value)} />
          <div className="max-h-[55vh] space-y-2 overflow-y-auto rounded-2xl border bg-background p-3">
            {filteredContactPickerContacts.length > 0 ? (
              filteredContactPickerContacts.map((contact) => (
                <button
                  key={contact.id}
                  type="button"
                  className="flex w-full items-start justify-between rounded-2xl border px-4 py-3 text-left hover:bg-muted/60"
                  onClick={() => void addContactToViewing(contact)}
                >
                  <div>
                    <div className="font-medium text-foreground">{contact.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {contact.position || (isEs ? "Sin posición" : "No position")} · {contact.party_name || (isEs ? "Party desconocido" : "Unknown party")} · {contact.email || (isEs ? "Sin email" : "No email")}
                    </div>
                  </div>
                  <Badge variant="outline">{catalog.actions.add}</Badge>
                </button>
              ))
            ) : (
              <div className="p-4 text-sm text-muted-foreground">{isEs ? "No hay contactos huérfanos ni contactos disponibles en esta familia." : "No orphan contacts or family contacts are available."}</div>
            )}
          </div>
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => setContactPickerOpen(false)} type="button">
              Close
            </Button>
          </div>
        </div>
      </GenericModal>

      <GenericModal
        open={!!contactRemovalTarget}
        onOpenChange={(open) => !open && setContactRemovalTarget(null)}
        title={isEs ? "Eliminar contacto" : "Remove contact"}
        confirmLabel={isEs ? "Eliminar" : "Remove"}
        confirmVariant="destructive"
        onConfirm={() => contactRemovalTarget && void removeContactFromViewing(contactRemovalTarget)}
        description={contactRemovalTarget ? (isEs ? `¿Seguro que quieres eliminar a ${contactRemovalTarget.name} de este party?` : `Are you sure you want to remove ${contactRemovalTarget.name} from this party?`) : undefined}
      />
    </div>
  );
}
