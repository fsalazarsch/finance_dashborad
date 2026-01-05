
import React, { useMemo, useState, useRef, useEffect } from 'react';
import type { Transaction, Placement } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';

interface CreditCardTrackerProps {
  transactions: Transaction[];
  selectedPeriod: string; // YYYY-MM
  manualPlacements: Placement[];
  addPlacement: (placement: Omit<Placement, 'id'>) => void;
  deletePlacement: (id: string) => void;
}

interface TooltipData {
  title: string;
  items: { label: string; value: number; id?: string }[];
  x: number;
  y: number;
}

const CreditCardTracker: React.FC<CreditCardTrackerProps> = ({ transactions, selectedPeriod, manualPlacements, addPlacement, deletePlacement }) => {
  const { t } = useLanguage();
  const { formatCurrency } = useCurrency();
  const [activeTooltip, setActiveTooltip] = useState<TooltipData | null>(null);
  const [isPlacementModalOpen, setIsPlacementModalOpen] = useState(false);
  const [closingDay, setClosingDay] = useState<number>(25);
  const [isEditingClosingDay, setIsEditingClosingDay] = useState(false);
  
  // Placement Form State
  const [plDescription, setPlDescription] = useState('');
  const [plAmount, setPlAmount] = useState('');
  const [plDate, setPlDate] = useState(selectedPeriod);

  const tooltipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (tooltipRef.current && !tooltipRef.current.contains(event.target as Node)) {
        setActiveTooltip(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const monthsList = useMemo(() => {
    const months = [];
    const [year, month] = selectedPeriod.split('-').map(Number);
    const startDate = new Date(year, month - 1, 1);
    for (let i = 0; i < 12; i++) {
      const d = new Date(startDate.getFullYear(), startDate.getMonth() + i, 1);
      months.push({
        label: d.toLocaleString('es-CL', { month: 'long' }),
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        key: `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`
      });
    }
    return months;
  }, [selectedPeriod]);

  const billingRange = useMemo(() => {
    const [year, month] = selectedPeriod.split('-').map(Number);
    const endDate = new Date(year, month - 1, closingDay);
    const startDate = new Date(year, month - 2, closingDay + 1);
    const formatDate = (date: Date) => {
      return date.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' });
    };
    return { from: formatDate(startDate), to: formatDate(endDate) };
  }, [selectedPeriod, closingDay]);

  const ccTrans = useMemo(() => 
    transactions.filter(tr => 
      tr.paymentMethod === 'creditCard' || 
      tr.category === 'Tarjeta de Crédito' || 
      tr.category.toLowerCase().includes('abono') ||
      tr.description.toLowerCase().includes('abono')
    ),
    [transactions]
  );

  const processedData = useMemo(() => {
    const placements: Record<string, { total: number; details: { label: string; value: number; id?: string }[] }> = {};
    const payments: Record<string, { total: number; details: { label: string; value: number }[] }> = {};
    const totalPurchases: Record<string, { total: number; details: { label: string; value: number }[] }> = {};
    const itemRows: Record<string, Record<string, number>> = {};

    // 1. Procesar colocaciones manuales (Solo referencial)
    manualPlacements.forEach(p => {
        if (!placements[p.date]) placements[p.date] = { total: 0, details: [] };
        placements[p.date].total += p.amount;
        placements[p.date].details.push({ label: p.description, value: p.amount, id: p.id });
    });

    // 2. Procesar transacciones reales
    ccTrans.forEach(tr => {
      // Normalizar fecha para evitar problemas de zona horaria
      const trDate = new Date(tr.date + 'T12:00:00');
      const trDay = trDate.getDate();
      let startMonth = trDate.getMonth();
      let startYear = trDate.getFullYear();
      
      // LOGICA DE CORTE: 
      // Si el día de la transacción es posterior al día de corte (ej: 26 de dic), 
      // la facturación/cuotas inician el mes siguiente (enero).
      if (trDay > closingDay) {
          const nextBillingMonth = new Date(startYear, startMonth + 1, 1);
          startMonth = nextBillingMonth.getMonth();
          startYear = nextBillingMonth.getFullYear();
      }

      // El billingPeriod manual tiene prioridad SI existe y es posterior al calculado
      if (tr.billingPeriod && tr.paymentMethod === 'creditCard') {
          const [bpYear, bpMonth] = tr.billingPeriod.split('-').map(Number);
          const bpDate = new Date(bpYear, bpMonth - 1, 1);
          const naturalDate = new Date(startYear, startMonth, 1);
          
          if (bpDate > naturalDate) {
              startYear = bpYear;
              startMonth = bpMonth - 1;
          }
      }

      const instCount = tr.installments || 1;
      const amountPerInst = tr.amount / instCount;
      const categoryLabel = tr.category.trim();
      const categoryKey = tr.category.toLowerCase().trim();
      const descKey = tr.description.toLowerCase().trim();

      // IDENTIFICAR ABONOS (PAGOS A LA TARJETA)
      const isAbono = categoryKey === 'tarjeta de crédito' || 
                      categoryKey === 'abono' || 
                      descKey.includes('abono') ||
                      (tr.paymentMethod === 'creditCard' && tr.type === 'ingreso');

      if (isAbono) {
          const monthKey = `${startYear}-${(startMonth + 1).toString().padStart(2, '0')}`;
          if (monthsList.some(m => m.key === monthKey)) {
              // Los abonos se guardan con signo negativo para que se resten en el neto
              const valForNet = -Math.abs(tr.amount);
              
              if (!payments[monthKey]) payments[monthKey] = { total: 0, details: [] };
              payments[monthKey].total += valForNet;
              payments[monthKey].details.push({ label: tr.description, value: valForNet });
              
              const itemRowKey = t('payments'); // Se agrupan bajo la etiqueta "Abonos"
              if (!itemRows[itemRowKey]) itemRows[itemRowKey] = {};
              itemRows[itemRowKey][monthKey] = (itemRows[itemRowKey][monthKey] || 0) + valForNet;
          }
      } 
      // IDENTIFICAR COMPRAS
      else if (tr.paymentMethod === 'creditCard' && tr.type === 'egreso') {
          for (let i = 0; i < instCount; i++) {
            const instDate = new Date(startYear, startMonth + i, 1);
            const monthKey = `${instDate.getFullYear()}-${(instDate.getMonth() + 1).toString().padStart(2, '0')}`;
            
            if (monthsList.some(m => m.key === monthKey)) {
                if (!totalPurchases[monthKey]) totalPurchases[monthKey] = { total: 0, details: [] };
                totalPurchases[monthKey].total += amountPerInst;
                // CAMBIO: Se usa la categoría en lugar de la descripción en el tooltip de compras
                totalPurchases[monthKey].details.push({ 
                    label: instCount > 1 ? `${categoryLabel} (${i + 1}/${instCount})` : categoryLabel, 
                    value: amountPerInst 
                });
                
                // CAMBIO: Se usa la categoría como clave para las filas de detalle
                if (!itemRows[categoryLabel]) itemRows[categoryLabel] = {};
                itemRows[categoryLabel][monthKey] = (itemRows[categoryLabel][monthKey] || 0) + amountPerInst;
            }
          }
      }
    });
    return { placements, payments, totalPurchases, itemRows };
  }, [ccTrans, monthsList, manualPlacements, closingDay, t]);

  const uniqueItemNames = Object.keys(processedData.itemRows).sort();

  const handleCellClick = (e: React.MouseEvent, title: string, items: { label: string; value: number; id?: string }[]) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setActiveTooltip({
      title,
      items,
      x: rect.left + window.scrollX + rect.width / 2,
      y: rect.top + window.scrollY - 10
    });
  };

  const handlePlacementSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!plDescription || !plAmount || !plDate) return;
      addPlacement({
          description: plDescription,
          amount: parseFloat(plAmount),
          date: plDate
      });
      setPlDescription('');
      setPlAmount('');
      setIsPlacementModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade-in font-sans pb-10 relative">
      <div className="bg-bg-secondary p-4 md:p-6 rounded-lg shadow-xl border border-border-color overflow-hidden">
        
        <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
          <div>
            <h2 className="text-xl font-bold text-text-primary flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>
              {t('ccTrackerTitle')}
            </h2>
            <p className="text-xs text-text-tertiary mt-1">
              Rango de facturación actual: <span className="font-semibold text-text-secondary">{billingRange.from} al {billingRange.to}</span>
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button 
                onClick={() => setIsPlacementModalOpen(true)}
                className="bg-accent text-white px-4 py-2 rounded-md text-sm font-bold shadow-md hover:bg-accent-hover transition-colors flex items-center gap-2"
                title="Añadir una colocación manual (Referencial)"
            >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                {t('addPlacement')}
            </button>
            <div className="flex items-center gap-2">
                <span className="text-xs text-text-tertiary">{t('closingDate')}:</span>
                {isEditingClosingDay ? (
                  <input 
                    type="number" 
                    min="1" 
                    max="31" 
                    value={closingDay} 
                    onChange={(e) => setClosingDay(parseInt(e.target.value) || 1)}
                    onBlur={() => setIsEditingClosingDay(false)}
                    autoFocus
                    className="w-12 text-xs bg-bg-tertiary border border-border-color rounded px-1 text-center font-bold text-accent outline-none"
                  />
                ) : (
                  <button 
                    onClick={() => setIsEditingClosingDay(true)}
                    className="text-xs bg-bg-tertiary px-3 py-1 rounded-full text-text-secondary border border-border-color hover:border-accent hover:text-accent transition-colors font-bold"
                  >
                    {closingDay}
                  </button>
                )}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-[13px] border-collapse min-w-[1000px]">
            <tbody>
              {/* FILA 1: Colocaciones Manuales (Referencial) */}
              <tr className="hover:bg-bg-tertiary/20 transition-colors group">
                <td className="p-2 font-bold text-accent border-b border-r border-border-color sticky left-0 bg-bg-secondary z-10 w-48 shadow-[1px_0_0_0_rgb(var(--border-color))] flex items-center justify-between">
                  <span>{t('placements')}</span>
                  <span className="text-[9px] font-normal text-text-tertiary uppercase ml-2">(Ref)</span>
                </td>
                {monthsList.map((m, idx) => {
                  const data = processedData.placements[m.key];
                  return (
                    <td 
                      key={m.key} 
                      onClick={(e) => data && handleCellClick(e, t('placements'), data.details)}
                      className={`p-2 text-right border-b border-border-color cursor-pointer transition-all hover:scale-105 hover:z-20
                        ${idx === 0 ? 'bg-accent/5 font-semibold text-accent' : 'text-text-tertiary opacity-80 grayscale'}`}
                    >
                      {data ? <span className="font-bold">{formatCurrency(data.total)}</span> : ''}
                    </td>
                  );
                })}
              </tr>

              {/* FILA 2: Abonos (Créditos de transacciones reales) - MUESTRA SIGNO NEGATIVO Y COLOR ROJO */}
              <tr className="hover:bg-bg-tertiary/20 transition-colors">
                <td className="p-2 font-medium text-text-secondary border-b border-r border-border-color sticky left-0 bg-bg-secondary z-10 shadow-[1px_0_0_0_rgb(var(--border-color))]">
                  {t('payments')}
                </td>
                {monthsList.map((m, idx) => {
                  const data = processedData.payments[m.key];
                  return (
                    <td 
                      key={m.key} 
                      onClick={(e) => data && handleCellClick(e, t('payments'), data.details)} 
                      className={`p-2 text-right border-b border-border-color cursor-pointer transition-all ${idx === 0 ? 'bg-red-500/5 font-semibold text-red-600' : 'text-red-600 opacity-60 grayscale'}`}
                    >
                      {data ? formatCurrency(data.total) : ''}
                    </td>
                  );
                })}
              </tr>

              {/* FILA 3: Neto (Compras + Abonos Negativos) */}
              <tr className="hover:bg-bg-tertiary/20 transition-colors">
                <td className="p-2 font-medium text-text-secondary border-b border-r border-border-color sticky left-0 bg-bg-secondary z-10 shadow-[1px_0_0_0_rgb(var(--border-color))]">
                  {t('netPurchases')}
                </td>
                {monthsList.map((m, idx) => {
                  const purch = processedData.totalPurchases[m.key]?.total || 0;
                  const pay = processedData.payments[m.key]?.total || 0; 
                  const net = purch + pay; 
                  return (
                    <td key={m.key} className={`p-2 text-right border-b border-border-color ${idx === 0 ? 'bg-gray-500/5 font-bold text-text-primary' : 'text-text-tertiary opacity-60 grayscale'}`}>
                      {net !== 0 ? formatCurrency(net) : ''}
                    </td>
                  );
                })}
              </tr>

              {/* FILA 4: Compras (Egresos en cuotas) */}
              <tr className="hover:bg-bg-tertiary/20 transition-colors">
                <td className="p-2 font-medium text-text-secondary border-b border-r border-border-color sticky left-0 bg-bg-secondary z-10 shadow-[1px_0_0_0_rgb(var(--border-color))]">
                  {t('purchases')}
                </td>
                {monthsList.map((m, idx) => {
                  const data = processedData.totalPurchases[m.key];
                  return (
                    <td key={m.key} onClick={(e) => data && handleCellClick(e, t('purchases'), data.details)} className={`p-2 text-right border-b border-border-color cursor-pointer transition-all ${idx === 0 ? 'bg-slate-500/5 font-bold text-text-primary' : 'text-text-secondary opacity-60 grayscale'}`}>
                      {data ? formatCurrency(data.total) : ''}
                    </td>
                  );
                })}
              </tr>

              {/* FILA DE MESES */}
              <tr className="bg-bg-tertiary border-y-2 border-border-color shadow-sm text-[11px]">
                <td className="p-2 sticky left-0 bg-bg-tertiary z-20 border-r border-border-color shadow-[1px_0_0_0_rgb(var(--border-color))]"></td>
                {monthsList.map((m, idx) => (
                  <td key={m.key} className={`p-2 text-center font-bold capitalize whitespace-nowrap border-r border-border-color last:border-r-0 ${idx === 0 ? 'bg-accent text-white' : 'text-text-tertiary'}`}>
                    {m.label} {m.year}
                  </td>
                ))}
              </tr>

              {/* DETALLE ITEMS (Agrupado por Categoría para compras) */}
              {uniqueItemNames.map((itemName) => {
                return (
                  <tr key={itemName} className="hover:bg-bg-tertiary/10 transition-colors">
                    <td className="p-2 border-b border-r border-border-color sticky left-0 bg-bg-secondary z-10 shadow-[1px_0_0_0_rgb(var(--border-color))] truncate max-w-[150px] font-medium" title={itemName}>
                        {itemName}
                    </td>
                    {monthsList.map((m, idx) => {
                      const val = processedData.itemRows[itemName][m.key];
                      return (
                        <td 
                          key={m.key} 
                          onClick={(e) => val && handleCellClick(e, itemName, [{ label: itemName, value: val }])} 
                          className={`p-2 text-right border-b border-r border-border-color last:border-r-0 cursor-pointer transition-all ${idx === 0 ? 'bg-bg-tertiary/20' : 'opacity-60 grayscale'} ${val < 0 ? 'text-red-600 font-bold' : 'text-text-primary'}`}
                        >
                          {val ? formatCurrency(val) : ''}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL PARA AÑADIR COLOCACIÓN MANUAL */}
      {isPlacementModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
            <div className="bg-bg-secondary rounded-lg shadow-2xl p-6 w-full max-w-md animate-scale-up border border-border-color">
                <h3 className="text-xl font-bold mb-4 text-text-primary">Nueva Colocación Referencial</h3>
                <p className="text-xs text-text-tertiary mb-4">Anota colocaciones manuales para proyectar ahorros o retenciones futuras.</p>
                <form onSubmit={handlePlacementSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-1">Descripción</label>
                        <input type="text" value={plDescription} onChange={e => setPlDescription(e.target.value)} className="w-full bg-bg-tertiary border border-border-color rounded-md p-2 text-text-primary focus:ring-2 focus:ring-accent outline-none" placeholder="Ej. Depósito a plazo..." required />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-1">Monto</label>
                        <input type="number" value={plAmount} onChange={e => setPlAmount(e.target.value)} className="w-full bg-bg-tertiary border border-border-color rounded-md p-2 text-text-primary focus:ring-2 focus:ring-accent outline-none" placeholder="0" required />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-1">Mes Objetivo</label>
                        <select value={plDate} onChange={e => setPlDate(e.target.value)} className="w-full bg-bg-tertiary border border-border-color rounded-md p-2 text-text-primary focus:ring-2 focus:ring-accent outline-none">
                            {monthsList.map(m => <option key={m.key} value={m.key}>{m.label} {m.year}</option>)}
                        </select>
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                        <button type="button" onClick={() => setIsPlacementModalOpen(false)} className="px-4 py-2 text-text-secondary font-medium hover:text-text-primary">Cancelar</button>
                        <button type="submit" className="px-6 py-2 bg-accent text-white rounded-md font-bold hover:bg-accent-hover transition-colors shadow-lg">Guardar</button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* TOOLTIP POPOVER */}
      {activeTooltip && (
        <div 
          ref={tooltipRef}
          className="fixed z-[110] bg-slate-900 text-white text-[12px] p-3 rounded-lg shadow-2xl border border-slate-700 min-w-[220px] animate-fade-in pointer-events-auto"
          style={{ left: `${activeTooltip.x}px`, top: `${activeTooltip.y}px`, transform: 'translate(-50%, -100%)' }}
        >
          <div className="flex justify-between items-center mb-2 pb-1 border-b border-slate-700">
            <span className="font-bold uppercase tracking-wider text-accent text-[10px]">{activeTooltip.title}</span>
            <button onClick={() => setActiveTooltip(null)} className="text-slate-400 hover:text-white transition-colors text-lg">&times;</button>
          </div>
          <div className="space-y-1.5 max-h-[150px] overflow-y-auto custom-scrollbar pr-2 mt-2">
            {activeTooltip.items.map((item, i) => (
              <div key={i} className="flex justify-between items-center gap-4 group">
                <span className="capitalize text-slate-300 flex items-center gap-2 truncate max-w-[140px]" title={item.label}>
                    {item.label}
                    {item.id && (
                        <button onClick={(e) => { e.stopPropagation(); deletePlacement(item.id!); setActiveTooltip(null); }} className="text-red-400 hover:text-red-600 p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                    )}
                </span>
                <span className={`font-bold whitespace-nowrap ${item.value < 0 ? 'text-red-400' : 'text-slate-300'}`}>{formatCurrency(item.value)}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-700 flex justify-between font-bold text-accent">
            <span>TOTAL</span>
            <span className={activeTooltip.items.reduce((s, i) => s + i.value, 0) < 0 ? 'text-red-400' : 'text-slate-300'}>
              {formatCurrency(activeTooltip.items.reduce((s, i) => s + i.value, 0))}
            </span>
          </div>
          <div className="absolute left-1/2 bottom-0 w-2 h-2 bg-slate-900 border-r border-b border-slate-700 transform translate-y-1/2 -translate-x-1/2 rotate-45"></div>
        </div>
      )}
    </div>
  );
};

export default CreditCardTracker;
