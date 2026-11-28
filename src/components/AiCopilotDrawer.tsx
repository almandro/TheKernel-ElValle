import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';

export const AiCopilotDrawer: React.FC = () => {
  const {
    isCopilotOpen,
    setIsCopilotOpen,
    aiStrategyApplied,
    applyAiCopilotStrategy,
    geminiAnalysis,
    geminiLoading,
    geminiError,
    runGeminiAnalysis,
    setActiveModule,
  } = useStore();

  const [question, setQuestion] = useState('');
  const [showSimModal, setShowSimModal] = useState(false);

  if (!isCopilotOpen) return null;

  const handleGeminiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runGeminiAnalysis(question);
  };

  return (
    <div className="fixed inset-0 z-[75] flex justify-end">
      <div
        className="fixed inset-0 bg-border-dark/50 backdrop-blur-[1px]"
        onClick={() => setIsCopilotOpen(false)}
      />

      <aside className="relative w-full max-w-xl bg-surface-canvas border-l-4 border-border-dark h-full z-10 flex flex-col shadow-[-8px_0px_0px_#1C1917]">
        {/* Drawer Header */}
        <div className="p-4 bg-tertiary text-on-tertiary border-b-2 border-border-dark flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 bg-white text-tertiary border-2 border-border-dark flex items-center justify-center shadow-[2px_2px_0px_#1C1917]">
              <span className="material-symbols-outlined text-[24px]">auto_awesome</span>
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold uppercase tracking-tight">
                Copiloto IA El Valle
              </h2>
              <p className="font-sans text-xs text-on-tertiary-container">
                Diagnóstico de Márgenes, Receta y Abastecimiento
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsCopilotOpen(false)}
            className="w-9 h-9 bg-surface-card text-text-primary border-2 border-border-dark flex items-center justify-center shadow-[2px_2px_0px_#1C1917] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          {/* Traditional Rule vs AI Strategic Diagnosis */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-status-danger-bg border-2 border-status-danger-border flex flex-col gap-1.5">
              <span className="font-display text-[11px] font-extrabold uppercase text-status-danger-text">
                Regla Tradicional (Riesgo)
              </span>
              <p className="font-sans text-xs text-text-primary leading-snug">
                Subir el Silpancho Clásico de Bs 25 a Bs 30 de golpe por el alza de carne (+16.7%).
              </p>
              <span className="font-metric-num text-xs font-extrabold text-status-danger-text mt-1">
                Impacto: −28% tráfico en almuerzo
              </span>
            </div>

            <div className="p-3 bg-ai-surface border-2 border-tertiary shadow-[3px_3px_0px_#1C1917] flex flex-col gap-1.5">
              <span className="font-display text-[11px] font-extrabold uppercase text-tertiary">
                Recomendación Inteligente IA
              </span>
              <p className="font-sans text-xs text-text-primary leading-snug">
                Mantener precio Bs 25, calibrar pulpa (220g → 200g) + papa dorada (+30g) y activar{' '}
                <strong>Combo + Jarra Garapiña (Bs 45)</strong>.
              </p>
              <span className="font-metric-num text-xs font-extrabold text-status-success-text mt-1">
                Margen global: 52.8% (+Bs 680/sem)
              </span>
            </div>
          </div>

          {/* 1-Click Action */}
          <div className="bg-surface-card border-2 border-border-dark p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col gap-2.5">
            <button
              type="button"
              disabled={aiStrategyApplied}
              onClick={applyAiCopilotStrategy}
              className="w-full min-h-12 px-4 py-2.5 bg-tertiary hover:bg-tertiary-container disabled:bg-status-success-bg disabled:text-status-success-text text-white border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[3px_3px_0px_#1C1917] cursor-pointer flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[20px]">
                {aiStrategyApplied ? 'verified' : 'bolt'}
              </span>
              <span>
                {aiStrategyApplied
                  ? 'Estrategia IA Aplicada al Escandallo y POS'
                  : 'Aplicar Recomendación IA (Ajustar Receta y Combo)'}
              </span>
            </button>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowSimModal(true)}
                className="flex-1 py-2 px-3 bg-surface-container hover:bg-surface-container-high border-2 border-border-dark font-display text-xs font-bold uppercase cursor-pointer"
              >
                Ver Simulación de Ganancias Semanales
              </button>
              {aiStrategyApplied && (
                <button
                  type="button"
                  onClick={() => {
                    setIsCopilotOpen(false);
                    setActiveModule('pos');
                  }}
                  className="py-2 px-3 bg-secondary-container border-2 border-border-dark font-display text-xs font-extrabold uppercase cursor-pointer"
                >
                  Probar en POS →
                </button>
              )}
            </div>
          </div>

          {/* Live Server-Side Gemini Diagnosis */}
          <div className="bg-surface-card border-2 border-border-dark p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col gap-3">
            <div className="flex items-center justify-between border-b-2 border-border-dark pb-2">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-tertiary text-[20px]">
                  psychology
                </span>
                <h3 className="font-display text-sm font-extrabold uppercase text-text-primary">
                  Consulta en Vivo con Gemini AI
                </h3>
              </div>
              <span className="font-metric-num text-[10px] font-bold bg-ai-surface text-tertiary px-2 py-0.5 border border-tertiary">
                Estado Real
              </span>
            </div>

            <form onSubmit={handleGeminiSubmit} className="flex flex-col gap-2">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ej: ¿Cómo optimizar el margen si la carne sube a 58 Bs/kg?"
                className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark text-xs focus:outline-none"
              />
              <button
                type="submit"
                disabled={geminiLoading}
                className="w-full py-2 px-3 bg-border-dark hover:bg-stone-800 disabled:opacity-50 text-white border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#463ccd] cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                <span>
                  {geminiLoading
                    ? 'Analizando inventario, costos y ventas...'
                    : 'Ejecutar Diagnóstico en Vivo'}
                </span>
              </button>
            </form>

            {geminiError && (
              <div className="p-3 bg-status-danger-bg border-2 border-status-danger-border text-status-danger-text text-xs font-sans">
                <strong className="font-display uppercase block mb-0.5">Aviso del Servidor</strong>
                {geminiError}
              </div>
            )}

            {geminiAnalysis && (
              <div className="p-3 bg-ai-surface border-2 border-tertiary flex flex-col gap-2 text-xs">
                <div className="font-display text-sm font-extrabold text-tertiary uppercase">
                  {geminiAnalysis.headline}
                </div>
                <p className="font-sans text-text-primary leading-relaxed">
                  {geminiAnalysis.diagnosis}
                </p>
                <div className="p-2 bg-status-warning-bg border border-status-warning-border text-text-primary">
                  <strong className="font-display uppercase text-[10px] text-status-warning-text block">
                    Riesgo Regla Tradicional:
                  </strong>
                  {geminiAnalysis.traditionalRisk}
                </div>
                <ul className="space-y-1 list-disc pl-4 font-sans text-text-primary">
                  {geminiAnalysis.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
                <div className="pt-2 border-t border-tertiary/30 flex justify-between font-metric-num font-extrabold">
                  <span className="text-tertiary">
                    Margen Proy: {geminiAnalysis.projectedMarginPct}%
                  </span>
                  <span className="text-status-success-text">
                    Ahorro Est: Bs {geminiAnalysis.estimatedSavingsBs}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Weekly Profit Simulation Modal */}
      {showSimModal && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-border-dark/65">
          <div className="w-full max-w-lg bg-surface-card border-2 border-border-dark shadow-[8px_8px_0px_#1C1917] p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b-2 border-border-dark pb-2">
              <h3 className="font-display text-base font-extrabold uppercase">
                Simulación de Ganancias Semanales (7 Días)
              </h3>
              <button
                type="button"
                onClick={() => setShowSimModal(false)}
                className="w-7 h-7 border border-border-dark flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-status-danger-bg border-2 border-status-danger-border">
                <div className="font-display font-extrabold uppercase text-status-danger-text">
                  Escenario Sin Acción
                </div>
                <div className="font-metric-num text-xl font-extrabold mt-1">Bs 2.840</div>
                <p className="mt-1 text-text-secondary">
                  Margen erosionado a 43.2% por compra cara de res (56 Bs/kg).
                </p>
              </div>
              <div className="p-3 bg-status-success-bg border-2 border-status-success-border">
                <div className="font-display font-extrabold uppercase text-status-success-text">
                  Escenario Copiloto IA
                </div>
                <div className="font-metric-num text-xl font-extrabold mt-1">Bs 3.520</div>
                <p className="mt-1 text-text-secondary">
                  +Bs 680 semanales con porción optimizada, compra El Chaqueño y Combo Garapiña.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowSimModal(false)}
              className="w-full py-2 bg-border-dark text-white font-display text-xs font-extrabold uppercase cursor-pointer"
            >
              Cerrar Simulación
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
