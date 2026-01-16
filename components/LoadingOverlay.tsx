import React from 'react';

const LoadingOverlay: React.FC = () => {
  return (
    <div className="fixed inset-0 bg-legal-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-md w-full text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-legal-600 mx-auto mb-6"></div>
        <h3 className="text-xl font-bold text-legal-900 mb-2">Processando Documentos</h3>
        <p className="text-legal-500 mb-4">A IA está lendo, interpretando e calculando prazos...</p>
        <div className="w-full bg-legal-100 rounded-full h-2">
          <div className="bg-legal-600 h-2 rounded-full animate-pulse w-full"></div>
        </div>
        <p className="text-xs text-legal-400 mt-4">Powered by Gemini 3.0</p>
      </div>
    </div>
  );
};

export default LoadingOverlay;