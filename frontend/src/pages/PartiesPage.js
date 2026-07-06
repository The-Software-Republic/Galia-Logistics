import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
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
import { useI18n, catalogs } from "@/i18n";
const emptyForm = {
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
];
const backendPageSize = 25;
const pageSizeOptions = [25, 50, 100];
function unwrap(data) {
    if (Array.isArray(data))
        return data;
    if ('results' in data)
        return data.results;
    return [];
}
function errorMessage(e, fallback) {
    const data = e?.response?.data;
    if (!data)
        return e?.message ?? fallback;
    if (typeof data === "string")
        return data;
    if (Array.isArray(data))
        return data.join(", ");
    if (typeof data.detail === "string")
        return data.detail;
    return Object.entries(data)
        .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`)
        .join(" · ");
}
function chipClass(active) {
    return active ? "bg-emerald-100 text-emerald-800" : "bg-muted/60 text-foreground";
}
function roleLabel(party) {
    const matched = party.roles_detail ?? [];
    return matched.length ? matched.map((role) => role.name || role.code).join(", ") : "No roles assigned";
}
function roleGroup(role) {
    const code = `${role.code} ${role.name}`.toLowerCase();
    if (code.includes("air") || code.includes("iata"))
        return "air";
    if (code.includes("rail") || code.includes("train") || code.includes("wagon"))
        return "rail";
    if (code.includes("road") || code.includes("truck") || code.includes("trucker") || code.includes("haul"))
        return "road";
    if (code.includes("cabotage") || code.includes("feeder") || code.includes("coastal"))
        return "cabotage";
    return "maritime";
}
export default function PartiesPage({ embedded = false }) {
    const { locale } = useI18n();
    const isEs = locale === 'es';
    const cat = catalogs[isEs ? 'es' : 'en'];
    const catalog = {
        pages: {
            parties: (typeof cat.parties === 'object' ? cat.parties : {}),
        },
        actions: {
            save: isEs ? "Guardar" : "Save",
            cancel: isEs ? "Cancelar" : "Cancel",
            add: isEs ? "Añadir" : "Add",
            delete: isEs ? "Eliminar" : "Delete",
        }
    };
    const [searchParams, setSearchParams] = useSearchParams();
    const [parties, setParties] = useState([]);
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [searchInput, setSearchInput] = useState("");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(25);
    const [roleFilter, setRoleFilter] = useState("__all__");
    const [onlyBranches, setOnlyBranches] = useState(false);
    const [editing, setEditing] = useState(null);
    const [cloningSource, setCloningSource] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [deleteTarget, setEliminarTarget] = useState(null);
    const [contactPickerOpen, setContactPickerOpen] = useState(false);
    const [contactPickerQuery, setContactPickerQuery] = useState("");
    const [contactPickerPool, setContactPickerPool] = useState([]);
    const [countryQuery, setCountryQuery] = useState("");
    const [stateQuery, setStateQuery] = useState("");
    const [cityQuery, setCityQuery] = useState("");
    const [contactRemovalTarget, setContactRemovalTarget] = useState(null);
    const [viewingContact, setViewingContact] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [parentPartyQuery, setParentPartyQuery] = useState("");
    const [roleSearch, setRoleSearch] = useState("");
    const [cloneOrigin, setCloneOrigin] = useState(null);
    const [partyTab, setPartyTab] = useState("identity");
    const [unlocodeCountryCodes, setUnlocodeCountryCodes] = useState([]);
    const [stateOptionsByCountry, setStateOptionsByCountry] = useState({});
    const [cityOptionsByKey, setCityOptionsByKey] = useState({});
    const [postalOptionsByKey, setPostalOptionsByKey] = useState({});
    const geoCache = useRef(new Map());
    const countryDisplay = useMemo(() => new Intl.DisplayNames([isEs ? "es" : "en"], { type: "region" }), [isEs]);
    const countryOptions = useMemo(() => unlocodeCountryCodes.map((code) => ({ code, label: countryDisplay.of(code) ?? code })), [countryDisplay, unlocodeCountryCodes]);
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
        if (!form.country || !form.state_province || !form.postal_code)
            return;
        let cancelled = false;
        const cacheKey = `cities:${form.country}:${form.state_province}:${form.postal_code}`;
        const cached = geoCache.current.get(cacheKey);
        const applyCities = (cities) => {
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
                const results = unwrap(res.data);
                geoCache.current.set(cacheKey, results);
                if (!cancelled)
                    applyCities(results);
            }
            catch {
                if (!cancelled)
                    setCityOptionsByKey((prev) => ({ ...prev, [cityKey]: [] }));
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [cityKey, form.country, form.postal_code, form.state_province]);
    useEffect(() => {
        if (!form.country)
            return;
        let cancelled = false;
        const cacheKey = `states:${form.country}`;
        const cached = geoCache.current.get(cacheKey);
        if (cached) {
            setStateOptionsByCountry((prev) => ({ ...prev, [form.country]: cached }));
            return;
        }
        void (async () => {
            try {
                const res = await api.get("/locations/states/", { params: { country: form.country } });
                const results = unwrap(res.data);
                geoCache.current.set(cacheKey, results);
                if (!cancelled)
                    setStateOptionsByCountry((prev) => ({ ...prev, [form.country]: results }));
            }
            catch {
                if (!cancelled)
                    setStateOptionsByCountry((prev) => ({ ...prev, [form.country]: [] }));
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [form.country]);
    useEffect(() => {
        if (!form.country || !form.state_province)
            return;
        let cancelled = false;
        const cacheKey = `cities:${form.country}:${form.state_province}`;
        const cached = geoCache.current.get(cacheKey);
        if (cached) {
            setCityOptionsByKey((prev) => ({ ...prev, [cityKey]: cached }));
            return;
        }
        void (async () => {
            try {
                const res = await api.get("/locations/cities/", { params: { country: form.country, state_province: form.state_province } });
                const results = unwrap(res.data);
                geoCache.current.set(cacheKey, results);
                if (!cancelled)
                    setCityOptionsByKey((prev) => ({ ...prev, [cityKey]: results }));
            }
            catch {
                if (!cancelled)
                    setCityOptionsByKey((prev) => ({ ...prev, [cityKey]: [] }));
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [cityKey, form.country, form.state_province]);
    useEffect(() => {
        if (!form.country || !form.state_province || !form.city)
            return;
        let cancelled = false;
        const cacheKey = `postcodes:${form.country}:${form.state_province}:${form.city}`;
        const cached = geoCache.current.get(cacheKey);
        if (cached) {
            setPostalOptionsByKey((prev) => ({ ...prev, [postalKey]: cached }));
            return;
        }
        void (async () => {
            try {
                const res = await api.get("/locations/postcodes/", { params: { country: form.country, state_province: form.state_province, city: form.city } });
                const results = unwrap(res.data);
                geoCache.current.set(cacheKey, results);
                if (!cancelled)
                    setPostalOptionsByKey((prev) => ({ ...prev, [postalKey]: results }));
            }
            catch {
                if (!cancelled)
                    setPostalOptionsByKey((prev) => ({ ...prev, [postalKey]: [] }));
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [form.city, form.country, form.state_province, postalKey]);
    function roleGroupLabel(group) {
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
                api.get("/parties/", { params: { page_size: backendPageSize } }).catch(() => ({ data: [] })),
                api.get("/party-roles/", { params: { page_size: backendPageSize } }).catch(() => ({ data: [] })),
                api.get("/locations/countries/").catch(() => ({ data: [] })),
            ]);
            setParties(unwrap(partiesRes.data));
            setRoles(unwrap(rolesRes.data));
            setUnlocodeCountryCodes(unwrap(countriesRes.data));
        }
        catch (e) {
            setError(errorMessage(e, "Error loading parties"));
        }
        finally {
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
        if (!formOpen || !form.country)
            return;
    }, [form.country, formOpen]);
    useEffect(() => {
        const handler = (event) => {
            const detail = event.detail;
            if (!detail?.partyId)
                return;
            const target = parties.find((party) => party.id === detail.partyId);
            if (target)
                setViewing(target);
        };
        window.addEventListener("galia-open-party", handler);
        return () => window.removeEventListener("galia-open-party", handler);
    }, [parties]);
    useEffect(() => {
        const openId = searchParams.get("open");
        if (!openId || parties.length === 0)
            return;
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
            if (!matchesRole || !matchesBranch)
                return false;
            if (!term)
                return true;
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
    function downloadBlob(filename, mime, content) {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    }
    function exportParties(format, exportItems = filteredParties) {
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
            const csv = [headers.join(","), ...rows.map((row) => headers.map((key) => JSON.stringify(row[key] ?? "")).join(","))].join("\n");
            downloadBlob(`parties-${stamp}.csv`, "text/csv;charset=utf-8", csv);
            return;
        }
        const workbook = XLSX.utils.book_new();
        const sheet = XLSX.utils.json_to_sheet(rows);
        XLSX.utils.book_append_sheet(workbook, sheet, "Parties");
        XLSX.writeFile(workbook, `parties-${stamp}.xlsx`);
    }
    function openCreate(prefill) {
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
        });
        setParentPartyQuery("");
        setRoleSearch("");
        setViewingContact(null);
        setPartyTab("identity");
        setFormOpen(true);
    }
    async function loadPartyDetail(party) {
        try {
            const res = await api.get(`/parties/${party.id}/`);
            return res.data;
        }
        catch {
            return party;
        }
    }
    async function startEdit(party) {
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
    async function startClone(party) {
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
                ? await api.patch(`/parties/${editing.id}/`, payload)
                : await api.post("/parties/", payload);
            const saved = partyRes.data;
            const currentContacts = form.contacts.filter((contact) => contact.name.trim());
            const partyId = saved.id;
            const knownContacts = new Map([...parties.flatMap((party) => party.contacts ?? []), ...contactPickerPool, ...viewingContacts]
                .map((contact) => [contact.id, contact]));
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
                }
                else {
                    await api.post("/party-contacts/", contactPayload);
                }
            }));
            if (shouldSyncRemovedContacts) {
                // Get the Unassigned Contacts pool ID
                const unassignedPool = parties.find((p) => p.name === "[Unassigned Contacts]");
                await Promise.all(viewingContacts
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
                }));
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(errorMessage(e, isEs ? "Error guardando party" : "Error saving party"));
        }
    }
    async function deleteParty(party) {
        setError(null);
        try {
            await api.delete(`/parties/${party.id}/`);
            setEliminarTarget(null);
            await load();
        }
        catch (e) {
            setError(errorMessage(e, isEs ? "Error eliminando party" : "Error deleting party"));
        }
    }
    const activeParty = viewing ?? editing ?? cloningSource;
    const viewingFamilyPartyIds = useMemo(() => {
        if (!activeParty)
            return [];
        const root = activeParty.parent_party
            ? parties.find((party) => party.id === activeParty.parent_party) ?? activeParty
            : activeParty;
        const branchIds = parties.filter((party) => party.parent_party === root.id).map((party) => party.id);
        return [root.id, ...branchIds];
    }, [activeParty, parties]);
    const viewingContacts = useMemo(() => {
        if (!activeParty)
            return [];
        const linked = new Map();
        (activeParty.contacts ?? []).forEach((contact) => {
            const isLinkedToActive = contact.party === activeParty.id || (contact.shared_party_ids ?? []).includes(activeParty.id);
            if (isLinkedToActive)
                linked.set(contact.id, contact);
        });
        parties.flatMap((party) => party.contacts ?? []).forEach((contact) => {
            const isLinkedToActive = contact.party === activeParty.id || (contact.shared_party_ids ?? []).includes(activeParty.id);
            if (isLinkedToActive)
                linked.set(contact.id, contact);
        });
        return Array.from(linked.values());
    }, [activeParty, parties]);
    const viewingFamilyContacts = useMemo(() => {
        if (!activeParty)
            return [];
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
    const availableRoles = useMemo(() => roles
        .filter((role) => !form.role_ids.includes(role.id))
        .filter((role) => {
        const term = roleSearch.trim().toLowerCase();
        if (!term)
            return true;
        return `${role.code} ${role.name}`.toLowerCase().includes(term);
    }), [form.role_ids, roleSearch, roles]);
    const selectedRoles = useMemo(() => roles.filter((role) => form.role_ids.includes(role.id)), [form.role_ids, roles]);
    function addRole(roleId) {
        setForm((prev) => (prev.role_ids.includes(roleId) ? prev : { ...prev, role_ids: [...prev.role_ids, roleId] }));
    }
    function removeRole(roleId) {
        setForm((prev) => ({ ...prev, role_ids: prev.role_ids.filter((id) => id !== roleId) }));
    }
    async function openAddContactPicker() {
        if (!activeParty)
            return;
        setError(null);
        try {
            const res = await api.get("/party-contacts/", {
                params: { page_size: 500 }, // ponytail: load reasonable pool; if >500 contacts needed, add backend filter endpoint
            });
            setContactPickerPool(unwrap(res.data));
            setContactPickerOpen(true);
            setContactPickerQuery("");
        }
        catch (e) {
            setError(errorMessage(e, isEs ? "Error cargando contactos" : "Error loading contacts"));
        }
    }
    async function openViewingParty(party) {
        setViewing(await loadPartyDetail(party));
    }
    async function refreshViewingParty(partyId) {
        try {
            const res = await api.get(`/parties/${partyId}/`);
            setViewing(res.data);
        }
        catch {
            // keep current modal state if refresh fails
        }
    }
    async function addContactToViewing(contact) {
        if (!activeParty)
            return;
        const familyIds = new Set(viewingFamilyPartyIds);
        if (contact.party && !familyIds.has(contact.party)) {
            setError(isEs ? "Ese contacto no pertenece a esta familia de parties." : "That contact does not belong to this party family.");
            return;
        }
        if (editing || cloningSource) {
            setForm((prev) => {
                const exists = (prev.contacts ?? []).some((item) => item.id === contact.id);
                if (exists)
                    return prev;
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
            }
            else {
                await api.patch(`/party-contacts/${contact.id}/`, {
                    party: contact.party,
                    shared_party_ids: Array.from(new Set([...(contact.shared_party_ids ?? []), activeParty.id])),
                });
            }
            setContactPickerOpen(false);
            await load();
            await refreshViewingParty(activeParty.id);
        }
        catch (e) {
            setError(errorMessage(e, isEs ? "Error añadiendo contacto" : "Error adding contact"));
        }
    }
    async function removeContactFromViewing(contact) {
        if (!activeParty)
            return;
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
            }
            else if (contact.party === activeParty.id) {
                await api.patch(`/party-contacts/${contact.id}/`, {
                    party: sharedPartyIds[0] ?? contact.party,
                    shared_party_ids: sharedPartyIds.slice(1),
                });
            }
            else {
                await api.patch(`/party-contacts/${contact.id}/`, {
                    party: contact.party,
                    shared_party_ids: sharedPartyIds,
                });
            }
            setContactRemovalTarget(null);
            await load();
            await refreshViewingParty(activeParty.id);
        }
        catch (e) {
            setError(errorMessage(e, isEs ? "Error eliminando contacto" : "Error removing contact"));
        }
    }
    const totalContacts = parties.reduce((sum, party) => sum + (party.contacts?.length ?? 0), 0);
    const branchCount = parties.filter((party) => party.is_branch).length;
    return (_jsxs("div", { className: "space-y-4 p-6", children: [error && _jsx("div", { className: "rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive", children: error }), !embedded && (_jsx("div", { className: "rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm", children: _jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-end md:justify-between", children: [_jsxs("div", { className: "flex items-start gap-3", children: [_jsx(Users, { className: "mt-1 h-7 w-7 shrink-0 text-cyan-600" }), _jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold tracking-tight", children: isEs ? "Empresas/Entidades" : "Companies/Parties" }), _jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: isEs ? "Maestro unificado para clientes, embarcadores, consignatarios, transportistas, agentes, almacenes y compañías internas." : "Unified master for customers, shippers, consignees, carriers, agents, warehouses and internal companies." })] })] }), _jsxs("div", { className: "rounded-full border bg-background px-4 py-2 text-sm font-semibold text-foreground shadow-sm", children: [parties.length, " ", isEs ? "total" : "total"] })] }) })), _jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [_jsx("select", { className: "rounded-lg border bg-background px-3 py-2 text-sm", value: roleFilter, onChange: (e) => setRoleFilter(e.target.value), children: roleFilters.map((f) => _jsx("option", { value: f.key, children: isEs ? f.es : f.en }, f.key)) }), _jsxs("label", { className: "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: onlyBranches, onChange: (e) => setOnlyBranches(e.target.checked) }), isEs ? "Solo sucursales" : "Branches only"] }), _jsx("select", { className: "ml-auto w-28 rounded-lg border bg-background px-3 py-2 text-sm", value: pageSize, onChange: (e) => setPageSize(Number(e.target.value)), "aria-label": isEs ? "Registros por página" : "Rows per page", children: pageSizeOptions.map((size) => (_jsx("option", { value: size, children: size }, size))) }), (roleFilter !== "__all__" || onlyBranches) && (_jsx("button", { className: "text-sm text-muted-foreground hover:text-foreground underline", onClick: () => { setRoleFilter("__all__"); setOnlyBranches(false); }, type: "button", children: isEs ? "Limpiar filtros" : "Clear filters" }))] }), _jsx(PlantillaListaGen, { items: filteredParties, loading: loading, columns: [
                    {
                        key: "name", label: isEs ? "Nombre" : "Name", sortable: true,
                        render: (v, party) => (_jsxs("div", { children: [_jsx("div", { className: "font-medium leading-tight", children: v || "—" }), _jsx("div", { className: "text-xs text-muted-foreground mt-0.5", children: party.roles_detail?.map((r) => r.code).join(" · ") || (isEs ? "Sin roles" : "No roles") })] })),
                    },
                    { key: "legal_name", label: isEs ? "Razón social" : "Legal name", sortable: true },
                    { key: "trade_name", label: isEs ? "Comercial" : "Trade name", sortable: true },
                    { key: "billing_profile", label: isEs ? "Facturación" : "Billing", sortable: true, width: 110 },
                    { key: "country", label: isEs ? "País" : "Country", sortable: true, width: 70 },
                    { key: "city", label: isEs ? "Ciudad" : "City", sortable: true, width: 120 },
                    {
                        key: "is_active", label: isEs ? "Estado" : "Status", width: 80,
                        render: (v) => _jsx("span", { className: `text-xs font-medium ${v ? "text-emerald-700" : "text-muted-foreground"}`, children: v ? (isEs ? "Activo" : "Active") : (isEs ? "Inactivo" : "Inactive") }),
                    },
                ], title: "", description: "", hideHeader: true, onSearch: (q) => setSearchInput(q), onCreate: () => openCreate(), onEdit: startEdit, onView: openViewingParty, onClone: startClone, onDelete: setEliminarTarget, onExport: exportParties, getItemId: (p) => p.id, page: page, pageSize: pageSize, onPageChange: setPage, labels: { search: isEs ? "Buscar empresas/entidades..." : "Search companies/parties...", create: isEs ? "Nuevo" : "New" } }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    resetForm();
                else
                    setFormOpen(true); }, title: editing ? catalog.pages.parties.editTitle : cloningSource ? catalog.pages.parties.cloneTitle : catalog.pages.parties.createTitle, maxWidth: "sm:max-w-6xl", children: _jsxs("div", { className: "space-y-5 pr-1", children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [_jsx(Button, { type: "button", variant: "outline", size: "icon", onClick: () => {
                                        const base = editing ?? cloningSource ?? cloneOrigin ?? viewing;
                                        if (base)
                                            startClone(base);
                                    }, disabled: !editing && !cloningSource && !cloneOrigin && !viewing, "aria-label": isEs ? "Clonar empresa/entidad" : "Clone company/party", children: _jsx(Copy, { className: "h-4 w-4" }) }), _jsxs("label", { className: "flex items-center gap-3 rounded-full border bg-background px-4 py-2 text-sm font-medium text-foreground", children: [_jsx("input", { type: "checkbox", checked: form.is_active, onChange: (e) => setForm((prev) => ({ ...prev, is_active: e.target.checked })) }), isEs ? "Activo" : "Active"] })] }), _jsx("div", { className: "flex flex-wrap gap-2 border-b pb-2", children: [
                                ["identity", isEs ? "Identidad" : "Identity"],
                                ["billing", isEs ? "Jerarquía y facturación" : "Hierarchy & billing"],
                                ["fiscal", isEs ? "Fiscal / comercial" : "Fiscal / commercial"],
                                ["location", isEs ? "Ubicación" : "Location"],
                                ["roles", isEs ? "Roles" : "Roles"],
                                ["contacts", isEs ? "Contactos" : "Contacts"],
                            ].map(([key, label]) => (_jsx("button", { type: "button", onClick: () => setPartyTab(key), className: `rounded-full px-4 py-2 text-sm font-medium transition ${partyTab === key ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted/50 text-muted-foreground hover:text-foreground"}`, children: label }, key))) }), _jsxs("div", { children: [_jsxs("div", { className: "grid grid-cols-1 gap-4 xl:grid-cols-2", children: [_jsx("div", { className: `${partyTab !== "identity" ? "hidden" : ""}`, children: _jsxs("div", { className: "space-y-3", children: [_jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [isEs ? "Nombre" : "Name", _jsx(Input, { className: "mt-1", value: form.name, onChange: (e) => setForm((prev) => ({ ...prev, name: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [isEs ? "Razón social" : "Legal name", _jsx(Input, { className: "mt-1", value: form.legal_name, onChange: (e) => setForm((prev) => ({ ...prev, legal_name: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [isEs ? "Nombre comercial" : "Trade name", _jsx(Input, { className: "mt-1", value: form.trade_name, onChange: (e) => setForm((prev) => ({ ...prev, trade_name: e.target.value })) })] })] }) }), _jsx("div", { className: `${partyTab !== "billing" ? "hidden" : ""}`, children: _jsxs("div", { className: "space-y-4", children: [_jsxs("label", { className: "flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm", children: [_jsx("input", { type: "checkbox", checked: form.is_branch, onChange: (e) => setForm((prev) => ({ ...prev, is_branch: e.target.checked, parent_party: e.target.checked ? prev.parent_party : "" })) }), isEs ? "Sucursal" : "Branch"] }), form.is_branch ? (_jsxs("div", { className: "rounded-2xl border bg-muted/40 p-4", children: [_jsx("div", { className: "mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: isEs ? "Party madre" : "Mother party" }), _jsx(Input, { placeholder: isEs ? "Buscar por cualquier campo..." : "Search by any field...", value: parentPartyQuery, onChange: (e) => setParentPartyQuery(e.target.value) }), _jsx("div", { className: "mt-3 max-h-56 overflow-y-auto space-y-2", children: parties
                                                                    .filter((party) => !party.is_branch)
                                                                    .filter((party) => party.id !== editing?.id)
                                                                    .filter((party) => {
                                                                    const family = [party.name, party.legal_name, party.trade_name, party.tax_id, party.vat_number, party.eori, party.scac, party.iata_code, party.country, party.state_province, party.city, party.address, party.email, party.phone].join(" ").toLowerCase();
                                                                    return !parentPartyQuery.trim() || family.includes(parentPartyQuery.trim().toLowerCase());
                                                                })
                                                                    .map((party) => (_jsxs("button", { type: "button", className: `flex w-full items-start justify-between rounded-2xl border px-4 py-3 text-left transition hover:bg-muted/60 ${form.parent_party === party.id ? "border-cyan-500 bg-cyan-50" : "bg-background"}`, onClick: () => setForm((prev) => ({ ...prev, parent_party: party.id })), children: [_jsxs("div", { children: [_jsx("div", { className: "font-medium text-foreground", children: party.name }), _jsxs("div", { className: "text-xs text-muted-foreground", children: [party.legal_name || party.trade_name || (isEs ? "Sin razón social" : "No legal name"), " \u00B7 ", party.country || "—", " ", party.city || ""] })] }), form.parent_party === party.id ? _jsx(Badge, { children: isEs ? "Seleccionado" : "Selected" }) : null] }, party.id))) })] })) : null, _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [isEs ? "Perfil de facturación" : "Billing profile", _jsxs("select", { className: "mt-1 w-full rounded-2xl border bg-background px-4 py-3 font-sans text-[15px]", value: form.billing_profile, onChange: (e) => setForm((prev) => ({ ...prev, billing_profile: e.target.value })), children: [_jsx("option", { value: "STANDARD", children: "Standard" }), _jsx("option", { value: "PREPAID", children: "Prepaid" }), _jsx("option", { value: "COLLECT", children: "Collect" }), _jsx("option", { value: "THIRD_PARTY", children: isEs ? "Tercero" : "Third party" }), _jsx("option", { value: "CONSOLIDATED", children: isEs ? "Consolidado" : "Consolidated" })] })] })] }) }), _jsx("div", { className: `${partyTab !== "fiscal" ? "hidden" : ""}`, children: _jsxs("div", { className: "grid grid-cols-1 gap-3 md:grid-cols-2", children: [_jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [isEs ? "NIF / Tax ID" : "Tax ID", _jsx(Input, { className: "mt-1", value: form.tax_id, onChange: (e) => setForm((prev) => ({ ...prev, tax_id: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [isEs ? "Número VAT" : "VAT number", _jsx(Input, { className: "mt-1", value: form.vat_number, onChange: (e) => setForm((prev) => ({ ...prev, vat_number: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: ["EORI", _jsx(Input, { className: "mt-1", value: form.eori, onChange: (e) => setForm((prev) => ({ ...prev, eori: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: ["SCAC", _jsx(Input, { className: "mt-1", value: form.scac, onChange: (e) => setForm((prev) => ({ ...prev, scac: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: ["IATA code", _jsx(Input, { className: "mt-1", value: form.iata_code, onChange: (e) => setForm((prev) => ({ ...prev, iata_code: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [isEs ? "Web" : "Website", _jsx(Input, { className: "mt-1", value: form.website, onChange: (e) => setForm((prev) => ({ ...prev, website: e.target.value })) })] })] }) }), _jsx("div", { className: `${partyTab !== "location" ? "hidden" : ""}`, children: _jsxs("div", { className: "space-y-3 [&_input]:block [&_input]:w-full [&_select]:block [&_select]:w-full", children: [_jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [isEs ? "País" : "Country", _jsx("input", { className: "mt-1 w-full rounded-2xl border bg-background px-4 py-3 font-sans text-[15px]", list: "party-country-options", placeholder: isEs ? "Buscar país" : "Search country", value: countryQuery, onChange: (e) => setCountryQuery(e.target.value), onBlur: () => {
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
                                                                } }), _jsx("datalist", { id: "party-country-options", children: countryOptions.map((country) => _jsx("option", { value: country.label }, country.code)) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [isEs ? "Estado / provincia" : "State / province", _jsx("input", { className: "mt-1 w-full rounded-2xl border bg-background px-4 py-3 font-sans text-[15px] disabled:cursor-not-allowed disabled:bg-muted/40", list: "party-state-options", placeholder: form.country ? (isEs ? "Buscar estado / provincia" : "Search state / province") : (isEs ? "Selecciona un país primero" : "Select a country first"), value: stateQuery, disabled: !form.country, onChange: (e) => setStateQuery(e.target.value), onBlur: () => {
                                                                    if (!form.country)
                                                                        return;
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
                                                                } }), _jsx("datalist", { id: "party-state-options", children: stateOptions.map((state) => _jsx("option", { value: state }, state)) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [isEs ? "Ciudad / localidad" : "City / locality", _jsx("input", { className: "mt-1 w-full rounded-2xl border bg-background px-4 py-3 font-sans text-[15px] disabled:cursor-not-allowed disabled:bg-muted/40", list: "party-city-options", placeholder: form.state_province ? (isEs ? "Buscar ciudad / localidad" : "Search city / locality") : (isEs ? "Selecciona un estado / provincia primero" : "Select a state / province first"), value: cityQuery, disabled: !form.state_province, onChange: (e) => {
                                                                    const next = e.target.value;
                                                                    setCityQuery(next);
                                                                    setForm((prev) => ({ ...prev, city: next }));
                                                                }, onBlur: () => {
                                                                    if (!form.state_province)
                                                                        return;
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
                                                                } }), _jsx("datalist", { id: "party-city-options", children: cityOptions.map((city) => _jsx("option", { value: city }, city)) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [isEs ? "Código postal" : "Postal code", _jsx("input", { className: "mt-1 w-full rounded-2xl border bg-background px-4 py-3 font-sans text-[15px]", list: "party-postal-options", placeholder: isEs ? "Buscar código postal" : "Search postal code", value: form.postal_code, onChange: (e) => setForm((prev) => ({ ...prev, postal_code: e.target.value })) }), _jsx("datalist", { id: "party-postal-options", children: postalSuggestions.map((postal) => _jsx("option", { value: postal }, postal)) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [isEs ? "Dirección" : "Address", _jsx("textarea", { className: "mt-1 min-h-32 rounded-3xl border bg-background px-4 py-3", value: form.address, onChange: (e) => setForm((prev) => ({ ...prev, address: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [isEs ? "Notas" : "Notes", _jsx("textarea", { className: "mt-1 min-h-32 rounded-3xl border bg-background px-4 py-3", value: form.notes, onChange: (e) => setForm((prev) => ({ ...prev, notes: e.target.value })) })] })] }) }), _jsxs("div", { className: `grid gap-5 lg:grid-cols-2 ${partyTab !== "roles" ? "hidden" : ""}`, children: [_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between gap-3", children: [_jsx("div", { className: "text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground", children: catalog.pages.parties.availableRoles }), _jsx(Badge, { variant: "outline", children: availableRoles.length })] }), _jsx(Input, { placeholder: isEs ? "Buscar roles..." : "Search roles...", value: roleSearch, onChange: (e) => setRoleSearch(e.target.value) }), _jsx("div", { className: "max-h-[26rem] space-y-4 overflow-y-auto rounded-2xl border bg-background p-4 pr-3", children: ["maritime", "air", "road", "rail", "cabotage", "other"].map((group) => {
                                                                const grouped = availableRoles.filter((role) => roleGroup(role) === group);
                                                                if (grouped.length === 0)
                                                                    return null;
                                                                return (_jsxs("div", { children: [_jsxs("div", { className: "mb-2 flex items-center justify-between", children: [_jsx("div", { className: "text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground", children: roleGroupLabel(group) }), _jsx("span", { className: "text-xs text-muted-foreground", children: grouped.length })] }), _jsx("div", { className: "space-y-2", children: grouped.map((role) => {
                                                                                return (_jsxs("button", { type: "button", className: "flex w-full items-start justify-between rounded-2xl border bg-muted/40 px-4 py-3 text-left text-sm transition hover:bg-muted/60", onClick: () => addRole(role.id), children: [_jsx("span", { className: "min-w-0", children: _jsx("span", { className: "block text-sm font-medium leading-tight text-foreground", children: role.name }) }), _jsx(ArrowRight, { className: "ml-3 h-4 w-4 shrink-0 text-muted-foreground" })] }, role.id));
                                                                            }) })] }, group));
                                                            }) })] }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("div", { className: "text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground", children: catalog.pages.parties.selectedRoles }), _jsx(Badge, { variant: "outline", children: selectedRoles.length })] }), _jsxs("div", { className: "max-h-[26rem] space-y-2 overflow-y-auto rounded-2xl border bg-background p-4 pr-3", children: [selectedRoles.map((role) => {
                                                                    return (_jsxs("button", { type: "button", className: "flex w-full items-start justify-between rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-left text-sm transition hover:bg-cyan-100", onClick: () => removeRole(role.id), children: [_jsx("span", { className: "min-w-0", children: _jsx("span", { className: "block text-sm font-medium leading-tight text-foreground", children: role.name }) }), _jsx(ArrowLeft, { className: "ml-3 h-4 w-4 shrink-0 text-cyan-600" })] }, role.id));
                                                                }), selectedRoles.length === 0 ? _jsx("div", { className: "rounded-2xl border border-dashed px-4 py-6 text-sm text-muted-foreground", children: isEs ? "Todavía no hay roles seleccionados." : "No roles selected yet." }) : null] })] })] }), _jsxs("div", { className: `${partyTab !== "contacts" ? "hidden" : ""}`, children: [_jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-center md:justify-between", children: [_jsxs("div", { children: [_jsx("h3", { className: "text-base font-semibold text-foreground", children: isEs ? "Contactos" : "Contacts" }), _jsx("p", { className: "text-sm text-muted-foreground", children: isEs ? "Añade o quita contactos vinculados a esta empresa/entidad sin salir de la ficha." : "Add or remove contacts linked to this company/party without leaving the record." })] }), _jsx(Button, { type: "button", variant: "outline", size: "icon", onClick: openAddContactPicker, disabled: !activeParty, "aria-label": isEs ? "Agregar contacto" : "Add contact", children: _jsx(UserPlus, { className: "h-4 w-4" }) })] }), _jsx("div", { className: "mt-4 space-y-3", children: (form.contacts?.length ?? 0) > 0 ? (_jsx("div", { className: "space-y-3", children: form.contacts.map((contact) => (_jsx("div", { className: "rounded-2xl border bg-background p-4", children: _jsxs("div", { className: "flex items-start justify-between gap-3", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("div", { className: "font-medium text-foreground", children: contact.name }), _jsx("div", { className: "mt-2 text-sm text-muted-foreground", children: contact.position || (isEs ? "Sin posición" : "No position") }), _jsxs("div", { className: "mt-1 text-sm text-muted-foreground", children: [contact.email || (isEs ? "Sin email" : "No email"), " \u00B7 ", contact.phone || contact.mobile || (isEs ? "Sin teléfono" : "No phone")] })] }), _jsxs("div", { className: "flex items-center gap-1", children: [contact.is_primary ? _jsx(Badge, { children: "Primary" }) : _jsx(Badge, { variant: "outline", children: "Contact" }), _jsx(Button, { type: "button", variant: "ghost", size: "icon", className: "text-muted-foreground hover:text-foreground", onClick: () => setViewingContact(contact), "aria-label": isEs ? "Ver contacto" : "View contact", children: _jsx(Eye, { className: "h-4 w-4" }) }), _jsx(Button, { type: "button", variant: "ghost", size: "icon", className: "text-destructive hover:text-destructive", onClick: () => setContactRemovalTarget(contact), "aria-label": isEs ? "Eliminar contacto" : "Remove contact", children: _jsx(Trash2, { className: "h-4 w-4" }) })] })] }) }, contact.id))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: isEs ? "No hay contactos incrustados en este party." : "No embedded contacts on this party." })) })] })] }), _jsxs("div", { className: "flex items-center justify-between gap-4 px-6 py-4 border-t border-border bg-card", children: [_jsxs(Button, { type: "button", variant: "destructive", size: "default", onClick: () => editing && setEliminarTarget(editing), disabled: !editing, className: "flex items-center gap-2", "aria-label": isEs ? "Eliminar empresa/entidad" : "Delete company/party", children: [_jsx(Trash2, { className: "h-4 w-4" }), _jsx("span", { children: isEs ? "Eliminar" : "Delete" })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsxs(Button, { variant: "outline", size: "default", onClick: resetForm, type: "button", className: "flex items-center gap-2", "aria-label": isEs ? "Cancelar" : "Cancel", children: [_jsx(X, { className: "h-4 w-4" }), _jsx("span", { children: catalog.actions.cancel })] }), _jsxs(Button, { onClick: () => void saveParty(), type: "button", size: "default", className: "flex items-center gap-2", "aria-label": editing ? (isEs ? "Guardar cambios" : "Save changes") : isEs ? "Crear empresa/entidad" : "Create company/party", children: [_jsx(Save, { className: "h-4 w-4" }), _jsx("span", { children: catalog.actions.save })] })] })] })] })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: catalog.pages.parties.partyOverview, maxWidth: "sm:max-w-4xl", children: viewing ? (_jsxs("div", { className: "space-y-4", children: [_jsx("div", { className: "rounded-2xl border bg-muted/40 p-4", children: _jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-start md:justify-between", children: [_jsxs("div", { children: [_jsx("div", { className: "text-xs uppercase tracking-wide text-muted-foreground", children: isEs ? "Maestro operativo" : "Operational master" }), _jsx("h2", { className: "mt-1 text-2xl font-semibold", children: viewing.name }), _jsxs("div", { className: "mt-1 text-sm text-muted-foreground", children: [viewing.legal_name || viewing.trade_name || (isEs ? "Sin razón social / comercial" : "No legal/trade name"), " ", viewing.parent_party_name ? `· ${isEs ? "Sucursal de" : "Branch of"} ${viewing.parent_party_name}` : ""] })] }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsx(Badge, { children: viewing.billing_profile }), _jsx(Badge, { className: chipClass(viewing.is_active), children: viewing.is_active ? (isEs ? "Activo" : "Active") : (isEs ? "Inactivo" : "Inactive") })] })] }) }), _jsxs("div", { className: "grid grid-cols-2 gap-3 md:grid-cols-4", children: [_jsxs("div", { className: "rounded-xl border bg-background p-3", children: [_jsx("div", { className: "text-xs text-muted-foreground", children: isEs ? "Cotizaciones" : "Quotations" }), _jsx("div", { className: "text-xl font-semibold", children: viewing.quotations_count ?? 0 })] }), _jsxs("div", { className: "rounded-xl border bg-background p-3", children: [_jsx("div", { className: "text-xs text-muted-foreground", children: "Bookings" }), _jsx("div", { className: "text-xl font-semibold", children: viewing.bookings_count ?? 0 })] }), _jsxs("div", { className: "rounded-xl border bg-background p-3", children: [_jsx("div", { className: "text-xs text-muted-foreground", children: isEs ? "Expedientes" : "Files" }), _jsx("div", { className: "text-xl font-semibold", children: viewing.shipments_count ?? 0 })] }), _jsxs("div", { className: "rounded-xl border bg-background p-3", children: [_jsx("div", { className: "text-xs text-muted-foreground", children: "B/Ls" }), _jsx("div", { className: "text-xl font-semibold", children: viewing.bills_of_lading_count ?? 0 })] })] }), _jsxs("div", { className: "grid grid-cols-1 gap-3 md:grid-cols-2", children: [_jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-sm font-medium", children: isEs ? "Identidad" : "Identity" }), _jsxs("div", { className: "mt-3 grid grid-cols-1 gap-2 text-sm text-muted-foreground", children: [_jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "Tax ID:" }), " ", viewing.tax_id || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "VAT:" }), " ", viewing.vat_number || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "EORI:" }), " ", viewing.eori || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "SCAC:" }), " ", viewing.scac || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "IATA:" }), " ", viewing.iata_code || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "Website:" }), " ", viewing.website || "—"] })] })] }), _jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-sm font-medium", children: isEs ? "Ubicación y facturación" : "Location and billing" }), _jsxs("div", { className: "mt-3 grid grid-cols-1 gap-2 text-sm text-muted-foreground", children: [_jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: isEs ? "País:" : "Country:" }), " ", viewing.country || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: isEs ? "Estado/Provincia:" : "State/Province:" }), " ", viewing.state_province || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: isEs ? "Ciudad:" : "City:" }), " ", viewing.city || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: isEs ? "Código postal:" : "Postal code:" }), " ", viewing.postal_code || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: isEs ? "Dirección:" : "Address:" }), " ", viewing.address || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "Roles:" }), " ", roleLabel(viewing)] })] })] })] }), _jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "flex items-center justify-between", children: _jsxs("div", { children: [_jsx("div", { className: "text-sm font-medium", children: isEs ? "Contactos" : "Contacts" }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [viewingContacts.length, " ", isEs ? "contactos" : "contacts"] })] }) }), _jsxs("div", { className: "mt-3 space-y-2", children: [viewingContacts.map((contact) => (_jsxs("div", { className: "rounded-xl border bg-muted/40 p-3", children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsx("div", { className: "font-medium", children: contact.name }), _jsxs("div", { className: "flex items-center gap-2", children: [contact.is_primary ? _jsx(Badge, { children: "Primary" }) : null, contact.party_name ? _jsx("span", { className: "text-xs text-muted-foreground", children: contact.party_name }) : null, _jsx("button", { type: "button", className: "rounded-full border bg-background p-1 text-muted-foreground hover:bg-muted/60", onClick: (event) => {
                                                                        event.stopPropagation();
                                                                        setContactRemovalTarget(contact);
                                                                    }, "aria-label": isEs ? "Eliminar contacto" : "Remove contact", children: _jsx(UserMinus, { className: "h-3.5 w-3.5" }) })] })] }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [contact.position || (isEs ? "Sin posición" : "No position"), " \u00B7 ", contact.email || (isEs ? "Sin email" : "No email"), " \u00B7 ", contact.phone || contact.mobile || (isEs ? "Sin teléfono" : "No phone")] })] }, contact.id))), viewingContacts.length === 0 ? _jsx("div", { className: "text-sm text-muted-foreground", children: isEs ? "No hay contactos registrados." : "No contacts registered." }) : null] })] }), _jsxs("div", { className: "grid gap-3 md:grid-cols-3", children: [_jsxs(Link, { className: "group flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-4 text-sm font-semibold text-foreground shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md", to: `/quotations?search=${encodeURIComponent(viewing.name)}`, children: [_jsx("span", { children: isEs ? "Cotizaciones" : "Quotations" }), _jsx("span", { className: "rounded-full bg-background px-3 py-1 text-[11px] font-semibold text-cyan-700 shadow-sm", children: isEs ? "Abrir" : "Open" })] }), _jsxs(Link, { className: "group flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-4 text-sm font-semibold text-foreground shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md", to: `/bookings?search=${encodeURIComponent(viewing.name)}`, children: [_jsx("span", { children: "Bookings" }), _jsx("span", { className: "rounded-full bg-background px-3 py-1 text-[11px] font-semibold text-cyan-700 shadow-sm", children: isEs ? "Abrir" : "Open" })] }), _jsxs(Link, { className: "group flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-4 text-sm font-semibold text-foreground shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md", to: `/shipments?search=${encodeURIComponent(viewing.name)}`, children: [_jsx("span", { children: isEs ? "Expedientes" : "Files" }), _jsx("span", { className: "rounded-full bg-background px-3 py-1 text-[11px] font-semibold text-cyan-700 shadow-sm", children: isEs ? "Abrir" : "Open" })] })] }), _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => setViewing(null), children: catalog.pages.parties.cancel }), _jsx(Button, { onClick: () => { setViewing(null); startEdit(viewing); }, children: catalog.pages.parties.edit })] })] })) : null }), _jsx(GenericModal, { open: !!deleteTarget, onOpenChange: (open) => !open && setEliminarTarget(null), title: catalog.pages.parties.deleteParty, confirmLabel: "Eliminar", confirmVariant: "destructive", onConfirm: () => deleteTarget && void deleteParty(deleteTarget), description: deleteTarget ? `Eliminar ${deleteTarget.name}? This cannot be undone.` : undefined }), _jsx(GenericModal, { open: !!viewingContact, onOpenChange: (open) => !open && setViewingContact(null), title: isEs ? "Contacto" : "Contact", maxWidth: "sm:max-w-2xl", children: viewingContact ? (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "rounded-2xl border bg-muted/40 p-4", children: [_jsx("div", { className: "text-xs uppercase tracking-wide text-muted-foreground", children: isEs ? "Ficha de contacto" : "Contact record" }), _jsx("h3", { className: "mt-1 text-2xl font-semibold", children: viewingContact.name }), _jsx("div", { className: "mt-1 text-sm text-muted-foreground", children: viewingContact.position || (isEs ? "Sin posición" : "No position") })] }), _jsxs("div", { className: "grid gap-3 md:grid-cols-2", children: [_jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground", children: isEs ? "Contacto" : "Contact" }), _jsxs("div", { className: "mt-3 space-y-2 text-sm text-muted-foreground", children: [_jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "Email:" }), " ", viewingContact.email || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: isEs ? "Teléfono:" : "Phone:" }), " ", viewingContact.phone || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: isEs ? "Móvil:" : "Mobile:" }), " ", viewingContact.mobile || "—"] })] })] }), _jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground", children: isEs ? "Vinculación" : "Linking" }), _jsxs("div", { className: "mt-3 space-y-2 text-sm text-muted-foreground", children: [_jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "Party:" }), " ", viewingContact.party_name || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: isEs ? "Dirección:" : "Address:" }), " ", viewingContact.address || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: isEs ? "Notas:" : "Notes:" }), " ", viewingContact.notes || "—"] })] })] })] })] })) : null }), _jsx(GenericModal, { open: contactPickerOpen, onOpenChange: (open) => {
                    if (!open) {
                        setContactPickerOpen(false);
                        setContactPickerQuery("");
                    }
                }, title: isEs ? "Añadir contacto" : "Add contact", maxWidth: "sm:max-w-4xl", children: _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "rounded-2xl border bg-muted/40 p-4", children: [_jsx("div", { className: "text-sm font-medium text-foreground", children: isEs ? "Contactos disponibles" : "Available contacts" }), _jsx("div", { className: "mt-1 text-sm text-muted-foreground", children: isEs ? "Aquí aparecen los contactos huérfanos y los contactos de esta familia de parties. Los de otras familias no se pueden reasignar desde aquí." : "This list includes orphan contacts and contacts from this party family. Contacts from other families cannot be reassigned here." })] }), _jsx(Input, { placeholder: isEs ? "Buscar por nombre, posición, email o party..." : "Search by name, position, email or party...", value: contactPickerQuery, onChange: (e) => setContactPickerQuery(e.target.value) }), _jsx("div", { className: "max-h-[55vh] space-y-2 overflow-y-auto rounded-2xl border bg-background p-3", children: filteredContactPickerContacts.length > 0 ? (filteredContactPickerContacts.map((contact) => (_jsxs("button", { type: "button", className: "flex w-full items-start justify-between rounded-2xl border px-4 py-3 text-left hover:bg-muted/60", onClick: () => void addContactToViewing(contact), children: [_jsxs("div", { children: [_jsx("div", { className: "font-medium text-foreground", children: contact.name }), _jsxs("div", { className: "text-xs text-muted-foreground", children: [contact.position || (isEs ? "Sin posición" : "No position"), " \u00B7 ", contact.party_name || (isEs ? "Party desconocido" : "Unknown party"), " \u00B7 ", contact.email || (isEs ? "Sin email" : "No email")] })] }), _jsx(Badge, { variant: "outline", children: catalog.actions.add })] }, contact.id)))) : (_jsx("div", { className: "p-4 text-sm text-muted-foreground", children: isEs ? "No hay contactos huérfanos ni contactos disponibles en esta familia." : "No orphan contacts or family contacts are available." })) }), _jsx("div", { className: "flex justify-end", children: _jsx(Button, { variant: "outline", onClick: () => setContactPickerOpen(false), type: "button", children: "Close" }) })] }) }), _jsx(GenericModal, { open: !!contactRemovalTarget, onOpenChange: (open) => !open && setContactRemovalTarget(null), title: isEs ? "Eliminar contacto" : "Remove contact", confirmLabel: isEs ? "Eliminar" : "Remove", confirmVariant: "destructive", onConfirm: () => contactRemovalTarget && void removeContactFromViewing(contactRemovalTarget), description: contactRemovalTarget ? (isEs ? `¿Seguro que quieres eliminar a ${contactRemovalTarget.name} de este party?` : `Are you sure you want to remove ${contactRemovalTarget.name} from this party?`) : undefined })] }));
}
