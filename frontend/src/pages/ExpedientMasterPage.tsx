/**
 * EXPEDIENT MASTER VIEW
 * Single page showing everything for one shipment.
 * Core of the redesign: ONE place to see route, parties, cargo, containers, docs, tracking.
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  FileText, Anchor, Package, MapPin, AlertTriangle, CheckCircle2, Clock,
  DollarSign, Users, Truck, BarChart3, Download, Send, AlertCircle, ArrowLeft
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { MarginControlPanel } from '@/components/MarginControlPanel';
import { DocumentChecklist } from '@/components/DocumentChecklist';

export default function ExpedientMasterPage() {
  const { shipmentId } = useParams<{ shipmentId: string }>();
  const navigate = useNavigate();
  const { locale } = useI18n();
  const [activeTab, setActiveTab] = useState('overview');

  // Dummy data for MVP (will be fetched from API)
  const shipment: any = {
    id: shipmentId,
    shipment_number: `SHP-${shipmentId}/01`,
    mode: 'SEA',
    operation_direction: 'IMPORT',
    status: 'in_transit',
    pol_location: { name: 'Shanghai', unlocode: 'CNSHA' },
    pod_location: { name: 'Valencia', unlocode: 'ESVLC' },
    incoterm_code: 'CIF',
    route: { vessel_name: 'MSC Gulsun #2847', departure_date: '2026-07-10', arrival_date: '2026-08-25' },
    total_weight_kg: 22000,
    total_volume_cbm: 38.5,
    is_dangerous_goods: false,
  };

  const marginData = { cost: 4800, sale: 6200, margin: 1400, marginPct: 29 };
  const documentStatus: Record<string, boolean> = { mbl: true, invoice: true, packing_list: true, customs: false };
  const blockers: string[] = [];
  const laneStatus = blockers.length > 0 ? 'RED' : 'GREEN';

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6 bg-gradient-to-b from-slate-50 to-white min-h-screen">

      {/* HEADER */}
      <div className="flex items-center gap-4 pb-6 border-b">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-slate-900">Expedient #{shipment.shipment_number}</h1>
          <p className="text-sm text-slate-500">Complete operational view</p>
        </div>
        <div className="flex gap-2">
          <Badge className={laneStatus === 'RED' ? 'bg-red-600' : 'bg-green-600'}>
            {laneStatus} LANE
          </Badge>
          <Badge variant="outline">{shipment.mode}</Badge>
          <Badge variant="outline">{shipment.operation_direction}</Badge>
        </div>
      </div>

      {/* CRITICAL ALERTS */}
      {blockers.length > 0 && (
        <Alert className="border-red-300 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-600">
            🔴 RED LANE: {blockers.join(', ')} — Escalation required
          </AlertDescription>
        </Alert>
      )}

      {/* MARGIN STATUS (Always visible for Finance/Ops) */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-4">
            <p className="text-xs text-slate-600 font-medium">COST</p>
            <p className="text-2xl font-bold text-blue-600">${marginData.cost}</p>
          </CardContent>
        </Card>
        <Card className="bg-emerald-50 border-emerald-200">
          <CardContent className="pt-4">
            <p className="text-xs text-slate-600 font-medium">SALE</p>
            <p className="text-2xl font-bold text-emerald-600">${marginData.sale}</p>
          </CardContent>
        </Card>
        <Card className="bg-green-50 border-green-200">
          <CardContent className="pt-4">
            <p className="text-xs text-slate-600 font-medium">MARGIN $</p>
            <p className="text-2xl font-bold text-green-600">${marginData.margin}</p>
          </CardContent>
        </Card>
        <Card className="bg-green-50 border-green-200">
          <CardContent className="pt-4">
            <p className="text-xs text-slate-600 font-medium">MARGIN %</p>
            <p className="text-2xl font-bold text-green-600">{marginData.marginPct}%</p>
          </CardContent>
        </Card>
      </div>

      {/* TABS: All information */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5 bg-slate-100">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="parties">Parties</TabsTrigger>
          <TabsTrigger value="cargo">Cargo</TabsTrigger>
          <TabsTrigger value="containers">Containers</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>

        {/* TAB 1: OVERVIEW */}
        <TabsContent value="overview" className="space-y-4">
          {/* MARGIN CONTROL PANEL */}
          <MarginControlPanel total={marginData} />

          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex gap-2">
                  <MapPin className="h-4 w-4" /> Route
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs text-slate-500">ORIGIN</p>
                  <p className="font-semibold">{shipment.pol_location.name} ({shipment.pol_location.unlocode})</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">DESTINATION</p>
                  <p className="font-semibold">{shipment.pod_location.name} ({shipment.pod_location.unlocode})</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">INCOTERM</p>
                  <p className="font-semibold">{shipment.incoterm_code}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex gap-2">
                  <Clock className="h-4 w-4" /> Schedule
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs text-slate-500">VESSEL</p>
                  <p className="font-semibold">{shipment.route.vessel_name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">DEPARTURE (ETA)</p>
                  <p className="font-semibold">{new Date(shipment.route.departure_date).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">ARRIVAL (ETD)</p>
                  <p className="font-semibold">{new Date(shipment.route.arrival_date).toLocaleDateString()}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex gap-2">
                  <Anchor className="h-4 w-4" /> Booking Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Badge className="bg-blue-100 text-blue-800">CONFIRMED</Badge>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex gap-2">
                  <Truck className="h-4 w-4" /> Shipment Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Badge className="bg-amber-100 text-amber-800">IN TRANSIT</Badge>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2: PARTIES */}
        <TabsContent value="parties" className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {['Shipper', 'Exporter', 'Importer', 'Consignee'].map(role => (
              <Card key={role}>
                <CardHeader>
                  <CardTitle className="text-sm">{role}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-sm font-semibold">ABC Trading Ltd</p>
                  <p className="text-xs text-slate-500">abc@trading.com</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 3: CARGO */}
        <TabsContent value="cargo" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Cargo Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-slate-500 font-medium">WEIGHT</p>
                  <p className="font-semibold">{shipment.total_weight_kg} kg</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">VOLUME</p>
                  <p className="font-semibold">{shipment.total_volume_cbm} cbm</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">DANGEROUS GOODS</p>
                  <p className={shipment.is_dangerous_goods ? 'text-red-600 font-semibold' : 'text-green-600 font-semibold'}>
                    {shipment.is_dangerous_goods ? 'YES' : 'NO'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: CONTAINERS */}
        <TabsContent value="containers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex gap-2">
                <Package className="h-4 w-4" /> Container Assignment
              </CardTitle>
              <CardDescription>2×40HC, 1×20HC assigned</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {['40HC #1', '40HC #2', '20HC #1'].map(cont => (
                <div key={cont} className="p-3 border rounded bg-slate-50 flex justify-between items-center">
                  <span className="text-sm font-semibold">{cont}</span>
                  <Button size="sm" variant="ghost">Edit</Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: DOCUMENTS */}
        <TabsContent value="documents" className="space-y-4">
          <DocumentChecklist mode={shipment.mode} operationDirection={shipment.operation_direction} />
        </TabsContent>
      </Tabs>

      {/* CONTEXT ACTION BUTTONS (Bottom) */}
      <div className="border-t pt-6 flex gap-3 justify-between">
        <Button variant="outline">← Back to Operations</Button>
        <div className="flex gap-2">
          <Button className="bg-emerald-600 hover:bg-emerald-700 flex gap-2">
            <FileText className="h-4 w-4" /> Generate BL
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700 flex gap-2">
            <Send className="h-4 w-4" /> Send to Customer
          </Button>
          <Button variant="outline" className="flex gap-2">
            <BarChart3 className="h-4 w-4" /> View Full Margin
          </Button>
        </div>
      </div>
    </div>
  );
}
