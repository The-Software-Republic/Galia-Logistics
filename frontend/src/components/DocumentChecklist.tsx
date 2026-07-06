/**
 * DOCUMENT CHECKLIST
 * Auto-checklist by mode/operation_direction
 * Status: Generated, Sent to Customer, Missing
 * Compliance validation: DG, HS codes, customs regime
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle2, AlertCircle, Download, FileText } from 'lucide-react';

interface DocItem {
  key: string;
  label: string;
  status: 'Generated' | 'Sent' | 'Missing';
  required: boolean;
}

interface DocumentChecklistProps {
  mode?: string;
  operationDirection?: string;
  docs?: DocItem[];
}

// Auto-checklist by mode/operation_direction
const DOCUMENT_CHECKLIST: Record<string, DocItem[]> = {
  'SEA_IMPORT': [
    { key: 'mbl', label: 'MBL/HBL', status: 'Generated', required: true },
    { key: 'invoice', label: 'Invoice', status: 'Generated', required: true },
    { key: 'packing_list', label: 'Packing List', status: 'Generated', required: true },
    { key: 'customs', label: 'Customs Declaration', status: 'Missing', required: true },
    { key: 'cert_origin', label: 'Certificate of Origin', status: 'Missing', required: false },
  ],
  'SEA_EXPORT': [
    { key: 'mbl', label: 'MBL/HBL', status: 'Generated', required: true },
    { key: 'invoice', label: 'Commercial Invoice', status: 'Generated', required: true },
    { key: 'packing_list', label: 'Packing List', status: 'Generated', required: true },
    { key: 'cert_origin', label: 'Certificate of Origin', status: 'Missing', required: true },
  ],
  'AIR_IMPORT': [
    { key: 'awb', label: 'Air Waybill (AWB)', status: 'Generated', required: true },
    { key: 'invoice', label: 'Invoice', status: 'Generated', required: true },
    { key: 'packing_list', label: 'Packing List', status: 'Generated', required: true },
  ],
  'AIR_EXPORT': [
    { key: 'awb', label: 'Air Waybill (AWB)', status: 'Generated', required: true },
    { key: 'invoice', label: 'Commercial Invoice', status: 'Generated', required: true },
    { key: 'packing_list', label: 'Packing List', status: 'Generated', required: true },
  ],
};

export function DocumentChecklist({
  mode = 'SEA',
  operationDirection = 'IMPORT',
  docs
}: DocumentChecklistProps) {
  const key = `${mode}_${operationDirection}`;
  const checklist = docs || DOCUMENT_CHECKLIST[key] || DOCUMENT_CHECKLIST['SEA_IMPORT'];

  // Compliance checks
  const complianceItems = [
    { check: 'DG Code', status: 'OK', icon: CheckCircle2 },
    { check: 'HS Code', status: 'OK', icon: CheckCircle2 },
    { check: 'Customs Regime', status: 'PENDING', icon: AlertCircle },
    { check: 'Export Control', status: 'OK', icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-4">
      {/* DOCUMENT CHECKLIST */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex gap-2">
            <FileText className="h-4 w-4" /> Document Checklist
          </CardTitle>
          <CardDescription>Required for {mode} {operationDirection}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {checklist.map((doc) => (
            <div key={doc.key} className="flex items-center gap-3 p-3 rounded border bg-slate-50 hover:bg-slate-100 transition">
              {doc.status === 'Missing' ? (
                <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
              )}
              <div className="flex-1">
                <p className="text-sm font-medium">{doc.label}</p>
                <p className="text-xs text-slate-500">
                  {doc.status === 'Sent' ? '✅ Sent to customer' : doc.status === 'Generated' ? '✅ Generated' : '⏳ Pending generation'}
                </p>
              </div>
              {doc.required && (
                <Badge className="bg-red-100 text-red-800 text-xs">Required</Badge>
              )}
              <Button size="sm" variant="outline" className="text-xs">
                {doc.status === 'Missing' ? 'Generate' : 'Download'}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* COMPLIANCE CHECKS */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Compliance Checks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {complianceItems.map((item, i) => {
            const Icon = item.status === 'OK' ? CheckCircle2 : AlertCircle;
            const color = item.status === 'OK' ? 'text-green-600' : 'text-yellow-600';
            return (
              <div key={i} className="flex items-center gap-3 p-2 rounded">
                <Icon className={`h-4 w-4 ${color}`} />
                <span className="text-sm flex-1 font-medium">{item.check}</span>
                <Badge variant={item.status === 'OK' ? 'default' : 'outline'} className="text-xs">
                  {item.status}
                </Badge>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
