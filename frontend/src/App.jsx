import React, { useState, useEffect, useRef } from 'react';
import { BedDouble, Utensils, BellRing, Send, Bot, User, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function App() {
  const [activeTab, setActiveTab] = useState('rooms');
  const [data, setData] = useState({ rooms: [], menu: [], services: [] });
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Welcome to HotelOps AI! Ask me to book rooms, update the restaurant menu, or dispatch room services.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  const fetchDashboard = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/dashboard`);
      const json = await res.json();
      setData({
        rooms: json.rooms || [],
        menu: json.menu || [],
        services: json.services || [],
      });
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessages((prev) => [...prev, { role: 'assistant', text: json.detail || 'Backend error occurred.' }]);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', text: json.reply || 'Action completed.' }]);
        await fetchDashboard();
      }
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Error connecting to HotelOps AI backend.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row font-sans">
      <div className="flex-1 p-6 overflow-y-auto">
        <header className="flex items-center justify-between mb-6 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-indigo-400">HotelOps AI</h1>
            <p className="text-sm text-slate-400">Agentic Hotel Operations Platform</p>
          </div>
          <button
            onClick={fetchDashboard}
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm transition"
          >
            <RefreshCw className="w-4 h-4" /> Sync
          </button>
        </header>

        <div className="flex gap-3 mb-6">
          <button
            onClick={() => setActiveTab('rooms')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
              activeTab === 'rooms' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
            }`}
          >
            <BedDouble className="w-4 h-4" /> Rooms ({data.rooms.length})
          </button>
          <button
            onClick={() => setActiveTab('restaurant')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
              activeTab === 'restaurant' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Utensils className="w-4 h-4" /> Restaurant ({data.menu.length})
          </button>
          <button
            onClick={() => setActiveTab('services')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
              activeTab === 'services' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
            }`}
          >
            <BellRing className="w-4 h-4" /> Services ({data.services.length})
          </button>
        </div>

        {activeTab === 'rooms' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.rooms.map((room) => (
              <div key={room.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex justify-between items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold">Room {room.room_number}</span>
                    <span className="text-xs px-2 py-0.5 bg-slate-800 rounded text-slate-300">{room.room_type}</span>
                  </div>
                  <p className="text-sm text-slate-400 mt-1">${room.price}/night</p>
                  <p className="text-sm text-slate-300 mt-1">
                    Guest: <span className="font-medium text-indigo-300">{room.guest_name || 'Vacant'}</span>
                  </p>
                </div>
                <div>
                  {room.is_available ? (
                    <span className="flex items-center gap-1 text-emerald-400 text-sm font-medium bg-emerald-950/60 px-3 py-1 rounded-full">
                      <CheckCircle2 className="w-4 h-4" /> Available
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-rose-400 text-sm font-medium bg-rose-950/60 px-3 py-1 rounded-full">
                      <XCircle className="w-4 h-4" /> Occupied
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'restaurant' && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-sm">
                  <th className="p-4">Dish Name</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Availability</th>
                </tr>
              </thead>
              <tbody>
                {data.menu.map((item) => (
                  <tr key={item.id} className="border-b border-slate-800/60 hover:bg-slate-800/40">
                    <td className="p-4 font-medium">{item.name}</td>
                    <td className="p-4 text-slate-400">{item.category}</td>
                    <td className="p-4">${item.price.toFixed(2)}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        item.in_stock ? 'bg-emerald-950 text-emerald-400' : 'bg-rose-950 text-rose-400'
                      }`}>
                        {item.in_stock ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'services' && (
          <div className="space-y-3">
            {data.services.map((srv) => (
              <div key={srv.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex justify-between items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">#{srv.id}</span>
                    <span className="font-semibold text-indigo-300">Room {srv.room_number}</span>
                    <span className="text-sm bg-slate-800 px-2 py-0.5 rounded">{srv.service_type}</span>
                  </div>
                  <p className="text-sm text-slate-400 mt-1">{srv.notes || 'No extra notes'}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  srv.status === 'Completed'
                    ? 'bg-emerald-950 text-emerald-400'
                    : srv.status === 'In Progress'
                    ? 'bg-amber-950 text-amber-400'
                    : 'bg-indigo-950 text-indigo-400'
                }`}>
                  {srv.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="w-full md:w-[420px] bg-slate-900 border-l border-slate-800 flex flex-col h-[500px] md:h-screen">
        <div className="p-4 border-b border-slate-800 flex items-center gap-2 bg-slate-900/90">
          <Bot className="w-5 h-5 text-indigo-400" />
          <h2 className="font-semibold">Admin Operations Copilot</h2>
        </div>

        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role === 'assistant' && (
                <div className="w-7 h-7 rounded-full bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-indigo-400" />
                </div>
              )}
              <div className={`px-3.5 py-2.5 rounded-2xl text-sm max-w-[80%] whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-br-none'
                  : 'bg-slate-800 text-slate-200 rounded-bl-none'
              }`}>
                {m.text}
              </div>
              {m.role === 'user' && (
                <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-slate-300" />
                </div>
              )}
            </div>
          ))}
          {loading && <div className="text-xs text-slate-400 animate-pulse">Executing agent workflow...</div>}
          <div ref={chatEndRef} />
        </div>

        <div className="px-4 py-2 flex gap-1.5 overflow-x-auto border-t border-slate-800/60">
          {[
            'Book Room 101 for Rahul',
            'Add Mango Lassi ($6) to Beverages',
            'Create Spa request for Room 201',
          ].map((prompt) => (
            <button
              key={prompt}
              onClick={() => setInput(prompt)}
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-full whitespace-nowrap transition"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form onSubmit={sendMessage} className="p-3 border-t border-slate-800 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Command HotelOps AI..."
            className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-2 rounded-xl flex items-center justify-center transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
