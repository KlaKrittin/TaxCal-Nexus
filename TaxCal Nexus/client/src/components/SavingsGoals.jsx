import { useState, useEffect } from 'react';

const SavingsGoals = () => {
    const [goals, setGoals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false); // Funds Modal
    const [currentGoal, setCurrentGoal] = useState(null); // For updating funds
    const [error, setError] = useState(null);

    // Edit State
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingGoalId, setEditingGoalId] = useState(null);

    // Form States
    const [formData, setFormData] = useState({
        title: '',
        targetAmount: '',
        currentAmount: '',
        color: '#4f46e5',
        deadline: ''
    });

    // Amount to add
    const [addAmount, setAddAmount] = useState('');

    const user = JSON.parse(localStorage.getItem('user'));

    useEffect(() => {
        fetchGoals();
    }, []);

    const fetchGoals = async () => {
        try {
            const response = await fetch(`http://localhost:5000/api/goals?userId=${user._id}`);
            if (!response.ok) throw new Error('Failed to fetch goals');
            const data = await response.json();
            setGoals(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch('http://localhost:5000/api/goals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, userId: user._id })
            });
            if (!response.ok) throw new Error('Failed to create goal');
            const newGoal = await response.json();
            setGoals([...goals, newGoal]);
            setIsAddModalOpen(false);
            setFormData({ title: '', targetAmount: '', currentAmount: '', color: '#4f46e5', deadline: '' });
        } catch (err) {
            setError(err.message);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this goal?')) return;
        try {
            await fetch(`http://localhost:5000/api/goals/${id}`, { method: 'DELETE' });
            setGoals(goals.filter(g => g._id !== id));
        } catch (err) {
            setError(err.message);
        }
    };

    const openUpdateModal = (goal) => {
        setCurrentGoal(goal);
        setAddAmount('');
        setIsUpdateModalOpen(true);
    };

    const handleAddFunds = async (e) => {
        e.preventDefault();
        if (!currentGoal) return;
        try {
            const newAmount = Number(currentGoal.currentAmount) + Number(addAmount);
            if (newAmount > currentGoal.targetAmount) {
                setError(`Cannot exceed target amount! Remaining: ${(currentGoal.targetAmount - currentGoal.currentAmount).toLocaleString()}`);
                return;
            }

            const response = await fetch(`http://localhost:5000/api/goals/${currentGoal._id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...currentGoal, currentAmount: newAmount })
            });
            if (!response.ok) throw new Error('Failed to update funds');

            const updatedGoal = await response.json();
            setGoals(goals.map(g => g._id === updatedGoal._id ? updatedGoal : g));
            setIsUpdateModalOpen(false);
            setError(null);
        } catch (err) {
            setError(err.message);
        }
    };

    const openEditModal = (goal) => {
        setEditingGoalId(goal._id);
        setFormData({
            title: goal.title,
            targetAmount: goal.targetAmount,
            currentAmount: goal.currentAmount,
            color: goal.color,
            deadline: goal.deadline ? goal.deadline.split('T')[0] : ''
        });
        setIsEditModalOpen(true);
    };

    const handleEdit = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch(`http://localhost:5000/api/goals/${editingGoalId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            if (!response.ok) throw new Error('Failed to update goal');
            const updatedGoal = await response.json();
            setGoals(goals.map(g => g._id === updatedGoal._id ? updatedGoal : g));
            setIsEditModalOpen(false);
            setFormData({ title: '', targetAmount: '', currentAmount: '', color: '#4f46e5', deadline: '' });
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '0 0.75rem 2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '1.8rem', fontWeight: 700, margin: 0, color: 'hsl(var(--text-main))' }}>Savings Goals</h2>
                <button
                    onClick={() => {
                        setFormData({ title: '', targetAmount: '', currentAmount: '', color: '#4f46e5', deadline: '' });
                        setIsAddModalOpen(true);
                    }}
                    className="btn btn-primary"
                    style={{ gap: '0.5rem' }}
                >
                    <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>+</span> New Goal
                </button>
            </div>

            {error && <div style={{ padding: '1rem', background: '#fee2e2', color: '#991b1b', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>{error}</div>}

            {loading ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'hsl(var(--text-scnd))' }}>Loading...</div>
            ) : goals.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem', border: '2px dashed hsl(var(--border))', borderRadius: 'var(--radius-lg)', color: 'hsl(var(--text-scnd))' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎯</div>
                    <h3 style={{ margin: '0 0 0.5rem' }}>No goals yet</h3>
                    <p style={{ margin: 0 }}>Create a savings goal to start tracking your dreams!</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                    {goals.map(goal => {
                        const progress = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
                        return (
                            <div key={goal._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', position: 'relative' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                    <div>
                                        <div style={{
                                            width: '40px',
                                            height: '40px',
                                            borderRadius: '10px',
                                            background: goal.color + '20', // 20% opacity
                                            color: goal.color,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '1.25rem',
                                            marginBottom: '0.75rem'
                                        }}>
                                            🎯
                                        </div>
                                        <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>{goal.title}</h3>
                                        {goal.deadline && (
                                            <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'hsl(var(--text-scnd))' }}>
                                                Check by {new Date(goal.deadline).toLocaleDateString()}
                                            </p>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button
                                            onClick={() => openEditModal(goal)}
                                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--text-scnd))', fontSize: '1.1rem' }}
                                            title="Edit Goal"
                                        >
                                            ✏️
                                        </button>
                                        <button
                                            onClick={() => handleDelete(goal._id)}
                                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--text-scnd))', fontSize: '1.1rem' }}
                                            title="Delete Goal"
                                        >
                                            &times;
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>
                                        <span style={{ color: goal.color }}>฿{goal.currentAmount.toLocaleString()}</span>
                                        <span style={{ color: 'hsl(var(--text-scnd))' }}>of ฿{goal.targetAmount.toLocaleString()}</span>
                                    </div>
                                    <div style={{ width: '100%', height: '10px', background: 'hsl(var(--background))', borderRadius: '5px', overflow: 'hidden' }}>
                                        <div style={{ width: `${progress}%`, height: '100%', background: goal.color, transition: 'width 0.5s ease' }}></div>
                                    </div>
                                </div>

                                <button
                                    onClick={() => openUpdateModal(goal)}
                                    style={{
                                        marginTop: 'auto',
                                        padding: '0.75rem',
                                        background: 'transparent',
                                        border: `1px solid ${goal.color}`,
                                        color: goal.color,
                                        borderRadius: 'var(--radius-md)',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        transition: 'all 0.2s'
                                    }}
                                    onMouseOver={e => {
                                        e.currentTarget.style.background = goal.color;
                                        e.currentTarget.style.color = 'white';
                                    }}
                                    onMouseOut={e => {
                                        e.currentTarget.style.background = 'transparent';
                                        e.currentTarget.style.color = goal.color;
                                    }}
                                >
                                    + Add Funds
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Create/Edit Modal */}
            {(isAddModalOpen || isEditModalOpen) && (
                <div className="modal-overlay" onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-title">{isEditModalOpen ? 'Edit Goal' : 'New Savings Goal'}</h3>
                        <form onSubmit={isEditModalOpen ? handleEdit : handleCreate} className="input-group">
                            <input
                                type="text"
                                placeholder="Goal Title (e.g. New Car)"
                                value={formData.title}
                                onChange={e => setFormData({ ...formData, title: e.target.value })}
                                required
                            />
                            <input
                                type="number"
                                placeholder="Target Amount (฿)"
                                value={formData.targetAmount}
                                onChange={e => setFormData({ ...formData, targetAmount: e.target.value })}
                                required
                            />
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ fontSize: '0.85rem', color: 'hsl(var(--text-scnd))', marginBottom: '0.25rem', display: 'block' }}>Color</label>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        {['#4f46e5', '#10b981', '#ef4444', '#f59e0b', '#ec4899'].map(c => (
                                            <div
                                                key={c}
                                                onClick={() => setFormData({ ...formData, color: c })}
                                                style={{
                                                    width: '24px',
                                                    height: '24px',
                                                    borderRadius: '50%',
                                                    background: c,
                                                    cursor: 'pointer',
                                                    border: formData.color === c ? '2px solid white' : 'none',
                                                    boxShadow: formData.color === c ? '0 0 0 2px hsl(var(--text-main))' : 'none'
                                                }}
                                            ></div>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <label style={{ fontSize: '0.85rem', color: 'hsl(var(--text-scnd))', marginBottom: '0.25rem', display: 'block' }}>Deadline (Optional)</label>
                                    <input
                                        type="date"
                                        value={formData.deadline}
                                        onChange={e => setFormData({ ...formData, deadline: e.target.value })}
                                        style={{ width: '100%', boxSizing: 'border-box' }}
                                    />
                                </div>
                            </div>
                            <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>
                                {isEditModalOpen ? 'Save Changes' : 'Create Goal'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Update Funds Modal */}
            {isUpdateModalOpen && currentGoal && (
                <div className="modal-overlay" onClick={() => setIsUpdateModalOpen(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-title">Add Funds to {currentGoal.title}</h3>
                        <form onSubmit={handleAddFunds} className="input-group">
                            <p style={{ color: 'hsl(var(--text-scnd))', marginBottom: '1rem' }}>
                                Current: ฿{currentGoal.currentAmount.toLocaleString()} / ฿{currentGoal.targetAmount.toLocaleString()}
                            </p>
                            <input
                                type="number"
                                placeholder="Amount to add (฿)"
                                value={addAmount}
                                onChange={e => setAddAmount(e.target.value)}
                                required
                                autoFocus
                            />
                            <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>Add Funds</button>
                        </form>
                    </div>
                </div>
            )}

            <style>{`
                .modal-overlay {
                    position: fixed; top: 0; left: 0; right: 0; bottom: 0;
                    background: rgba(0,0,0,0.5);
                    display: flex; align-items: center; justify-content: center;
                    z-index: 1000; backdrop-filter: blur(4px);
                }
                .modal-content {
                    background: white; padding: 2rem; borderRadius: var(--radius-lg);
                    width: 100%; max-width: 400px;
                    box-shadow: var(--shadow-lg);
                    animation: popIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .modal-title { margin: 0 0 1.5rem; font-size: 1.5rem; font-weight: 700; }
            `}</style>
        </div>
    );
};

export default SavingsGoals;
