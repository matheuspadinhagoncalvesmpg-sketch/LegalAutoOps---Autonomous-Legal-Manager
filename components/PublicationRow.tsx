import React from 'react';
import { ProcessedPublication } from '../types';
import { AlertTriangle, Clock, User, Users, FileText } from 'lucide-react';

interface Props {
  pub: ProcessedPublication;
}

const PublicationRow: React.FC<Props> = ({ pub }) => {
  const isCritical = pub.urgencia_decisoria;
  
  let statusColor = "bg-gray-50 border-gray-200";
  let badgeColor = "bg-gray-100 text-gray-600";
  
  if (pub.tipo_ato === 'SENTENÇA' || pub.tipo_ato === 'ACÓRDÃO') {
    statusColor = "bg-red-50 border-red-100";
    badgeColor = "bg-red-100 text-red-700";
  } else if (pub.tipo_ato === 'DECISÃO') {
    statusColor = "bg-orange-50 border-orange-100";
    badgeColor = "bg-orange-100 text-orange-700";
  }

  const targetParty = pub.destinatario || "Ambas as partes";
  const activeParty = pub.polo_ativo || "N/I";
  const passiveParty = pub.polo_passivo || "N/I";

  return (
    <div className={`p-4 rounded-lg border ${statusColor} mb-3 transition-all hover:shadow-md bg-white`}>
      {/* Header Row: Type and Process */}
      <div className="flex justify-between items-start mb-3 border-b border-gray-100 pb-2">
        <div className="flex items-center gap-2">
           <span className={`text-xs font-bold px-2 py-1 rounded uppercase tracking-wide ${badgeColor}`}>
             {pub.tipo_ato}
           </span>
           <span className="text-sm font-semibold text-legal-800 font-mono">
             {pub.processo_numero || "Processo N/I"}
           </span>
        </div>
        <div className="flex flex-col items-end">
           {pub.sla_label && (
             <div className="flex items-center gap-1 text-xs font-bold text-white bg-red-600 px-2 py-1 rounded animate-pulse">
               <Clock size={12} />
               <span>{pub.sla_label}</span>
             </div>
           )}
           <div className="flex items-center gap-1 text-xs font-medium text-legal-600 mt-1">
             <User size={10} />
             <span>Alvo: {targetParty}</span>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        
        {/* Parties Info Column */}
        <div className="md:col-span-12 lg:col-span-4 mb-2">
            <div className="flex flex-col gap-2 text-xs text-legal-600 bg-gray-50 p-2 rounded border border-gray-100">
                <div className="flex items-center gap-1">
                    <Users size={12} className="text-blue-500"/>
                    <span className="font-semibold">Autor:</span> {activeParty}
                </div>
                <div className="flex items-center gap-1">
                    <Users size={12} className="text-red-500"/>
                    <span className="font-semibold">Réu:</span> {passiveParty}
                </div>
            </div>
            <div className="mt-2 flex items-center gap-2">
               <AlertTriangle className="w-4 h-4 text-legal-400" />
               <span className="text-xs font-bold uppercase text-legal-500">Ação:</span>
               <span className="text-sm font-bold text-legal-800">{pub.acao_sugerida}</span>
            </div>
        </div>

        {/* Summary Column - Occupies rest of space */}
        <div className="md:col-span-12 lg:col-span-8">
            <div className="bg-white p-3 rounded border border-legal-100 h-full">
                <div className="flex items-center gap-2 mb-1 text-legal-400">
                    <FileText size={14} />
                    <span className="text-xs font-semibold uppercase">Resumo do Ato</span>
                </div>
                <p className="text-sm text-legal-700 leading-relaxed text-justify">
                    {pub.resumo_analitico || "Resumo não disponível."}
                </p>
            </div>
        </div>

      </div>
    </div>
  );
};

export default PublicationRow;