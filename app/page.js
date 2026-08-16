'use client';

import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function Home() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  if (loading) return <p>Loading...</p>;

  return session ? <Dashboard session={session} /> : <Auth />;
}

function Auth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('signin');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const { error } = mode === 'signin'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    if (error) setError(error.message);
  }

  return (
    <div>
      <h1>ATOM Tracker</h1>
      <p className="sub">Free invoice &amp; expense tracking for freelancers</p>
      <div className="card">
        <form onSubmit={handleSubmit}>
          <input type="email" placeholder="Email" value={email}
            onChange={e => setEmail(e.target.value)} required />
          <input type="password" placeholder="Password" value={password}
            onChange={e => setPassword(e.target.value)} required minLength={6} />
          {error && <p className="error">{error}</p>}
          <button type="submit">{mode === 'signin' ? 'Sign In' : 'Sign Up'}</button>
        </form>
        <p style={{ marginTop: 12 }}>
          {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
          <a href="#" onClick={(e) => { e.preventDefault(); setMode(mode === 'signin' ? 'signup' : 'signin'); }}>
            {mode === 'signin' ? 'Sign up' : 'Sign in'}
          </a>
        </p>
      </div>
    </div>
  );
}

function Dashboard({ session }) {
  const [entries, setEntries] = useState([]);
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [contact, setContact] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadEntries(); }, []);

  async function loadEntries() {
    setLoading(true);
    const { data } = await supabase
      .from('entries')
      .select('*')
      .order('entry_date', { ascending: false });
    setEntries(data || []);
    setLoading(false);
  }

  async function addEntry(e) {
    e.preventDefault();
    if (!amount) return;
    await supabase.from('entries').insert({
      user_id: session.user.id,
      type,
      amount: parseFloat(amount),
      contact_name: contact,
      category,
      status: 'unpaid',
    });
    setAmount(''); setContact(''); setCategory('');
    loadEntries();
  }

  async function deleteEntry(id) {
    await supabase.from('entries').delete().eq('id', id);
    loadEntries();
  }

  const income = entries.filter(e => e.type === 'invoice').reduce((s, e) => s + Number(e.amount), 0);
  const expense = entries.filter(e => e.type === 'expense').reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>ATOM Tracker</h1>
        <button className="secondary" onClick={() => supabase.auth.signOut()}>Sign Out</button>
      </div>
      <p className="sub">{session.user.email}</p>

      <div className="total-box">
        <div className="stat income">
          <div>Income</div>
          <div className="amount">${income.toFixed(2)}</div>
        </div>
        <div className="stat expense">
          <div>Expenses</div>
          <div className="amount">${expense.toFixed(2)}</div>
        </div>
      </div>

      <div className="card">
        <form onSubmit={addEntry}>
          <select value={type} onChange={e => setType(e.target.value)}>
            <option value="expense">Expense</option>
            <option value="invoice">Invoice (Income)</option>
          </select>
          <input type="number" step="0.01" placeholder="Amount" value={amount}
            onChange={e => setAmount(e.target.value)} required />
          <input type="text" placeholder="Client / Vendor name" value={contact}
            onChange={e => setContact(e.target.value)} />
          <input type="text" placeholder="Category (optional)" value={category}
            onChange={e => setCategory(e.target.value)} />
          <button type="submit">Add Entry</button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Entries</h3>
        {loading && <p>Loading...</p>}
        {!loading && entries.length === 0 && <p>No entries yet — add your first one above.</p>}
        {entries.map(entry => (
          <div className="entry-row" key={entry.id}>
            <div>
              <strong>{entry.type === 'invoice' ? '+' : '-'}${Number(entry.amount).toFixed(2)}</strong>
              {' '}— {entry.contact_name || 'No name'} {entry.category ? `(${entry.category})` : ''}
              <div style={{ fontSize: '0.85rem', color: '#888' }}>{entry.entry_date}</div>
            </div>
            <button className="secondary" onClick={() => deleteEntry(entry.id)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
