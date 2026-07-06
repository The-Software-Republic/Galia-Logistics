import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface HubTab {
  key: string;
  label: string;
  content: ReactNode;
  count?: number;
}

interface HubPageProps {
  title: string;
  subtitle: string;
  tabs: HubTab[];
  paramName?: string;
}

export default function HubPage({ title, subtitle, tabs, paramName = "tab" }: HubPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get(paramName);
  const activeTab = requested && tabs.some((t) => t.key === requested) ? requested : tabs[0]?.key;

  const setActiveTab = (key: string) => {
    const next = new URLSearchParams(searchParams);
    next.set(paramName, key);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="w-full p-6 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{title}</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">{subtitle}</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="flex h-auto w-full flex-wrap gap-1 mb-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.key} value={tab.key} className="text-sm font-semibold">
                {tab.label}
                {tab.count !== undefined && (
                  <span className="ml-2 rounded-full bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-xs font-normal text-slate-600 dark:text-slate-300">
                    {tab.count}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="mt-4 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
            {tabs.map((tab) => (
              <TabsContent key={tab.key} value={tab.key} className="mt-0">
                {tab.content}
              </TabsContent>
            ))}
          </div>
        </Tabs>
      </div>
    </div>
  );
}
