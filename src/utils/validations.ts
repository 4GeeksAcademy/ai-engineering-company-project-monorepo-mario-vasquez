// =============================================================================
// Nexova Solutions — Business Validations
// =============================================================================
// Funciones que verifican que los datos cumplan las reglas de negocio
// definidas en BRIEFING.md y docs/business/ antes de ser procesados.
// Cada función es pura, tiene una sola responsabilidad y devuelve un
// ValidationResult con los errores encontrados.

import type {
  Candidate,
  JobVacancy,
  SupportTicket,
  TrainingProgram,
  SalesProspect,
  Client,
  ValidationResult,
} from '../types/models.js';

// ---------------------------------------------------------------------------
// Helpers internos
// ---------------------------------------------------------------------------

function ok(): ValidationResult {
  return { valid: true, errors: [] };
}

function merge(...results: ValidationResult[]): ValidationResult {
  const errors = results.flatMap((r) => r.errors);
  return { valid: errors.length === 0, errors };
}

// ---------------------------------------------------------------------------
// Validaciones de Candidate (Candidato)
// ---------------------------------------------------------------------------

/**
 * Verifica que un candidato tenga todos los campos obligatorios.
 * Regla: firstName, lastName, email, phone son requeridos.
 */
export function validateCandidateRequiredFields(
  candidate: Partial<Candidate>,
): ValidationResult {
  const errors: string[] = [];

  if (!candidate.firstName?.trim()) {
    errors.push('El nombre del candidato es obligatorio.');
  }
  if (!candidate.lastName?.trim()) {
    errors.push('El apellido del candidato es obligatorio.');
  }
  if (!candidate.email?.trim()) {
    errors.push('El email del candidato es obligatorio.');
  }
  if (!candidate.phone?.trim()) {
    errors.push('El teléfono del candidato es obligatorio.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Verifica que el email del candidato tenga un formato válido.
 */
export function validateCandidateEmail(email: string): ValidationResult {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, errors: ['El email del candidato no tiene un formato válido.'] };
  }
  return ok();
}

/**
 * Verifica que los años de experiencia sean no negativos.
 */
export function validateCandidateExperience(
  experienceYears: number,
): ValidationResult {
  if (experienceYears < 0) {
    return {
      valid: false,
      errors: ['Los años de experiencia no pueden ser negativos.'],
    };
  }
  if (experienceYears > 50) {
    return {
      valid: false,
      errors: ['Los años de experiencia parecen no ser realistas (> 50).'],
    };
  }
  return ok();
}

/**
 * Validación completa de un candidato.
 */
export function validateCandidate(
  candidate: Partial<Candidate>,
): ValidationResult {
  const checks: ValidationResult[] = [];

  checks.push(validateCandidateRequiredFields(candidate));

  if (candidate.email) {
    checks.push(validateCandidateEmail(candidate.email));
  }

  if (candidate.experienceYears != null) {
    checks.push(validateCandidateExperience(candidate.experienceYears));
  }

  return merge(...checks);
}

// ---------------------------------------------------------------------------
// Validaciones de JobVacancy (Vacante)
// ---------------------------------------------------------------------------

/**
 * Verifica que una vacante tenga los campos obligatorios y rangos coherentes.
 * Reglas de negocio:
 * - El salario mínimo debe ser menor o igual al máximo.
 * - La experiencia mínima no puede ser negativa.
 * - El número de semanas transcurridas no puede ser negativo.
 */
export function validateJobVacancy(vacancy: Partial<JobVacancy>): ValidationResult {
  const errors: string[] = [];

  if (!vacancy.title?.trim()) {
    errors.push('El título de la vacante es obligatorio.');
  }
  if (!vacancy.clientId?.trim()) {
    errors.push('La vacante debe estar asociada a un cliente.');
  }
  if (!vacancy.serviceLine) {
    errors.push('La línea de servicio es obligatoria.');
  }

  if (vacancy.salaryRange) {
    if (vacancy.salaryRange.min < 0) {
      errors.push('El salario mínimo no puede ser negativo.');
    }
    if (vacancy.salaryRange.max < 0) {
      errors.push('El salario máximo no puede ser negativo.');
    }
    if (vacancy.salaryRange.min > vacancy.salaryRange.max) {
      errors.push('El salario mínimo no puede ser mayor que el máximo.');
    }
  }

  if (vacancy.minExperienceYears != null && vacancy.minExperienceYears < 0) {
    errors.push('La experiencia mínima requerida no puede ser negativa.');
  }

  if (vacancy.weeksElapsed != null && vacancy.weeksElapsed < 0) {
    errors.push('Las semanas transcurridas no pueden ser negativas.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Verifica el SLA de selección según el tipo de búsqueda.
 * Regla: si han pasado 4+ semanas en una búsqueda ejecutiva sin candidatos
 * presentados, se debe escalar.
 *
 * @param weeksElapsed Semanas desde que inició la búsqueda.
 * @param candidatesPresented Cuántos candidatos calificados se han presentado.
 */
export function validateExecutiveSearchSLA(
  weeksElapsed: number,
  candidatesPresented: number,
): ValidationResult {
  const errors: string[] = [];

  if (weeksElapsed >= 4 && candidatesPresented === 0) {
    errors.push(
      'Han transcurrido 4+ semanas sin presentar candidatos en una búsqueda ejecutiva. ' +
      'Debe escalar el caso a Javier Almeida y notificar al cliente con un plan de acción.',
    );
  }

  if (weeksElapsed > 8 && candidatesPresented < 3) {
    errors.push(
      'Han transcurrido más de 8 semanas y no se ha alcanzado el mínimo de 3 candidatos ' +
      'para la lista corta ejecutiva.',
    );
  }

  return { valid: errors.length === 0, errors };
}

// ---------------------------------------------------------------------------
// Validaciones de SupportTicket (Ticket de soporte)
// ---------------------------------------------------------------------------

/**
 * Verifica que un ticket de soporte cumpla las reglas básicas.
 * Regla: el SLA comprometido es de 24 horas desde la creación.
 */
export function validateSupportTicket(
  ticket: Partial<SupportTicket>,
): ValidationResult {
  const errors: string[] = [];

  if (!ticket.subject?.trim()) {
    errors.push('El asunto del ticket es obligatorio.');
  }
  if (!ticket.description?.trim()) {
    errors.push('La descripción del ticket es obligatoria.');
  }
  if (!ticket.clientId?.trim()) {
    errors.push('El ticket debe estar asociado a un cliente.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Verifica si un ticket ha superado el SLA de 24 horas.
 */
export function validateTicketSLA(
  createdAt: string,
  resolvedAt: string | undefined,
): ValidationResult {
  const created = new Date(createdAt);
  const now = resolvedAt ? new Date(resolvedAt) : new Date();
  const hoursElapsed = (now.getTime() - created.getTime()) / (1000 * 60 * 60);

  if (hoursElapsed > 24 && !resolvedAt) {
    return {
      valid: false,
      errors: [
        `El ticket superó el SLA de 24 horas. Han transcurrido ${hoursElapsed.toFixed(1)} horas.`,
      ],
    };
  }

  return ok();
}

// ---------------------------------------------------------------------------
// Validaciones de TrainingProgram (Programa de capacitación)
// ---------------------------------------------------------------------------

/**
 * Verifica que un programa de capacitación cumpla las reglas de negocio.
 * Reglas:
 * - La duración debe ser 4, 8 o 12 semanas.
 * - El tamaño máximo del grupo es 15 (para tarifas publicadas).
 * - El precio debe ser positivo.
 */
export function validateTrainingProgram(
  program: Partial<TrainingProgram>,
): ValidationResult {
  const errors: string[] = [];

  if (!program.title?.trim()) {
    errors.push('El título del programa es obligatorio.');
  }

  const validDurations = [4, 8, 12];
  if (program.durationWeeks != null && !validDurations.includes(program.durationWeeks)) {
    errors.push(
      `La duración del programa debe ser 4, 8 o 12 semanas. Valor recibido: ${program.durationWeeks}.`,
    );
  }

  if (program.basePrice != null && program.basePrice <= 0) {
    errors.push('El precio base del programa debe ser mayor a 0.');
  }

  if (program.maxGroupSize != null && program.maxGroupSize < 1) {
    errors.push('El tamaño máximo del grupo debe ser al menos 1.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Valida el precio de un programa según las tarifas publicadas.
 * Reglas de precios:
 * - 4 semanas: desde 3.500 USD (hasta 15 personas)
 * - 8 semanas: desde 6.200 USD (hasta 15 personas)
 * - 12 semanas: desde 8.900 USD (hasta 15 personas)
 * - Grupos > 15 requieren cotización personalizada
 */
export function validateTrainingPrice(
  durationWeeks: number,
  groupSize: number,
  price: number,
): ValidationResult {
  const errors: string[] = [];

  const basePrices: Record<number, number> = {
    4: 3500,
    8: 6200,
    12: 8900,
  };

  const expectedMinPrice = basePrices[durationWeeks];

  if (!expectedMinPrice) {
    errors.push(`Duración no válida: ${durationWeeks} semanas. Las opciones son 4, 8 o 12.`);
    return { valid: false, errors };
  }

  if (groupSize > 15) {
    errors.push(
      'Los grupos de más de 15 personas requieren una cotización personalizada. ' +
      'No hay una tarifa fija publicada para grupos grandes.',
    );
    return { valid: false, errors };
  }

  if (price < expectedMinPrice) {
    errors.push(
      `El precio ($${price}) es inferior al precio mínimo publicado para programas ` +
      `de ${durationWeeks} semanas ($${expectedMinPrice}).`,
    );
  }

  return { valid: errors.length === 0, errors };
}

// ---------------------------------------------------------------------------
// Validaciones de TrainingEnrollment (Inscripción)
// ---------------------------------------------------------------------------

/**
 * Verifica que las fechas de una inscripción sean coherentes.
 */
export function validateEnrollmentDates(
  startDate: string,
  endDate: string,
  expectedDurationWeeks: number,
): ValidationResult {
  const errors: string[] = [];
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (isNaN(start.getTime())) {
    errors.push('La fecha de inicio no es una fecha válida.');
  }
  if (isNaN(end.getTime())) {
    errors.push('La fecha de fin no es una fecha válida.');
  }

  if (errors.length > 0) return { valid: false, errors };

  if (end <= start) {
    errors.push('La fecha de fin debe ser posterior a la fecha de inicio.');
  }

  const diffDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
  const expectedDays = expectedDurationWeeks * 7;

  if (diffDays < expectedDays - 3 || diffDays > expectedDays + 3) {
    errors.push(
      `La duración del programa (${Math.round(diffDays)} días) no coincide con la ` +
      `duración esperada de ${expectedDurationWeeks} semanas (${expectedDays} días).`,
    );
  }

  return { valid: errors.length === 0, errors };
}

// ---------------------------------------------------------------------------
// Validaciones de SalesProspect (Prospecto)
// ---------------------------------------------------------------------------

/**
 * Verifica que un prospecto tenga los datos mínimos para ser registrado.
 */
export function validateSalesProspect(
  prospect: Partial<SalesProspect>,
): ValidationResult {
  const errors: string[] = [];

  if (!prospect.companyName?.trim()) {
    errors.push('El nombre de la empresa es obligatorio.');
  }
  if (!prospect.contactName?.trim()) {
    errors.push('El nombre del contacto es obligatorio.');
  }
  if (!prospect.contactEmail?.trim()) {
    errors.push('El email del contacto es obligatorio.');
  }
  if (prospect.estimatedDealValue != null && prospect.estimatedDealValue < 0) {
    errors.push('El valor estimado del acuerdo no puede ser negativo.');
  }
  if (
    prospect.interestedServiceLines &&
    prospect.interestedServiceLines.length === 0
  ) {
    errors.push('El prospecto debe estar interesado en al menos una línea de servicio.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Verifica la regla de descuento en headhunting.
 * Regla: nunca se debe ofrecer un descuento por debajo del 22%
 * sin la aprobación de Marcos Ibáñez.
 */
export function validateHeadhuntingDiscount(
  feePercentage: number,
  hasApproval: boolean,
): ValidationResult {
  if (feePercentage < 22 && !hasApproval) {
    return {
      valid: false,
      errors: [
        `No se puede ofrecer un descuento por debajo del 22% (${feePercentage}% solicitado) ` +
        'sin la aprobación de Marcos Ibáñez.',
      ],
    };
  }
  return ok();
}

/**
 * Verifica el esquema de pago para headhunting.
 * Regla: el calendario 30/30/40 es estándar y no negociable para clientes nuevos.
 * Solo clientes con más de 2 años de relación pueden solicitar un esquema alternativo.
 */
export function validatePaymentSchedule(
  isNewClient: boolean,
  requestedSchedule: string,
  relationshipYears?: number,
): ValidationResult {
  const standardSchedule = '30/30/40';

  if (requestedSchedule !== standardSchedule) {
    if (isNewClient) {
      return {
        valid: false,
        errors: [
          `El calendario de pago estándar es ${standardSchedule} y no es negociable para clientes nuevos.`,
        ],
      };
    }

    if (!relationshipYears || relationshipYears < 2) {
      return {
        valid: false,
        errors: [
          'Se requieren más de 2 años de relación comercial para solicitar un calendario de pago alternativo.',
        ],
      };
    }
  }

  return ok();
}

/**
 * Verifica el tamaño mínimo del equipo de externalización.
 * Regla: tamaño mínimo del equipo contratable: 5 agentes.
 */
export function validateOutsourcingTeamSize(
  teamSize: number,
): ValidationResult {
  if (teamSize < 5) {
    return {
      valid: false,
      errors: [
        `El tamaño mínimo del equipo de externalización es de 5 agentes. ` +
        `Se solicitaron ${teamSize}.`,
      ],
    };
  }
  return ok();
}

/**
 * Verifica el contrato mínimo de externalización.
 * Regla: contrato mínimo de 6 meses.
 */
export function validateOutsourcingContractDuration(
  contractMonths: number,
): ValidationResult {
  if (contractMonths < 6) {
    return {
      valid: false,
      errors: [
        `La duración mínima del contrato de externalización es de 6 meses. ` +
        `Se solicitaron ${contractMonths} meses.`,
      ],
    };
  }
  return ok();
}

// ---------------------------------------------------------------------------
// Validaciones de Client (Cliente)
// ---------------------------------------------------------------------------

/**
 * Verifica que un cliente tenga los datos obligatorios.
 */
export function validateClient(client: Partial<Client>): ValidationResult {
  const errors: string[] = [];

  if (!client.companyName?.trim()) {
    errors.push('El nombre de la empresa es obligatorio.');
  }
  if (!client.contactName?.trim()) {
    errors.push('El nombre del contacto es obligatorio.');
  }
  if (!client.contactEmail?.trim()) {
    errors.push('El email del contacto es obligatorio.');
  }
  if (!client.industry) {
    errors.push('El sector industrial es obligatorio.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Verifica que no haya conflicto de intereses con clientes competidores.
 * Regla: Nexova no realiza búsquedas simultáneas para dos empresas con
 * conflicto de intereses directo dentro del mismo proceso de selección.
 */
export function validateNoConflictOfInterest(
  newClientIndustry: string,
  existingClients: { companyName: string; industry: string }[],
  newClientName: string,
): ValidationResult {
  const competitors = existingClients.filter(
    (c) => c.industry === newClientIndustry,
  );

  if (competitors.length > 0) {
    const competitorNames = competitors.map((c) => c.companyName).join(', ');
    return {
      valid: false,
      errors: [
        `No se puede aceptar la búsqueda para "${newClientName}" porque existe un ` +
        `conflicto de intereses con cliente(s) existente(s) del mismo sector ` +
        `(${newClientIndustry}): ${competitorNames}.`,
      ],
    };
  }

  return ok();
}
