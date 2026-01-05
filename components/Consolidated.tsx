
import React, { useMemo, useState } from 'react';
import type { Transaction, Goal, Debt, PaymentMethod } from '../types';
import ProgressBar from './ProgressBar';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';

interface ConsolidatedProps {
  transactions: Transaction[];
  goals: Goal[];
  debts: Debt[];
}

// --- Summary Card for Income & Expenses ---
const IncomeExpenseSummaryCard: React.FC<{ transactions: Transaction[], selectedYear: string }> = ({ transactions, selectedYear }) => {
    const { t } = useLanguage();
    const { formatCurrency } = useCurrency();

    const MONTH_NAMES_SHORT = [
        t('Ene'), t('Feb'), t('Mar'), t('Abr'), t('May'), t('Jun'),
        t('Jul'), t('Ago'), t('Sep'), t('Oct'), t('Nov'), t('Dic')
    ];

    // Process data for the matrix: Categories (rows) x Months (columns)
    const { categoryData, monthlyTotals } = useMemo(() => {
        const categories: Record<string, number[]> = {};
        const totals = {
            income: new Array(12).fill(0),
            expense: new Array(12).fill(0),
            balance: new Array(12).fill(0)
        };

        transactions
            .filter(t => t.date.startsWith(selectedYear))
            .forEach(t => {
                const monthIndex = parseInt(t.date.split('-')[1], 10) - 1;
                if (monthIndex < 0 || monthIndex > 11) return;

                if (!categories[t.category]) categories[t.category] = new Array(12).fill(0);

                if (t.type === 'ingreso') {
                    categories[t.category][monthIndex] += t.amount;
                    totals.income[monthIndex] += t.amount;
                    totals.balance[monthIndex] += t.amount;
                } else {
                    categories[t.category][monthIndex] -= t.amount; // Negative for expense representation
                    totals.expense[monthIndex] += t.amount; // Keep absolute for total calculation
                    totals.balance[monthIndex] -= t.amount;
                }
            });

        return { categoryData: categories, monthlyTotals: totals };
    }, [transactions, selectedYear]);

    const annualIncome = monthlyTotals.income.reduce((a, b) => a + b, 0);
    const annualExpense = monthlyTotals.expense.reduce((a, b) => a + b, 0);
    const annualBalance = monthlyTotals.balance.reduce((a, b) => a + b, 0);

    return (
        <div className="bg-bg-secondary p-6 rounded-lg shadow-lg">
            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <h2 className="text-xl font-bold text-text-primary">{t('annualMatrix')}</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 text-center">
                 <div className="bg-bg-tertiary p-4 rounded-md">
                    <h3 className="text-sm font-medium text-text-tertiary">{t('totalIncome')}</h3>
                    <p className="text-2xl font-bold mt-1 text-green-600 dark:text-green-400">{formatCurrency(annualIncome)}</p>
                </div>
                <div className="bg-bg-tertiary p-4 rounded-md">
                    <h3 className="text-sm font-medium text-text-tertiary">{t('totalExpenses')}</h3>
                    <p className="text-2xl font-bold mt-1 text-red-600 dark:text-red-400">{formatCurrency(annualExpense)}</p>
                </div>
                <div className="bg-bg-tertiary p-4 rounded-md">
                    <h3 className="text-sm font-medium text-text-tertiary">{t('annualBalance')}</h3>
                    <p className={`text-2xl font-bold mt-1 ${annualBalance >= 0 ? 'text-accent' : 'text-red-600 dark:text-red-400'}`}>{formatCurrency(annualBalance)}</p>
                </div>
            </div>

            <div className="overflow-x-auto pb-2 custom-scrollbar">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-bg-tertiary text-text-secondary text-xs uppercase tracking-wider border-b border-border-color">
                            <th className="p-2 sticky left-0 bg-bg-tertiary z-20 text-left min-w-[120px] border-r border-border-color/50">{t('category')}</th>
                            {MONTH_NAMES_SHORT.map(m => (
                                <th key={m} className="p-2 text-right min-w-[80px]">{m}</th>
                            ))}
                            <th className="p-2 text-right min-w-[100px]">{t('total')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {Object.keys(categoryData).length > 0 ? (
                            Object.entries(categoryData).sort().map(([category, months]: [string, number[]]) => {
                                const rowTotal = months.reduce((a, b) => a + b, 0);
                                return (
                                    <tr key={category} className="border-b border-border-color/50 hover:bg-bg-tertiary transition-colors text-xs">
                                        <td className="p-2 font-medium text-text-primary truncate max-w-[120px] sticky left-0 bg-bg-secondary z-10 border-r border-border-color/50">{t(category)}</td>
                                        {months.map((amount, idx) => (
                                            <td key={idx} className={`p-2 text-right whitespace-nowrap ${amount === 0 ? 'text-text-tertiary' : amount > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                                {amount !== 0 ? formatCurrency(amount) : '-'}
                                            </td>
                                        ))}
                                        <td className={`p-2 text-right font-semibold ${rowTotal >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>{formatCurrency(rowTotal)}</td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr><td colSpan={14} className="p-4 text-center text-text-tertiary text-sm">{t('noTransactions')}</td></tr>
                        )}
                    </tbody>
                    <tfoot className="border-t-2 border-border-color">
                        {/* Total Income */}
                        <tr className="bg-bg-tertiary/50 text-xs">
                            <td className="p-2 sticky left-0 bg-bg-tertiary/90 border-r border-border-color/50 font-semibold">{t('totalIncomeAnnual')}</td>
                            {monthlyTotals.income.map((val, idx) => (
                                <td key={idx} className="p-2 text-right text-green-600 dark:text-green-400">{formatCurrency(val)}</td>
                            ))}
                            <td className="p-2 text-right text-green-600 dark:text-green-400 font-bold">{formatCurrency(annualIncome)}</td>
                        </tr>
                         {/* Total Expense */}
                         <tr className="bg-bg-tertiary/50 text-xs">
                            <td className="p-2 sticky left-0 bg-bg-tertiary/90 border-r border-border-color/50 font-semibold">{t('totalExpenseAnnual')}</td>
                            {monthlyTotals.expense.map((val, idx) => (
                                <td key={idx} className="p-2 text-right text-red-600 dark:text-red-400">{formatCurrency(-val)}</td>
                            ))}
                            <td className="p-2 text-right text-red-600 dark:text-red-400 font-bold">{formatCurrency(-annualExpense)}</td>
                        </tr>
                        {/* Net Balance */}
                        <tr className="bg-bg-secondary font-bold text-sm border-t border-border-color">
                            <td className="p-3 sticky left-0 bg-bg-secondary z-10 border-r border-border-color/50">{t('netBalance')}</td>
                            {monthlyTotals.balance.map((val, idx) => (
                                <td key={idx} className={`p-3 text-right ${val >= 0 ? 'text-accent' : 'text-red-600'}`}>
                                    {formatCurrency(val)}
                                </td>
                            ))}
                            <td className={`p-3 text-right ${annualBalance >= 0 ? 'text-accent' : 'text-red-600'}`}>{formatCurrency(annualBalance)}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
};

// --- Summary Card for Payment Methods ---
const PaymentMethodsSummary: React.FC<{ transactions: Transaction[], selectedYear: string }> = ({ transactions, selectedYear }) => {
    const { t } = useLanguage();
    const { formatCurrency } = useCurrency();

    const stats = useMemo(() => {
        const yearTransactions = transactions.filter(t => t.date.startsWith(selectedYear));
        
        const totalIncome = yearTransactions
            .filter(t => t.type === 'ingreso')
            .reduce((sum, t) => sum + t.amount, 0);

        const expenses = yearTransactions.filter(t => t.type === 'egreso');
        const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);

        const byMethod: Record<string, number> = {};
        expenses.forEach(t => {
            const method = t.paymentMethod || 'unknown';
            byMethod[method] = (byMethod[method] || 0) + t.amount;
        });

        return { totalIncome, totalExpenses, byMethod };
    }, [transactions, selectedYear]);

    const methods = Object.keys(stats.byMethod) as PaymentMethod[];

    return (
        <div className="bg-bg-secondary p-6 rounded-lg shadow-lg">
            <h2 className="text-xl font-bold text-text-primary mb-6">{t('paymentMethodStats')}</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {methods.map(method => {
                    const amount = stats.byMethod[method];
                    const percentageOfTotalExpenses = stats.totalExpenses > 0 ? (amount / stats.totalExpenses) * 100 : 0;
                    const percentageOfIncome = stats.totalIncome > 0 ? (amount / stats.totalIncome) * 100 : 0;

                    return (
                        <div key={method} className="bg-bg-tertiary p-4 rounded-lg border border-border-color">
                             <div className="flex justify-between items-start mb-2">
                                <h3 className="font-bold text-lg capitalize text-text-primary">{t(method)}</h3>
                            </div>
                            <p className="text-2xl font-bold text-text-primary mb-3">{formatCurrency(amount)}</p>
                            
                            <div className="space-y-3">
                                <div>
                                    <div className="flex justify-between text-xs mb-1">
                                        <span className="text-text-secondary">{t('usagePercentage')}</span>
                                        <span className="font-semibold text-text-primary">{percentageOfTotalExpenses.toFixed(1)}%</span>
                                    </div>
                                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                                        <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${Math.min(percentageOfTotalExpenses, 100)}%` }}></div>
                                    </div>
                                </div>
                                
                                <div>
                                    <div className="flex justify-between text-xs mb-1">
                                        <span className="text-text-secondary">{t('incomeImpact')}</span>
                                        <span className="font-semibold text-text-primary">{percentageOfIncome.toFixed(1)}%</span>
                                    </div>
                                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                                        <div className="bg-orange-500 h-1.5 rounded-full" style={{ width: `${Math.min(percentageOfIncome, 100)}%` }}></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
                {methods.length === 0 && (
                     <div className="col-span-full text-center text-text-tertiary py-4">
                        {t('noData')}
                     </div>
                )}
            </div>
        </div>
    );
};

// --- Summary Card for Goals ---
const GoalsSummaryCard: React.FC<{ goals: Goal[] }> = ({ goals }) => {
    const { t } = useLanguage();
    const { formatCurrency } = useCurrency();
    const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
    const totalCurrent = goals.reduce((sum, g) => sum + g.currentAmount, 0);
    const overallPercentage = totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0;

    return (
        <div className="bg-bg-secondary p-6 rounded-lg shadow-lg">
            <h2 className="text-xl font-bold text-text-primary mb-6 text-center">{t('goalsSummary')}</h2>
            <div className="space-y-4 max-w-2xl mx-auto">
                <div className="flex justify-between items-center text-text-primary">
                    <span className="font-medium">{t('activeGoals')}:</span>
                    <span className="font-bold text-lg">{goals.length}</span>
                </div>
                <div className="flex justify-between items-center text-text-primary">
                    <span className="font-medium">{t('totalTarget')}:</span>
                    <span className="font-bold text-lg">{formatCurrency(totalTarget)}</span>
                </div>
                 <div className="flex justify-between items-center text-green-600 dark:text-green-400">
                    <span className="font-medium">{t('totalSaved')}:</span>
                    <span className="font-bold text-lg">{formatCurrency(totalCurrent)}</span>
                </div>
                <div className="pt-4">
                    <div className="flex justify-between items-baseline mb-2">
                        <h3 className="font-semibold text-text-primary">{t('generalProgress')}</h3>
                        <span className="text-sm font-semibold text-accent">{overallPercentage.toFixed(1)}%</span>
                    </div>
                    <ProgressBar percentage={overallPercentage} isIncome={true} />
                </div>
            </div>
        </div>
    );
};

// --- Detail Card for a single Goal ---
const GoalDetailCard: React.FC<{ goal: Goal }> = ({ goal }) => {
    const { formatCurrency } = useCurrency();
    const percentage = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
    
    return (
        <div className="bg-bg-secondary p-5 rounded-lg shadow-md space-y-3">
            <div className="flex justify-between items-baseline">
                <h3 className="font-bold text-lg text-text-primary">{goal.name}</h3>
                <span className="text-sm font-semibold text-accent">{percentage.toFixed(1)}%</span>
            </div>
            <ProgressBar percentage={percentage} isIncome={true} />
            <div className="flex justify-between items-baseline text-sm text-text-secondary">
                <span>{formatCurrency(goal.currentAmount)}</span>
                <span className="font-semibold">{formatCurrency(goal.targetAmount)}</span>
            </div>
        </div>
    )
}

// --- Summary Card for Debts ---
const DebtsSummaryCard: React.FC<{ debts: Debt[] }> = ({ debts }) => {
    const { t } = useLanguage();
    const { formatCurrency } = useCurrency();
    const totalDebt = debts.reduce((sum, d) => sum + d.totalAmount, 0);
    const totalPaid = debts.reduce((sum, d) => sum + d.amountPaid, 0);
    const totalRemaining = totalDebt - totalPaid;
    const overallPercentage = totalDebt > 0 ? (totalPaid / totalDebt) * 100 : 0;

    return (
        <div className="bg-bg-secondary p-6 rounded-lg shadow-lg">
             <h2 className="text-xl font-bold text-text-primary mb-6 text-center">{t('debtsSummary')}</h2>
             <div className="space-y-4 max-w-2xl mx-auto">
                <div className="flex justify-between items-center text-text-primary">
                    <span className="font-medium">{t('activeDebts')}:</span>
                    <span className="font-bold text-lg">{debts.length}</span>
                </div>
                <div className="flex justify-between items-center text-text-primary">
                    <span className="font-medium">{t('totalDebtAmount')}:</span>
                    <span className="font-bold text-lg">{formatCurrency(totalDebt)}</span>
                </div>
                 <div className="flex justify-between items-center text-green-600 dark:text-green-400">
                    <span className="font-medium">{t('totalPaid')}:</span>
                    <span className="font-bold text-lg">{formatCurrency(totalPaid)}</span>
                </div>
                <div className="flex justify-between items-center text-red-600 dark:text-red-400">
                    <span className="font-medium">{t('pendingBalance')}:</span>
                    <span className="font-bold text-lg">{formatCurrency(totalRemaining)}</span>
                </div>
                <div className="pt-4">
                    <div className="flex justify-between items-baseline mb-2">
                        <h3 className="font-semibold text-text-primary">{t('generalPaymentProgress')}</h3>
                        <span className="text-sm font-semibold text-accent">{overallPercentage.toFixed(1)}%</span>
                    </div>
                    <ProgressBar percentage={overallPercentage} isIncome={true} />
                </div>
            </div>
        </div>
    );
};

// --- Detail Card for a single Debt ---
const DebtDetailCard: React.FC<{ debt: Debt }> = ({ debt }) => {
    const { t } = useLanguage();
    const { formatCurrency } = useCurrency();
    const percentage = debt.totalAmount > 0 ? (debt.amountPaid / debt.totalAmount) * 100 : 0;
    const remaining = debt.totalAmount - debt.amountPaid;
    
    return (
        <div className="bg-bg-secondary p-5 rounded-lg shadow-md space-y-4">
            <div className="flex justify-between items-baseline">
                <h3 className="font-bold text-lg text-text-primary">{debt.name}</h3>
                <span className="text-xs font-medium bg-accent/10 text-accent dark:bg-accent/20 px-2 py-1 rounded-full capitalize">{t(debt.category)}</span>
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
        </div>
    )
}


// --- Main Consolidated Component ---
const Consolidated: React.FC<ConsolidatedProps> = ({ transactions, goals, debts }) => {
    const { t } = useLanguage();
    const [selectedView, setSelectedView] = useState('income_expense');

    const availableYears = useMemo(() => {
        const years = new Set(transactions.map(t => t.date.slice(0, 4)));
        if (!years.has(new Date().getFullYear().toString())) {
          years.add(new Date().getFullYear().toString());
        }
        return Array.from(years).sort().reverse();
    }, [transactions]);
    const [selectedYear, setSelectedYear] = useState(availableYears[0] || new Date().getFullYear().toString());

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex flex-wrap justify-between items-center gap-4">
                <h1 className="text-3xl font-bold text-text-primary">{t('generalConsolidated')}</h1>
                <div className="flex items-center gap-4">
                     <div className="flex items-center space-x-2">
                        <label htmlFor="year-selector" className="text-sm font-medium text-text-secondary">{t('year')}:</label>
                        <select
                            id="year-selector"
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(e.target.value)}
                            className="bg-bg-tertiary border border-border-color rounded-md px-3 py-1 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring-color text-text-primary"
                        >
                            {availableYears.map(year => <option key={year} value={year}>{year}</option>)}
                        </select>
                    </div>
                     <div className="flex items-center space-x-2">
                        <label htmlFor="view-selector" className="text-sm font-medium text-text-secondary">{t('view')}:</label>
                        <select 
                            id="view-selector" 
                            value={selectedView} 
                            onChange={(e) => setSelectedView(e.target.value)} 
                            className="bg-bg-tertiary border border-border-color rounded-md px-3 py-1 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring-color text-text-primary"
                        >
                            <option value="income_expense">{t('incomeExpense')}</option>
                            <option value="goals">{t('goalsSavings')}</option>
                            <option value="debts">{t('debts')}</option>
                        </select>
                    </div>
                </div>
            </div>
            
            <div className="mt-6">
                {selectedView === 'income_expense' && (
                    <div className="space-y-8">
                        <IncomeExpenseSummaryCard transactions={transactions} selectedYear={selectedYear} />
                        <PaymentMethodsSummary transactions={transactions} selectedYear={selectedYear} />
                    </div>
                )}
                
                {selectedView === 'goals' && (
                    <div className="space-y-8">
                        <GoalsSummaryCard goals={goals} />
                        <div className="mt-8">
                            <h3 className="text-xl font-bold text-text-primary mb-4 text-center md:text-left">{t('goalsDetail')}</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {goals.map(goal => (
                                    <GoalDetailCard key={goal.id} goal={goal} />
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {selectedView === 'debts' && (
                     <div className="space-y-8">
                        <DebtsSummaryCard debts={debts} />
                        <div className="mt-8">
                            <h3 className="text-xl font-bold text-text-primary mb-4 text-center md:text-left">{t('debtsDetail')}</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {debts.map(debt => (
                                    <DebtDetailCard key={debt.id} debt={debt} />
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Consolidated;
