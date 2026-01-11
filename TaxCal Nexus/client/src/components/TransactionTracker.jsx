import { useState, useEffect, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const TransactionTracker = () => {
    const [transactions, setTransactions] = useState([]);
    const [goals, setGoals] = useState([]); // New: Store goals
    const [formData, setFormData] = useState({
        type: 'income',
        amount: '',
        category: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
        goalId: '' // New: For linking to goal
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // View State
    const [filterType, setFilterType] = useState('month'); // 'month', 'year', 'all'
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [typeFilter, setTypeFilter] = useState('all'); // 'all', 'income', 'expense', 'goal'

    const user = JSON.parse(localStorage.getItem('user'));

    useEffect(() => {
        fetchTransactions();
        fetchGoals(); // New: Fetch goals
    }, []);

    const fetchTransactions = async () => {
        try {
            const response = await fetch(`http://localhost:5000/api/transactions?userId=${user._id}`);
            if (!response.ok) {
                throw new Error('Failed to fetch transactions');
            }
            const data = await response.json();
            setTransactions(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const fetchGoals = async () => {
        try {
            const response = await fetch(`http://localhost:5000/api/goals?userId=${user._id}`);
            if (!response.ok) return;
            const data = await response.json();
            setGoals(data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    // New: Handle Type Change
    const handleTypeChange = (type) => {
        let category = '';
        if (type === 'goal') category = 'Savings Goal';
        setFormData({ ...formData, type, category, goalId: '' });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Prepare payload: convert empty goalId to null to avoid BSON error
            const payload = { ...formData, userId: user._id };
            if (!payload.goalId) delete payload.goalId;

            // Frontend Validation for Goal Over-funding
            if (payload.goalId) {
                const selectedGoal = goals.find(g => g._id === payload.goalId);
                if (selectedGoal) {
                    const remaining = selectedGoal.targetAmount - selectedGoal.currentAmount;
                    if (Number(payload.amount) > remaining) {
                        alert(`Amount exceeds goal target! You only need ฿${remaining.toLocaleString()} more.`);
                        return;
                    }
                }
            }

            const response = await fetch('http://localhost:5000/api/transactions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to add transaction');
            }

            const newTransaction = await response.json();
            setTransactions([newTransaction, ...transactions]);

            // Refresh goals if a goal transaction was added (to update balance elsewhere if needed)
            if (formData.type === 'goal') fetchGoals();

            setFormData({
                type: 'income',
                amount: '',
                category: '',
                description: '',
                date: new Date().toISOString().split('T')[0],
                goalId: ''
            });
            setIsModalOpen(false); // Close modal on success
        } catch (err) {
            setError(err.message);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this transaction?')) return;
        try {
            const response = await fetch(`http://localhost:5000/api/transactions/${id}`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                throw new Error('Failed to delete transaction');
            }
            setTransactions(transactions.filter(t => t._id !== id));
            // Ideally refresh goals here too if deleted transaction was a goal type
        } catch (err) {
            setError(err.message);
        }
    };

    // --- Filtering Logic ---
    const filteredTransactions = useMemo(() => {
        return transactions.filter(t => {
            const tDate = new Date(t.date);

            // Date Filter
            let dateMatch = true;
            if (filterType === 'year') {
                dateMatch = tDate.getFullYear() === selectedDate.getFullYear();
            } else if (filterType === 'month') {
                dateMatch = tDate.getFullYear() === selectedDate.getFullYear() &&
                    tDate.getMonth() === selectedDate.getMonth();
            }

            // Type Filter
            let typeMatch = true;
            if (typeFilter !== 'all') {
                // Special case: if user wants to see expenses, maybe show goals too? 
                // For now, strict matching.
                typeMatch = t.type === typeFilter;
            }

            return dateMatch && typeMatch;
        });
    }, [transactions, filterType, selectedDate, typeFilter]);

    // --- Aggregation Logic ---
    const sortedChartData = useMemo(() => {
        const dataMap = filteredTransactions.reduce((acc, t) => {
            const tDate = new Date(t.date);
            let key;
            let displayDate;

            if (filterType === 'month') {
                // Group by Day (YYYY-MM-DD)
                key = t.date.split('T')[0];
                displayDate = tDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
            } else if (filterType === 'year') {
                // Group by Month (YYYY-MM)
                key = `${tDate.getFullYear()}-${String(tDate.getMonth() + 1).padStart(2, '0')}`;
                displayDate = tDate.toLocaleDateString('en-US', { month: 'short' });
            } else {
                // Group by Year (YYYY)
                key = `${tDate.getFullYear()}`;
                displayDate = key;
            }

            if (!acc[key]) {
                acc[key] = { date: key, displayDate, income: 0, expense: 0, savings: 0 };
            }

            if (t.type === 'income') acc[key].income += Number(t.amount);
            else if (t.type === 'expense') acc[key].expense += Number(t.amount);
            else if (t.type === 'goal') acc[key].savings += Number(t.amount);

            return acc;
        }, {});

        return Object.values(dataMap).sort((a, b) => {
            // String sort works for YYYY-MM-DD, YYYY-MM, and YYYY
            return a.date.localeCompare(b.date);
        });
    }, [filteredTransactions, filterType]);

    // --- Stats ---
    const totalIncome = filteredTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const totalExpense = filteredTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const totalSavings = filteredTransactions
        .filter(t => t.type === 'goal')
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const balance = totalIncome - totalExpense - totalSavings;

    // --- Handlers for Date Nav ---
    const handlePrev = () => {
        const newDate = new Date(selectedDate);
        if (filterType === 'month') newDate.setMonth(newDate.getMonth() - 1);
        else if (filterType === 'year') newDate.setFullYear(newDate.getFullYear() - 1);
        setSelectedDate(newDate);
    };

    const handleNext = () => {
        const newDate = new Date(selectedDate);
        if (filterType === 'month') newDate.setMonth(newDate.getMonth() + 1);
        else if (filterType === 'year') newDate.setFullYear(newDate.getFullYear() + 1);
        setSelectedDate(newDate);
    };

    const getDateLabel = () => {
        if (filterType === 'all') return 'All Time';
        if (filterType === 'year') return selectedDate.getFullYear();
        // Month
        return selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    };

    // Helper to get icon
    const getCategoryIcon = (category, type) => {
        if (type === 'goal') return '🎯'; // Special icon for goals
        const cat = category.toLowerCase();
        if (cat.includes('food') || cat.includes('eat') || cat.includes('restaurant')) return '🍔';
        if (cat.includes('salary') || cat.includes('income') || cat.includes('wage')) return '💰';
        if (cat.includes('transport') || cat.includes('bus') || cat.includes('train') || cat.includes('gas')) return '🚗';
        if (cat.includes('shop') || cat.includes('buy')) return '🛍️';
        if (cat.includes('bill') || cat.includes('utility')) return '💡';
        if (cat.includes('entertainment') || cat.includes('movie') || cat.includes('game')) return '🎮';
        if (cat.includes('health') || cat.includes('doctor') || cat.includes('med')) return '💊';
        return '📝'; // Default
    };

    return (
        <div style={{ maxWidth: '1800px', margin: '0 auto', padding: '0 0.75rem 0.5rem' }}>

            {/* Header Section */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '1.8rem', fontWeight: 700, margin: 0, color: 'hsl(var(--text-main))' }}>Transaction</h2>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="btn btn-primary"
                    style={{ gap: '0.5rem' }}
                >
                    <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>+</span> Add Transaction
                </button>
            </div>

            {/* Main Layout Grid */}
            <div className="layout-grid">

                {/* Left Column: Stats & Chart */}
                <div className="layout-content">
                    {/* Filter Toolbar */}
                    <div style={{
                        background: 'white',
                        padding: '1rem',
                        borderRadius: 'var(--radius-lg)',
                        border: '1px solid hsl(var(--border))',
                        marginBottom: '1.5rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                            <div style={{ display: 'flex', background: 'hsl(var(--background))', padding: '0.25rem', borderRadius: 'var(--radius-md)' }}>
                                {['month', 'year', 'all'].map(t => (
                                    <button
                                        key={t}
                                        onClick={() => setFilterType(t)}
                                        style={{
                                            padding: '0.5rem 1rem',
                                            border: 'none',
                                            background: filterType === t ? 'white' : 'transparent',
                                            color: filterType === t ? 'hsl(var(--primary))' : 'hsl(var(--text-scnd))',
                                            borderRadius: '4px',
                                            boxShadow: filterType === t ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                            textTransform: 'capitalize',
                                            transition: 'all 0.2s'
                                        }}
                                    >
                                        {t}
                                    </button>
                                ))}
                            </div>

                            <div style={{ display: 'flex', background: 'hsl(var(--background))', padding: '0.25rem', borderRadius: 'var(--radius-md)' }}>
                                {['all', 'income', 'expense', 'goal'].map(t => (
                                    <button
                                        key={t}
                                        onClick={() => setTypeFilter(t)}
                                        style={{
                                            padding: '0.5rem 1rem',
                                            border: 'none',
                                            background: typeFilter === t ? 'white' : 'transparent',
                                            color: typeFilter === t ? (
                                                t === 'income' ? '#059669' :
                                                    t === 'expense' ? '#dc2626' :
                                                        t === 'goal' ? '#0284c7' :
                                                            'hsl(var(--primary))'
                                            ) : 'hsl(var(--text-scnd))',
                                            borderRadius: '4px',
                                            boxShadow: filterType === t ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                            textTransform: 'capitalize',
                                            transition: 'all 0.2s'
                                        }}
                                    >
                                        {t === 'all' ? 'All Types' : t === 'goal' ? 'Savings' : t}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {filterType !== 'all' && (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', paddingTop: '0.5rem', borderTop: '1px solid hsl(var(--border))' }}>
                                <button onClick={handlePrev} style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: 'hsl(var(--text-scnd))' }}>&lt;</button>
                                <span style={{ fontSize: '1.1rem', fontWeight: 600, minWidth: '140px', textAlign: 'center' }}>{getDateLabel()}</span>
                                <button onClick={handleNext} style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: 'hsl(var(--text-scnd))' }}>&gt;</button>
                            </div>
                        )}
                    </div>

                    {/* Summary Cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
                        <div className="card" style={{ background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--primary-dark)) 100%)', color: 'white', border: 'none' }}>
                            <h3 style={{ fontSize: '0.875rem', opacity: 0.9, marginBottom: '0.5rem', fontWeight: 500 }}>Total Balance</h3>
                            <p style={{ fontSize: '2rem', fontWeight: 800, margin: 0 }}>฿{balance.toLocaleString()}</p>
                        </div>
                        <div className="card">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }}></div>
                                <h3 style={{ fontSize: '0.875rem', color: 'hsl(var(--text-scnd))', margin: 0, fontWeight: 500 }}>Income</h3>
                            </div>
                            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'hsl(var(--text-main))', margin: 0 }}>฿{totalIncome.toLocaleString()}</p>
                        </div>
                        <div className="card">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#0284c7' }}></div>
                                <h3 style={{ fontSize: '0.875rem', color: 'hsl(var(--text-scnd))', margin: 0, fontWeight: 500 }}>Savings</h3>
                            </div>
                            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'hsl(var(--text-main))', margin: 0 }}>฿{totalSavings.toLocaleString()}</p>
                        </div>
                        <div className="card">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444' }}></div>
                                <h3 style={{ fontSize: '0.875rem', color: 'hsl(var(--text-scnd))', margin: 0, fontWeight: 500 }}>Expense</h3>
                            </div>
                            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'hsl(var(--text-main))', margin: 0 }}>฿{totalExpense.toLocaleString()}</p>
                        </div>
                    </div>

                    {/* Chart Section */}
                    {sortedChartData.length > 0 ? (
                        <div className="card" style={{ marginBottom: '1.5rem', height: '400px' }}>
                            <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', fontWeight: 600 }}>Income vs Expense</h3>
                            <ResponsiveContainer width="100%" height="90%">
                                <BarChart
                                    data={sortedChartData}
                                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                    <XAxis
                                        dataKey="displayDate"
                                        tick={{ fill: 'hsl(var(--text-scnd))', fontSize: 12 }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <YAxis
                                        tick={{ fill: 'hsl(var(--text-scnd))', fontSize: 12 }}
                                        axisLine={false}
                                        tickLine={false}
                                        tickFormatter={(value) => `฿${value}`}
                                    />
                                    <Tooltip
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        cursor={{ fill: 'hsl(var(--background))' }}
                                    />
                                    <Legend />
                                    {(typeFilter === 'all' || typeFilter === 'income') && (
                                        <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                                    )}
                                    {(typeFilter === 'all' || typeFilter === 'expense') && (
                                        <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
                                    )}
                                    {(typeFilter === 'all' || typeFilter === 'goal') && (
                                        <Bar dataKey="savings" name="Savings" fill="#0284c7" radius={[4, 4, 0, 0]} />
                                    )}
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="card" style={{ marginBottom: '3rem', textAlign: 'center', padding: '3rem', color: 'hsl(var(--text-scnd))' }}>
                            No data available for this period.
                        </div>
                    )}
                </div>

                {/* Right Column: Transaction List */}
                <div className="layout-sidebar">
                    <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem', fontWeight: 600 }}>Recent Transactions</h3>

                    {/* Error Message */}
                    {error && <div style={{ padding: '1rem', background: '#fee2e2', color: '#991b1b', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>{error}</div>}

                    <div style={{
                        maxHeight: 'calc(100vh - 200px)',
                        overflowY: 'auto',
                        paddingRight: '0.5rem' // Prevent scrollbar from overlapping
                    }}>
                        {loading ? (
                            <div style={{ textAlign: 'center', padding: '2rem', color: 'hsl(var(--text-scnd))' }}>Loading...</div>
                        ) : filteredTransactions.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '3rem', border: '2px dashed hsl(var(--border))', borderRadius: 'var(--radius-lg)', color: 'hsl(var(--text-scnd))' }}>
                                No transactions found for this period.
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {filteredTransactions.map(t => (
                                    <div key={t._id} style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        padding: '1rem',
                                        background: 'white',
                                        borderRadius: 'var(--radius-lg)',
                                        border: '1px solid hsl(var(--border))',
                                        boxShadow: 'var(--shadow-sm)',
                                        transition: 'transform 0.2s'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                            <div style={{
                                                width: '40px',
                                                height: '40px',
                                                minWidth: '40px',
                                                borderRadius: '10px',
                                                background: t.type === 'income' ? '#d1fae5' : (t.type === 'goal' ? '#e0f2fe' : '#fee2e2'),
                                                color: t.type === 'income' ? '#059669' : (t.type === 'goal' ? '#0284c7' : '#b91c1c'),
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '1.25rem',
                                                fontWeight: 600
                                            }}>
                                                {getCategoryIcon(t.category, t.type)}
                                            </div>
                                            <div style={{ overflow: 'hidden' }}>
                                                <h4 style={{ margin: 0, fontWeight: 600, fontSize: '0.95rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.category}</h4>
                                                <p style={{ margin: '0.1rem 0 0', fontSize: '0.8rem', color: 'hsl(var(--text-scnd))' }}>
                                                    {new Date(t.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                </p>
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                            <span style={{
                                                fontWeight: 700,
                                                fontSize: '0.95rem',
                                                color: t.type === 'income' ? '#059669' : (t.type === 'goal' ? '#0284c7' : '#dc2626')
                                            }}>
                                                {t.type === 'income' ? '+' : '-'}฿{Number(t.amount).toLocaleString()}
                                            </span>
                                            <button
                                                onClick={() => handleDelete(t._id)}
                                                style={{
                                                    padding: '0.25rem',
                                                    background: 'none',
                                                    border: 'none',
                                                    color: 'hsl(var(--text-scnd))',
                                                    cursor: 'pointer',
                                                    borderRadius: '4px'
                                                }}
                                                title="Delete"
                                            >
                                                🗑️
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0, 0, 0, 0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000,
                    backdropFilter: 'blur(4px)'
                }} onClick={() => setIsModalOpen(false)}>
                    <div style={{
                        background: 'white',
                        padding: '2rem',
                        borderRadius: 'var(--radius-lg)',
                        width: '100%',
                        maxWidth: '500px',
                        boxShadow: 'var(--shadow-lg)',
                        position: 'relative',
                        margin: '1rem',
                        animation: 'popIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
                    }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Add Transaction</h3>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'hsl(var(--text-scnd))' }}
                            >
                                &times;
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="input-group" style={{ gap: '1.25rem', margin: 0 }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Type</label>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    {['income', 'expense', 'goal'].map((type) => (
                                        <button
                                            key={type}
                                            type="button"
                                            onClick={() => handleTypeChange(type)}
                                            style={{
                                                flex: 1,
                                                padding: '0.75rem',
                                                borderRadius: 'var(--radius-md)',
                                                border: formData.type === type ? '2px solid hsl(var(--primary))' : '1px solid hsl(var(--border))',
                                                background: formData.type === type ? 'hsl(var(--primary) / 0.1)' : 'white',
                                                color: formData.type === type ? 'hsl(var(--primary))' : 'hsl(var(--text-scnd))',
                                                fontWeight: 600,
                                                cursor: 'pointer',
                                                textTransform: 'capitalize'
                                            }}
                                        >
                                            {type}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {formData.type === 'goal' && (
                                <div>
                                    <label style={{ display: 'block', marginBottom: '0.5rem' }}>Select Goal</label>
                                    <select
                                        name="goalId"
                                        value={formData.goalId}
                                        onChange={handleChange}
                                        required
                                        style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--border))' }}
                                    >
                                        <option value="">-- Choose a Goal --</option>
                                        {goals.map(g => (
                                            <option key={g._id} value={g._id}>{g.title}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Amount</label>
                                <input
                                    type="number"
                                    name="amount"
                                    value={formData.amount}
                                    onChange={handleChange}
                                    placeholder="0.00"
                                    required
                                    style={{ width: '100%', boxSizing: 'border-box' }}
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '0.5rem' }}>Category</label>
                                    <input
                                        type="text"
                                        name="category"
                                        value={formData.category}
                                        onChange={handleChange}
                                        placeholder="e.g. Salary, Food"
                                        required
                                        readOnly={formData.type === 'goal'} // Lock category if goal
                                        style={{ width: '100%', boxSizing: 'border-box', background: formData.type === 'goal' ? '#f3f4f6' : 'white' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '0.5rem' }}>Date</label>
                                    <input
                                        type="date"
                                        name="date"
                                        value={formData.date}
                                        onChange={handleChange}
                                        required
                                        style={{ width: '100%', boxSizing: 'border-box' }}
                                    />
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Description <span style={{ fontWeight: 400, color: 'hsl(var(--text-scnd))' }}>(Optional)</span></label>
                                <input
                                    type="text"
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    placeholder="Details..."
                                    style={{ width: '100%', boxSizing: 'border-box' }}
                                />
                            </div>

                            <button type="submit" className="btn btn-primary" style={{ marginTop: '0.5rem', width: '100%' }}>
                                Save Transaction
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes popIn {
                    from { transform: scale(0.95); opacity: 0; }
                    to { transform: scale(1); opacity: 1; }
                }
                
                .layout-grid {
                    display: grid;
                    grid-template-columns: 1fr;
                    gap: 1.5rem;
                }
                
                @media (min-width: 900px) {
                    .layout-grid {
                        grid-template-columns: minmax(0, 1.8fr) minmax(360px, 1fr);
                        align-items: start;
                    }
                }

                @media (min-width: 1280px) {
                    .layout-grid {
                        grid-template-columns: minmax(0, 2.2fr) minmax(380px, 1fr);
                        gap: 1.75rem;
                    }
                }
            `}</style>
        </div>
    );
};

export default TransactionTracker;
