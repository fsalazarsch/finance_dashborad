
import React, { useState, useMemo } from 'react';
import ProgressBar from './ProgressBar';
import type { Debt } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';

interface DebtsProps {
  debts: Debt[];
  addDebt: (debt: Omit<Debt, 'id' | 'status'>) => void;
  archiveDebt: (id: string) => void;
  deleteDebt: (id: string) => void;
}

const DebtCard: React.FC<{ debt: Debt; onArchive?: (id: string) => void; onDelete: (id: string) => void }> = ({ debt, onArchive, onDelete }) => {
    const { t } = useLanguage();
    const { formatCurrency } = useCurrency();
    const percentage = debt.totalAmount > 0 ? (debt.amountPaid / debt.totalAmount) * 100 : 0;
    const remaining = Math.max(0, debt.totalAmount - debt.amountPaid);
    const isPaidOff = percentage >= 100;
    const isArchived = debt.status === 'paid';
    
    return (
        <div className={`bg-bg-secondary p-5 rounded-lg shadow-md space-y-4 relative group ${isArchived ? 'opacity-75 border border-border-color' : ''}`}>
            <button 
                onClick={(e) => {
                    e.stopPropagation();
                    onDelete(debt.id);
                }}
                className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center text-text-tertiary hover:text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-full transition-colors z-10"
                title={t('debtDeleted')}
                type="button"
            >
                 <svg className="pointer-events-none" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
            </button>

            <div className="flex justify-between items-baseline pr-8">
                <h3 className="font-bold text-lg text-text-primary">{debt.name}</h3>
                <span className={`text-xs font-medium px-2 py-1 rounded-full capitalize ${isArchived ? 'bg-green-100 text-green-800' : 'bg-accent/10 text-accent dark:bg-accent/20'}`}>
                    {isArchived ? t('paid') : t(debt.category)}
                </span>
            </div>
            
            <div className="space-y-2">
                <div className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-green-600 dark:text-green-400">{t('paid')}: {formatCurrency(debt.amountPaid)}</span>
                    <span className="font-semibold text-red-600 dark:text-red-400">{t('remaining')}: {formatCurrency(remaining)}</span>
                </div>
                <ProgressBar percentage={percentage} isIncome={true} />
                <div className="flex justify-between items-baseline text-sm text-text-secondary">
                    <span>{percentage.toFixed(1)}%</span>
                    <span className="font-semibold">{t('total')}: {formatCurrency(debt.totalAmount)}</span>
                </div>
            </div>

            {isPaidOff && !isArchived && onArchive && (
                <button 
                    onClick={() => onArchive(debt.id)}
                    className="w-full mt-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-md transition-colors shadow-sm"
                >
                    ✓ {t('finalize')}
                </button>
            )}
        </div>
    )
}

const Debts: React.FC<DebtsProps> = ({ debts, addDebt, archiveDebt, deleteDebt }) => {
  const { t } = useLanguage();
  const { formatCurrency } = useCurrency();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'auto' | 'educación' | 'familiar' | 'hipoteca' | 'negocio' | 'otros'>('otros');
  const [totalAmount, setTotalAmount] = useState('');
  const [amountPaid, setAmountPaid] = useState('');

  // Filter active vs paid debts
  const activeDebts = useMemo(() => debts.filter(d => d.status === 'active'), [debts]);
  const paidDebts = useMemo(() => debts.filter(d => d.status === 'paid'), [debts]);

  const debtCategories = useMemo(() => ['all', ...Array.from(new Set(activeDebts.map(d => d.category)))], [activeDebts]);
  
  const filteredActiveDebts = selectedCategory === 'all' 
    ? activeDebts 
    : activeDebts.filter(d => d.category === selectedCategory);

  const totalDebt = activeDebts.reduce((sum, d) => sum + d.totalAmount, 0);
  const totalPaid = activeDebts.reduce((sum, d) => sum + d.amountPaid, 0);
  const totalRemaining = totalDebt - totalPaid;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !totalAmount) return;

    addDebt({
        name,
        category,
        totalAmount: parseFloat(totalAmount),
        amountPaid: amountPaid ? parseFloat(amountPaid) : 0,
    });
    
    // Reset and close form
    setName('');
    setCategory('otros');
    setTotalAmount('');
    setAmountPaid('');
    setIsFormOpen(false);
  };
  
  const handleCancel = () => {
    setName('');
    setCategory('otros');
    setTotalAmount('');
    setAmountPaid('');
    setIsFormOpen(false);
  };

  const debtCategoriesList = ['auto', 'educación', 'familiar', 'hipoteca', 'negocio', 'otros'];
  const commonInputClasses = "w-full px-3 py-2 border border-border-color rounded-md shadow-sm focus:outline-none focus:ring-ring-color focus:border-ring-color bg-bg-tertiary text-text-primary placeholder-text-tertiary";

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
        <div className="bg-bg-secondary p-4 rounded-lg shadow-md">
            <h3 className="text-sm font-medium text-text-tertiary">{t('activeDebtTotal')}</h3>
            <p className="text-2xl font-bold mt-2 text-text-primary">{formatCurrency(totalDebt)}</p>
        </div>
        <div className="bg-bg-secondary p-4 rounded-lg shadow-md">
            <h3 className="text-sm font-medium text-text-tertiary">{t('totalPaidActive')}</h3>
            <p className="text-2xl font-bold mt-2 text-green-600 dark:text-green-400">{formatCurrency(totalPaid)}</p>
        </div>
        <div className="bg-bg-secondary p-4 rounded-lg shadow-md">
            <h3 className="text-sm font-medium text-text-tertiary">{t('pendingBalance')}</h3>
            <p className="text-2xl font-bold mt-2 text-red-600 dark:text-red-400">{formatCurrency(totalRemaining)}</p>
        </div>
      </div>

      <div className="space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-4">
            <h2 className="text-2xl font-bold text-text-primary">{t('pendingDebts')}</h2>
            <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                    <label htmlFor="debtFilter" className="text-sm font-medium text-text-secondary">{t('viewCategory')}:</label>
                    <select 
                        id="debtFilter" 
                        value={selectedCategory} 
                        onChange={e => setSelectedCategory(e.target.value)}
                        className="bg-bg-tertiary border border-border-color rounded-md px-3 py-1 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring-color text-text-primary capitalize"
                    >
                        {debtCategories.map(cat => <option key={cat} value={cat}>{cat === 'all' ? t('allCategories') : t(cat)}</option>)}
                    </select>
                </div>
                {!isFormOpen && (
                    <button
                        onClick={() => setIsFormOpen(true)}
                        className="px-4 py-2 bg-accent text-accent-foreground font-semibold rounded-lg shadow-md hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-ring-color focus:ring-opacity-75 text-sm whitespace-nowrap"
                    >
                        + {t('addDebt')}
                    </button>
                )}
            </div>
        </div>
        
        {isFormOpen && (
            <div className="p-6 bg-bg-secondary rounded-lg shadow-lg relative">
                <button onClick={handleCancel} className="absolute top-3 right-3 text-text-tertiary hover:text-text-primary text-2xl leading-none">&times;</button>
                <h3 className="text-xl font-bold mb-4 text-text-primary">{t('newDebt')}</h3>
                <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="debt-name" className="block text-sm font-medium text-text-secondary">{t('debtName')}</label>
                        <input type="text" id="debt-name" value={name} onChange={e => setName(e.target.value)} className={commonInputClasses} placeholder="Ej. Préstamo Personal" required />
                    </div>
                    <div>
                        <label htmlFor="debt-category" className="block text-sm font-medium text-text-secondary">{t('category')}</label>
                        <select id="debt-category" value={category} onChange={e => setCategory(e.target.value as any)} className={`${commonInputClasses} capitalize`}>
                            {debtCategoriesList.map(cat => <option key={cat} value={cat}>{t(cat)}</option>)}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="debt-total" className="block text-sm font-medium text-text-secondary">{t('debtTotal')}</label>
                        <input type="number" step="1" id="debt-total" value={totalAmount} onChange={e => setTotalAmount(e.target.value)} className={commonInputClasses} placeholder="500000" required />
                    </div>
                    <div>
                        <label htmlFor="debt-paid" className="block text-sm font-medium text-text-secondary">{t('debtPaid')}</label>
                        <input type="number" step="1" id="debt-paid" value={amountPaid} onChange={e => setAmountPaid(e.target.value)} className={commonInputClasses} placeholder="0" />
                    </div>
                    <div className="md:col-span-2 flex justify-end items-end gap-2">
                        <button type="button" onClick={handleCancel} className="px-4 py-2 bg-bg-tertiary text-text-secondary font-semibold rounded-md shadow-sm hover:bg-bg-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring-color">
                            {t('cancel')}
                        </button>
                        <button type="submit" className="px-4 py-2 bg-accent text-accent-foreground font-semibold rounded-md shadow-sm hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring-color">
                            {t('saveDebt')}
                        </button>
                    </div>
                </form>
            </div>
        )}

        {filteredActiveDebts.length === 0 ? (
            <div className="text-center py-8 bg-bg-secondary rounded-lg border border-dashed border-border-color">
                <p className="text-text-tertiary">{t('noPendingDebts')}</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredActiveDebts.map(debt => (
                    <DebtCard key={debt.id} debt={debt} onArchive={archiveDebt} onDelete={deleteDebt} />
                ))}
            </div>
        )}

        {/* History Section */}
        {paidDebts.length > 0 && (
            <div className="mt-12 pt-8 border-t border-border-color">
                <div className="flex items-center justify-between cursor-pointer mb-6" onClick={() => setShowHistory(!showHistory)}>
                    <h2 className="text-xl font-bold text-text-primary">{t('paidHistory')} ({paidDebts.length})</h2>
                    <button className="text-text-secondary hover:text-text-primary">
                        {showHistory ? t('hide') : t('show')}
                    </button>
                </div>
                
                {showHistory && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {paidDebts.map(debt => (
                            <DebtCard key={debt.id} debt={debt} onDelete={deleteDebt} />
                        ))}
                    </div>
                )}
            </div>
        )}
      </div>
    </div>
  );
};

export default Debts;
