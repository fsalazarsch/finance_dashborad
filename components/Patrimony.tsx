
import React, { useState, useRef, useEffect } from 'react';
import type { Asset, Debt, Goal } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';

interface PatrimonyProps {
    assets: Asset[];
    debts: Debt[];
    goals: Goal[];
    addAsset: (asset: Omit<Asset, 'id'>) => void;
    updateAsset: (asset: Asset) => void;
    deleteAsset: (id: string) => void;
    addGoal: (goal: Omit<Goal, 'id'>) => void;
    updateGoal: (goal: Goal) => void;
    deleteGoal: (id: string) => void;
}

const Patrimony: React.FC<PatrimonyProps> = ({ assets, debts, goals, addAsset, updateAsset, deleteAsset, addGoal, updateGoal, deleteGoal }) => {
    const { t } = useLanguage();
    const { formatCurrency } = useCurrency();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formType, setFormType] = useState<'asset' | 'goal'>('asset');
    
    // Savings Button Dropdown State
    const [isSavingsDropdownOpen, setIsSavingsDropdownOpen] = useState(false);
    const savingsDropdownRef = useRef<HTMLDivElement>(null);

    // Asset Form State
    const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
    const [assetType, setAssetType] = useState<'manual' | 'stock' | 'vehicle' | 'realEstate'>('manual');
    const [name, setName] = useState('');
    const [amount, setAmount] = useState('');
    const [assetCurrency, setAssetCurrency] = useState<'CLP' | 'USD' | 'EUR' | 'UF'>('CLP');
    
    // Stock specific fields
    const [symbol, setSymbol] = useState('');
    const [quantity, setQuantity] = useState('');
    const [unitPrice, setUnitPrice] = useState('');
    const [isFetchingPrice, setIsFetchingPrice] = useState(false);

    // Goal Form State
    const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
    const [goalName, setGoalName] = useState('');
    const [goalTarget, setGoalTarget] = useState('');
    const [goalCurrent, setGoalCurrent] = useState('');
    const [goalProfitability, setGoalProfitability] = useState('');
    const [goalProfitabilityUrl, setGoalProfitabilityUrl] = useState('');
    const [isFetchingProfitability, setIsFetchingProfitability] = useState(false);
    
    // Updating state for simulated fetch
    const [updatingAssetId, setUpdatingAssetId] = useState<string | null>(null);

    const manualAssetsTotal = assets.reduce((sum, asset) => sum + asset.amount, 0);
    const liquidSavingsTotal = goals.reduce((sum, goal) => sum + goal.currentAmount, 0);
    
    const totalAssets = manualAssetsTotal + liquidSavingsTotal;

    // Use remaining amount of active debts for liabilities calculation
    const totalLiabilities = debts
        .filter(d => d.status === 'active')
        .reduce((sum, d) => sum + (d.totalAmount - d.amountPaid), 0);
    
    const netWorth = totalAssets - totalLiabilities;

    // Handle click outside to close dropdown
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (savingsDropdownRef.current && !savingsDropdownRef.current.contains(event.target as Node)) {
                setIsSavingsDropdownOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [savingsDropdownRef]);
    
    // Helper function to fetch stock price or exchange rate
    const fetchFinanceData = async (symbolToFetch: string): Promise<number | null> => {
        try {
            // Use CORS Proxy to access Yahoo Finance API
            const response = await fetch(`https://corsproxy.io/?https://query1.finance.yahoo.com/v8/finance/chart/${symbolToFetch}`);
            
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }

            const data = await response.json();
            const result = data?.chart?.result?.[0];
            
            if (result && result.meta && result.meta.regularMarketPrice !== undefined) {
                return result.meta.regularMarketPrice;
            } else {
                 return null;
            }
        } catch (error) {
            console.error("Error fetching finance data:", error);
            return null;
        }
    };

    const fetchStockPrice = async (symbolToFetch: string) => {
        // Append .SN for Santiago Stock Exchange if not present (simple heuristic)
        const symbolToQuery = symbolToFetch.toUpperCase().endsWith('.SN') 
            ? symbolToFetch.toUpperCase() 
            : `${symbolToFetch.toUpperCase()}.SN`;
        
        return fetchFinanceData(symbolToFetch.toUpperCase());
    }

    const fetchExchangeRate = async (fromCurrency: 'USD' | 'EUR'): Promise<number> => {
        const symbol = fromCurrency === 'USD' ? 'CLP=X' : 'EURCLP=X';
        const rate = await fetchFinanceData(symbol);
        return rate || 1; // Fallback to 1 if fail
    }

    // Fetch UF Value from mindicador.cl
    const fetchUFValue = async (): Promise<number | null> => {
        try {
            const response = await fetch('https://mindicador.cl/api/uf');
            if (!response.ok) throw new Error('Failed to fetch UF');
            const data = await response.json();
            // Data structure: { ..., serie: [{ fecha: "...", valor: 37500.5 }, ... ] }
            return data.serie && data.serie.length > 0 ? data.serie[0].valor : null;
        } catch (error) {
            console.error("Error fetching UF:", error);
            return null;
        }
    };
    
    // Fetch Profitability from URL (scraping helper)
    const fetchProfitabilityFromUrl = async (url: string): Promise<number | null> => {
        try {
            // Add protocol if missing
            let targetUrl = url;
            if (!targetUrl.startsWith('http')) {
                targetUrl = `https://${targetUrl}`;
            }

            const response = await fetch(`https://corsproxy.io/?${targetUrl}`);
            const html = await response.text();
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');

            // Strategy 1: Specific class provided by user request
            const cell = doc.querySelector('td.table-layout-cel');
            if (cell && cell.textContent && cell.textContent.includes('%')) {
                 const match = cell.textContent.match(/(\d+[.,]\d+)\s*%/);
                 if (match) return parseFloat(match[1].replace(',', '.'));
            }

            // Strategy 2: Generic search for percentage in table cells
            const tds = Array.from(doc.querySelectorAll('td'));
            for (const td of tds) {
                 if (td.textContent && td.textContent.includes('%')) {
                     const match = td.textContent.match(/(\d+[.,]\d+)\s*%/);
                     if (match) return parseFloat(match[1].replace(',', '.'));
                 }
            }
            return null;
        } catch (e) {
            console.error("Error fetching profitability:", e);
            return null;
        }
    }

    const handleFetchProfitability = async () => {
        if (!goalProfitabilityUrl) return;
        setIsFetchingProfitability(true);
        const value = await fetchProfitabilityFromUrl(goalProfitabilityUrl);
        setIsFetchingProfitability(false);
        if (value !== null) {
            setGoalProfitability(value.toString());
            alert(`${t('profitabilityFound')} ${value}%`);
        } else {
            alert(t('profitabilityError'));
        }
    }

    const handleAssetSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        let assetData: Partial<Asset> = {};

        if (assetType === 'manual') {
            if (!name || !amount) return;
            
            let finalAmount = parseFloat(amount);
            let inputAmount = parseFloat(amount);
            
            if (assetCurrency !== 'CLP' && assetCurrency !== 'UF') {
                setIsFetchingPrice(true);
                const rate = await fetchExchangeRate(assetCurrency);
                finalAmount = inputAmount * rate;
                setIsFetchingPrice(false);
            }

            assetData = {
                name,
                amount: finalAmount,
                type: 'manual',
                originalCurrency: assetCurrency as any,
                originalAmount: inputAmount,
            };

        } else if (assetType === 'stock') {
            // Logic for Stock
            if (!name || !symbol || !quantity) return;
            
            setIsFetchingPrice(true);
            
            // Adjust symbol based on currency if user didn't type extension
            let finalSymbol = symbol.toUpperCase();
            if (assetCurrency === 'CLP' && !finalSymbol.includes('.')) {
                finalSymbol += '.SN';
            }

            const fetchedPrice = await fetchStockPrice(finalSymbol);
            
            if (fetchedPrice !== null) {
                const qty = parseFloat(quantity);
                let rate = 1;
                
                if (assetCurrency !== 'CLP' && assetCurrency !== 'UF') {
                    rate = await fetchExchangeRate(assetCurrency);
                }

                const totalValueInOriginalCurrency = qty * fetchedPrice;
                const totalValueInCLP = totalValueInOriginalCurrency * rate;

                assetData = {
                    name,
                    type: 'stock',
                    symbol: finalSymbol,
                    quantity: qty,
                    unitPrice: fetchedPrice,
                    originalCurrency: assetCurrency as any,
                    amount: totalValueInCLP
                };
                setIsFetchingPrice(false);
            } else {
                setIsFetchingPrice(false);
                alert(t('symbolNotFound'));
                return;
            }
        } else if (assetType === 'vehicle') {
            if (!name || !amount) return;
            const price = parseFloat(amount);
            
            assetData = {
                name,
                type: 'vehicle',
                amount: price,
            };
        } else if (assetType === 'realEstate') {
            if (!name || !amount) return;
            setIsFetchingPrice(true);
            
            const ufValue = parseFloat(amount);
            const currentUF = await fetchUFValue();

            if (currentUF) {
                const totalCLP = ufValue * currentUF;
                assetData = {
                    name,
                    type: 'realEstate',
                    amount: totalCLP,
                    originalCurrency: 'UF',
                    originalAmount: ufValue
                };
                setIsFetchingPrice(false);
            } else {
                setIsFetchingPrice(false);
                alert(t('errorFetchingUF'));
                return;
            }
        }

        if (editingAssetId) {
            updateAsset({
                ...assetData,
                id: editingAssetId
            } as Asset);
        } else {
            addAsset(assetData as Omit<Asset, 'id'>);
        }

        handleCancel();
    };

    const handleGoalSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!goalName || !goalTarget) return;

        const goalData = {
            name: goalName,
            targetAmount: parseFloat(goalTarget),
            currentAmount: goalCurrent ? parseFloat(goalCurrent) : 0,
            profitability: goalProfitability ? parseFloat(goalProfitability) : undefined,
            profitabilityUrl: goalProfitabilityUrl || undefined,
        };

        if (editingGoalId) {
            updateGoal({
                id: editingGoalId,
                ...goalData
            });
        } else {
            addGoal(goalData);
        }

        handleCancel();
    };
    
    // Updates existing asset price or exchange rate
    const handleUpdateAssetValue = async (asset: Asset) => {
        setUpdatingAssetId(asset.id);
        
        if (asset.type === 'stock' && asset.symbol) {
             const newPrice = await fetchStockPrice(asset.symbol);
             if (newPrice !== null) {
                 const qty = asset.quantity || 0;
                 let newAmountCLP = 0;
                 
                 if (asset.originalCurrency && asset.originalCurrency !== 'CLP' && asset.originalCurrency !== 'UF') {
                     const rate = await fetchExchangeRate(asset.originalCurrency);
                     newAmountCLP = qty * newPrice * rate;
                 } else {
                     newAmountCLP = qty * newPrice;
                 }

                 updateAsset({
                    ...asset,
                    unitPrice: newPrice,
                    amount: newAmountCLP
                });
                alert(t('stockValuesUpdated'));
             } else {
                 alert(t('errorFetchingStock'));
             }
        } else if (asset.type === 'manual' && asset.originalCurrency && asset.originalCurrency !== 'CLP') {
             const rate = await fetchExchangeRate(asset.originalCurrency as 'USD' | 'EUR');
             if (rate) {
                 const newAmount = (asset.originalAmount || 0) * rate;
                 updateAsset({
                     ...asset,
                     amount: newAmount
                 });
                 alert(t('stockValuesUpdated'));
             } else {
                 alert(t('errorFetchingStock'));
             }
        } else if (asset.type === 'realEstate' && asset.originalCurrency === 'UF') {
             const currentUF = await fetchUFValue();
             if (currentUF) {
                 const newAmount = (asset.originalAmount || 0) * currentUF;
                 updateAsset({
                     ...asset,
                     amount: newAmount
                 });
                 alert(t('stockValuesUpdated'));
             } else {
                 alert(t('errorFetchingUF'));
             }
        }
        
        setUpdatingAssetId(null);
    };

    const handleUpdateGoalProfitability = async (goal: Goal) => {
        if (!goal.profitabilityUrl) return;
        setUpdatingAssetId(goal.id);
        const newValue = await fetchProfitabilityFromUrl(goal.profitabilityUrl);
        setUpdatingAssetId(null);
        if (newValue !== null) {
            updateGoal({
                ...goal,
                profitability: newValue
            });
            alert(`${t('stockValuesUpdated')} (${newValue}%)`);
        } else {
            alert(t('profitabilityError'));
        }
    }

    const handleCancel = () => {
        setName('');
        setAmount('');
        setSymbol('');
        setQuantity('');
        setUnitPrice('');
        setAssetType('manual');
        setAssetCurrency('CLP');
        setEditingAssetId(null);
        setGoalName('');
        setGoalTarget('');
        setGoalCurrent('');
        setGoalProfitability('');
        setGoalProfitabilityUrl('');
        setEditingGoalId(null);
        setIsFormOpen(false);
    };

    const openAssetForm = () => {
        setFormType('asset');
        setEditingAssetId(null);
        setAssetType('manual');
        setName('');
        setAmount('');
        setSymbol('');
        setQuantity('');
        setAssetCurrency('CLP');
        setIsFormOpen(true);
    };

    const handleEditAssetClick = (asset: Asset) => {
        setEditingAssetId(asset.id);
        setName(asset.name);
        setAssetType(asset.type || 'manual');
        setFormType('asset');
        
        if (asset.type === 'manual') {
             setAssetCurrency(asset.originalCurrency || 'CLP');
             setAmount(asset.originalAmount ? asset.originalAmount.toString() : asset.amount.toString());
        } else if (asset.type === 'stock') {
             setSymbol(asset.symbol || '');
             setQuantity(asset.quantity ? asset.quantity.toString() : '');
             setAssetCurrency(asset.originalCurrency || 'CLP');
        } else if (asset.type === 'vehicle') {
             setAmount(asset.amount.toString());
        } else if (asset.type === 'realEstate') {
             setAssetCurrency('UF'); // implied
             setAmount(asset.originalAmount ? asset.originalAmount.toString() : '');
        }
        
        setIsFormOpen(true);
    };

    const handleEditGoalClick = (goal: Goal) => {
        setEditingGoalId(goal.id);
        setGoalName(goal.name);
        setGoalTarget(goal.targetAmount.toString());
        setGoalCurrent(goal.currentAmount.toString());
        setGoalProfitability(goal.profitability ? goal.profitability.toString() : '');
        setGoalProfitabilityUrl(goal.profitabilityUrl || '');
        setFormType('goal');
        setIsFormOpen(true);
        setIsSavingsDropdownOpen(false);
    };

    const handleNewGoalClick = () => {
        setEditingGoalId(null);
        setGoalName('');
        setGoalTarget('');
        setGoalCurrent('');
        setGoalProfitability('');
        setGoalProfitabilityUrl('');
        setFormType('goal');
        setIsFormOpen(true);
        setIsSavingsDropdownOpen(false);
    };

    const commonInputClasses = "w-full px-3 py-2 border border-border-color rounded-md shadow-sm focus:outline-none focus:ring-ring-color focus:border-ring-color bg-bg-tertiary text-text-primary placeholder-text-tertiary";

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Top Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                <div className="bg-bg-secondary p-6 rounded-lg shadow-md border border-border-color">
                    <h3 className="text-sm font-medium text-text-tertiary uppercase tracking-wider">{t('totalAssets')}</h3>
                    <p className="text-3xl font-bold mt-2 text-green-600 dark:text-green-400">{formatCurrency(totalAssets)}</p>
                    <div className="flex justify-center gap-4 mt-2 text-xs text-text-secondary">
                        <span>{t('fixedAssets')}: {formatCurrency(manualAssetsTotal)}</span>
                        <span>{t('liquidSavings')}: {formatCurrency(liquidSavingsTotal)}</span>
                    </div>
                </div>
                <div className="bg-bg-secondary p-6 rounded-lg shadow-md border border-border-color">
                    <h3 className="text-sm font-medium text-text-tertiary uppercase tracking-wider">{t('totalLiabilities')}</h3>
                    <p className="text-3xl font-bold mt-2 text-red-600 dark:text-red-400">{formatCurrency(totalLiabilities)}</p>
                </div>
                <div className="bg-bg-secondary p-6 rounded-lg shadow-md border border-border-color">
                    <h3 className="text-sm font-medium text-text-tertiary uppercase tracking-wider">{t('netWorth')}</h3>
                    <p className={`text-3xl font-bold mt-2 ${netWorth >= 0 ? 'text-accent' : 'text-red-600'}`}>{formatCurrency(netWorth)}</p>
                    <p className="text-xs text-text-tertiary mt-2">{t('netWorthDesc')}</p>
                </div>
            </div>

            {/* Assets Section */}
            <div className="space-y-6">
                <div className="flex flex-wrap justify-between items-center gap-4">
                    <div className="flex items-center gap-4">
                        <h2 className="text-2xl font-bold text-text-primary">{t('myAssets')}</h2>
                    </div>
                    <div className="flex gap-2">
                        {!isFormOpen && (
                            <>
                                <div className="relative" ref={savingsDropdownRef}>
                                    <button
                                        onClick={() => setIsSavingsDropdownOpen(!isSavingsDropdownOpen)}
                                        className="px-4 py-2 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-75 text-sm whitespace-nowrap transition-colors flex items-center gap-1"
                                    >
                                        + {t('addSavings')} <span className="text-xs ml-1">▼</span>
                                    </button>
                                    
                                    {isSavingsDropdownOpen && (
                                        <div className="absolute right-0 top-full mt-2 w-56 bg-bg-secondary border border-border-color rounded-lg shadow-xl z-50 animate-fade-in max-h-64 overflow-y-auto">
                                            {goals.map(goal => (
                                                <button
                                                    key={goal.id}
                                                    onClick={() => handleEditGoalClick(goal)}
                                                    className="w-full text-left px-4 py-2 text-sm text-text-primary hover:bg-bg-hover transition-colors truncate"
                                                >
                                                    {goal.name}
                                                </button>
                                            ))}
                                            {goals.length > 0 && <div className="border-t border-border-color my-1"></div>}
                                            <button
                                                onClick={handleNewGoalClick}
                                                className="w-full text-left px-4 py-2 text-sm font-semibold text-accent hover:bg-bg-hover transition-colors"
                                            >
                                                + {t('newGoal')}
                                            </button>
                                        </div>
                                    )}
                                </div>
                                
                                <button
                                    onClick={openAssetForm}
                                    className="px-4 py-2 bg-accent text-accent-foreground font-semibold rounded-lg shadow-md hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-ring-color focus:ring-opacity-75 text-sm whitespace-nowrap transition-colors"
                                >
                                    + {t('addAsset')}
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {isFormOpen && (
                    <div className="p-6 bg-bg-secondary rounded-lg shadow-lg relative border border-border-color">
                        <button onClick={handleCancel} className="absolute top-3 right-3 text-text-tertiary hover:text-text-primary text-2xl leading-none">&times;</button>
                        
                        {formType === 'asset' ? (
                            <>
                                <div className="flex items-center justify-between mb-4">
                                     <h3 className="text-xl font-bold text-text-primary">{editingAssetId ? t('editAsset') : t('newAsset')}</h3>
                                     {!editingAssetId && (
                                         <div className="flex bg-bg-tertiary rounded-lg p-1 overflow-x-auto">
                                            <button 
                                                type="button"
                                                onClick={() => setAssetType('manual')}
                                                className={`px-3 py-1 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${assetType === 'manual' ? 'bg-bg-secondary shadow text-text-primary' : 'text-text-secondary hover:text-text-primary'}`}
                                            >
                                                {t('manual')}
                                            </button>
                                            <button 
                                                type="button"
                                                onClick={() => setAssetType('realEstate')}
                                                className={`px-3 py-1 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${assetType === 'realEstate' ? 'bg-bg-secondary shadow text-text-primary' : 'text-text-secondary hover:text-text-primary'}`}
                                            >
                                                {t('realEstate')}
                                            </button>
                                            <button 
                                                type="button"
                                                onClick={() => setAssetType('stock')}
                                                className={`px-3 py-1 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${assetType === 'stock' ? 'bg-bg-secondary shadow text-text-primary' : 'text-text-secondary hover:text-text-primary'}`}
                                            >
                                                {t('stock')}
                                            </button>
                                            <button 
                                                type="button"
                                                onClick={() => setAssetType('vehicle')}
                                                className={`px-3 py-1 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${assetType === 'vehicle' ? 'bg-bg-secondary shadow text-text-primary' : 'text-text-secondary hover:text-text-primary'}`}
                                            >
                                                {t('vehicle')}
                                            </button>
                                         </div>
                                     )}
                                </div>

                                <form onSubmit={handleAssetSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="md:col-span-2">
                                        <label htmlFor="asset-name" className="block text-sm font-medium text-text-secondary">{t('assetName')}</label>
                                        <input type="text" id="asset-name" value={name} onChange={e => setName(e.target.value)} className={commonInputClasses} placeholder={assetType === 'manual' ? "Ej. Casa de Playa" : assetType === 'stock' ? "Ej. Inversión Copec" : "Ej. Toyota Rav4"} required />
                                    </div>
                                    
                                    {assetType === 'manual' ? (
                                        <>
                                            <div>
                                                <label htmlFor="asset-currency" className="block text-sm font-medium text-text-secondary">{t('originalCurrency')}</label>
                                                <select id="asset-currency" value={assetCurrency} onChange={(e) => setAssetCurrency(e.target.value as any)} className={commonInputClasses}>
                                                    <option value="CLP">CLP</option>
                                                    <option value="USD">USD</option>
                                                    <option value="EUR">EUR</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label htmlFor="asset-amount" className="block text-sm font-medium text-text-secondary">{t('assetValue')}</label>
                                                <input type="number" step="1" id="asset-amount" value={amount} onChange={e => setAmount(e.target.value)} className={commonInputClasses} placeholder="50000000" required />
                                            </div>
                                        </>
                                    ) : assetType === 'realEstate' ? (
                                        /* Real Estate Form */
                                        <>
                                            <div>
                                                <label htmlFor="property-uf" className="block text-sm font-medium text-text-secondary">{t('propertyValueUF')}</label>
                                                <input type="number" step="0.01" id="property-uf" value={amount} onChange={e => setAmount(e.target.value)} className={commonInputClasses} placeholder="3500.00" required />
                                            </div>
                                        </>
                                    ) : assetType === 'stock' ? (
                                        <>
                                            <div>
                                                <label htmlFor="asset-stock-currency" className="block text-sm font-medium text-text-secondary">{t('originalCurrency')}</label>
                                                <select id="asset-stock-currency" value={assetCurrency} onChange={(e) => setAssetCurrency(e.target.value as any)} className={commonInputClasses}>
                                                    <option value="CLP">CLP</option>
                                                    <option value="USD">USD</option>
                                                    <option value="EUR">EUR</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label htmlFor="asset-symbol" className="block text-sm font-medium text-text-secondary">{t('symbol')}</label>
                                                <input 
                                                    type="text" 
                                                    id="asset-symbol" 
                                                    value={symbol} 
                                                    onChange={e => {
                                                        const val = e.target.value;
                                                        setSymbol(val);
                                                        // Auto-set name when symbol changes
                                                        if (val && !editingAssetId) {
                                                            setName(`Inversión ${val.toUpperCase()}`);
                                                        }
                                                    }} 
                                                    className={commonInputClasses} 
                                                    placeholder={assetCurrency === 'CLP' ? "Ej. COPEC" : "Ej. AAPL"} 
                                                    required 
                                                />
                                            </div>
                                            <div>
                                                <label htmlFor="asset-quantity" className="block text-sm font-medium text-text-secondary">{t('quantity')}</label>
                                                <input type="number" step="1" id="asset-quantity" value={quantity} onChange={e => setQuantity(e.target.value)} className={commonInputClasses} placeholder="100" required />
                                            </div>
                                        </>
                                    ) : (
                                        /* Vehicle Form - No depreciation */
                                        <>
                                            <div>
                                                <label htmlFor="vehicle-price" className="block text-sm font-medium text-text-secondary">{t('assetValue')}</label>
                                                <input type="number" step="1" id="vehicle-price" value={amount} onChange={e => setAmount(e.target.value)} className={commonInputClasses} placeholder="15000000" required />
                                            </div>
                                        </>
                                    )}

                                    <div className="md:col-span-2 flex justify-end items-end gap-2 mt-2">
                                        <button type="button" onClick={handleCancel} className="px-4 py-2 bg-bg-tertiary text-text-secondary font-semibold rounded-md shadow-sm hover:bg-bg-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring-color">
                                            {t('cancel')}
                                        </button>
                                        <button 
                                            type="submit" 
                                            disabled={isFetchingPrice}
                                            className="px-4 py-2 bg-accent text-accent-foreground font-semibold rounded-md shadow-sm hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring-color disabled:opacity-50 flex items-center gap-2"
                                        >
                                            {isFetchingPrice ? (
                                                 <>
                                                    <div className="w-4 h-4 border-2 border-white/50 border-t-transparent rounded-full animate-spin"></div>
                                                    {assetCurrency !== 'CLP' && assetCurrency !== 'UF' ? t('converting') : t('fetchingPrice')}
                                                </>
                                            ) : (
                                                t('saveAsset')
                                            )}
                                        </button>
                                    </div>
                                </form>
                            </>
                        ) : (
                             <>
                                <h3 className="text-xl font-bold mb-4 text-text-primary">{editingGoalId ? t('editGoal') : t('newGoal')} (Ahorro)</h3>
                                <form onSubmit={handleGoalSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="md:col-span-2">
                                        <label htmlFor="goal-name" className="block text-sm font-medium text-text-secondary">{t('goalName')}</label>
                                        <input type="text" id="goal-name" value={goalName} onChange={e => setGoalName(e.target.value)} className={commonInputClasses} placeholder="Ej. Fondo de Emergencia" required />
                                    </div>
                                    <div>
                                        <label htmlFor="goal-target" className="block text-sm font-medium text-text-secondary">{t('targetAmount')}</label>
                                        <input type="number" step="1" id="goal-target" value={goalTarget} onChange={e => setGoalTarget(e.target.value)} className={commonInputClasses} placeholder="2500000" required />
                                    </div>
                                    <div>
                                        <label htmlFor="goal-current" className="block text-sm font-medium text-text-secondary">{t('currentAmount')}</label>
                                        <input type="number" step="1" id="goal-current" value={goalCurrent} onChange={e => setGoalCurrent(e.target.value)} className={commonInputClasses} placeholder="0" />
                                    </div>
                                    
                                    {/* Profitability Fields */}
                                    <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-border-color pt-4 mt-2">
                                        <div className="md:col-span-2">
                                            <label htmlFor="goal-url" className="block text-sm font-medium text-text-secondary">{t('profitabilityUrl')}</label>
                                            <div className="flex gap-2">
                                                <input type="text" id="goal-url" value={goalProfitabilityUrl} onChange={e => setGoalProfitabilityUrl(e.target.value)} className={commonInputClasses} placeholder="https://..." />
                                                <button 
                                                    type="button" 
                                                    onClick={handleFetchProfitability}
                                                    disabled={!goalProfitabilityUrl || isFetchingProfitability}
                                                    className="px-3 py-2 bg-bg-tertiary border border-border-color rounded-md text-sm font-medium hover:bg-bg-hover whitespace-nowrap"
                                                >
                                                    {isFetchingProfitability ? "..." : t('fetchProfitability')}
                                                </button>
                                            </div>
                                        </div>
                                        <div>
                                            <label htmlFor="goal-profitability" className="block text-sm font-medium text-text-secondary">{t('profitability')}</label>
                                            <div className="relative">
                                                <input type="number" step="0.01" id="goal-profitability" value={goalProfitability} onChange={e => setGoalProfitability(e.target.value)} className={commonInputClasses} placeholder="0.00" />
                                                <span className="absolute right-3 top-2 text-text-secondary">%</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="md:col-span-2 flex justify-end items-end gap-2 mt-4">
                                        <button type="button" onClick={handleCancel} className="px-4 py-2 bg-bg-tertiary text-text-secondary font-semibold rounded-md shadow-sm hover:bg-bg-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring-color">
                                            {t('cancel')}
                                        </button>
                                        <button type="submit" className="px-4 py-2 bg-green-600 text-white font-semibold rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
                                            {t('saveGoal')}
                                        </button>
                                    </div>
                                </form>
                            </>
                        )}
                    </div>
                )}
                
                {/* Manual Assets List */}
                {(assets.length > 0 || goals.length > 0) ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {/* Render Fixed Assets & Stocks */}
                         {assets.map(asset => {
                             const isStock = asset.type === 'stock';
                             const isVehicle = asset.type === 'vehicle';
                             const isRealEstate = asset.type === 'realEstate';
                             const isForeignManual = asset.type === 'manual' && asset.originalCurrency && asset.originalCurrency !== 'CLP';
                             const isForeignStock = asset.type === 'stock' && asset.originalCurrency && asset.originalCurrency !== 'CLP';
                             const isUF = isRealEstate && asset.originalCurrency === 'UF';
                             const canUpdate = isStock || isForeignManual || isUF;

                             // Helper to format in original currency
                             const formatOriginal = (val: number, curr?: string) => {
                                if (curr === 'UF') return `${val.toLocaleString('es-CL', { minimumFractionDigits: 2 })} UF`;
                                return new Intl.NumberFormat('en-US', { style: 'currency', currency: curr || 'USD' }).format(val);
                             }

                             return (
                                <div key={asset.id} className="bg-bg-secondary p-5 rounded-lg shadow-md relative group border-t-4 border-t-blue-500 hover:shadow-lg transition-all flex flex-col justify-between">
                                     <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                        <button 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleEditAssetClick(asset);
                                            }}
                                            className="w-8 h-8 flex items-center justify-center text-text-tertiary hover:text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-full transition-colors"
                                            title={t('editAsset')}
                                            type="button"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                                        </button>
                                        <button 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                deleteAsset(asset.id);
                                            }}
                                            className="w-8 h-8 flex items-center justify-center text-text-tertiary hover:text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-full transition-colors"
                                            title={t('assetDeleted')}
                                            type="button"
                                        >
                                             <svg className="pointer-events-none" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <polyline points="3 6 5 6 21 6"></polyline>
                                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                            </svg>
                                        </button>
                                     </div>

                                    <div>
                                        <div className="flex justify-between items-start mb-2 pr-16">
                                            <h3 className="font-bold text-lg text-text-primary">{asset.name}</h3>
                                        </div>
                                        <span className="text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100 px-2 py-1 rounded-full mb-3 inline-block">
                                            {isStock ? t('stock') : isVehicle ? t('vehicle') : isRealEstate ? t('realEstate') : t('fixedAssets')}
                                        </span>
                                        
                                        {isStock && asset.symbol && (
                                            <div className="text-sm text-text-secondary mb-2 space-y-1">
                                                <div className="flex justify-between">
                                                    <span>{t('symbol')}:</span>
                                                    <span className="font-semibold">{asset.symbol}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span>{t('quantity')}:</span>
                                                    <span className="font-semibold">{asset.quantity}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span>{t('unitPrice')}:</span>
                                                    <span className="font-semibold">
                                                        {isForeignStock ? formatOriginal(asset.unitPrice || 0, asset.originalCurrency) : formatCurrency(asset.unitPrice || 0)}
                                                    </span>
                                                </div>
                                            </div>
                                        )}

                                        {isForeignManual && (
                                            <div className="text-sm text-text-secondary mb-2 space-y-1">
                                                 <div className="flex justify-between">
                                                    <span>{t('originalValue')}:</span>
                                                    <span className="font-semibold">{asset.originalAmount} {asset.originalCurrency}</span>
                                                </div>
                                            </div>
                                        )}

                                        {isUF && (
                                             <div className="text-sm text-text-secondary mb-2 space-y-1">
                                                 <div className="flex justify-between">
                                                    <span>{t('propertyValueUF')}:</span>
                                                    <span className="font-semibold">{formatOriginal(asset.originalAmount || 0, 'UF')}</span>
                                                </div>
                                            </div>
                                        )}
                                        
                                        <p className="text-2xl font-bold text-text-primary mt-2">{formatCurrency(asset.amount)}</p>
                                    </div>
                                    
                                    {canUpdate && (
                                        <button 
                                            onClick={() => handleUpdateAssetValue(asset)}
                                            disabled={updatingAssetId === asset.id}
                                            className="mt-4 w-full py-2 bg-bg-tertiary hover:bg-bg-hover text-text-primary text-sm font-medium rounded-md border border-border-color transition-colors flex items-center justify-center gap-2"
                                        >
                                            {updatingAssetId === asset.id ? (
                                                <>
                                                    <div className="w-4 h-4 border-2 border-text-secondary border-t-transparent rounded-full animate-spin"></div>
                                                    {t('updating')}
                                                </>
                                            ) : (
                                                <>
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.3"/></svg>
                                                    {t('updatePrice')}
                                                </>
                                            )}
                                        </button>
                                    )}
                                </div>
                             )
                         })}
                        
                        {/* Render Savings/Goals */}
                        {goals.map(goal => (
                             <div 
                                key={goal.id} 
                                className="bg-bg-secondary p-5 rounded-lg shadow-md relative group border-t-4 border-t-green-500 hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between"
                                onClick={() => handleEditGoalClick(goal)}
                             >
                                 <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        deleteGoal(goal.id);
                                    }}
                                    className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center text-text-tertiary hover:text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-full transition-colors opacity-0 group-hover:opacity-100 z-10"
                                    title={t('goalDeleted')}
                                    type="button"
                                >
                                     <svg className="pointer-events-none" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="3 6 5 6 21 6"></polyline>
                                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                    </svg>
                                </button>
                                <div>
                                    <div className="flex justify-between items-start mb-2 pr-8">
                                        <h3 className="font-bold text-lg text-text-primary">{goal.name}</h3>
                                    </div>
                                    <span className="text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100 px-2 py-1 rounded-full mb-3 inline-block">
                                        {t('liquidSavings')}
                                    </span>
                                    
                                    {goal.profitability !== undefined && (
                                        <div className="text-sm text-text-secondary mb-2 space-y-1">
                                            <div className="flex justify-between">
                                                <span>{t('profitability')}:</span>
                                                <span className="font-bold text-accent">{goal.profitability}%</span>
                                            </div>
                                        </div>
                                    )}

                                    <p className="text-2xl font-bold text-text-primary">{formatCurrency(goal.currentAmount)}</p>
                                    <p className="text-xs text-text-tertiary mt-1">{t('targetAmount')}: {formatCurrency(goal.targetAmount)}</p>
                                </div>
                                
                                {goal.profitabilityUrl && (
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleUpdateGoalProfitability(goal);
                                        }}
                                        disabled={updatingAssetId === goal.id}
                                        className="mt-4 w-full py-2 bg-bg-tertiary hover:bg-bg-hover text-text-primary text-sm font-medium rounded-md border border-border-color transition-colors flex items-center justify-center gap-2"
                                    >
                                        {updatingAssetId === goal.id ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-text-secondary border-t-transparent rounded-full animate-spin"></div>
                                                {t('updating')}
                                            </>
                                        ) : (
                                            <>
                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.3"/></svg>
                                                {t('updatePrice')}
                                            </>
                                        )}
                                    </button>
                                )}
                             </div>
                        ))}
                    </div>
                ) : (
                    <div className="col-span-full text-center py-10 bg-bg-secondary rounded-lg border border-dashed border-border-color">
                        <p className="text-text-tertiary">{t('noData')}</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Patrimony;
