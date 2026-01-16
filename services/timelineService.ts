import { addDays } from 'date-fns';

export const calculateLegalDeadlines = (
  availabilityDate: Date,
  isUrgent: boolean
) => {
  let slaLabel: string | null = null;

  // Regra simplificada: Se for urgente, marcar 48 horas.
  // Caso contrário, não calculamos datas específicas para não poluir a visualização.
  if (isUrgent) {
    slaLabel = "URGENTE: 48 HORAS";
  }

  return {
    sla_label: slaLabel
  };
};