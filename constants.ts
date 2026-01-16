import { addDays, isWeekend, format, parseISO } from 'date-fns';

// Mock list of lawyers for distribution logic
export const LAWYERS = [
  { name: "Dr. João Silva", oab: "SP123456", phone: "5511999999999" },
  { name: "Dra. Maria Santos", oab: "RJ654321", phone: "5521988888888" },
];

// Holidays list kept just in case, but logic is simplified
export const HOLIDAYS_BR_STRING = [
  '2025-01-01', '2025-03-03', '2025-03-04', '2025-04-18', 
  '2025-04-21', '2025-05-01', '2025-06-19', '2025-09-07', 
  '2025-10-12', '2025-11-02', '2025-11-15', '2025-12-25'
];

export const HOLIDAYS_BR = new Set(HOLIDAYS_BR_STRING);

export const SYSTEM_PROMPT = `
Extraia dados estruturados de publicações jurídicas.
Entrada: Imagem/Texto com múltiplas publicações.

Para CADA publicação:
1. Classifique: SENTENÇA, ACÓRDÃO, DECISÃO, DESPACHO, ATO ORDINATÓRIO.
2. Gere um Resumo Analítico: Descreva o teor do ato em 1 ou 2 frases curtas. (ESSENCIAL).
3. Identifique Partes: Polo Ativo, Polo Passivo e Destinatário.
4. Extraia nº processo (CNJ).
5. Defina Ação Sugerida (ex: "Contestar", "Ciência").
6. Urgência: Identifique se é um ato decisório que requer atenção em 48h.

IMPORTANTE: NÃO CALCULE PRAZOS EM DIAS. Apenas identifique a urgência.

Saída: JSON Array estrito.
`;