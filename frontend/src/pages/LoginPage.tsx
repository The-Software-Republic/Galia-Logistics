import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import api from "@/lib/api";

const KEYCLOAK_URL = "https://auth.thesoftwarerepublic.com";
const KEYCLOAK_REALM = "tsr";
const KEYCLOAK_CLIENT_ID = "galia-logistics";
const REDIRECT_URI = `${window.location.origin}/api/callback`;

const DEPARTMENT_LANDING: Record<string, string> = {
  IMPORT: "/operations?dir=IMPORT",
  EXPORT: "/operations?dir=EXPORT",
  TRANSSHIPMENT: "/operations?dir=TRANSHIPPING",
  PRICING: "/pricing",
  FINANCE: "/finance",
  DOCUMENTATION: "/operations?tab=files",
  CUSTOMS: "/masters?tab=misc",
  COMMERCIAL: "/operations",
  OPERATIONS: "/operations",
  ADMIN: "/",
};

export default function LoginPage() {
  const { t, locale, setLocale } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Si hay código de autorización (callback de Keycloak)
    const code = searchParams.get("code");
    const state = searchParams.get("state");

    if (code && state === localStorage.getItem("oauth_state")) {
      handleOAuthCallback(code);
    }
  }, [searchParams]);

  async function handleOAuthCallback(code: string) {
    setLoading(true);
    setError(null);

    try {
      // Intercambiar código por token en backend
      const response = await api.post("/auth/oauth-callback/", { code });
      localStorage.setItem("token", response.data.access);
      localStorage.setItem("refresh", response.data.refresh);

      // Obtener info del usuario
      const me = await api.get("/users/me/");
      navigate(DEPARTMENT_LANDING[me.data.department] ?? "/");
    } catch (err) {
      setError(t("auth.loginError"));
      localStorage.removeItem("oauth_state");
    } finally {
      setLoading(false);
    }
  }

  function handleKeycloakLogin() {
    // Generar state para CSRF protection
    const state = Math.random().toString(36).substring(7);
    localStorage.setItem("oauth_state", state);

    // Redirigir a Keycloak
    const authUrl = `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/auth?` +
      `client_id=${KEYCLOAK_CLIENT_ID}&` +
      `response_type=code&` +
      `scope=openid%20profile%20email&` +
      `redirect_uri=${encodeURIComponent(REDIRECT_URI)}&` +
      `state=${state}`;

    window.location.href = authUrl;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <Card className="w-full max-w-sm">
          <CardContent className="pt-6">
            <div className="text-center">{t("auth.signingIn")}</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-primary">{t("auth.loginTitle")}</CardTitle>
          <CardDescription>{t("auth.loginSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-end">
              <select className="rounded-md border bg-background px-2 py-1 text-xs" value={locale} onChange={(e) => setLocale(e.target.value as "es" | "en")}>
                <option value="es">ES</option>
                <option value="en">EN</option>
              </select>
            </div>

            {error && (
              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <Button onClick={handleKeycloakLogin} className="w-full" disabled={loading}>
              {t("auth.signIn")}
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              {t("auth.keycloakAuth") || "Autenticación segura con Keycloak"}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
