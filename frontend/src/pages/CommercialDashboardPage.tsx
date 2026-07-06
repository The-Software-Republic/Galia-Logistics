/**
 * COMMERCIAL DASHBOARD
 * Carrier negotiations, rappel tiers, market comparison, RFQ manager
 */

import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, BarChart3, Send, ArrowRight } from 'lucide-react';

export default function CommercialDashboardPage() {
  const [activeTab, setActiveTab] = useState('carriers');

  // DUMMY DATA: Carrier Agreements
  const carrierAgreements = [
    {
      carrier: 'Maersk',
      route: 'VLC → Shanghai',
      fclRate: 1800,
      validUntil: '2026-09-30',
      volumeYtd: 47,
      tiers: [
        { min: 50, max: 99, discount: 0 },
        { min: 100, max: 199, discount: 2 },
        { min: 200, max: 9999, discount: 5 },
      ],
    },
    {
      carrier: 'MSC',
      route: 'VLC → Shanghai',
      fclRate: 1850,
      validUntil: '2026-08-31',
      volumeYtd: 22,
      tiers: [
        { min: 75, max: 149, discount: 1.5 },
        { min: 150, max: 9999, discount: 4 },
      ],
    },
    {
      carrier: 'CMA CGM',
      route: 'VLC → Shanghai',
      fclRate: 1920,
      validUntil: '2026-10-31',
      volumeYtd: 35,
      tiers: [
        { min: 60, max: 119, discount: 1 },
        { min: 120, max: 9999, discount: 3 },
      ],
    },
  ];

  // DUMMY DATA: Market Comparison
  const marketComparison = [
    { carrier: 'Maersk', rate: 1800, ourAdvantage: '0%' },
    { carrier: 'MSC', rate: 1850, ourAdvantage: '-2.7%' },
    { carrier: 'CMA', rate: 1920, ourAdvantage: '-6.7%' },
  ];

  // Get next discount tier
  const getNextTier = (agreement: any) => {
    const tier = agreement.tiers.find(
      (t: any) => agreement.volumeYtd >= t.min && agreement.volumeYtd < t.max
    );
    const nextTier = agreement.tiers.find((t: any) => t.min > agreement.volumeYtd);
    return { current: tier, next: nextTier };
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6 bg-gradient-to-b from-slate-50 to-white min-h-screen">

      {/* HEADER */}
      <div className="pb-6 border-b">
        <h1 className="text-3xl font-bold text-slate-900">Commercial Dashboard</h1>
        <p className="text-sm text-slate-500">Carrier agreements, market rates, RFQ management</p>
      </div>

      {/* TABS */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-slate-100">
          <TabsTrigger value="carriers">Carrier Agreements</TabsTrigger>
          <TabsTrigger value="market">Market Comparison</TabsTrigger>
          <TabsTrigger value="rfq">RFQ Manager</TabsTrigger>
        </TabsList>

        {/* TAB 1: CARRIER AGREEMENTS */}
        <TabsContent value="carriers" className="space-y-4">
          {carrierAgreements.map((agreement, i) => {
            const { current, next } = getNextTier(agreement);
            const currentDiscount = current?.discount || 0;
            const progressPercent = next
              ? ((agreement.volumeYtd - (current?.min || 0)) / (next.min - (current?.min || 0))) * 100
              : 100;

            return (
              <Card key={i}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{agreement.carrier}</CardTitle>
                      <CardDescription>{agreement.route}</CardDescription>
                    </div>
                    <Badge variant="outline">Valid until {agreement.validUntil}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Rate */}
                  <div>
                    <p className="text-xs text-slate-600 font-medium">FCL RATE</p>
                    <p className="text-2xl font-bold text-emerald-600">${agreement.fclRate}</p>
                  </div>

                  {/* Discount Tiers Progress */}
                  <div>
                    <p className="text-xs text-slate-600 font-medium mb-2">DISCOUNT TIERS</p>
                    <div className="space-y-2">
                      {agreement.tiers.map((tier, j) => (
                        <div key={j} className="flex items-center gap-2">
                          <span className="text-xs font-semibold w-20">{tier.min}-{tier.max} TEU</span>
                          <div className="flex-1 bg-slate-200 rounded-full h-6 overflow-hidden">
                            <div
                              className={`h-full ${
                                agreement.volumeYtd >= tier.min
                                  ? 'bg-emerald-500'
                                  : 'bg-slate-300'
                              } flex items-center justify-center transition-all`}
                              style={{
                                width:
                                  agreement.volumeYtd >= tier.max
                                    ? '100%'
                                    : agreement.volumeYtd >= tier.min
                                      ? `${progressPercent}%`
                                      : '0%',
                              }}
                            >
                              {agreement.volumeYtd >= tier.min && (
                                <span className="text-xs font-bold text-white">{tier.discount}% off</span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Current Status */}
                  <div className="bg-blue-50 border border-blue-200 rounded p-3">
                    <p className="text-sm font-semibold">
                      YTD Volume: <span className="text-blue-600">{agreement.volumeYtd} TEU</span>
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      Current discount: <span className="font-bold text-emerald-600">{currentDiscount}%</span>
                      {next && ` — Next tier at ${next.min} TEU`}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        {/* TAB 2: MARKET COMPARISON */}
        <TabsContent value="market" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Market Rates (VLC → Shanghai)</CardTitle>
              <CardDescription>Comparison with competitor rates</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={marketComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="carrier" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(value) => `$${value}`} />
                  <Bar dataKey="rate" fill="#2563eb" />
                </BarChart>
              </ResponsiveContainer>

              <div className="grid grid-cols-3 gap-3 mt-6">
                {marketComparison.map((comp, i) => (
                  <div key={i} className="p-3 rounded border bg-slate-50">
                    <p className="text-sm font-semibold">{comp.carrier}</p>
                    <p className="text-2xl font-bold text-blue-600">${comp.rate}</p>
                    <p className="text-xs text-slate-500 mt-1">vs our rate: {comp.ourAdvantage}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: RFQ MANAGER */}
        <TabsContent value="rfq" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Request Quote from Other FF</CardTitle>
              <CardDescription>Get competitive bids from freight forwarders</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-medium text-slate-600">ORIGIN</label>
                  <input
                    type="text"
                    placeholder="e.g., Shanghai"
                    className="w-full mt-1 px-3 py-2 border rounded text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">DESTINATION</label>
                  <input
                    type="text"
                    placeholder="e.g., Valencia"
                    className="w-full mt-1 px-3 py-2 border rounded text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">CONTAINER TYPE</label>
                  <select className="w-full mt-1 px-3 py-2 border rounded text-sm">
                    <option>20FT</option>
                    <option>40FT</option>
                    <option>40HC</option>
                  </select>
                </div>
              </div>

              <Button className="w-full bg-emerald-600 hover:bg-emerald-700 flex gap-2">
                <Send className="h-4 w-4" /> Send RFQ to FF Network
              </Button>

              {/* Dummy RFQ Responses */}
              <div className="mt-6 space-y-2">
                <p className="text-xs font-medium text-slate-600">RECENT RESPONSES</p>
                {[
                  { ff: 'Forward Logistics', rate: 1750, responseTime: '2h ago' },
                  { ff: 'Global Cargo', rate: 1800, responseTime: '4h ago' },
                  { ff: 'Swift Shipping', rate: 1920, responseTime: '6h ago' },
                ].map((response, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded border bg-slate-50">
                    <div>
                      <p className="text-sm font-semibold">{response.ff}</p>
                      <p className="text-xs text-slate-500">{response.responseTime}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-blue-600">${response.rate}</p>
                      <Button size="sm" variant="outline" className="mt-1">
                        Accept <ArrowRight className="ml-1 h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
