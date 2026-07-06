import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
export default function HubPage({ title, subtitle, tabs, paramName = "tab" }) {
    const [searchParams, setSearchParams] = useSearchParams();
    const requested = searchParams.get(paramName);
    const activeTab = requested && tabs.some((t) => t.key === requested) ? requested : tabs[0]?.key;
    const setActiveTab = (key) => {
        const next = new URLSearchParams(searchParams);
        next.set(paramName, key);
        setSearchParams(next, { replace: true });
    };
    return (_jsx("div", { className: "w-full p-6 bg-slate-50 dark:bg-slate-950 min-h-screen", children: _jsxs("div", { className: "max-w-7xl mx-auto", children: [_jsxs("div", { className: "mb-6", children: [_jsx("h1", { className: "text-3xl font-bold text-slate-900 dark:text-white", children: title }), _jsx("p", { className: "text-slate-600 dark:text-slate-400 mt-1", children: subtitle })] }), _jsxs(Tabs, { value: activeTab, onValueChange: setActiveTab, className: "w-full", children: [_jsx(TabsList, { className: "flex h-auto w-full flex-wrap gap-1 mb-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1", children: tabs.map((tab) => (_jsxs(TabsTrigger, { value: tab.key, className: "text-sm font-semibold", children: [tab.label, tab.count !== undefined && (_jsx("span", { className: "ml-2 rounded-full bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-xs font-normal text-slate-600 dark:text-slate-300", children: tab.count }))] }, tab.key))) }), _jsx("div", { className: "mt-4 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-4", children: tabs.map((tab) => (_jsx(TabsContent, { value: tab.key, className: "mt-0", children: tab.content }, tab.key))) })] })] }) }));
}
