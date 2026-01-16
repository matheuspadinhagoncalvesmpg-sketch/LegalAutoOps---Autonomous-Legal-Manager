export enum UrgencyLevel {
  CRITICAL = 'CRITICAL', // Sentença / Acórdão
  HIGH = 'HIGH',         // Decisão Interlocutória
  MEDIUM = 'MEDIUM',     // Despacho
  LOW = 'LOW',           // Ato Ordinatório
}

export interface PublicationAnalysis {
  tipo_ato: 'SENTENÇA' | 'ACÓRDÃO' | 'DECISÃO' | 'DESPACHO' | 'ATO ORDINATÓRIO';
  resumo_analitico: string; // Restored as requested
  acao_sugerida: string;
  urgencia_decisoria: boolean;
  // prazo_lei_dias removed (not needed anymore)
  processo_numero?: string;
  polo_ativo?: string;   
  polo_passivo?: string; 
  destinatario?: string; 
}

export interface ProcessedPublication extends PublicationAnalysis {
  id: string;
  fileName: string;
  data_disponibilizacao: Date;
  sla_label: string | null; // Only populated if urgent
  urgencyLevel: UrgencyLevel;
  lawyer_responsible: string; 
}

export interface ProcessingStats {
  total: number;
  critical: number;
  high: number;
  pending_action: number;
}