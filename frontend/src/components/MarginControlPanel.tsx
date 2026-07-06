/**
 * MARGIN CONTROL PANEL
 * Visual breakdown: Cost lines vs Selling lines
 * Sorted by margin %, colored bars (red/yellow/green)
 */

import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface MarginLine {
  concept: string;
  cost: number;
  sale: number;
  margin: number;
  marginPct: number;
}

interface MarginControlPanelProps {
  lines?: MarginLine[];
  total?: { cost: number; sale: number; margin: number; marginPct: number };
}

export function MarginControlPanel({
  lines = [
    { concept: 'Freight', cost: 4000, sale: 5200, margin: 1200, marginPct: 30 },
    { concept: 'THC', cost: 400, sale: 500, margin: 100, marginPct: 25 },
    { concept: 'Customs', cost: 200, sale: 300, margin: 100, marginPct: 50 },
    { concept: 'Documentation', cost: 200, sale: 200, margin: 0, marginPct: 0 },
  ],
  total = { cost: 4800, sale: 6200, margin: 1400, marginPct: 29 }
}: MarginControlPanelProps) {

  // Prepare chart data
  const chartData = lines.map(line => ({
    name: line.concept,
    Cost: line.cost,
    Sale: line.sale,
    Margin: line.margin,
    MarginPct: line.marginPct,
  }));

  // Margin color logic
  const marginColor = (pct: number) => {
    if (pct < 10) return '#dc2626'; // red
    if (pct < 15) return '#eab308'; // yellow
    return '#16a34a'; // green
  };

  return (
    <div className="space-y-4">
      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-4 gap-3">
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-3">
            <p className="text-xs text-slate-600 font-medium">TOTAL COST</p>
            <p className="text-2xl font-bold text-blue-600">${total.cost.toFixed(0)}</p>
          </CardContent>
        </Card>
        <Card className="bg-emerald-50 border-emerald-200">
          <CardContent className="pt-3">
            <p className="text-xs text-slate-600 font-medium">TOTAL SALE</p>
            <p className="text-2xl font-bold text-emerald-600">${total.sale.toFixed(0)}</p>
          </CardContent>
        </Card>
        <Card className={`${total.marginPct < 10 ? 'bg-red-50 border-red-200' : total.marginPct < 15 ? 'bg-yellow-50 border-yellow-200' : 'bg-green-50 border-green-200'}`}>
          <CardContent className="pt-3">
            <p className="text-xs text-slate-600 font-medium">MARGIN $</p>
            <p className={`text-2xl font-bold ${total.marginPct < 10 ? 'text-red-600' : total.marginPct < 15 ? 'text-yellow-600' : 'text-green-600'}`}>
              ${total.margin.toFixed(0)}
            </p>
          </CardContent>
        </Card>
        <Card className={`${total.marginPct < 10 ? 'bg-red-50 border-red-200' : total.marginPct < 15 ? 'bg-yellow-50 border-yellow-200' : 'bg-green-50 border-green-200'}`}>
          <CardContent className="pt-3">
            <p className="text-xs text-slate-600 font-medium">MARGIN %</p>
            <p className={`text-2xl font-bold ${total.marginPct < 10 ? 'text-red-600' : total.marginPct < 15 ? 'text-yellow-600' : 'text-green-600'}`}>
              {total.marginPct.toFixed(1)}%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* CHART: Cost vs Sale */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Cost vs Sale Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc' }}
                formatter={(value) => `$${value}`}
              />
              <Legend fontSize={12} />
              <Bar dataKey="Cost" fill="#2563eb" />
              <Bar dataKey="Sale" fill="#059669" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* LINE BREAKDOWN TABLE */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Line-by-Line Margin</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {lines.map((line, i) => (
              <div key={i} className="flex items-center justify-between p-2 rounded border bg-slate-50">
                <div className="flex-1">
                  <p className="text-sm font-semibold">{line.concept}</p>
                  <p className="text-xs text-slate-500">
                    Cost ${line.cost} → Sale ${line.sale}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge
                    style={{
                      backgroundColor: marginColor(line.marginPct),
                      color: 'white'
                    }}
                  >
                    {line.marginPct.toFixed(0)}%
                  </Badge>
                  <p className="text-sm font-bold w-16 text-right">${line.margin.toFixed(0)}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
