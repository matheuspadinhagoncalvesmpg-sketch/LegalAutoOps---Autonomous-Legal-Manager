import React, { useState, useCallback, useRef, useMemo } from 'react';
import { Upload, FileText, CheckCircle, AlertOctagon, Trash2, Calendar, LogIn, User, Download } from 'lucide-react';
import { ProcessedPublication, UrgencyLevel, ProcessingStats } from './types';
import { analyzeDocument, fileToBase64 } from './services/geminiService';
import { calculateLegalDeadlines } from './services/timelineService';
import { LAWYERS } from './constants';
import StatsCard from './components/StatsCard';
import PublicationRow from './components/PublicationRow';
import LoadingOverlay from './components/LoadingOverlay';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';

const App: React.FC = () => {
  // Login State
  const [user, setUser] = useState<string | null>(null);
  const [loginInput, setLoginInput] = useState("");

  const [publications, setPublications] = useState<ProcessedPublication[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Optimized Stats calculation using useMemo
  const stats: ProcessingStats = useMemo(() => {
    return {
      total: publications.length,
      critical: publications.filter(p => p.urgencyLevel === UrgencyLevel.CRITICAL).length,
      high: publications.filter(p => p.urgencyLevel === UrgencyLevel.HIGH).length,
      pending_action: publications.length
    };
  }, [publications]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const processFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setIsProcessing(true);
    const today = new Date();
    const fileArray = Array.from(files);

    try {
      // Parallel Processing
      const processingPromises = fileArray.map(async (file, fileIndex) => {
        try {
          const base64 = await fileToBase64(file);
          const mimeType = file.type === 'application/pdf' ? 'application/pdf' : 'image/jpeg';
          
          const analyses = await analyzeDocument(base64, mimeType);
          
          return analyses.map((analysis, analysisIndex) => {
            // Simplified Timeline Service Call (No days needed)
            const deadlines = calculateLegalDeadlines(
              today, 
              analysis.urgencia_decisoria
            );

            let urgencyLevel = UrgencyLevel.LOW;
            if (analysis.tipo_ato === 'SENTENÇA' || analysis.tipo_ato === 'ACÓRDÃO') urgencyLevel = UrgencyLevel.CRITICAL;
            else if (analysis.tipo_ato === 'DECISÃO') urgencyLevel = UrgencyLevel.HIGH;
            else if (analysis.tipo_ato === 'DESPACHO') urgencyLevel = UrgencyLevel.MEDIUM;

            const globalIndex = fileIndex + analysisIndex;
            const lawyerIndex = globalIndex % LAWYERS.length;
            const lawyer = LAWYERS[lawyerIndex];

            const processed: ProcessedPublication = {
              ...analysis,
              id: Math.random().toString(36).substr(2, 9),
              fileName: file.name,
              data_disponibilizacao: today,
              ...deadlines,
              urgencyLevel,
              lawyer_responsible: lawyer.name
            };

            return processed;
          });
        } catch (error) {
          console.error(`Error processing file ${file.name}:`, error);
          return []; 
        }
      });

      const results = await Promise.all(processingPromises);
      const newPublications = results.flat();

      if (newPublications.length === 0 && fileArray.length > 0) {
        alert("Não foi possível extrair publicações.");
      }

      setPublications(prev => {
          const combined = [...prev, ...newPublications];
          return combined.sort((a, b) => {
              const urgencyScore = { [UrgencyLevel.CRITICAL]: 4, [UrgencyLevel.HIGH]: 3, [UrgencyLevel.MEDIUM]: 2, [UrgencyLevel.LOW]: 1 };
              return urgencyScore[b.urgencyLevel] - urgencyScore[a.urgencyLevel];
          });
      });

    } catch (error) {
      console.error("Critical batch processing error", error);
      alert("Ocorreu um erro crítico ao processar os arquivos.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFiles(e.dataTransfer.files);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFiles(e.target.files);
    }
    if (e.target) e.target.value = '';
  };

  const generateReport = () => {
    if (publications.length === 0) return null;

    const doc = new jsPDF();
    const tableData = publications.map(pub => [
        pub.urgencyLevel === UrgencyLevel.CRITICAL ? 'URGENTE 48H' : pub.urgencyLevel,
        pub.processo_numero || 'N/I',
        pub.acao_sugerida,
        pub.resumo_analitico // Included back in PDF
    ]);

    doc.setFontSize(18);
    doc.text(`Relatório de Publicações - ${format(new Date(), 'dd/MM/yyyy')}`, 14, 22);
    
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Gerado por: ${user} | Total: ${publications.length}`, 14, 30);

    autoTable(doc, {
        head: [['Prioridade', 'Processo', 'Ação', 'Resumo']],
        body: tableData,
        startY: 40,
        styles: { fontSize: 8, cellPadding: 3 },
        columnStyles: {
            0: { cellWidth: 30 }, // Prioridade
            1: { cellWidth: 40 }, // Processo
            2: { cellWidth: 30 }, // Ação
            3: { cellWidth: 'auto' } // Resumo (takes rest)
        },
        headStyles: { fillColor: [44, 62, 80] },
        didParseCell: (data) => {
            if (data.section === 'body' && data.row.raw[0] === 'URGENTE 48H') {
                data.cell.styles.fillColor = [255, 230, 230];
                data.cell.styles.textColor = [180, 0, 0];
                data.cell.styles.fontStyle = 'bold';
            }
        }
    });

    const fileName = `Relatorio_Juridico_${format(new Date(), 'yyyyMMdd_HHmm')}.pdf`;
    doc.save(fileName); 
    return fileName;
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginInput.trim()) {
      setUser(loginInput);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-legal-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full border border-legal-100">
           <div className="flex justify-center mb-6">
             <div className="bg-legal-800 text-white p-3 rounded-xl">
               <FileText size={32} />
             </div>
           </div>
           <h1 className="text-2xl font-bold text-center text-legal-900 mb-2">LegalAutoOps</h1>
           <p className="text-center text-legal-500 mb-8">Gestão Jurídica Autônoma</p>
           
           <form onSubmit={handleLogin} className="space-y-4">
             <div>
               <label className="block text-sm font-medium text-legal-700 mb-1">Seu Nome</label>
               <input 
                 type="text"
                 className="w-full px-4 py-3 rounded-lg border border-legal-300 focus:ring-2 focus:ring-legal-500 focus:border-legal-500 outline-none transition-all"
                 placeholder="Ex: Dr. Silva"
                 value={loginInput}
                 onChange={(e) => setLoginInput(e.target.value)}
                 required
               />
             </div>
             <button 
               type="submit"
               className="w-full bg-legal-800 hover:bg-legal-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
             >
               <LogIn size={20} /> Acessar Sistema
             </button>
           </form>
           <p className="text-xs text-center text-legal-400 mt-6">Powered by Gemini 3.0</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-legal-50 font-sans text-legal-900">
      {isProcessing && <LoadingOverlay />}

      <header className="bg-white border-b border-legal-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-legal-800 text-white p-2 rounded-lg">
                <FileText size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-legal-800 leading-none">Legal<span className="text-legal-500">AutoOps</span></h1>
              <div className="flex items-center gap-1 text-xs text-legal-500 mt-1">
                 <User size={10} />
                 <span>{user}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
             <div className="text-sm text-right hidden sm:block">
                <p className="font-semibold">{format(new Date(), 'EEEE, dd MMMM')}</p>
                <p className="text-legal-400 text-xs">Sistema Operacional</p>
             </div>
             <button onClick={() => setUser(null)} className="text-xs text-legal-400 hover:text-legal-600 underline">
               Sair
             </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatsCard title="Total Publicações" value={stats.total} icon={FileText} colorClass="bg-legal-600" />
          <StatsCard title="Críticas (SLA 48h)" value={stats.critical} icon={AlertOctagon} colorClass="bg-alert" />
          <StatsCard title="Alta Prioridade" value={stats.high} icon={Calendar} colorClass="bg-orange-500" />
          <StatsCard title="Processadas" value={stats.total} icon={CheckCircle} colorClass="bg-green-500" />
        </div>

        <div 
            className={`
                relative border-2 border-dashed rounded-xl p-10 text-center transition-all cursor-pointer group
                ${dragActive ? 'border-legal-600 bg-legal-50 scale-[1.01]' : 'border-legal-300 hover:border-legal-400 bg-white'}
            `}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
        >
            <input 
                ref={fileInputRef}
                type="file" 
                multiple 
                accept=".pdf,.jpg,.png" 
                className="hidden" 
                onChange={handleChange}
            />
            <div className="mx-auto w-16 h-16 bg-legal-50 text-legal-400 rounded-full flex items-center justify-center mb-4 group-hover:bg-legal-100 group-hover:text-legal-600 transition-colors">
                <Upload className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold text-legal-800">Arraste relatório (PDF) aqui</h3>
            <p className="text-legal-400 text-sm mt-1">O sistema identifica automaticamente múltiplas publicações no mesmo arquivo.</p>
            <p className="text-xs text-legal-300 mt-4">Sistema Zero-Touch: O processamento inicia automaticamente em paralelo.</p>
        </div>

        {publications.length > 0 && (
            <div className="flex justify-end gap-3">
                <button 
                    onClick={() => setPublications([])}
                    className="flex items-center gap-2 px-4 py-2 text-legal-600 hover:text-red-600 transition-colors text-sm font-medium"
                >
                    <Trash2 size={16} /> Limpar Lista
                </button>
                <button 
                    onClick={() => generateReport()}
                    className="bg-legal-800 hover:bg-legal-700 text-white px-6 py-2 rounded-lg font-semibold shadow-lg transition-all flex items-center gap-2"
                >
                    <Download size={18} /> Baixar Relatório PDF
                </button>
            </div>
        )}

        <div className="space-y-2">
            {publications.length > 0 ? (
                publications.map((pub) => (
                    <PublicationRow key={pub.id} pub={pub} />
                ))
            ) : (
                <div className="text-center py-12 text-legal-400">
                    <p>Nenhuma publicação processada hoje.</p>
                </div>
            )}
        </div>

      </main>
    </div>
  );
};

export default App;