
import React, { useState, useEffect } from 'react';
import type { Budget } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';

interface BudgetPlannerProps {
  currentBudget: Budget;
  onSave: (newBudget: Budget) => void;
  period: string;
}

const expenseCategories = [
    "Ahorro", "Casa", "Comida", "Familia", "Transporte", "Viajes", "Deudas", "Salud",
    "Suscripciones", "Gastos Anuales", "Cuidado Personal", "Entretenimiento", "Tarjeta de Crédito", "Otros"
];
const incomeCategories = ["Salario", "Ingresos Extra"];

const BudgetPlanner: React.FC<BudgetPlannerProps> = ({ currentBudget, onSave, period }) => {
  const { t } = useLanguage();
  const { formatCurrency, currencySymbol } = useCurrency();
  const [formData, setFormData] = useState<Budget>(currentBudget);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    setFormData(currentBudget);
    setIsDirty(false);
  }, [currentBudget, period]);

  const handleChange = (category: string, value: string) => {
    const numValue = value === '' ? 0 : parseInt(value, 10);
    setFormData(prev => ({
      ...prev,
      [category]: isNaN(numValue) ? 0 : numValue
    }));
    setIsDirty(true);
  };

  const handleSave = () => {
    onSave(formData);
    setIsDirty(false);
    alert(t('budgetSaved'));
  };

  const handleClear = () => {
      setFormData({});
      setIsDirty(true);
  };

  const totalIncome = incomeCategories.reduce((sum, cat) => sum + (formData[cat] || 0), 0);
  const totalExpenses = expenseCategories.reduce((sum, cat) => sum + (formData[cat] || 0), 0);
  const projectedBalance = totalIncome - totalExpenses;

  const commonInputClasses = "w-full px-3 py-2 border border-border-color rounded-md shadow-sm focus:outline-none focus:ring-ring-color focus:border-ring-color bg-bg-tertiary text-text-primary text-right";

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center bg-bg-secondary p-6 rounded-lg shadow-md border-l-4 border-accent">
        <div>
             <h2 className="text-xl font-bold text-text-primary">{t('budgetPlanner')}</h2>
             <p className="text-text-secondary">{t('budgetDesc')} <span className="font-bold">{period}</span></p>
        </div>
        <div className="text-right">
             <p className="text-sm text-text-tertiary">{t('projectedBalance')}</p>
             <p className={`text-2xl font-bold ${projectedBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(projectedBalance)}
             </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Income Section */}
        <div className="bg-bg-secondary p-6 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-text-primary mb-4 flex items-center text-green-600">
                <span className="mr-2">💰</span> {t('expectedIncome')}
            </h3>
            <div className="space-y-4">
                {incomeCategories.map(cat => (
                    <div key={cat} className="grid grid-cols-2 items-center gap-4">
                        <label className="text-sm font-medium text-text-secondary">{t(cat)}</label>
                        <div className="relative">
                             <span className="absolute left-3 top-2 text-text-tertiary">{currencySymbol}</span>
                             <input 
                                type="number" 
                                value={formData[cat] ?? ''} 
                                onChange={(e) => handleChange(cat, e.target.value)}
                                className={commonInputClasses}
                                placeholder="0"
                             />
                        </div>
                    </div>
                ))}
                <div className="border-t border-border-color pt-4 mt-4 flex justify-between items-center font-bold text-text-primary">
                    <span>{t('totalIncomeLabel')}</span>
                    <span className="text-green-600">{formatCurrency(totalIncome)}</span>
                </div>
            </div>
        </div>

        {/* Expenses Section */}
        <div className="bg-bg-secondary p-6 rounded-lg shadow-md">
             <h3 className="text-lg font-semibold text-text-primary mb-4 flex items-center text-red-600">
                <span className="mr-2">💸</span> {t('budgetedExpenses')}
            </h3>
            <div className="space-y-4">
                {expenseCategories.map(cat => (
                    <div key={cat} className="grid grid-cols-2 items-center gap-4">
                        <label className="text-sm font-medium text-text-secondary">{t(cat)}</label>
                        <div className="relative">
                             <span className="absolute left-3 top-2 text-text-tertiary">{currencySymbol}</span>
                             <input 
                                type="number" 
                                value={formData[cat] ?? ''} 
                                onChange={(e) => handleChange(cat, e.target.value)}
                                className={commonInputClasses}
                                placeholder="0"
                             />
                        </div>
                    </div>
                ))}
                <div className="border-t border-border-color pt-4 mt-4 flex justify-between items-center font-bold text-text-primary">
                    <span>{t('totalExpensesLabel')}</span>
                    <span className="text-red-600">{formatCurrency(totalExpenses)}</span>
                </div>
            </div>
        </div>
      </div>

      <div className="flex justify-end sticky bottom-4 bg-bg-primary/90 p-4 backdrop-blur-sm rounded-lg border border-border-color shadow-lg gap-4 z-20">
        <button
            type="button"
            onClick={handleClear}
            className="px-6 py-3 rounded-md font-bold text-red-600 border border-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
        >
            {t('clearAll')}
        </button>
        <button 
            type="button"
            onClick={handleSave}
            disabled={!isDirty}
            className={`px-8 py-3 rounded-md font-bold text-white shadow-md transition-all transform hover:-translate-y-0.5 focus:ring-2 focus:ring-offset-2 focus:ring-ring-color ${isDirty ? 'bg-accent hover:bg-accent-hover' : 'bg-gray-400 cursor-not-allowed'}`}
        >
            {isDirty ? t('saveChanges') : t('noChanges')}
        </button>
      </div>
    </div>
  );
};

export default BudgetPlanner;
