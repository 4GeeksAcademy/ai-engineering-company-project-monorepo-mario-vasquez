// =============================================================================
// Nexova Solutions — Domain Models
// =============================================================================
// Entidades principales del negocio según BRIEFING.md y docs/business/

// ---------------------------------------------------------------------------
// Tipos base reutilizables
// ---------------------------------------------------------------------------

export type Id = string;

export interface BaseEntity {
  id: Id;
  createdAt?: string;
  updatedAt?: string;
}

// ---------------------------------------------------------------------------
// Enumeraciones compartidas
// ---------------------------------------------------------------------------

export type Industry = 'technology' | 'retail' | 'financial-services';

export type ServiceLineType =
  | 'headhunting'
  | 'support-outsourcing'
  | 'corporate-training';

export type CandidateStatus =
  | 'applied'
  | 'screening'
  | 'interviewed'
  | 'shortlisted'
  | 'placed'
  | 'rejected';

export type VacancyStatus =
  | 'open'
  | 'in-progress'
  | 'filled'
  | 'cancelled';

export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';

export type TicketStatus =
  | 'open'
  | 'in-progress'
  | 'resolved'
  | 'closed';

export type EmployeeStatus = 'active' | 'on-leave' | 'terminated';

export type TrainingModality = 'in-person' | 'virtual' | 'hybrid';

export type TrainingDurationWeeks = 4 | 8 | 12;

export type ContractStatus = 'active' | 'inactive';

// ---------------------------------------------------------------------------
// Client (Cliente)
// ---------------------------------------------------------------------------
// Empresa que contrata los servicios de Nexova.

export interface Client extends BaseEntity {
  companyName: string;
  industry: Industry;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  relationshipStartDate: string; // ISO date
  status: ContractStatus;
  activeServiceLines: ServiceLineType[];
}

// ---------------------------------------------------------------------------
// Candidate (Candidato)
// ---------------------------------------------------------------------------
// Profesional que aplica a una vacante gestionada por Nexova.

export interface Candidate extends BaseEntity {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  skills: string[];
  experienceYears: number;
  languages: { language: string; level: string }[];
  cvUrl?: string;
  status: CandidateStatus;
  score?: number;
  notes?: string;
}

// ---------------------------------------------------------------------------
// JobVacancy (Vacante)
// ---------------------------------------------------------------------------
// Posición abierta de un cliente que Nexova debe cubrir.

export interface JobVacancy extends BaseEntity {
  title: string;
  department: string;
  serviceLine: ServiceLineType;
  clientId: Id;
  requiredSkills: string[];
  minExperienceYears: number;
  requiredLanguages: { language: string; level: string }[];
  salaryRange: { min: number; max: number };
  status: VacancyStatus;
  shortlistCount: number;
  weeksElapsed: number;
}

// ---------------------------------------------------------------------------
// TrainingProgram (Programa de capacitación)
// ---------------------------------------------------------------------------
// Oferta de capacitación corporativa de Nexova.

export interface TrainingProgram extends BaseEntity {
  title: string;
  description: string;
  durationWeeks: TrainingDurationWeeks;
  maxGroupSize: number;
  basePrice: number;
  topics: string[];
  modality: TrainingModality;
  status: 'active' | 'inactive';
}

// ---------------------------------------------------------------------------
// TrainingEnrollment (Inscripción a capacitación)
// ---------------------------------------------------------------------------
// Registro de un cliente que inscribe a sus empleados en un programa.

export interface TrainingEnrollment extends BaseEntity {
  programId: Id;
  clientId: Id;
  groupSize: number;
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: 'confirmed' | 'in-progress' | 'completed' | 'cancelled';
}

// ---------------------------------------------------------------------------
// SupportTicket (Ticket de soporte)
// ---------------------------------------------------------------------------
// Incidente reportado por un cliente del servicio de externalización.

export interface SupportTicket extends BaseEntity {
  clientId: Id;
  agentId?: Id;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: string; // ISO date
  resolvedAt?: string; // ISO date
  slaDeadline: string; // ISO date
}

// ---------------------------------------------------------------------------
// Employee (Empleado de Nexova)
// ---------------------------------------------------------------------------
// Personal interno de Nexova.

export interface Employee extends BaseEntity {
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  role: string;
  hireDate: string;
  status: EmployeeStatus;
  managerId?: Id;
}

// ---------------------------------------------------------------------------
// SalesProspect (Prospecto de ventas)
// ---------------------------------------------------------------------------
// Cliente potencial en el pipeline de ventas.

export interface SalesProspect extends BaseEntity {
  companyName: string;
  industry: Industry;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  interestedServiceLines: ServiceLineType[];
  status: 'new' | 'contacted' | 'meeting-scheduled' | 'proposal-sent' | 'negotiation' | 'won' | 'lost';
  lastContactDate?: string;
  estimatedDealValue: number;
  notes?: string;
}

// ---------------------------------------------------------------------------
// Search & filter helpers
// ---------------------------------------------------------------------------

export type SortDirection = 'asc' | 'desc';

export interface SortCriteria<T> {
  field: keyof T;
  direction: SortDirection;
}

export interface FilterCriteria<T> {
  field: keyof T;
  value: unknown;
  operator?: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'contains' | 'in';
}

// ---------------------------------------------------------------------------
// Report helpers
// ---------------------------------------------------------------------------

export interface CategoryCount {
  category: string;
  count: number;
}

export interface NumericSummary {
  count: number;
  sum: number;
  average: number;
  min: number;
  max: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}
