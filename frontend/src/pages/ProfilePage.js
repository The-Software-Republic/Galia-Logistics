import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { User as UserIcon, Lock, Save } from "lucide-react";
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
const DEMO_MODE = String(import.meta.env.VITE_DEMO_MODE || "false").toLowerCase() === "true";
export default function ProfilePage() {
    const { locale } = useI18n();
    const ui = {
        title: isEs ? "Mi perfil" : "My profile",
        subtitle: isEs ? "Gestiona tus datos personales y seguridad" : "Manage your personal data and security",
        personalData: isEs ? "Datos personales" : "Personal data",
        staffData: isEs ? "Datos del usuario" : "User data",
        firstName: isEs ? "Nombre" : "First name",
        lastName: isEs ? "Apellidos" : "Last name",
        email: "Email",
        username: isEs ? "Usuario" : "Username",
        saveChanges: catalog.actions.save,
        saving: isEs ? "Guardando..." : "Saving...",
        changePassword: isEs ? "Cambiar contraseña" : "Change password",
        currentPassword: isEs ? "Contraseña actual" : "Current password",
        newPassword: isEs ? "Nueva contraseña" : "New password",
        confirmPassword: isEs ? "Confirmar contraseña" : "Confirm password",
        changing: isEs ? "Cambiando..." : "Changing...",
        errorProfile: isEs ? "Error cargando el perfil" : "Error loading profile",
        passwordMismatch: isEs ? "Las contraseñas no coinciden" : "Passwords do not match",
    };
    const { success: toastSuccess, error: toastError } = useToast();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({ first_name: "", last_name: "", email: "" });
    const [saving, setSaving] = useState(false);
    // Password
    const [pwForm, setPwForm] = useState({ current_password: "", new_password: "", confirm: "" });
    const [savingPw, setSavingPw] = useState(false);
    useEffect(() => {
        api.get("/users/me/").then(r => {
            setUser(r.data);
            setForm({ first_name: r.data.first_name, last_name: r.data.last_name, email: r.data.email });
        }).catch(() => { }).finally(() => setLoading(false));
    }, []);
    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await api.patch("/users/me/", form);
            setUser(res.data);
            toastSuccess(isEs ? "Perfil actualizado correctamente" : "Profile updated successfully");
        }
        catch {
            toastError(isEs ? "Error actualizando el perfil" : "Error updating profile");
        }
        finally {
            setSaving(false);
        }
    };
    const handleChangePassword = async (e) => {
        e.preventDefault();
        if (pwForm.new_password !== pwForm.confirm) {
            toastError(ui.passwordMismatch);
            return;
        }
        setSavingPw(true);
        try {
            await api.post("/users/change-password/", {
                current_password: pwForm.current_password,
                new_password: pwForm.new_password,
            });
            setPwForm({ current_password: "", new_password: "", confirm: "" });
            toastSuccess(isEs ? "Contraseña actualizada correctamente" : "Password updated successfully");
        }
        catch (err) {
            toastError(err?.response?.data?.error || (isEs ? "Error cambiando la contraseña" : "Error changing password"));
        }
        finally {
            setSavingPw(false);
        }
    };
    if (loading)
        return _jsx("div", { className: "flex justify-center py-20", children: _jsx("div", { className: "h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" }) });
    if (!user)
        return _jsx("p", { className: "text-center py-20 text-muted-foreground", children: ui.errorProfile });
    return (_jsxs("div", { className: "space-y-6 max-w-2xl mx-auto", children: [_jsxs("div", { children: [_jsxs("h1", { className: "text-3xl font-bold tracking-tight flex items-center gap-2", children: [_jsx(UserIcon, { className: "h-7 w-7 text-primary" }), " ", ui.title] }), _jsx("p", { className: "text-muted-foreground mt-1", children: ui.subtitle })] }), _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "text-base flex items-center gap-2", children: [_jsx(UserIcon, { className: "h-4 w-4 text-primary" }), " ", ui.personalData] }) }), _jsx(CardContent, { children: _jsxs("form", { onSubmit: handleSaveProfile, className: "space-y-4", children: [_jsxs("div", { className: "flex items-center gap-3 mb-4", children: [_jsx("div", { className: "w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary", children: user.first_name?.[0]?.toUpperCase() || user.username[0].toUpperCase() }), _jsxs("div", { children: [_jsxs("p", { className: "font-semibold", children: [user.first_name, " ", user.last_name || user.username] }), _jsxs("div", { className: "flex flex-wrap gap-1 mt-1", children: [_jsx(Badge, { variant: "secondary", children: ROLE_LABEL[user.role] || user.role }), user.branch_code && _jsx(Badge, { variant: "secondary", children: user.branch_code }), user.department && (_jsx(Badge, { variant: "secondary", children: DEPARTMENT_LABEL[user.department]?.[isEs ? "es" : "en"] ?? user.department }))] })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.firstName }), _jsx(Input, { value: form.first_name, onChange: e => setForm({ ...form, first_name: e.target.value }) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.lastName }), _jsx(Input, { value: form.last_name, onChange: e => setForm({ ...form, last_name: e.target.value }) })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.email }), _jsx(Input, { type: "email", value: form.email, onChange: e => setForm({ ...form, email: e.target.value }) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.username }), _jsx(Input, { value: user.username, disabled: true, className: "bg-muted" })] }), _jsx("div", { className: "flex justify-end", children: _jsxs(Button, { type: "submit", disabled: saving, className: "gap-2", children: [_jsx(Save, { className: "h-4 w-4" }), " ", saving ? ui.saving : ui.saveChanges] }) })] }) })] }), !DEMO_MODE && _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "text-base flex items-center gap-2", children: [_jsx(Lock, { className: "h-4 w-4 text-primary" }), " ", ui.changePassword] }) }), _jsx(CardContent, { children: _jsxs("form", { onSubmit: handleChangePassword, className: "space-y-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.currentPassword }), _jsx(Input, { type: "password", value: pwForm.current_password, onChange: e => setPwForm({ ...pwForm, current_password: e.target.value }), required: true })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.newPassword }), _jsx(Input, { type: "password", value: pwForm.new_password, onChange: e => setPwForm({ ...pwForm, new_password: e.target.value }), required: true, minLength: 6 })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.confirmPassword }), _jsx(Input, { type: "password", value: pwForm.confirm, onChange: e => setPwForm({ ...pwForm, confirm: e.target.value }), required: true })] })] }), _jsx("div", { className: "flex justify-end", children: _jsxs(Button, { type: "submit", disabled: savingPw, variant: "outline", className: "gap-2", children: [_jsx(Lock, { className: "h-4 w-4" }), " ", savingPw ? ui.changing : ui.changePassword] }) })] }) })] })] }));
}
