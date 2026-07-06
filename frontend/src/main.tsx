import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter as BrowserRouter } from "react-router-dom";
import App from "./App";
import { ToastProvider } from "./components/ui/toast";
import { I18nProvider } from "./i18n";
import "./index.css";

// DEBUG
console.log("🟢 main.tsx executing");
const rootEl = document.getElementById("root");
if (rootEl) rootEl.textContent = "Init...";

try {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <BrowserRouter>
        <ToastProvider>
          <I18nProvider>
            <App />
          </I18nProvider>
        </ToastProvider>
      </BrowserRouter>
    </React.StrictMode>
  );
} catch (e) {
  console.error("Fatal error during render:", e);
  const root = document.getElementById("root");
  if (root) root.innerHTML = `<pre style="padding:20px;color:red;font-family:monospace;white-space:pre-wrap">Fatal Error:\n${String(e)}\n\n${(e as Error).stack}</pre>`;
}
