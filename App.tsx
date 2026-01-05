
import React, { useState, useEffect, useRef } from 'react';
import { useFinanceData } from './hooks/useFinanceData';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import Savings from './components/Savings';
import Debts from './components/Debts';
import TransactionForm from './components/TransactionForm';
import Consolidated from './components/Consolidated';
import BudgetPlanner from './components/BudgetPlanner';
import Patrimony from './components/Patrimony';
import CreditCardTracker from './components/CreditCardTracker';
import Toast from './components/Toast';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
// Added missing CurrencyProvider import
import { CurrencyProvider, useCurrency } from './contexts/CurrencyContext';
import type { Tab, Transaction, Debt, Goal, Asset } from './types';
// @ts-ignore
import * as XLSX from 'xlsx';

function AppContent() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const financeData = useFinanceData();
  const { t, language, setLanguage } = useLanguage();
  const { currency, setCurrency } = useCurrency();
  
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deletedTransaction, setDeletedTransaction] = useState<Transaction | null>(null);
  const [deletedDebt, setDeletedDebt] = useState<{ debt: Debt, relatedTransactionIds: string[] } | null>(null);
  const [deletedGoal, setDeletedGoal] = useState<{ goal: Goal, relatedTransactionIds: string[] } | null>(null);
  const [deletedAsset, setDeletedAsset] = useState<Asset | null>(null);
  const [activeToast, setActiveToast] = useState<'transaction' | 'debt' | 'goal' | 'asset' | null>(null);

  const [mode, setMode] = useState('light');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState((new Date().getMonth() + 1).toString().padStart(2, '0'));

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);
  const yearDropdownRef = useRef<HTMLDivElement>(null);
  const [exportFormat, setExportFormat] = useState<'csv' | 'xlsx'>('xlsx');

  const MONTHS = [
    { value: '01', name: t('Enero') }, { value: '02', name: t('Febrero') }, { value: '03', name: t('Marzo') },
    { value: '04', name: t('Abril') }, { value: '05', name: t('Mayo') }, { value: '06', name: t('Junio') },
    { value: '07', name: t('Julio') }, { value: '08', name: t('Agosto') }, { value: '09', name: t('Septiembre') },
    { value: '10', name: t('Octubre') }, { value: '11', name: t('Noviembre') }, { value: '12', name: t('Diciembre') },
  ];

  useEffect(() => {
    const root = document.documentElement;
    root.className = '';
    if (mode === 'dark') root.classList.add('dark');
  }, [mode]);

  useEffect(() => {
    financeData.setSelectedPeriod(`${selectedYear}-${selectedMonth}`);
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) setIsSettingsOpen(false);
      if (yearDropdownRef.current && !yearDropdownRef.current.contains(event.target as Node)) setIsYearDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [settingsRef, yearDropdownRef]);
  
  const handleEditTransaction = (transaction: Transaction) => {
      setEditingTransaction(transaction);
      if (activeTab !== 'dashboard') setActiveTab('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => setEditingTransaction(null);

  const handleDeleteTransaction = (id: string) => {
      const transaction = financeData.transactions.find(t => t.id === id);
      if (transaction) {
          financeData.deleteTransaction(id);
          setDeletedTransaction(transaction);
          setActiveToast('transaction');
      }
  };

  const handleUndoDeleteTransaction = () => {
      if (deletedTransaction) {
          financeData.restoreTransaction(deletedTransaction);
          setDeletedTransaction(null);
          setActiveToast(null);
      }
  };

  const handleDeleteDebt = (id: string) => {
      const debt = financeData.debts.find(d => d.id === id);
      if (debt) {
           const relatedTransactionIds = financeData.transactions.filter(t => t.debtId === id).map(t => t.id);
          financeData.deleteDebt(id);
          setDeletedDebt({ debt, relatedTransactionIds });
          setActiveToast('debt');
      }
  };

  const handleUndoDeleteDebt = () => {
      if (deletedDebt) {
          financeData.restoreDebt(deletedDebt.debt, deletedDebt.relatedTransactionIds);
          setDeletedDebt(null);
          setActiveToast(null);
      }
  };

  const handleDeleteGoal = (id: string) => {
      const goal = financeData.goals.find(g => g.id === id);
      if (goal) {
          const relatedTransactionIds = financeData.transactions.filter(t => t.goalId === id).map(t => t.id);
          financeData.deleteGoal(id);
          setDeletedGoal({ goal, relatedTransactionIds });
          setActiveToast('goal');
      }
  };

  const handleUndoDeleteGoal = () => {
      if (deletedGoal) {
          financeData.restoreGoal(deletedGoal.goal, deletedGoal.relatedTransactionIds);
          setDeletedGoal(null);
          setActiveToast(null);
      }
  };

  const handleDeleteAsset = (id: string) => {
      const asset = financeData.assets.find(a => a.id === id);
      if (asset) {
          financeData.deleteAsset(id);
          setDeletedAsset(asset);
          setActiveToast('asset');
      }
  }

  const handleUndoDeleteAsset = () => {
      if (deletedAsset) {
          financeData.restoreAsset(deletedAsset);
          setDeletedAsset(null);
          setActiveToast(null);
      }
  }

  const handleExportCSV = () => {
      const headers = ['ID', 'Date', 'Description', 'Amount', 'Type', 'Category', 'Payment Method', 'Goal_ID', 'Debt_ID', 'Installments'];
      const csvContent = [
          headers.join(','),
          ...financeData.transactions.map(t => [t.id, t.date, `"${t.description.replace(/"/g, '""')}"`, t.amount, t.type, t.category, t.paymentMethod || '', t.goalId || '', t.debtId || '', t.installments || ''].join(','))
      ].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `finanzas_completo_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const handleExportXLSX = () => {
    const wb = XLSX.utils.book_new();

    // 1. HOJA: RESUMEN (DASHBOARD)
    const summaryData = [
      [t('title'), t('month'), financeData.selectedPeriod],
      [],
      [t('totalIncome'), financeData.summary.income],
      [t('totalExpenses'), financeData.summary.expenses],
      [t('monthBalance'), financeData.summary.saved],
      [],
      [t('category'), t('budgeted'), t('real'), t('fulfillment')],
      ...financeData.budgetVsActual.map(item => [
        t(item.category),
        item.budgeted,
        item.actual,
        `${item.fulfillment.toFixed(1)}%`
      ])
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryData), "Dashboard");

    // 2. HOJA: TRANSACCIONES
    const transHeaders = [t('date'), t('description'), t('amount'), t('type'), t('category'), t('paymentMethod'), t('installments')];
    const transRows = financeData.transactions.map(t_item => [
      t_item.date,
      t_item.description,
      t_item.amount,
      t_item.type,
      t(t_item.category),
      t_item.paymentMethod ? t(t_item.paymentMethod) : '',
      t_item.installments || 1
    ]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([transHeaders, ...transRows]), t('lastTransactions'));

    // 3. HOJA: TARJETA DE CRÉDITO (MATRIZ)
    // Replicamos la lógica de CreditCardTracker para el Excel
    const [ccYear, ccMonth] = financeData.selectedPeriod.split('-').map(Number);
    const startDate = new Date(ccYear, ccMonth - 1, 1);
    const monthsKeys: string[] = [];
    const monthsLabels: string[] = [];
    for (let i = 0; i < 12; i++) {
        const d = new Date(startDate.getFullYear(), startDate.getMonth() + i, 1);
        const key = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
        monthsKeys.push(key);
        monthsLabels.push(d.toLocaleString(language === 'es' ? 'es-CL' : 'en-US', { month: 'short', year: 'numeric' }));
    }

    const ccTrans = financeData.transactions.filter(tr => tr.paymentMethod === 'creditCard' || tr.category === 'Tarjeta de Crédito');
    const ccMatrix: Record<string, Record<string, number>> = {
        placements: {}, payments: {}, purchases: {}, net: {}
    };
    const itemRows: Record<string, Record<string, number>> = {};
    const closingDay = 25;

    // Colocaciones manuales
    financeData.placements.forEach(p => {
        if (monthsKeys.includes(p.date)) {
            ccMatrix.placements[p.date] = (ccMatrix.placements[p.date] || 0) + p.amount;
        }
    });

    ccTrans.forEach(tr => {
        let startMonth = new Date(tr.date + 'T12:00:00').getMonth();
        let startYear = new Date(tr.date + 'T12:00:00').getFullYear();
        if (new Date(tr.date + 'T12:00:00').getDate() > closingDay) {
            const d = new Date(startYear, startMonth + 1, 1);
            startMonth = d.getMonth(); startYear = d.getFullYear();
        }
        if (tr.billingPeriod) {
            const [bpY, bpM] = tr.billingPeriod.split('-').map(Number);
            startYear = bpY; startMonth = bpM - 1;
        }

        const inst = tr.installments || 1;
        const amt = tr.amount / inst;
        const desc = tr.description.toLowerCase();

        for (let i = 0; i < inst; i++) {
            const d = new Date(startYear, startMonth + i, 1);
            const key = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
            if (monthsKeys.includes(key)) {
                if (tr.category === 'Tarjeta de Crédito' || (tr.paymentMethod === 'creditCard' && tr.type === 'ingreso')) {
                    ccMatrix.payments[key] = (ccMatrix.payments[key] || 0) + tr.amount;
                    if (!itemRows['Abonos']) itemRows['Abonos'] = {};
                    itemRows['Abonos'][key] = (itemRows['Abonos'][key] || 0) + tr.amount;
                } else {
                    ccMatrix.purchases[key] = (ccMatrix.purchases[key] || 0) + amt;
                    if (!itemRows[desc]) itemRows[desc] = {};
                    itemRows[desc][key] = (itemRows[desc][key] || 0) + amt;
                    if (i > 0) ccMatrix.placements[key] = (ccMatrix.placements[key] || 0) + amt;
                }
            }
        }
    });

    const ccSheetData = [
        ['', ...monthsLabels],
        [t('placements'), ...monthsKeys.map(k => ccMatrix.placements[k] || 0)],
        [t('payments'), ...monthsKeys.map(k => ccMatrix.payments[k] || 0)],
        [t('purchases'), ...monthsKeys.map(k => ccMatrix.purchases[k] || 0)],
        [],
        ['DETALLE POR ITEM'],
        ...Object.keys(itemRows).map(item => [item, ...monthsKeys.map(k => itemRows[item][k] || 0)])
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ccSheetData), t('creditCard'));

    // 4. HOJA: AHORROS Y METAS
    const goalHeaders = [t('goalName'), t('targetAmount'), t('currentAmount'), t('fulfillment'), t('profitability')];
    const goalRows = financeData.goals.map(g => [
        g.name,
        g.targetAmount,
        g.currentAmount,
        `${((g.currentAmount / g.targetAmount) * 100).toFixed(1)}%`,
        g.profitability ? `${g.profitability}%` : ''
    ]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([goalHeaders, ...goalRows]), t('savings'));

    // 5. HOJA: DEUDAS
    const debtHeaders = [t('debtName'), t('category'), t('totalAmount'), t('paid'), t('remaining'), t('status')];
    const debtRows = financeData.debts.map(d => [
        d.name,
        t(d.category),
        d.totalAmount,
        d.amountPaid,
        d.totalAmount - d.amountPaid,
        d.status === 'active' ? 'Activa' : 'Pagada'
    ]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([debtHeaders, ...debtRows]), t('debts'));

    // 6. HOJA: PATRIMONIO (ACTIVOS)
    const assetHeaders = [t('assetName'), t('assetType'), t('amount'), t('originalValue'), t('originalCurrency')];
    const assetRows = financeData.assets.map(a => [
        a.name,
        a.type ? t(a.type) : t('manual'),
        a.amount,
        a.originalAmount || a.amount,
        a.originalCurrency || 'CLP'
    ]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([assetHeaders, ...assetRows]), t('patrimony'));

    // 7. HOJA: CONSOLIDADO ANUAL
    const categories = Array.from(new Set(financeData.transactions.map(t => t.category))).sort();
    const monthsShort = [t('Ene'), t('Feb'), t('Mar'), t('Abr'), t('May'), t('Jun'), t('Jul'), t('Ago'), t('Sep'), t('Oct'), t('Nov'), t('Dic')];
    const consolidatedRows = categories.map(cat => {
        const row = [t(cat)];
        for(let m=1; m<=12; m++) {
            const period = `${selectedYear}-${m.toString().padStart(2, '0')}`;
            const total = financeData.transactions
                .filter(tr => tr.category === cat && tr.date.startsWith(period))
                .reduce((s, tr) => s + (tr.type === 'ingreso' ? tr.amount : -tr.amount), 0);
            row.push(total);
        }
        return row;
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Categoría', ...monthsShort], ...consolidatedRows]), t('consolidated'));

    XLSX.writeFile(wb, `finanzas_completo_${new Date().toISOString().split('T')[0]}.xlsx`);
    setIsSettingsOpen(false);
  };

  const handleExport = () => {
    if (exportFormat === 'csv') handleExportCSV();
    else handleExportXLSX();
    setIsSettingsOpen(false);
  };

  const Selector: React.FC<{ label: string; value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; children: React.ReactNode; className?: string }> = ({ label, value, onChange, children, className = "flex items-center space-x-2" }) => (
    <div className={className}>
      <label htmlFor={label} className="text-sm font-medium text-text-secondary whitespace-nowrap">{label}:</label>
      <select id={label} value={value} onChange={onChange} className="bg-bg-tertiary border border-border-color rounded-md px-3 py-1 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring-color text-text-primary">
        {children}
      </select>
    </div>
  );

  return (
    <div className="min-h-screen font-sans text-text-primary transition-colors duration-300">
      <div className="bg-bg-secondary/80 backdrop-blur-md shadow-md sticky top-0 z-50">
        <header className="container mx-auto max-w-6xl px-4 py-4">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-text-primary">{t('title')}</h1>
              <p className="text-text-secondary mt-1">{t('subtitle')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              
              {/* Enhanced Year Dropdown */}
              <div className="relative" ref={yearDropdownRef}>
                <button 
                  onClick={() => setIsYearDropdownOpen(!isYearDropdownOpen)}
                  className="flex items-center space-x-2 bg-bg-tertiary border border-border-color rounded-md px-4 py-2 text-sm font-normal text-text-primary hover:bg-bg-hover transition-colors shadow-sm"
                >
                  <span className="text-text-tertiary font-medium">{t('year')}:</span>
                  <span className="text-lg font-normal">{selectedYear}</span>
                  <svg className={`w-4 h-4 transition-transform ${isYearDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7"></path></svg>
                </button>
                {isYearDropdownOpen && (
                  <div className="absolute top-full left-0 mt-1 w-32 bg-bg-secondary border border-border-color rounded-lg shadow-xl z-[60] py-2 max-h-64 overflow-y-auto animate-fade-in custom-scrollbar">
                    {financeData.availableYears.map(year => (
                      <button
                        key={year}
                        onClick={() => {
                          setSelectedYear(year);
                          setIsYearDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2 text-sm hover:bg-bg-hover transition-colors ${selectedYear === year ? 'bg-accent/10 text-text-primary font-bold' : 'text-text-primary font-normal'}`}
                      >
                        {year}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Month Selector */}
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium text-text-tertiary">{t('month')}:</label>
                <div className="flex items-center bg-bg-tertiary rounded-md p-1 border border-border-color shadow-sm">
                   <select 
                      value={selectedMonth} 
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="bg-transparent text-sm font-bold text-text-primary focus:outline-none px-2 py-1 cursor-pointer"
                   >
                     {MONTHS.map(month => <option key={month.value} value={month.value}>{month.name}</option>)}
                   </select>
                </div>
              </div>

              <div className="relative" ref={settingsRef}>
                <button onClick={() => setIsSettingsOpen(!isSettingsOpen)} className="p-2 rounded-md bg-bg-tertiary hover:bg-bg-hover border border-border-color text-text-primary transition-colors shadow-sm"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1-2-2 2 2 0 0 1 2-2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg></button>
                {isSettingsOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 bg-bg-secondary border border-border-color rounded-lg shadow-xl p-4 z-50 flex flex-col gap-4">
                      <Selector label={t('mode')} value={mode} onChange={e => setMode(e.target.value)}><option value="light">{t('light')}</option><option value="dark">{t('dark')}</option></Selector>
                      <Selector label={t('language')} value={language} onChange={e => setLanguage(e.target.value as any)}><option value="es">Español</option><option value="en">English</option></Selector>
                      <Selector label={t('currency')} value={currency} onChange={e => setCurrency(e.target.value as any)}><option value="CLP">CLP</option><option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option></Selector>
                      <hr className="border-border-color" />
                      <div className="flex gap-2"><select value={exportFormat} onChange={e => setExportFormat(e.target.value as any)} className="bg-bg-tertiary border border-border-color rounded-md px-3 py-2 text-sm text-text-primary flex-grow"><option value="csv">CSV</option><option value="xlsx">Excel</option></select><button onClick={handleExport} className="bg-bg-tertiary p-2 rounded border border-border-color text-text-primary"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg></button></div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>
        <Header activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>

      <main className="container mx-auto max-w-6xl p-4 md:p-6 pb-24">
        {activeTab === 'dashboard' && <TransactionForm addTransaction={financeData.addTransaction} updateTransaction={financeData.updateTransaction} addGoal={financeData.addGoal} editingTransaction={editingTransaction} onCancelEdit={handleCancelEdit} budget={financeData.budgetForCurrentPeriod} goals={financeData.goals} debts={financeData.debts.filter(d => d.status === 'active')} />}
        {activeTab === 'dashboard' && <Dashboard summary={financeData.summary} budgetVsActual={financeData.budgetVsActual} chartData={financeData.chartData} transactions={financeData.filteredTransactions} deleteTransaction={handleDeleteTransaction} onEditTransaction={handleEditTransaction} />}
        {activeTab === 'budget' && <BudgetPlanner currentBudget={financeData.budgetForCurrentPeriod} onSave={(nb) => financeData.updateBudget(financeData.selectedPeriod, nb)} period={financeData.selectedPeriod} />}
        {activeTab === 'creditCard' && <CreditCardTracker transactions={financeData.transactions} selectedPeriod={financeData.selectedPeriod} manualPlacements={financeData.placements} addPlacement={financeData.addPlacement} deletePlacement={financeData.deletePlacement} />}
        {activeTab === 'savings' && <Savings totalSaved={financeData.summary.saved} goals={financeData.goals} addGoal={financeData.addGoal} deleteGoal={handleDeleteGoal} />}
        {activeTab === 'debts' && <Debts debts={financeData.debts} addDebt={financeData.addDebt} deleteDebt={handleDeleteDebt} archiveDebt={financeData.archiveDebt} />}
        {activeTab === 'patrimony' && <Patrimony assets={financeData.assets} debts={financeData.debts} goals={financeData.goals} addAsset={financeData.addAsset} updateAsset={financeData.updateAsset} deleteAsset={handleDeleteAsset} addGoal={financeData.addGoal} updateGoal={financeData.updateGoal} deleteGoal={handleDeleteGoal} />}
        {activeTab === 'consolidated' && <Consolidated transactions={financeData.transactions} goals={financeData.goals} debts={financeData.debts} />}
      </main>
    </div>
  );
}

function App() {
  return (<LanguageProvider><CurrencyProvider><AppContent /></CurrencyProvider></LanguageProvider>);
}

export default App;
