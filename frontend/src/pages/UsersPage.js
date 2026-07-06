import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { GenericModal } from "@/components/modals/GenericModal";
import { AlertTriangle, Shield, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/i18n";
const ROLE_LABEL = {
    ADMIN: "Admin",
    COMMERCIAL: "Comercial",
    OPERATIONS: "Operaciones",
    DOCUMENTATION: "Documentación",
    FINANCE: "Financiero",
    CUSTOMS: "Aduanas",
    SALES: "Sales",
    SUPPORT: "Support",
    READ_ONLY: "Solo lectura",
};
const ROLE_BADGE = {
    ADMIN: "default",
    COMMERCIAL: "success",
    OPERATIONS: "success",
    DOCUMENTATION: "secondary",
    FINANCE: "success",
    CUSTOMS: "secondary",
    SALES: "success",
    SUPPORT: "secondary",
    READ_ONLY: "secondary",
};
const DEPARTMENT_LABEL = {
    IMPORT: { es: "Importación", en: "Import" },
    EXPORT: { es: "Exportación", en: "Export" },
    TRANSSHIPMENT: { es: "Transhipping", en: "Transshipment" },
    PRICING: { es: "Pricing", en: "Pricing" },
    DOCUMENTATION: { es: "Documentación", en: "Documentation" },
    COMMERCIAL: { es: "Comercial", en: "Commercial" },
    FINANCE: { es: "Financiero", en: "Finance" },
    CUSTOMS: { es: "Aduanas", en: "Customs" },
    OPERATIONS: { es: "Operaciones", en: "Operations" },
    ADMIN: { es: "Dirección", en: "Management" },
};
export default function UsersPage() {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const ui = {
        title: isEs ? "Gestión de usuarios" : "Users",
        subtitle: isEs ? "Administra usuarios y asigna roles del sistema" : "Manage users and assign system roles",
        search: isEs ? "Buscar..." : "Search...",
        newUser: isEs ? "Nuevo usuario" : "New user",
        username: isEs ? "Usuario" : "Username",
        name: isEs ? "Nombre" : "Name",
        role: isEs ? "Rol" : "Role",
        status: isEs ? "Estado" : "Status",
        actions: isEs ? "Acciones" : "Actions",
        noUsers: isEs ? "No hay usuarios" : "No users",
        editUser: isEs ? "Editar usuario" : "Edit user",
        createUser: isEs ? "Nuevo usuario" : "New user",
        editDesc: isEs ? "Modifica datos y rol del usuario." : "Edit user data and role.",
        createDesc: isEs ? "Crea un nuevo usuario del sistema." : "Create a new system user.",
        firstName: isEs ? "Nombre" : "First name",
        lastName: isEs ? "Apellidos" : "Last name",
        commission: isEs ? "Comisión (%)" : "Commission (%)",
        password: isEs ? "Contraseña" : "Password",
        active: isEs ? "Activo" : "Active",
        cancel: isEs ? "Cancelar" : "Cancel",
        save: isEs ? "Guardar" : "Save",
        create: isEs ? "Crear" : "Create",
        saving: isEs ? "Guardando..." : "Saving...",
        deleteUser: isEs ? "Eliminar usuario" : "Delete user",
        deleteConfirm: isEs ? "Eliminar" : "Delete",
        email: "Email",
        userState: isEs ? "Activo / Inactivo" : "Active / inactive",
    };
    const { success: toastSuccess, error: toastError } = useToast();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ username: "", email: "", first_name: "", last_name: "", role: "COMMERCIAL", department: "", branch: "", password: "", commission_rate: "0", is_active: true });
    const [saving, setSaving] = useState(false);
    const [branches, setBranches] = useState([]);
    const [deleteOpen, setEliminarOpen] = useState(false);
    const [deleting, setDeleting] = useState(null);
    const fetchUsers = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get("/users/", { params: { page_size: 1000000 } });
            setUsers(res.data.results);
        }
        catch { /* */ }
        finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => { fetchUsers(); }, [fetchUsers]);
    useEffect(() => {
        api.get("/branches/?page_size=100").then((res) => setBranches(res.data.results)).catch(() => { });
    }, []);
    const filtered = users.filter(u => {
        if (!search.trim())
            return true;
        const q = search.toLowerCase();
        return u.username.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.first_name.toLowerCase().includes(q) || u.last_name.toLowerCase().includes(q);
    });
    // PlantillaListaGen handles search internally when onSearch is provided
    const displayUsers = search ? filtered : users;
    const openCreate = () => {
        setEditing(null);
        setForm({ username: "", email: "", first_name: "", last_name: "", role: "COMMERCIAL", department: "", branch: "", password: "", commission_rate: "0", is_active: true });
        setFormOpen(true);
    };
    const openEdit = (u) => {
        setEditing(u);
        setForm({ username: u.username, email: u.email, first_name: u.first_name, last_name: u.last_name, role: u.role, department: u.department || "", branch: u.branch || "", password: "", commission_rate: u.commission_rate, is_active: u.is_active });
        setFormOpen(true);
    };
    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = { ...form };
            if (!form.password)
                delete payload.password;
            if (!form.branch)
                payload.branch = null;
            if (!form.department)
                payload.department = "";
            if (editing) {
                await api.patch(`/users/${editing.id}/`, payload);
            }
            else {
                await api.post("/users/", payload);
            }
            setFormOpen(false);
            fetchUsers();
            toastSuccess(editing ? (isEs ? "Usuario actualizado" : "User updated") : (isEs ? "Usuario creado correctamente" : "User created successfully"));
        }
        catch {
            toastError(isEs ? "Error al guardar el usuario" : "Error saving user");
        }
        finally {
            setSaving(false);
        }
    };
    const handleEliminar = async () => {
        if (!deleting)
            return;
        try {
            await api.delete(`/users/${deleting.id}/`);
            setEliminarOpen(false);
            setDeleting(null);
            fetchUsers();
            toastSuccess(isEs ? "Usuario eliminado" : "User deleted");
        }
        catch {
            toastError(isEs ? "Error al eliminar" : "Error deleting");
        }
    };
    return (_jsxs("div", { className: "space-y-4 p-6", children: [_jsx("div", { className: "flex flex-wrap gap-4", children: ["ADMIN", "COMMERCIAL", "OPERATIONS", "DOCUMENTATION", "FINANCE", "CUSTOMS"].map(r => (_jsxs(Card, { className: "px-4 py-2 flex items-center gap-2", children: [_jsx(Shield, { className: "h-4 w-4 text-muted-foreground" }), _jsx("span", { className: "text-sm font-medium", children: ROLE_LABEL[r] }), _jsx(Badge, { variant: ROLE_BADGE[r], children: users.filter(u => u.role === r).length })] }, r))) }), _jsx(Card, { children: _jsxs(Table, { children: [_jsx(TableHeader, { children: _jsxs(TableRow, { children: [_jsx(TableHead, { children: ui.username }), _jsx(TableHead, { children: ui.name }), _jsx(TableHead, { children: ui.email }), _jsx(TableHead, { children: ui.role }), _jsx(TableHead, { children: isEs ? "Sucursal / Depto." : "Branch / Dept." }), _jsx(TableHead, { children: ui.status }), _jsx(TableHead, { className: "text-right", children: ui.actions })] }) }), _jsx(TableBody, { children: loading ? (Array.from({ length: 5 }).map((_, i) => (_jsx(TableRow, { children: Array.from({ length: 7 }).map((_, j) => _jsx(TableCell, { children: _jsx("div", { className: "h-4 w-full animate-pulse rounded bg-muted" }) }, j)) }, i)))) : filtered.length === 0 ? (_jsx(TableRow, { children: _jsx(TableCell, { colSpan: 7, className: "text-center py-10 text-muted-foreground", children: ui.noUsers }) })) : (filtered.map(u => (_jsxs(TableRow, { children: [_jsx(TableCell, { className: "font-mono text-sm", children: u.username }), _jsxs(TableCell, { className: "font-medium", children: [u.first_name, " ", u.last_name] }), _jsx(TableCell, { className: "text-sm text-muted-foreground", children: u.email }), _jsx(TableCell, { children: _jsx(Badge, { variant: ROLE_BADGE[u.role], children: ROLE_LABEL[u.role] }) }), _jsx(TableCell, { className: "text-sm text-muted-foreground", children: _jsxs("div", { className: "flex flex-wrap gap-1", children: [u.branch_code && _jsx("span", { className: "rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary", children: u.branch_code }), u.department && _jsx("span", { className: "rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium", children: DEPARTMENT_LABEL[u.department]?.[isEs ? "es" : "en"] ?? u.department }), !u.branch_code && !u.department && "—"] }) }), _jsx(TableCell, { children: _jsx(Badge, { variant: u.is_active ? "success" : "secondary", children: u.is_active ? (isEs ? "Activo" : "Active") : (isEs ? "Inactivo" : "Inactive") }) }), _jsx(TableCell, { className: "text-right", children: _jsxs("div", { className: "flex items-center justify-end gap-1", children: [_jsx(Button, { variant: "ghost", size: "icon", onClick: () => openEdit(u), children: _jsx(Pencil, { className: "h-4 w-4" }) }), _jsx(Button, { variant: "ghost", size: "icon", onClick: () => { setDeleting(u); setEliminarOpen(true); }, children: _jsx(Trash2, { className: "h-4 w-4 text-red-500" }) })] }) })] }, u.id)))) })] }) }), _jsx(GenericModal, { open: formOpen, onOpenChange: setFormOpen, title: editing ? ui.editUser : ui.createUser, description: editing ? ui.editDesc : ui.createDesc, children: _jsxs("form", { onSubmit: handleSave, className: "space-y-4", children: [_jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsxs(Label, { children: [ui.username, " *"] }), _jsx(Input, { value: form.username, onChange: e => setForm({ ...form, username: e.target.value }), required: true, disabled: !!editing })] }), _jsxs("div", { className: "space-y-2", children: [_jsxs(Label, { children: [ui.email, " *"] }), _jsx(Input, { type: "email", value: form.email, onChange: e => setForm({ ...form, email: e.target.value }), required: true })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.firstName }), _jsx(Input, { value: form.first_name, onChange: e => setForm({ ...form, first_name: e.target.value }) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.lastName }), _jsx(Input, { value: form.last_name, onChange: e => setForm({ ...form, last_name: e.target.value }) })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsxs(Label, { children: [ui.role, " *"] }), _jsxs(Select, { value: form.role, onValueChange: v => setForm({ ...form, role: v }), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, {}) }), _jsx(SelectContent, { children: Object.keys(ROLE_LABEL).map(r => (_jsx(SelectItem, { value: r, children: ROLE_LABEL[r] }, r))) })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.commission }), _jsx(Input, { type: "number", step: "0.01", min: "0", max: "100", value: form.commission_rate, onChange: e => setForm({ ...form, commission_rate: e.target.value }) })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: isEs ? "Departamento" : "Department" }), _jsxs(Select, { value: form.department || "__none__", onValueChange: v => setForm({ ...form, department: (v === "__none__" ? "" : v) }), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "__none__", children: "\u2014" }), Object.keys(DEPARTMENT_LABEL).map(d => (_jsx(SelectItem, { value: d, children: DEPARTMENT_LABEL[d][isEs ? "es" : "en"] }, d)))] })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: isEs ? "Sucursal" : "Branch" }), _jsxs(Select, { value: form.branch || "__none__", onValueChange: v => setForm({ ...form, branch: v === "__none__" ? "" : v }), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "__none__", children: "\u2014" }), branches.map(b => (_jsxs(SelectItem, { value: b.id, children: [b.code, " \u2014 ", b.name] }, b.id)))] })] })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: editing ? (isEs ? "Nueva contraseña (dejar vacío para no cambiar)" : "New password (leave blank to keep)") : `${ui.password} *` }), _jsx(Input, { type: "password", value: form.password, onChange: e => setForm({ ...form, password: e.target.value }), required: !editing, minLength: 6 })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("input", { type: "checkbox", id: "user_active", checked: form.is_active, onChange: e => setForm({ ...form, is_active: e.target.checked }), className: "h-4 w-4 rounded border-border" }), _jsx(Label, { htmlFor: "user_active", children: ui.active })] }), _jsxs("div", { className: "flex justify-end gap-2 pt-2", children: [_jsx(Button, { type: "button", variant: "outline", onClick: () => setFormOpen(false), disabled: saving, children: ui.cancel }), _jsx(Button, { type: "submit", disabled: saving || !form.username || !form.email, children: saving ? ui.saving : editing ? ui.save : ui.create })] })] }) }), _jsx(GenericModal, { open: deleteOpen, onOpenChange: setEliminarOpen, title: ui.deleteUser, icon: _jsx(AlertTriangle, { className: "h-5 w-5" }), confirmVariant: "destructive", confirmLabel: ui.deleteConfirm, description: _jsxs(_Fragment, { children: ["Se ", isEs ? "eliminará" : "will delete", " ", _jsx("strong", { children: deleting?.username }), " (", deleting?.first_name, " ", deleting?.last_name, ")."] }), onConfirm: handleEliminar })] }));
}
