import { useState, useEffect, useCallback, type FormEvent } from "react";
import api from "@/lib/api";
import type { Branch, PaginatedResponse, User, UserDepartment } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { GenericModal } from "@/components/modals/GenericModal";
import { AlertTriangle, Users, Shield, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";

const ROLE_LABEL: Record<string, string> = {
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
const ROLE_BADGE: Record<string, "default" | "success" | "secondary"> = {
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
const DEPARTMENT_LABEL: Record<string, { es: string; en: string }> = {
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
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState({ username: "", email: "", first_name: "", last_name: "", role: "COMMERCIAL", department: "" as UserDepartment, branch: "" as string, password: "", commission_rate: "0", is_active: true });
  const [saving, setSaving] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);

  const [deleteOpen, setEliminarOpen] = useState(false);
  const [deleting, setDeleting] = useState<User | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<User>>("/users/", { params: { page_size: 1000000 } });
      setUsers(res.data.results);
    } catch { /* */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);
  useEffect(() => {
    api.get<PaginatedResponse<Branch>>("/branches/?page_size=100").then((res) => setBranches(res.data.results)).catch(() => {});
  }, []);

  const filtered = users.filter(u => {
    if (!search.trim()) return true;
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

  const openEdit = (u: User) => {
    setEditing(u);
    setForm({ username: u.username, email: u.email, first_name: u.first_name, last_name: u.last_name, role: u.role, department: u.department || "", branch: u.branch || "", password: "", commission_rate: u.commission_rate, is_active: u.is_active });
    setFormOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { ...form };
      if (!form.password) delete payload.password;
      if (!form.branch) payload.branch = null;
      if (!form.department) payload.department = "";
      if (editing) {
        await api.patch(`/users/${editing.id}/`, payload);
      } else {
        await api.post("/users/", payload);
      }
      setFormOpen(false);
      fetchUsers();
      toastSuccess(editing ? (isEs ? "Usuario actualizado" : "User updated") : (isEs ? "Usuario creado correctamente" : "User created successfully"));
    } catch { toastError(isEs ? "Error al guardar el usuario" : "Error saving user"); }
    finally { setSaving(false); }
  };

  const handleEliminar = async () => {
    if (!deleting) return;
    try {
      await api.delete(`/users/${deleting.id}/`);
      setEliminarOpen(false);
      setDeleting(null);
      fetchUsers();
      toastSuccess(isEs ? "Usuario eliminado" : "User deleted");
    } catch { toastError(isEs ? "Error al eliminar" : "Error deleting"); }
  };

  return (
    <div className="space-y-4 p-6">
      {/* Roles summary */}
      <div className="flex flex-wrap gap-4">
        {(["ADMIN", "COMMERCIAL", "OPERATIONS", "DOCUMENTATION", "FINANCE", "CUSTOMS"] as const).map(r => (
          <Card key={r} className="px-4 py-2 flex items-center gap-2">
            <Shield className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">{ROLE_LABEL[r]}</span>
            <Badge variant={ROLE_BADGE[r]}>{users.filter(u => u.role === r).length}</Badge>
          </Card>
        ))}
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{ui.username}</TableHead>
              <TableHead>{ui.name}</TableHead>
              <TableHead>{ui.email}</TableHead>
              <TableHead>{ui.role}</TableHead>
              <TableHead>{isEs ? "Sucursal / Depto." : "Branch / Dept."}</TableHead>
              <TableHead>{ui.status}</TableHead>
              <TableHead className="text-right">{ui.actions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>{Array.from({ length: 7 }).map((_, j) => <TableCell key={j}><div className="h-4 w-full animate-pulse rounded bg-muted" /></TableCell>)}</TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground">{ui.noUsers}</TableCell></TableRow>
            ) : (
              filtered.map(u => (
                <TableRow key={u.id}>
                  <TableCell className="font-mono text-sm">{u.username}</TableCell>
                  <TableCell className="font-medium">{u.first_name} {u.last_name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                  <TableCell><Badge variant={ROLE_BADGE[u.role]}>{ROLE_LABEL[u.role]}</Badge></TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    <div className="flex flex-wrap gap-1">
                      {u.branch_code && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">{u.branch_code}</span>}
                      {u.department && <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">{DEPARTMENT_LABEL[u.department]?.[isEs ? "es" : "en"] ?? u.department}</span>}
                      {!u.branch_code && !u.department && "—"}
                    </div>
                  </TableCell>
                  <TableCell><Badge variant={u.is_active ? "success" : "secondary"}>{u.is_active ? (isEs ? "Activo" : "Active") : (isEs ? "Inactivo" : "Inactive")}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(u)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => { setDeleting(u); setEliminarOpen(true); }}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Form Dialog */}
      <GenericModal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? ui.editUser : ui.createUser}
        description={editing ? ui.editDesc : ui.createDesc}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{ui.username} *</Label>
              <Input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required disabled={!!editing} />
            </div>
            <div className="space-y-2">
              <Label>{ui.email} *</Label>
              <Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>{ui.firstName}</Label><Input value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
            <div className="space-y-2"><Label>{ui.lastName}</Label><Input value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{ui.role} *</Label>
              <Select value={form.role} onValueChange={v => setForm({ ...form, role: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(ROLE_LABEL).map(r => (
                    <SelectItem key={r} value={r}>{ROLE_LABEL[r]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{ui.commission}</Label>
              <Input type="number" step="0.01" min="0" max="100" value={form.commission_rate} onChange={e => setForm({ ...form, commission_rate: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{isEs ? "Departamento" : "Department"}</Label>
              <Select value={form.department || "__none__"} onValueChange={v => setForm({ ...form, department: (v === "__none__" ? "" : v) as UserDepartment })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">—</SelectItem>
                  {Object.keys(DEPARTMENT_LABEL).map(d => (
                    <SelectItem key={d} value={d}>{DEPARTMENT_LABEL[d][isEs ? "es" : "en"]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{isEs ? "Sucursal" : "Branch"}</Label>
              <Select value={form.branch || "__none__"} onValueChange={v => setForm({ ...form, branch: v === "__none__" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">—</SelectItem>
                  {branches.map(b => (
                    <SelectItem key={b.id} value={b.id}>{b.code} — {b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>{editing ? (isEs ? "Nueva contraseña (dejar vacío para no cambiar)" : "New password (leave blank to keep)") : `${ui.password} *`}</Label>
            <Input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required={!editing} minLength={6} />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="user_active" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} className="h-4 w-4 rounded border-border" />
            <Label htmlFor="user_active">{ui.active}</Label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>{ui.cancel}</Button>
            <Button type="submit" disabled={saving || !form.username || !form.email}>{saving ? ui.saving : editing ? ui.save : ui.create}</Button>
          </div>
        </form>
      </GenericModal>

      {/* Eliminar Dialog */}
      <GenericModal
        open={deleteOpen}
        onOpenChange={setEliminarOpen}
        title={ui.deleteUser}
        icon={<AlertTriangle className="h-5 w-5" />}
        confirmVariant="destructive"
        confirmLabel={ui.deleteConfirm}
        description={<>Se {isEs ? "eliminará" : "will delete"} <strong>{deleting?.username}</strong> ({deleting?.first_name} {deleting?.last_name}).</>}
        onConfirm={handleEliminar}
      />
    </div>
  );
}
