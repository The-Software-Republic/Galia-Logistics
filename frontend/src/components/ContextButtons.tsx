/**
 * CONTEXT BUTTONS
 * Workflow automation: buttons appear/disappear based on state
 */

import React from 'react';
import { Button } from '@/components/ui/button';
import { FileText, Send, AlertTriangle, BarChart3, Anchor } from 'lucide-react';

interface ContextButtonsProps {
  // Quotation state
  quotationMargin?: number;
  quotationCustomer?: string;
  canCreateBooking?: boolean;

  // Booking state
  bookingContainerCount?: number;
  bookingPol?: string;
  canCreateShipment?: boolean;

  // Shipment state
  shipmentCargo?: boolean; // weight + volume assigned
  shipmentDocMbl?: boolean;
  shipmentLaneStatus?: 'RED' | 'GREEN';

  // Callbacks
  onGenerateBL?: () => void;
  onSendCustomer?: () => void;
  onEscalate?: () => void;
  onCreateBooking?: () => void;
  onCreateShipment?: () => void;
  onViewMargin?: () => void;
}

export function ContextButtons({
  quotationMargin = 0,
  quotationCustomer,
  canCreateBooking,
  bookingContainerCount = 0,
  bookingPol,
  canCreateShipment,
  shipmentCargo = false,
  shipmentDocMbl = false,
  shipmentLaneStatus = 'GREEN',
  onGenerateBL,
  onSendCustomer,
  onEscalate,
  onCreateBooking,
  onCreateShipment,
  onViewMargin,
}: ContextButtonsProps) {
  return (
    <div className="flex gap-2 flex-wrap">
      {/* QUOTATION LEVEL: Create Booking (only if margin > 0 AND customer set) */}
      {canCreateBooking && quotationMargin > 0 && quotationCustomer && (
        <Button className="bg-emerald-600 hover:bg-emerald-700 flex gap-2" onClick={onCreateBooking}>
          <Anchor className="h-4 w-4" /> Create Booking
        </Button>
      )}

      {/* BOOKING LEVEL: Create Shipment (only if containers assigned AND POL set) */}
      {canCreateShipment && bookingContainerCount > 0 && bookingPol && (
        <Button className="bg-emerald-600 hover:bg-emerald-700 flex gap-2" onClick={onCreateShipment}>
          <FileText className="h-4 w-4" /> Create Shipment
        </Button>
      )}

      {/* SHIPMENT LEVEL: Generate BL (only if cargo finalized) */}
      {shipmentCargo && !shipmentDocMbl && (
        <Button className="bg-emerald-600 hover:bg-emerald-700 flex gap-2" onClick={onGenerateBL}>
          <FileText className="h-4 w-4" /> Generate BL
        </Button>
      )}

      {/* SHIPMENT LEVEL: Send to Customer (only if BL ready) */}
      {shipmentDocMbl && (
        <Button className="bg-blue-600 hover:bg-blue-700 flex gap-2" onClick={onSendCustomer}>
          <Send className="h-4 w-4" /> Send to Customer
        </Button>
      )}

      {/* CRITICAL: Escalate Blocker (only if RED lane) */}
      {shipmentLaneStatus === 'RED' && (
        <Button className="bg-red-600 hover:bg-red-700 flex gap-2" onClick={onEscalate}>
          <AlertTriangle className="h-4 w-4" /> Escalate Blocker
        </Button>
      )}

      {/* ALWAYS: View Margin */}
      <Button variant="outline" className="flex gap-2" onClick={onViewMargin}>
        <BarChart3 className="h-4 w-4" /> View Margin
      </Button>
    </div>
  );
}
