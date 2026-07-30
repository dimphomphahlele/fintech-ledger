import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' }
});

function App() {
  const [userId] = useState('user_123');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [message, setMessage] = useState('');

  const fetchData = async () => {
    try {
      const [balanceRes, txRes] = await Promise.all([
        api.get(`/balance/${userId}`),
        api.get(`/transactions/${userId}`)
      ]);
      setBalance(balanceRes.data.balance);
      setTransactions(txRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [userId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount === 0) {
      setMessage('❌ Amount must be a non-zero number');
      return;
    }
    const idempotency_key = uuidv4();
    try {
      const response = await api.post('/transactions', {
        user_id: userId,
        amount: numAmount,
        description: description || 'No description',
        idempotency_key
      });
      setMessage(`✅ Processed! New Balance: $${response.data.new_balance.toFixed(2)}`);
      setAmount('');
      setDescription('');
      await fetchData();
    } catch (err) {
      setMessage(`❌ Error: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleTestIdempotency = async () => {
    const key = uuidv4();
    const payload = {
      user_id: userId,
      amount: 10.00,
      description: 'Idempotency Test',
      idempotency_key: key
    };
    try {
      const res1 = await api.post('/transactions', payload);
      const res2 = await api.post('/transactions', payload);
      if (res1.data.id === res2.data.id && res1.data.new_balance === res2.data.new_balance) {
        setMessage('✅ Idempotency PASSED: Duplicate request returned same result!');
      } else {
        setMessage('❌ Idempotency FAILED');
      }
      await fetchData();
    } catch (err) {
      setMessage(`❌ Test error: ${err.message}`);
    }
  };

  return (
    <div style={{ maxWidth: '800px', width: '100%', padding: '20px', margin: '0 auto' }}>
      <div style={{ background: 'white', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
        <h1 style={{ fontSize: '24px', marginBottom: '4px' }}>💰 FinTech Ledger</h1>
        <p style={{ color: '#64748b', marginBottom: '20px' }}>Idempotent transactions • Double-entry ready</p>

        <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', marginBottom: '24px' }}>
          <span style={{ color: '#475569' }}>Current Balance</span>
          <h2 style={{ fontSize: '32px', color: '#0f172a' }}>${balance.toFixed(2)}</h2>
          <small style={{ color: '#94a3b8' }}>User: {userId}</small>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <input
              type="number"
              placeholder="Amount (e.g. 50 or -20)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={{ flex: 1, padding: '10px', border: '1px solid #e2e8f0', borderRadius: '8px' }}
              required
              step="0.01"
            />
            <input
              type="text"
              placeholder="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{ flex: 1, padding: '10px', border: '1px solid #e2e8f0', borderRadius: '8px' }}
            />
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="submit" style={{ padding: '10px 24px', background: '#2563eb', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
              Submit Transaction
            </button>
            <button type="button" onClick={handleTestIdempotency} style={{ padding: '10px 24px', background: '#f59e0b', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
              🧪 Test Idempotency
            </button>
          </div>
        </form>

        {message && (
          <div style={{ padding: '12px', background: '#f1f5f9', borderRadius: '8px', marginBottom: '20px', borderLeft: '4px solid #3b82f6' }}>
            {message}
          </div>
        )}

        <h3 style={{ marginBottom: '12px' }}>Recent Activity</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
          {transactions.length === 0 ? (
            <p style={{ color: '#94a3b8' }}>No transactions yet.</p>
          ) : (
            transactions.map((tx) => (
              <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div>
                  <span style={{ fontWeight: 'bold', color: tx.amount > 0 ? '#16a34a' : '#dc2626' }}>
                    {tx.amount > 0 ? '+' : ''}{tx.amount}
                  </span>
                  <span style={{ marginLeft: '12px', color: '#334155' }}>{tx.description}</span>
                </div>
                <span style={{ color: '#64748b', fontSize: '14px' }}>
                  {new Date(tx.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default App;