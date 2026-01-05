
import { useState, useMemo } from 'react';
import type { Transaction, Budget, Goal, Debt, Asset, BudgetVsActualItem, ChartDataItem, Summary, Placement } from '../types';

// --- Helper Functions ---
const getCurrentPeriod = () => new Date().toISOString().slice(0, 7); // YYYY-MM

// --- Initial Mock Data ---
const initialTransactions: Transaction[] = [
  // Octubre 2023
  { id: 't1', description: 'Salario', amount: 1800000, date: '2023-10-05', type: 'ingreso', category: 'Salario' },
  { id: 't2', description: 'Supermercado Lider', amount: 150000, date: '2023-10-07', type: 'egreso', category: 'Comida', paymentMethod: 'debitCard' },
  { id: 't3', description: 'Arriendo Depto', amount: 550000, date: '2023-10-01', type: 'egreso', category: 'Casa', paymentMethod: 'transfer' },
  { id: 't4', description: 'Cuenta VTR', amount: 45000, date: '2023-10-10', type: 'egreso', category: 'Suscripciones', paymentMethod: 'creditCard' },
  { id: 't5', description: 'Salida a cenar', amount: 60000, date: '2023-10-12', type: 'egreso', category: 'Entretenimiento', paymentMethod: 'cash' },
  { id: 't6', description: 'Proyecto Freelance', amount: 250000, date: '2023-10-15', type: 'ingreso', category: 'Ingresos Extra' },
  { id: 't7', description: 'Bencina Copec', amount: 50000, date: '2023-10-18', type: 'egreso', category: 'Transporte', paymentMethod: 'debitCard' },
];

const initialBudget: { [period: string]: Budget } = {
  '2023-10': {
    'Salario': 1800000,
    'Ingresos Extra': 200000,
    'Comida': 200000,
    'Casa': 550000,
    'Transporte': 80000,
    'Suscripciones': 50000,
    'Entretenimiento': 150000,
    'Ahorro': 300000,
  }
};

const initialGoals: Goal[] = [
  { id: 'g1', name: 'Fondo de Emergencia', targetAmount: 3000000, currentAmount: 1800000 },
];

const initialDebts: Debt[] = [
    { id: 'd1', name: 'Crédito Automotriz', category: 'auto', totalAmount: 12000000, amountPaid: 7500000, status: 'active' },
]

const initialAssets: Asset[] = [
    { id: 'a3', name: 'Cuenta Corriente', amount: 2500000, type: 'manual' },
]

const incomeCategories = ['Salario', 'Ingresos Extra'];

export const useFinanceData = () => {
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [budget, setBudget] = useState<{ [period: string]: Budget }>(initialBudget);
  const [goals, setGoals] = useState<Goal[]>(initialGoals);
  const [debts, setDebts] = useState<Debt[]>(initialDebts);
  const [assets, setAssets] = useState<Asset[]>(initialAssets);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<string>(getCurrentPeriod());

  const addTransaction = (transaction: Omit<Transaction, 'id'>) => {
    const newTransaction: Transaction = {
      ...transaction,
      id: `t${Date.now()}${Math.random().toString(36).substr(2, 5)}`,
    };
    setTransactions(prev => [...prev, newTransaction]);

    if (newTransaction.type === 'egreso' && newTransaction.category === 'Ahorro' && newTransaction.goalId) {
      setGoals(prevGoals => 
        prevGoals.map(goal => goal.id === newTransaction.goalId ? { ...goal, currentAmount: goal.currentAmount + newTransaction.amount } : goal)
      );
    }

    if (newTransaction.type === 'egreso' && newTransaction.category === 'Deudas' && newTransaction.debtId) {
        setDebts(prevDebts => 
            prevDebts.map(debt => debt.id === newTransaction.debtId ? { ...debt, amountPaid: debt.amountPaid + newTransaction.amount } : debt)
        );
    }
  };

  const addPlacement = (placement: Omit<Placement, 'id'>) => {
    const newPlacement: Placement = {
      ...placement,
      id: `pl-${Date.now()}`
    };
    setPlacements(prev => [...prev, newPlacement]);
  };

  const deletePlacement = (id: string) => {
    setPlacements(prev => prev.filter(p => p.id !== id));
  };

  const restoreTransaction = (transaction: Transaction) => {
      setTransactions(prev => [...prev, transaction]);
      if (transaction.type === 'egreso' && transaction.category === 'Ahorro' && transaction.goalId) {
          setGoals(prevGoals => prevGoals.map(goal => goal.id === transaction.goalId ? { ...goal, currentAmount: goal.currentAmount + transaction.amount } : goal));
      }
      if (transaction.type === 'egreso' && transaction.category === 'Deudas' && transaction.debtId) {
          setDebts(prevDebts => prevDebts.map(debt => debt.id === transaction.debtId ? { ...debt, amountPaid: debt.amountPaid + transaction.amount } : debt));
      }
  };

  const updateTransaction = (updatedTransaction: Transaction) => {
    setTransactions(prevTransactions => {
        const oldTransaction = prevTransactions.find(t => t.id === updatedTransaction.id);
        if (!oldTransaction) return prevTransactions;

        if (oldTransaction.type === 'egreso' && oldTransaction.category === 'Ahorro' && oldTransaction.goalId) {
            setGoals(prevGoals => prevGoals.map(goal => goal.id === oldTransaction.goalId ? { ...goal, currentAmount: Math.max(0, goal.currentAmount - oldTransaction.amount) } : goal));
        }
        if (oldTransaction.type === 'egreso' && oldTransaction.category === 'Deudas' && oldTransaction.debtId) {
            setDebts(prevDebts => prevDebts.map(debt => debt.id === oldTransaction.debtId ? { ...debt, amountPaid: Math.max(0, debt.amountPaid - oldTransaction.amount) } : debt));
        }

        if (updatedTransaction.type === 'egreso' && updatedTransaction.category === 'Ahorro' && updatedTransaction.goalId) {
            setGoals(prevGoals => prevGoals.map(goal => goal.id === updatedTransaction.goalId ? { ...goal, currentAmount: goal.currentAmount + updatedTransaction.amount } : goal));
        }
        if (updatedTransaction.type === 'egreso' && updatedTransaction.category === 'Deudas' && updatedTransaction.debtId) {
             setDebts(prevDebts => prevDebts.map(debt => debt.id === updatedTransaction.debtId ? { ...debt, amountPaid: debt.amountPaid + updatedTransaction.amount } : debt));
        }

        return prevTransactions.map(t => t.id === updatedTransaction.id ? updatedTransaction : t);
    });
  };

  const deleteTransaction = (id: string) => {
    setTransactions(currentTransactions => {
        const tr = currentTransactions.find(t => t.id === id);
        if (tr) {
            if (tr.type === 'egreso' && tr.category === 'Ahorro' && tr.goalId) {
                setGoals(prevGoals => prevGoals.map(goal => goal.id === tr.goalId ? { ...goal, currentAmount: Math.max(0, goal.currentAmount - tr.amount) } : goal));
            }
            if (tr.type === 'egreso' && tr.category === 'Deudas' && tr.debtId) {
                setDebts(prevDebts => prevDebts.map(debt => debt.id === tr.debtId ? { ...debt, amountPaid: Math.max(0, debt.amountPaid - tr.amount) } : debt));
            }
            return currentTransactions.filter(t => t.id !== id);
        }
        return currentTransactions;
    });
  };

  const addGoal = (goal: Omit<Goal, 'id'>) => {
    const id = `g${Date.now()}`;
    setGoals(prev => [...prev, { ...goal, id }]);
    return id;
  };

  const updateGoal = (updatedGoal: Goal) => {
      setGoals(prev => prev.map(g => g.id === updatedGoal.id ? updatedGoal : g));
  };

  const deleteGoal = (id: string) => {
      setGoals(prev => prev.filter(g => g.id !== id));
      setTransactions(prev => prev.map(t => t.goalId === id ? { ...t, goalId: undefined } : t));
  };

  const restoreGoal = (goal: Goal, relatedTransactionIds: string[]) => {
      setGoals(prev => [...prev, goal]);
      if (relatedTransactionIds?.length > 0) {
          setTransactions(prev => prev.map(t => relatedTransactionIds.includes(t.id) ? { ...t, goalId: goal.id } : t));
      }
  };

  const addDebt = (debt: Omit<Debt, 'id' | 'status'>) => {
    const newDebt: Debt = { ...debt, id: `d${Date.now()}`, status: 'active' };
    setDebts(prev => [...prev, newDebt]);
  };

  const deleteDebt = (id: string) => {
      setDebts(prev => prev.filter(d => d.id !== id));
      setTransactions(prev => prev.map(t => t.debtId === id ? { ...t, debtId: undefined } : t));
  };

  const restoreDebt = (debt: Debt, relatedTransactionIds: string[]) => {
      setDebts(prev => [...prev, debt]);
      if (relatedTransactionIds?.length > 0) {
          setTransactions(prev => prev.map(t => relatedTransactionIds.includes(t.id) ? { ...t, debtId: debt.id } : t));
      }
  };

  const archiveDebt = (debtId: string) => {
      setDebts(prevDebts => prevDebts.map(debt => debt.id === debtId ? { ...debt, status: 'paid' } : debt));
  }

  const addAsset = (asset: Omit<Asset, 'id'>) => {
      setAssets(prev => [...prev, { ...asset, id: `as${Date.now()}` }]);
  };
  
  const updateAsset = (updatedAsset: Asset) => {
      setAssets(prev => prev.map(a => a.id === updatedAsset.id ? updatedAsset : a));
  };

  const deleteAsset = (id: string) => {
      setAssets(prev => prev.filter(a => a.id !== id));
  };

  const restoreAsset = (asset: Asset) => {
      setAssets(prev => [...prev, asset]);
  };

  const updateBudget = (period: string, newBudget: Budget) => {
    setBudget(prev => ({ ...prev, [period]: newBudget }));
  };

  const resetApp = () => {
      setTransactions([]);
      setBudget({});
      setGoals([]);
      setDebts([]);
      setAssets([]);
      setPlacements([]);
  };

  const availableYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const years = [];
    
    // Show current year and the next 3 years only
    for (let i = 0; i <= 3; i++) {
        years.push((currentYear + i).toString());
    }

    return years;
  }, []);

  const filteredTransactions = useMemo(() => {
    return transactions
        .filter(t => t.date.startsWith(selectedPeriod))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, selectedPeriod]);

  const budgetForCurrentPeriod: Budget = useMemo(() => {
    return budget[selectedPeriod] || {};
  }, [budget, selectedPeriod]);

  const summary: Summary = useMemo(() => {
    const income = filteredTransactions.filter(t => t.type === 'ingreso').reduce((sum, t) => sum + t.amount, 0);
    const expenses = filteredTransactions.filter(t => t.type === 'egreso').reduce((sum, t) => sum + t.amount, 0);
    const budgetedIncome = Object.entries(budgetForCurrentPeriod).filter(([category]) => incomeCategories.includes(category)).reduce((sum, [, amount]) => sum + amount, 0);
    const budgetedExpenses = Object.entries(budgetForCurrentPeriod).filter(([category]) => !incomeCategories.includes(category) && category !== 'Ahorro').reduce((sum, [, amount]) => sum + amount, 0);
    return { income, expenses, budgetedIncome, budgetedExpenses, saved: income - expenses };
  }, [filteredTransactions, budgetForCurrentPeriod]);

  const budgetVsActual: BudgetVsActualItem[] = useMemo(() => {
    return Object.entries(budgetForCurrentPeriod).map(([category, budgeted]) => {
      const actual = filteredTransactions.filter(t => t.category === category).reduce((sum, t) => sum + t.amount, 0);
      const fulfillment = budgeted > 0 ? (actual / budgeted) * 100 : 0;
      return { category, budgeted, actual, fulfillment, isIncome: incomeCategories.includes(category) };
    });
  }, [filteredTransactions, budgetForCurrentPeriod]);

  const chartData: ChartDataItem[] = useMemo(() => {
    return budgetVsActual.filter(item => !item.isIncome && item.actual > 0).map(item => ({ name: item.category, value: item.actual }));
  }, [budgetVsActual]);

  return {
    transactions,
    filteredTransactions,
    addTransaction,
    restoreTransaction,
    updateTransaction,
    deleteTransaction,
    summary,
    budgetVsActual,
    chartData,
    goals,
    addGoal,
    updateGoal,
    deleteGoal,
    restoreGoal,
    debts,
    addDebt,
    deleteDebt,
    restoreDebt,
    archiveDebt,
    assets,
    addAsset,
    updateAsset,
    deleteAsset,
    restoreAsset,
    placements,
    addPlacement,
    deletePlacement,
    resetApp,
    selectedPeriod,
    setSelectedPeriod,
    availableYears,
    budgetForCurrentPeriod,
    updateBudget,
  };
};
