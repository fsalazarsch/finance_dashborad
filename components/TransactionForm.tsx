
import React, { useState, useEffect, useRef, useMemo } from 'react';
import type { Transaction, Budget, Goal, Debt, PaymentMethod } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface TransactionFormProps {
  addTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  updateTransaction: (transaction: Transaction) => void;
  addGoal: (goal: Omit<Goal, 'id'>) => string;
  editingTransaction?: Transaction | null;
  onCancelEdit?: () => void;
  budget: Budget;
  goals: Goal[];
  debts: Debt[];
}

const expenseCategories = [
    "Ahorro", "Casa", "Comida", "Familia", "Transporte", "Viajes", "Deudas", "Salud",
    "Suscripciones", "Gastos Anuales", "Cuidado Personal", "Entretenimiento", "Tarjeta de Crédito", "Otros"
];
const incomeCategories = ["Salario", "Ingresos Extra"];

const DAYS = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa'];

const CustomDatePicker = ({ value, onChange }: { value: string, onChange: (date: string) => void }) => {
    const { t } = useLanguage();
    const [isOpen, setIsOpen] = useState(false);
    const [viewDate, setViewDate] = useState(() => {
         const d = value ? new Date(value + 'T12:00:00') : new Date();
         return isNaN(d.getTime()) ? new Date() : d;
    });
    const wrapperRef = useRef<HTMLDivElement>(null);

    const MONTHS = [
        t('Enero'), t('Febrero'), t('Marzo'), t('Abril'), t('Mayo'), t('Junio'),
        t('Julio'), t('Agosto'), t('Septiembre'), t('Octubre'), t('Noviembre'), t('Diciembre')
    ];

    useEffect(() => {
        if (value) {
             const d = new Date(value + 'T12:00:00');
             if (!isNaN(d.getTime())) {
                 setViewDate(d);
             }
        }
    }, [value]);
    
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [wrapperRef]);

    const handlePrevMonth = () => {
        setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
    };

    const handleNextMonth = () => {
        setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
    };

    const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setViewDate(new Date(parseInt(e.target.value), viewDate.getMonth(), 1));
    };

    const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setViewDate(new Date(viewDate.getFullYear(), parseInt(e.target.value), 1));
    };
    
    const handleDayClick = (day: number) => {
        const month = (viewDate.getMonth() + 1).toString().padStart(2, '0');
        const year = viewDate.getFullYear();
        const dayStr = day.toString().padStart(2, '0');
        onChange(`${year}-${month}-${dayStr}`);
        setIsOpen(false);
    };

    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
        days.push(<div key={`empty-${i}`} className="h-8 w-8"></div>);
    }
    for (let d = 1; d <= daysInMonth; d++) {
        const currentDateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`;
        const isSelected = value === currentDateStr;
        const isToday = new Date().toISOString().split('T')[0] === currentDateStr;
        
        days.push(
            <button
                type="button"
                key={d}
                onClick={(e) => { e.stopPropagation(); handleDayClick(d); }}
                className={`h-8 w-8 rounded-full flex items-center justify-center text-sm hover:bg-bg-hover transition-colors focus:outline-none focus:ring-2 focus:ring-ring-color
                    ${isSelected ? 'bg-accent text-white font-bold hover:bg-accent-hover' : ''}
                    ${!isSelected && isToday ? 'border border-accent text-accent font-semibold' : ''}
                    ${!isSelected && !isToday ? 'text-text-primary' : ''}
                `}
            >
                {d}
            </button>
        );
    }

    const currentYear = new Date().getFullYear();
    const yearOptions = Array.from({ length: 21 }, (_, i) => currentYear - 10 + i);

    return (
        <div className="relative" ref={wrapperRef}>
            <div className="relative">
                <input 
                    type="text" 
                    readOnly
                    id="date"
                    value={value}
                    onClick={() => setIsOpen(!isOpen)}
                    className="w-full px-3 py-2 border border-border-color rounded-md shadow-sm focus:outline-none focus:ring-ring-color focus:border-ring-color bg-bg-tertiary text-text-primary placeholder-text-tertiary cursor-pointer pr-10"
                    required
                />
                <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-text-tertiary">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                </div>
            </div>

            {isOpen && (
                <div className="absolute top-full left-0 z-50 mt-1 w-72 bg-bg-secondary border border-border-color rounded-lg shadow-xl p-4 animate-fade-in">
                    <div className="flex justify-between items-center mb-4 gap-2">
                        <button type="button" onClick={handlePrevMonth} className="p-1 hover:bg-bg-hover rounded text-text-secondary focus:outline-none">
                             <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
                        </button>
                        <div className="flex gap-2">
                             <select 
                                value={month} 
                                onChange={handleMonthChange} 
                                className="bg-bg-tertiary border border-border-color rounded text-sm font-semibold text-text-primary cursor-pointer focus:outline-none py-1 px-1"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
                             </select>
                             <select 
                                value={year} 
                                onChange={handleYearChange} 
                                className="bg-bg-tertiary border border-border-color rounded text-sm font-bold text-text-primary cursor-pointer focus:outline-none py-1 px-1"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
                             </select>
                        </div>
                         <button type="button" onClick={handleNextMonth} className="p-1 hover:bg-bg-hover rounded text-text-secondary focus:outline-none">
                             <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </button>
                    </div>
                    
                    <div className="grid grid-cols-7 gap-1 text-center mb-2">
                        {DAYS.map(d => <span key={d} className="text-xs font-medium text-text-tertiary">{d}</span>)}
                    </div>
                    <div className="grid grid-cols-7 gap-1 place-items-center">
                        {days}
                    </div>
                </div>
            )}
        </div>
    );
}

const TransactionForm: React.FC<TransactionFormProps> = ({ addTransaction, updateTransaction, addGoal, editingTransaction, onCancelEdit, budget, goals, debts }) => {
  const { t } = useLanguage();
  
  const calculateDefaultBillingPeriod = (dateStr: string) => {
    const d = new Date(dateStr + 'T12:00:00');
    let m = d.getMonth();
    let y = d.getFullYear();
    // Si la fecha es posterior al día 25, la facturación cae en el mes siguiente
    if (d.getDate() > 25) {
        const nextDate = new Date(y, m + 1, 1);
        m = nextDate.getMonth();
        y = nextDate.getFullYear();
    }
    return `${y}-${(m + 1).toString().padStart(2, '0')}`;
  };

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'ingreso' | 'egreso'>('egreso');
  const [category, setCategory] = useState('Comida');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('debitCard');
  const [installments, setInstallments] = useState('1');
  const [billingPeriod, setBillingPeriod] = useState(() => calculateDefaultBillingPeriod(new Date().toISOString().split('T')[0]));
  const [isOpen, setIsOpen] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState('');
  const [selectedDebtId, setSelectedDebtId] = useState('');

  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');

  const availableBillingPeriods = useMemo(() => {
      const periods = [];
      const now = new Date();
      for (let i = -6; i <= 6; i++) {
          const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
          periods.push({
              key: d.toISOString().slice(0, 7),
              label: d.toLocaleString('es-CL', { month: 'long', year: 'numeric' })
          });
      }
      return periods;
  }, []);

  // Actualizar billingPeriod cuando cambia la fecha, si es tarjeta de crédito
  useEffect(() => {
    if (!editingTransaction && paymentMethod === 'creditCard') {
        setBillingPeriod(calculateDefaultBillingPeriod(date));
    }
  }, [date, paymentMethod, editingTransaction]);

  useEffect(() => {
    if (editingTransaction) {
        setIsOpen(true);
        setDescription(editingTransaction.description);
        setAmount(editingTransaction.amount.toString());
        setType(editingTransaction.type);
        setCategory(editingTransaction.category);
        setDate(editingTransaction.date);
        if (editingTransaction.paymentMethod) {
            setPaymentMethod(editingTransaction.paymentMethod);
        }
        setInstallments(editingTransaction.installments?.toString() || '1');
        setBillingPeriod(editingTransaction.billingPeriod || calculateDefaultBillingPeriod(editingTransaction.date));
        setSelectedGoalId(editingTransaction.goalId || '');
        setSelectedDebtId(editingTransaction.debtId || '');
    }
  }, [editingTransaction]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !amount || !category || !date) return;
    if (type === 'egreso' && !paymentMethod) return;

    if (type === 'egreso' && category === 'Ahorro' && !selectedGoalId) {
        alert(t('saveErrorGoal'));
        return;
    }

    if (type === 'egreso' && category === 'Deudas' && !selectedDebtId) {
        alert(t('saveErrorDebt'));
        return;
    }

    const transactionData = {
      description,
      amount: parseFloat(amount),
      type,
      category,
      date,
      paymentMethod: type === 'egreso' ? paymentMethod : undefined,
      goalId: category === 'Ahorro' ? selectedGoalId : undefined,
      debtId: category === 'Deudas' ? selectedDebtId : undefined,
      installments: (type === 'egreso' && paymentMethod === 'creditCard') ? parseInt(installments, 10) : 1,
      billingPeriod: (type === 'egreso' && paymentMethod === 'creditCard' && parseInt(installments, 10) > 1) ? billingPeriod : undefined
    };

    if (editingTransaction) {
        updateTransaction({ ...transactionData, id: editingTransaction.id });
        if (onCancelEdit) onCancelEdit();
    } else {
        addTransaction(transactionData);
    }

    resetForm();
    setIsOpen(false);
  };

  const resetForm = () => {
    const today = new Date().toISOString().split('T')[0];
    setDescription('');
    setAmount('');
    setType('egreso');
    setCategory('Comida');
    setPaymentMethod('debitCard');
    setInstallments('1');
    setDate(today);
    setBillingPeriod(calculateDefaultBillingPeriod(today));
    setSelectedGoalId('');
    setSelectedDebtId('');
  };

  const handleCancel = () => {
      resetForm();
      setIsOpen(false);
      if (onCancelEdit) onCancelEdit();
  }

  const handleTypeChange = (newType: 'ingreso' | 'egreso') => {
    setType(newType);
    setSelectedGoalId('');
    setSelectedDebtId('');
    if (newType === 'ingreso') {
        setCategory(incomeCategories[0]);
    } else {
        setCategory(expenseCategories[0]);
    }
  }
  
  const handleCategoryChange = (newCategory: string) => {
    setCategory(newCategory);
    if (newCategory !== 'Ahorro') {
        setSelectedGoalId('');
    }
    if (newCategory !== 'Deudas') {
        setSelectedDebtId('');
    }
  }

  const handleGoalChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const val = e.target.value;
      if (val === 'NEW_GOAL') {
          setIsGoalModalOpen(true);
      } else {
          setSelectedGoalId(val);
      }
  }

  const commonInputClasses = "w-full px-3 py-2 border border-border-color rounded-md shadow-sm focus:outline-none focus:ring-ring-color focus:border-ring-color bg-bg-tertiary text-text-primary placeholder-text-tertiary";
  const categories = type === 'ingreso' ? incomeCategories : expenseCategories;
  const isSavingTransaction = type === 'egreso' && category === 'Ahorro';
  const isDebtTransaction = type === 'egreso' && category === 'Deudas';

  if (!isOpen) {
    return (
        <div className="mb-6 flex justify-center">
            <button
                onClick={() => setIsOpen(true)}
                className="px-6 py-2 bg-accent text-accent-foreground font-semibold rounded-lg shadow-md hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-ring-color focus:ring-opacity-75"
            >
                + {t('addTransaction')}
            </button>
        </div>
    )
  }

  return (
    <div className="mb-8 p-6 bg-bg-secondary rounded-lg shadow-lg relative border border-border-color">
      <button onClick={handleCancel} className="absolute top-3 right-3 text-text-tertiary hover:text-text-primary text-2xl leading-none">&times;</button>
      <h2 className="text-xl font-bold mb-4 text-text-primary">
          {editingTransaction ? t('editTransaction') : t('addTransaction')}
      </h2>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        
        <div className="md:col-span-2">
          <label htmlFor="description" className="block text-sm font-medium text-text-secondary">{t('description')}</label>
          <input type="text" id="description" value={description} onChange={(e) => setDescription(e.target.value)} className={commonInputClasses} placeholder="Ej. Supermercado" required />
        </div>
        <div>
          <label htmlFor="amount" className="block text-sm font-medium text-text-secondary">{t('amount')}</label>
          <input type="number" step="1" id="amount" value={amount} onChange={(e) => setAmount(e.target.value)} className={commonInputClasses} placeholder="15000" required />
        </div>
        <div>
          <label htmlFor="date" className="block text-sm font-medium text-text-secondary">{t('date')}</label>
          <CustomDatePicker value={date} onChange={setDate} />
        </div>
        <div>
          <label htmlFor="type" className="block text-sm font-medium text-text-secondary">{t('type')}</label>
          <select id="type" value={type} onChange={(e) => handleTypeChange(e.target.value as 'ingreso' | 'egreso')} className={commonInputClasses}>
            <option value="egreso">{t('expense')}</option>
            <option value="ingreso">{t('income')}</option>
          </select>
        </div>
        <div className="md:col-span-1 lg:col-span-2">
          <label htmlFor="category" className="block text-sm font-medium text-text-secondary">{t('category')}</label>
          <select id="category" value={category} onChange={(e) => handleCategoryChange(e.target.value)} className={commonInputClasses}>
             {categories.map(cat => <option key={cat} value={cat}>{t(cat)}</option>)}
          </select>
        </div>
        
        {type === 'egreso' && (
             <div className="md:col-span-1 lg:col-span-2">
              <label htmlFor="paymentMethod" className="block text-sm font-medium text-text-secondary">{t('paymentMethod')}</label>
              <select id="paymentMethod" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)} className={commonInputClasses} required>
                <option value="transfer">{t('transfer')}</option>
                <option value="creditCard">{t('creditCard')}</option>
                <option value="cash">{t('cash')}</option>
                <option value="debitCard">{t('debitCard')}</option>
              </select>
            </div>
        )}

        {type === 'egreso' && paymentMethod === 'creditCard' && (
            <div className="md:col-span-1 lg:col-span-1">
                <label htmlFor="installments" className="block text-sm font-medium text-text-secondary">{t('installments')}</label>
                <select id="installments" value={installments} onChange={(e) => setInstallments(e.target.value)} className={commonInputClasses}>
                    <option value="1">{t('withoutInstallments')}</option>
                    {Array.from({ length: 11 }, (_, i) => i + 2).map(num => (
                        <option key={num} value={num}>{num}</option>
                    ))}
                </select>
            </div>
        )}

        {type === 'egreso' && paymentMethod === 'creditCard' && parseInt(installments, 10) > 1 && (
            <div className="md:col-span-1 lg:col-span-2">
                <label htmlFor="billingPeriod" className="block text-sm font-medium text-text-secondary">{t('billingPeriod')}</label>
                <select id="billingPeriod" value={billingPeriod} onChange={(e) => setBillingPeriod(e.target.value)} className={commonInputClasses}>
                    {availableBillingPeriods.map(p => (
                        <option key={p.key} value={p.key}>{p.label}</option>
                    ))}
                </select>
            </div>
        )}
        
        {isSavingTransaction && (
            <div className="md:col-span-2 lg:col-span-5">
                <label htmlFor="goal" className="block text-sm font-medium text-text-secondary">{t('linkGoal')}</label>
                <select id="goal" value={selectedGoalId} onChange={handleGoalChange} className={commonInputClasses} required>
                    <option value="" disabled>{t('selectGoal')}</option>
                    <option value="NEW_GOAL" className="font-bold text-accent">+ {t('createNewGoal')}</option>
                    {goals.map(goal => <option key={goal.id} value={goal.id}>{goal.name}</option>)}
                </select>
            </div>
        )}

        {isDebtTransaction && (
            <div className="md:col-span-2 lg:col-span-5">
                <label htmlFor="debt" className="block text-sm font-medium text-text-secondary">{t('linkDebt')}</label>
                <select id="debt" value={selectedDebtId} onChange={(e) => setSelectedDebtId(e.target.value)} className={commonInputClasses} required>
                    <option value="" disabled>{t('selectDebt')}</option>
                    {debts.map(debt => <option key={debt.id} value={debt.id}>{debt.name}</option>)}
                </select>
            </div>
        )}

        <div className="lg:col-span-5 flex justify-end items-end gap-2 mt-2">
          {editingTransaction && (
              <button 
                type="button" 
                onClick={handleCancel}
                className="w-full md:w-auto px-4 py-2 bg-bg-tertiary text-text-secondary font-semibold rounded-md shadow-sm hover:bg-bg-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring-color"
              >
                  {t('cancel')}
              </button>
          )}
          <button type="submit" className={`w-full md:w-auto px-4 py-2 font-semibold rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring-color ${editingTransaction ? 'bg-orange-500 hover:bg-orange-600 text-white' : 'bg-accent text-accent-foreground hover:bg-accent-hover'}`}>
            {editingTransaction ? t('update') : t('save')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TransactionForm;
