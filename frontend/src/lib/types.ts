export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type UserDepartment =
  | "IMPORT"
  | "EXPORT"
  | "TRANSSHIPMENT"
  | "PRICING"
  | "DOCUMENTATION"
  | "COMMERCIAL"
  | "FINANCE"
  | "CUSTOMS"
  | "OPERATIONS"
  | "ADMIN"
  | "";

export interface User {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: "ADMIN" | "COMMERCIAL" | "OPERATIONS" | "DOCUMENTATION" | "READ_ONLY" | "SALES" | "SUPPORT" | "FINANCE" | "CUSTOMS";
  department: UserDepartment;
  branch: string | null;
  branch_code?: string | null;
  branch_name?: string | null;
  commission_rate: string;
  is_active: boolean;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  country: string;
  unlocode: string;
  is_active: boolean;
  users_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ClientContact {
  id: string;
  client: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

export type ContactType = "CALL" | "EMAIL" | "MEETING" | "ON_SITE" | "VIDEO" | "WHATSAPP" | "OTHER";
export type CounterpartType = "CLIENT" | "SUPPLIER" | "CARRIER" | "CONSIGNEE" | "PORT_AUTHORITY" | "AIRPORT_AUTHORITY" | "AGENT" | "OTHER";

export interface CommercialInteraction {
  id: string;
  date: string;
  contact_type: ContactType;
  counterpart_type: CounterpartType;
  counterpart_ref: string | null;
  counterpart_ref_name: string | null;
  counterpart_name: string;
  subject: string;
  notes: string;
  affects_agreements: boolean;
  created_by: string | null;
  created_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  business_name: string;
  tax_id: string;
  address: string;
  phone: string;
  email: string;
  risk_status: "GREEN" | "YELLOW" | "RED";
  wiki_notes: string;
  is_complex: boolean;
  account_manager: string | null;
  account_manager_name: string | null;
  contacts: ClientContact[];
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  default_price: string;
  created_at: string;
  updated_at: string;
}

export interface Opportunity {
  id: string;
  client: string;
  client_name: string;
  product_description: string;
  value: string;
  status: "LEAD" | "QUOTATION" | "CLOSED_WON" | "CLOSED_LOST";
  assigned_to: string | null;
  assigned_to_name: string | null;
  expected_close_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuotationLine {
  id: string;
  quotation: string;
  rate_concept: string | null;
  rate_concept_code?: string;
  rate_concept_name?: string;
  description: string;
  charge_unit: ChargeUnit;
  quantity: string;
  unit_price: string;
  total_amount: string;
  currency: string | null;
  currency_code?: string;
  discount_pct: string;
  line_total: string;
  line_type: "SALE" | "COST";
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Quotation {
  id: string;
  quotation_number: string;
  client: string;
  client_name: string;
  customer_party: string | null;
  customer_party_name?: string;
  route: string | null;
  route_label?: string;
  currency: string | null;
  currency_code?: string;
  opportunity: string | null;
  title: string;
  notes: string;
  value: string;
  lines?: QuotationLine[];
  signed_document: string | null;
  validation_status: "PENDING" | "APPROVED" | "REJECTED";
  validity_date: string | null;
  status: "draft" | "sent" | "accepted" | "rejected" | "expired";
  mode?: "SEA" | "AIR" | "ROAD" | "RAIL" | "CABOTAGE" | "MULTIMODAL";
  operation_direction?: "EXPORT" | "IMPORT" | "CROSS_TRADE" | null;
  transport?: "FCL" | "LCL" | "AIR_PALLET" | "AIR_CARGO" | "ROAD_FTL" | "ROAD_LTL" | "RAIL_CONTAINER" | "RAIL_BULK" | "CABOTAGE_FERRY" | "PROJECT";
  service_scope?: "door_door" | "door_port" | "port_port" | "port_door";
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  booking_number: string;
  customer_party: string;
  customer_party_name?: string;
  quotation: string | null;
  quotation_number?: string;
  route: string | null;
  route_label?: string | null;
  status: "draft" | "requested" | "confirmed" | "cancelled" | "completed";
  mode?: "SEA" | "AIR" | "ROAD" | "RAIL" | "CABOTAGE" | "MULTIMODAL";
  operation_direction?: "EXPORT" | "IMPORT" | "CROSS_TRADE" | null;
  transport?: "FCL" | "LCL" | "AIR_PALLET" | "AIR_CARGO" | "ROAD_FTL" | "ROAD_LTL" | "RAIL_CONTAINER" | "RAIL_BULK" | "CABOTAGE_FERRY" | "PROJECT";
  service_scope?: "door_door" | "door_port" | "port_port" | "port_door";
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Shipment {
  id: string;
  shipment_number: string;
  operation_type: "FCL" | "LCL";
  customer_party: string | null;
  customer_party_name?: string | null;
  route: string | null;
  route_label?: string | null;
  bookings: string[];
  booking_numbers?: string[];
  status: "draft" | "planned" | "booked" | "in_transit" | "arrived" | "completed" | "cancelled";
  mode?: "SEA" | "AIR" | "ROAD" | "RAIL" | "CABOTAGE" | "MULTIMODAL";
  operation_direction?: "EXPORT" | "IMPORT" | "CROSS_TRADE" | null;
  transport?: "FCL" | "LCL" | "AIR_PALLET" | "AIR_CARGO" | "ROAD_FTL" | "ROAD_LTL" | "RAIL_CONTAINER" | "RAIL_BULK" | "CABOTAGE_FERRY" | "PROJECT";
  service_scope?: "door_door" | "door_port" | "port_port" | "port_door";
  vessel: string;
  voyage: string;
  closing_date: string | null;
  etd: string | null;
  eta: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Container {
  id: string;
  container_number: string;
  container_type: string;
  seal_number: string;
  shipment: string | null;
  shipment_number?: string | null;
  status: "planned" | "empty_released" | "loaded" | "gated_in" | "on_board" | "discharged" | "delivered" | "returned" | "cancelled";
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ShipmentContainer {
  id: string;
  shipment: string;
  shipment_number?: string;
  container: string;
  container_number?: string;
  container_type?: string;
  role: "main" | "transshipment" | "empty_positioning";
  status: "planned" | "assigned" | "loaded" | "gated_in" | "on_board" | "discharged" | "delivered" | "cancelled";
  gross_weight: string | null;
  seal_number: string;
  package_count: number | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Cargo {
  id: string;
  shipment: string;
  shipment_number?: string;
  description: string;
  hs_code: string;
  weight: string;
  volume: string;
  packages: number;
  commodity: string;
  is_dangerous_goods: boolean;
  is_temperature_controlled: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Package {
  id: string;
  cargo: string;
  cargo_description?: string;
  cargo_commodity?: string;
  marks_and_numbers: string;
  quantity: number;
  package_type: string;
  weight: string;
  volume: string;
  length: string | null;
  width: string | null;
  height: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface BillOfLading {
  id: string;
  bl_number: string;
  bl_type: "HBL" | "MBL" | "SWB";
  release_status:
    | "draft"
    | "original_pending"
    | "original_released"
    | "surrendered"
    | "telex_released"
    | "sea_waybill"
    | "cancelled";
  shipment: string | null;
  shipment_number?: string | null;
  customer_party: string | null;
  customer_party_name?: string | null;
  shipper_party: string | null;
  shipper_party_name?: string | null;
  consignee_party: string | null;
  consignee_party_name?: string | null;
  notify_party: string | null;
  notify_party_name?: string | null;
  containers: string[];
  container_numbers?: string[];
  issue_date: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface AirWaybill {
  id: string;
  awb_number: string;
  awb_type: "MAWB" | "HAWB";
  file: string | null;
  shipment: string | null;
  shipment_number?: string | null;
  issuing_carrier_party: string | null;
  issuing_carrier_name?: string | null;
  issuing_agent_party: string | null;
  shipper_party: string | null;
  shipper_party_name?: string | null;
  consignee_party: string | null;
  consignee_party_name?: string | null;
  notify_party: string | null;
  airport_of_departure: string | null;
  airport_of_departure_name?: string | null;
  airport_of_destination: string | null;
  airport_of_destination_name?: string | null;
  flight_number: string;
  flight_date: string | null;
  pieces: number | null;
  gross_weight: string | null;
  chargeable_weight: string | null;
  volume: string | null;
  rate_class: string;
  commodity_description: string;
  declared_value_carriage: string | null;
  declared_value_customs: string | null;
  charges_code: "PP" | "CC";
  freight_charges: string | null;
  other_charges: string | null;
  issue_date: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface RoadConsignmentNote {
  id: string;
  cmr_number: string;
  file: string | null;
  shipment: string | null;
  shipment_number?: string | null;
  carrier_party: string | null;
  carrier_party_name?: string | null;
  sender_party: string | null;
  sender_party_name?: string | null;
  consignee_party: string | null;
  consignee_party_name?: string | null;
  place_of_taking_over: string;
  taking_over_date: string | null;
  place_of_delivery: string;
  vehicle_registration: string;
  successive_carriers: string;
  package_count: number | null;
  gross_weight: string | null;
  volume: string | null;
  goods_description: string;
  carrier_instructions: string;
  special_agreements: string;
  issue_date: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface RailConsignmentNote {
  id: string;
  cim_number: string;
  file: string | null;
  shipment: string | null;
  shipment_number?: string | null;
  carrier_party: string | null;
  carrier_party_name?: string | null;
  consignor_party: string | null;
  consignor_party_name?: string | null;
  consignee_party: string | null;
  consignee_party_name?: string | null;
  forwarding_station: string;
  destination_station: string;
  wagon_number: string;
  tare_weight: string | null;
  gross_weight: string | null;
  volume: string | null;
  goods_description: string;
  issue_date: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface PackingListPackageLine {
  id: string;
  marks_and_numbers: string;
  quantity: number;
  package_type: string;
  weight: string | null;
  volume: string | null;
  length: string | null;
  width: string | null;
  height: string | null;
  dimension_unit: string;
}

export interface PackingList {
  id: string;
  pl_number: string;
  file: string | null;
  booking: string | null;
  booking_number?: string | null;
  shipment: string | null;
  shipment_number?: string | null;
  shipper_party: string | null;
  shipper_party_name?: string | null;
  consignee_party: string | null;
  consignee_party_name?: string | null;
  issue_date: string | null;
  total_packages: number | null;
  total_gross_weight: string | null;
  total_net_weight: string | null;
  total_volume: string | null;
  notes: string;
  packages?: PackingListPackageLine[];
  created_at: string;
  updated_at: string;
}

export interface CustomsAuthorization {
  id: string;
  authorization_number: string;
  file: string | null;
  booking: string | null;
  booking_number?: string | null;
  shipment: string | null;
  shipment_number?: string | null;
  customs_regime: string | null;
  customs_regime_name?: string | null;
  broker_party: string | null;
  broker_party_name?: string | null;
  status: "draft" | "requested" | "approved" | "rejected" | "expired";
  valid_from: string | null;
  valid_to: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface CustomsDenylistEntry {
  id: string;
  entry_type: "PARTY" | "HSCODE" | "COUNTRY";
  value: string;
  reason: string;
  is_active: boolean;
  created_at: string;
}

export interface CustomsDeclarationLine {
  id: string;
  declaration: string;
  hs_code: string | null;
  hs_code_display?: string | null;
  description: string;
  quantity: string;
  unit: string;
  customs_value: string;
  duty_rate: string;
  duty_amount: string;
  country_of_origin: string;
}

export interface CustomsDeclaration {
  id: string;
  declaration_number: string;
  file: string | null;
  file_number?: string | null;
  booking: string | null;
  booking_number?: string | null;
  shipment: string | null;
  shipment_number?: string | null;
  customs_regime: string | null;
  broker_party: string | null;
  broker_party_name?: string | null;
  status: "DRAFT" | "SUBMITTED" | "GREEN_LANE" | "RED_LANE" | "CLEARED" | "REJECTED";
  lane_result: "GREEN" | "RED" | null;
  lane_probability: string | null;
  lane_forced_by_denylist: boolean;
  submitted_at: string | null;
  cleared_at: string | null;
  total_customs_value: string;
  total_duties: string;
  notes: string;
  lines: CustomsDeclarationLine[];
  created_at: string;
  updated_at: string;
}

export interface ShippingInstruction {
  id: string;
  instruction_number: string;
  shipment: string;
  shipment_number?: string;
  bill_of_lading: string | null;
  bl_number?: string | null;
  shipper_party: string | null;
  shipper_party_name?: string | null;
  consignee_party: string | null;
  consignee_party_name?: string | null;
  notify_party: string | null;
  notify_party_name?: string | null;
  cargo_description: string;
  marks_and_numbers: string;
  special_instructions: string;
  status: "draft" | "received" | "under_review" | "submitted" | "accepted" | "cancelled";
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Invoice {
  id: string;
  customer_party: string;
  customer_party_name: string | null;
  quotation: string | null;
  booking: string | null;
  booking_number: string | null;
  shipment: string | null;
  shipment_number: string | null;
  currency: string;
  currency_code: string | null;
  invoice_number: string;
  date: string;
  due_date: string;
  customer_name_frozen: string;
  customer_tax_id_frozen: string;
  customer_address_frozen: string;
  subtotal: string;
  tax: string;
  total: string;
  status: "DRAFT" | "SENT" | "PAID" | "OVERDUE" | "CANCELLED";
  notes: string;
  pdf_file: string;
  send_status: "NOT_SENT" | "PENDING" | "SENT" | "FAILED";
  sent_at: string | null;
  sent_to_email: string;
  send_error: string;
  lines?: InvoiceLine[];
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  invoice: string;
  invoice_number: string;
  amount: string;
  date: string;
  method: "TRANSFER" | "CASH" | "CARD";
  reference: string;
  status: "PENDING" | "COMPLETED" | "FAILED";
  created_at: string;
  updated_at: string;
}

export interface Commission {
  id: string;
  invoice: string;
  invoice_number: string;
  user_seller: string;
  user_seller_name: string;
  amount: string;
  paid: boolean;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  client: string;
  client_name: string;
  opportunity: string | null;
  quotation: string | null;
  quotation_title: string | null;
  name: string;
  status: "PLANNING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  contracted_amount: string | null;
  target_margin_pct: string | null;
  start_date: string | null;
  end_date_planned: string | null;
  manager: string | null;
  manager_name: string | null;
  cost_center: string | null;
  cost_center_name: string | null;
  milestones: Milestone[];
  created_at: string;
  updated_at: string;
}

export interface CostCenter {
  id: string;
  name: string;
  code: string;
  description: string;
  manager: string | null;
  manager_name: string | null;
  is_active: boolean;
  projects_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectBudgetLine {
  id: string;
  project: string;
  line_type: "INCOME" | "COST";
  category: string;
  concept: string;
  planned_amount: string;
  month: string | null;
  phase: string;
  created_at: string;
  updated_at: string;
}

export interface MilestoneAssignedMember {
  id: string;
  name: string;
  seniority: string;
}

export interface Milestone {
  id: string;
  project: string | null;
  shipment: string | null;
  booking: string | null;
  container: string | null;
  code: string;
  name: string;
  due_date: string;
  planned_date: string | null;
  actual_date: string | null;
  status: "PENDING" | "COMPLETED" | "DELAYED";
  location: string;
  notes: string;
  estimated_hours: string | null;
  assigned_members_detail: MilestoneAssignedMember[];
  created_at: string;
  updated_at: string;
}

export interface PartyRole {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PartyContact {
  id: string;
  party: string;
  party_name?: string;
  name: string;
  position: string;
  shared_party_ids?: string[];
  shared_party_names?: string[];
  email: string;
  phone: string;
  mobile: string;
  address: string;
  notes: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

export interface Party {
  id: string;
  parent_party: string | null;
  parent_party_name?: string | null;
  entity_type: "COMPANY" | "PERSON";
  name: string;
  legal_name: string;
  trade_name: string;
  tax_id: string;
  vat_number: string;
  eori: string;
  scac: string;
  iata_code: string;
  website: string;
  email: string;
  phone: string;
  country: string;
  state_province: string;
  city: string;
  coordinates: string;
  postal_code: string;
  address: string;
  billing_profile: "STANDARD" | "PREPAID" | "COLLECT" | "THIRD_PARTY" | "CONSOLIDATED";
  is_branch: boolean;
  notes: string;
  is_active: boolean;
  roles?: string[];
  roles_detail: PartyRole[];
  contacts: PartyContact[];
  branch_count?: number;
  quotations_count?: number;
  bookings_count?: number;
  shipments_count?: number;
  bills_of_lading_count?: number;
  created_at: string;
  updated_at: string;
}

export interface TimeEntry {
  id: string;
  client: string;
  client_name: string;
  user: string;
  user_name: string;
  project: string | null;
  date: string;
  hours: string;
  description: string;
  hourly_rate: string;
  total_cost: string;
  created_at: string;
  updated_at: string;
}

export interface Asset {
  id: string;
  client: string;
  client_name: string;
  product_name: string;
  license_key: string;
  expiration_date: string | null;
  notification_sent: boolean;
  created_at: string;
  updated_at: string;
}

export interface ActivityLog {
  id: string;
  client: string;
  client_name: string;
  user: string;
  user_name: string;
  activity_type: "CALL" | "MEETING" | "EMAIL" | "NOTE" | "RECOVERY_TASK";
  description: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user: string;
  message: string;
  read: boolean;
  created_at: string;
}

export interface TeamWorkload {
  id: string;
  nombre: string;
  email: string;
  oportunidades_abiertas: number;
  tareas_vencidas: number;
  carga_estimada_horas_30d: string;
}

export interface MarginData {
  client_id: string;
  client_name: string;
  total_revenue: string;
  total_hours_cost: string;
  total_expenses: string;
  net_margin: string;
  margin_percentage: string;
  monthly: MonthlyMargin[];
}

export interface MonthlyMargin {
  month: string;
  revenue: string;
  hours_cost: string;
  expenses: string;
  margin: string;
}

export interface InvoiceLine {
  id: string;
  invoice: string;
  rate_concept: string | null;
  rate_concept_name: string | null;
  source_quotation_line: string | null;
  description: string;
  quantity: string;
  unit_price: string;
  discount_pct: string;
  line_total: string;
  created_at: string;
  updated_at: string;
}

export interface CreditNote {
  id: string;
  invoice: string;
  invoice_number: string;
  credit_note_number: string;
  date: string;
  reason: string;
  amount: string;
  status: "DRAFT" | "ISSUED" | "APPLIED";
  created_at: string;
  updated_at: string;
}

export interface Contract {
  id: string;
  client: string;
  client_name: string;
  opportunity: string | null;
  contract_number: string;
  title: string;
  start_date: string;
  end_date: string;
  value: string;
  auto_renew: boolean;
  conditions: string;
  status: "DRAFT" | "ACTIVE" | "EXPIRED" | "CANCELLED" | "RENEWED";
  created_at: string;
  updated_at: string;
}

export interface Skill {
  id: string;
  name: string;
  category: "TECH" | "TOOL" | "LANG";
  created_at: string;
  updated_at: string;
}

export interface TeamMemberSkillLevel {
  id: string;
  member: string;
  skill: string;
  skill_name: string;
  level: "BASIC" | "INTERMEDIATE" | "ADVANCED" | "EXPERT";
}

export interface TeamMember {
  id: string;
  user: string;
  user_name: string;
  user_email: string;
  seniority: "JUNIOR" | "MIDDLE" | "SENIOR" | "LEAD" | "ARCHITECT" | "RESPONSABLE";
  weekly_capacity_hours: string;
  hourly_cost: string;
  domain_experience: string;
  max_concurrent_projects: number;
  is_active: boolean;
  skills: Skill[];
  skill_levels: TeamMemberSkillLevel[];
  created_at: string;
}

export interface Absence {
  id: string;
  member: string;
  member_name: string;
  absence_type: "VACATION" | "SICK" | "HOLIDAY" | "PERSONAL" | "TRAINING";
  start_date: string;
  end_date: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  notes: string;
  days: number;
}

export interface TechnologyDetail {
  id: string;
  name: string;
  category: string;
}

export interface ProjectAssignment {
  id: string;
  member: string;
  member_name: string;
  project: string;
  project_name: string;
  role_in_project: string;
  allocation_pct: number;
  start_date: string;
  end_date: string | null;
  is_billable: boolean;
  estimated_hours: string | null;
  technologies_detail: TechnologyDetail[];
  notes: string;
}

export interface BillingCommunication {
  id: string;
  project: string;
  project_name: string;
  month: string;
  advance_pct: string;
  amount_to_bill: string;
  communicated_by: string;
  communicated_by_name: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  dni: string;
  sex: "M" | "F" | "O";
  birth_date: string;
  address: string;
  phone: string;
  email_mindden: string;
  email_personal: string;
  social_security_number: string;
  team: string;
  professional_group: string;
  is_freelance: boolean;
  start_date: string;
  end_date: string | null;
  contract_type: "INDEFINIDO" | "PARCIAL" | "TEMPORAL" | "PRACTICAS";
  is_subsidized: boolean;
  contract_signed: boolean;
  rgpd_signed: boolean;
  has_health_insurance: boolean;
  insurance_insured_count: number | null;
  insurance_payer: "" | "MINDDEN" | "TRABAJADOR";
  status: "ACTIVE" | "INACTIVE";
  team_member: string | null;
  team_member_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface SearchResult {
  id: string;
  label: string;
  type: string;
  subtitle: string;
  url: string | null;
}

export type SearchResults = Record<string, SearchResult[]>;

export interface Port {
  id: string;
  code: string;
  name: string;
  country: string;
  city: string;
  unlocode: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Location {
  id: string;
  name: string;
  mode: "SEA" | "AIR" | "ROAD" | "RAIL" | "CABOTAGE" | "MULTIMODAL";
  parent_location: string | null;
  parent_location_name?: string | null;
  operator_party: string | null;
  operator_party_name?: string | null;
  operator_name: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  website: string;
  unlocode: string;
  iata_code: string;
  scac_code: string;
  terminal_code: string;
  country: string;
  state_province: string;
  city: string;
  coordinates: string;
  postal_code: string;
  address: string;
  location_type:
    | "PORT"
    | "AIRPORT"
    | "SEAPORT_TERMINAL"
    | "AIR_CARGO_TERMINAL"
    | "CFS"
    | "WAREHOUSE"
    | "DEPOT"
    | "YARD"
    | "ROAD_HUB"
    | "RAIL_TERMINAL"
    | "DRY_PORT"
    | "BORDER_CROSSING"
    | "CUSTOMS_OFFICE"
    | "PICKUP_POINT"
    | "DELIVERY_POINT"
    | "DISTRIBUTION_CENTER"
    | "INLAND"
    | "OTHER";
  is_active: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
  tariff_zone_sea?: string | null;
  tariff_zone_air?: string | null;
  tariff_zone_rail?: string | null;
  tariff_zone_road?: string | null;
  tariff_zone_cabotage?: string | null;
}

export interface Route {
  id: string;
  origin_location: string | null;
  origin_location_name?: string;
  origin_location_code?: string | null;
  origin_location_type?: string | null;
  destination_location: string | null;
  destination_location_name?: string;
  destination_location_code?: string | null;
  destination_location_type?: string | null;
  origin_country: string;
  destination_country: string;
  mode: "SEA" | "AIR" | "ROAD" | "RAIL" | "CABOTAGE" | "MULTIMODAL";
  operation_direction: "EXPORT" | "IMPORT" | "CROSS_TRADE";
  transport?: "FCL" | "LCL" | "AIR_PALLET" | "AIR_CARGO" | "ROAD_FTL" | "ROAD_LTL" | "RAIL_CONTAINER" | "RAIL_BULK" | "CABOTAGE_FERRY" | "PROJECT";
  service_scope?: "door_door" | "door_port" | "port_port" | "port_door";
  preferred_correspondent?: string | null;
  preferred_correspondent_name?: string | null;
  notes: string;
  restrictions?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Schedule {
  id: string;
  schedule_number: string;
  route: string;
  route_label?: string;
  route_mode?: "SEA" | "AIR" | "ROAD" | "RAIL" | "CABOTAGE" | "MULTIMODAL";
  route_type?: "EXPORT" | "IMPORT" | "CROSS_TRADE";
  route_transport?: Route["transport"];
  carrier: string;
  carrier_name?: string;
  carrier_country?: string | null;
  status: "draft" | "published" | "active" | "closed" | "cancelled" | "expired";
  transport_unit: "VESSEL" | "FLIGHT" | "TRAIN" | "TRUCK" | "FERRY" | "BARGE" | "MULTIMODAL";
  service_name: string;
  voyage: string;
  etd: string | null;
  eta: string | null;
  closing_date: string | null;
  transit_time_days: number | null;
  dangerous_goods_allowed: boolean;
  notes: string;
  origin_location_name?: string | null;
  origin_location_code?: string | null;
  origin_location_type?: string | null;
  destination_location_name?: string | null;
  destination_location_code?: string | null;
  destination_location_type?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Currency {
  id: string;
  code: string;
  name: string;
  symbol: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Expense {
  id: string;
  client: string;
  client_name: string;
  project: string | null;
  project_name: string | null;
  date: string;
  description: string;
  amount: string;
  billable: boolean;
  receipt: string | null;
  created_at: string;
  updated_at: string;
}

export type ChargeUnit = "fixed" | "wm" | "kg" | "ton" | "cbm" | "container" | "document" | "shipment" | "bl" | "package";

export interface RateConcept {
  id: string;
  code: string;
  name: string;
  category: string;
  default_unit: ChargeUnit;
  is_active: boolean;
  is_system: boolean;
  notes: string;
}

export interface TariffCondition {
  id: string;
  code: string;
  type: "calc_basis" | "routing" | "acceptance" | "documentary" | "restriction" | "surcharge";
  severity: "info" | "mandatory" | "blocking";
  name: string;
  description: string;
  linked_concept?: string | null;
  is_active: boolean;
}

export interface TariffLine {
  id: string;
  tariff: string;
  rate_concept: string;
  rate_concept_code?: string;
  rate_concept_name?: string;
  description?: string;
  unit?: string;
  charge_unit?: ChargeUnit;
  calc_method?: string;
  quantity?: string;
  unit_price?: string;
  total_amount?: string;
  cost?: string;
  cost_amount?: string;
  sell?: string;
  sell_amount?: string;
  minimum_amount: string;
  currency: string | null;
  currency_code?: string;
  included?: boolean;
  applies_to?: string;
  wm_ratio_kg_per_cbm?: number;
  freight_terms?: "prepaid" | "collect" | "ddu" | "ddp";
  conditions?: TariffCondition[];
  notes: string;
  is_active?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Tariff {
  id: string;
  tariff_number?: string;
  name: string;
  trade_lane: string | null;
  trade_lane_name?: string;
  route_label?: string | null;
  operation_direction: "EXPORT" | "IMPORT" | "CROSS_TRADE";
  shipment_mode: "FCL" | "LCL" | "AIR" | "ROAD" | "RAIL";
  provider_party: string | null;
  provider_party_name?: string;
  agent_party: string | null;
  agent_party_name?: string;
  customer_party: string | null;
  customer_party_name?: string;
  currency: string;
  currency_code?: string;
  valid_from: string;
  valid_to: string;
  scope_mode?: "general" | "parent_only" | "selected_branches";
  status?: "draft" | "active" | "inactive" | "expired";
  notes: string;
  is_active: boolean;
  lines?: TariffLine[];
  applicable_parties?: string[];
  created_at: string;
  updated_at: string;
}

export type EventType = "operational" | "document" | "customs" | "carrier" | "warehouse" | "exception";

export interface EventTracking {
  id: string;
  shipment: string;
  shipment_number?: string;
  booking: string | null;
  booking_number?: string | null;
  container: string | null;
  container_number?: string | null;
  milestone: string | null;
  milestone_name?: string | null;
  event_code: string;
  event_type: EventType;
  event_timestamp: string;
  location: string;
  source: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface EDITransmissionLog {
  id: string;
  shipment: string;
  shipment_number?: string | null;
  transmission_type: "AMS" | "ISF" | "OTHER";
  status: "QUEUED" | "SENT" | "ACKNOWLEDGED" | "REJECTED" | "FAILED";
  payload: Record<string, unknown>;
  response: string;
  sent_at: string | null;
  acknowledged_at: string | null;
  error_message: string;
  retry_count: number;
  is_mandatory_cost: boolean;
  fee_amount: string | null;
  fee_currency: string;
  created_at: string;
  updated_at: string;
}

export interface AgentCommunicationPacket {
  id: string;
  packet_number: string;
  subject: string;
  file: string | null;
  file_number?: string | null;
  origin_agent: string | null;
  origin_agent_name?: string | null;
  destination_agent: string | null;
  destination_agent_name?: string | null;
  invoice: string | null;
  invoice_number?: string | null;
  credit_note: string | null;
  credit_note_number?: string | null;
  status: string;
  notes: string;
  created_at: string;
  updated_at: string;
}
