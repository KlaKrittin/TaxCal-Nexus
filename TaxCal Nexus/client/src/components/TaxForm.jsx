import { useState } from 'react';

const TaxForm = () => {
    const [annualIncome, setAnnualIncome] = useState('');
    const [deductions, setDeductions] = useState('');
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setResult(null);

        try {
            const response = await fetch('http://localhost:5000/api/tax/calculate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    annualIncome: Number(annualIncome),
                    deductions: Number(deductions)
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to calculate tax');
            }

            const data = await response.json();
            setResult(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card">
            <h2 style={{ marginTop: 0, marginBottom: '1.5rem', textAlign: 'left' }}>Income Details</h2>
            <form onSubmit={handleSubmit}>
                <div className="input-group">
                    <label htmlFor="income">Annual Income (THB)</label>
                    <input
                        id="income"
                        type="number"
                        min="0"
                        placeholder="e.g. 500000"
                        value={annualIncome}
                        onChange={(e) => setAnnualIncome(e.target.value)}
                        required
                    />
                </div>
                
                <div className="input-group">
                    <label htmlFor="deductions">Total Deductions (THB)</label>
                    <input
                        id="deductions"
                        type="number"
                        min="0"
                        placeholder="e.g. 60000"
                        value={deductions}
                        onChange={(e) => setDeductions(e.target.value)}
                    />
                    <small style={{ color: 'hsl(var(--text-scnd))' }}>
                        Include Social Security, Donations, etc.
                    </small>
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                    {loading ? 'Calculating...' : 'Calculate Tax'}
                </button>
            </form>

            {error && (
                <div style={{ marginTop: '1rem', color: 'red', background: '#fee', padding: '0.75rem', borderRadius: '0.5rem' }}>
                    {error}
                </div>
            )}

            {result && (
                <div style={{ marginTop: '2rem', paddingTop: '2rem', borderTop: '1px solid hsl(var(--border))', textAlign: 'left' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <h3 style={{ margin: 0 }}>Tax Payable</h3>
                        <span style={{ fontSize: '1.5rem', fontWeight: 700, color: 'hsl(var(--primary))' }}>
                            {result.taxPayable.toLocaleString()} THB
                        </span>
                    </div>

                    <div style={{ display: 'grid', gap: '0.5rem', color: 'hsl(var(--text-scnd))', fontSize: '0.9rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Total Income</span>
                            <span>{result.annualIncome.toLocaleString()} THB</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Standard Expenses (50% max 100k)</span>
                            <span>- {result.expenses.toLocaleString()} THB</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Deductions</span>
                            <span>- {result.deductions.toLocaleString()} THB</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, color: 'hsl(var(--text-main))' }}>
                            <span>Net Taxable Income</span>
                            <span>{result.netIncome.toLocaleString()} THB</span>
                        </div>
                    </div>

                    {result.breakdown.length > 0 && (
                         <div style={{ marginTop: '1.5rem' }}>
                            <h4 style={{ fontSize: '0.9rem', textTransform: 'uppercase', color: 'hsl(var(--text-scnd))', letterSpacing: '0.05em' }}>Calculation Breakdown</h4>
                            <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                {result.breakdown.map((item, index) => (
                                    <div key={index} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '0.25rem 0', borderBottom: '1px dashed hsl(var(--border))' }}>
                                        <span>
                                            {(item.rate * 100).toFixed(0)}% on {item.taxable.toLocaleString()}
                                        </span>
                                        <span>{item.tax.toLocaleString()}</span>
                                    </div>
                                ))}
                            </div>
                         </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default TaxForm;
