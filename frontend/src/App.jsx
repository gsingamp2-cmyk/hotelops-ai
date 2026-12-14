import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  BedDouble,
  Utensils,
  BellRing,
  Send,
  Bot,
  User,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  Sparkles,
  LogOut,
  LogIn,
  Trash2,
  Clock,
  TrendingUp,
  Check,
  AlertCircle,
} from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');

export default function App() {
  const [activeTab, setActiveTab] = useState('rooms');
  const [data, setData] = useState({ rooms: [], menu: [], services: [] });
  const [initialLoading, setInitialLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [roomFilter, setRoomFilter] = useState('all'); // all | available | occupied

  // Quick Book Inline State
  const [bookingRoom, setBookingRoom] = useState(null);
  const [guestInput, setGuestInput] = useState('');

  // Toast Notification
  const [toast, setToast] = useState(null);

  // Copilot Chat
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'HotelOps AI Copilot online. Book or check out rooms, update menu stock/prices, or dispatch housekeeping & maintenance.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchDashboard = async (isManual = false) => {
    if (isManual) setSyncing(true);
    try {
      const res = await fetch(`${API_BASE}/api/dashboard`);
      const json = await res.json();
      setData({
        rooms: json.rooms || [],
        menu: json.menu || [],
        services: json.services || [],
      });
      if (isManual) showToast('Dashboard synced with live database');
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      if (isManual) showToast('Backend waking up or unreachable', 'error');
    } finally {
      setInitialLoading(false);
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Execute natural-language or 1-click UI actions through the agent
  const runAgentCommand = async (commandText, silentUserBubble = false) => {
    if (!commandText.trim() || loading) return;

    if (!silentUserBubble) {
      setMessages((prev) => [...prev, { role: 'user', text: commandText }]);
    }
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: commandText }),
      });
      const json = await res.json();
      if (!res.ok) {
        const errText = json.detail || 'Backend error occurred.';
        setMessages((prev) => [...prev, { role: 'assistant', text: errText }]);
        showToast(errText, 'error');
      } else {
        const replyText = json.reply || 'Action completed.';
        setMessages((prev) => [...prev, { role: 'assistant', text: replyText }]);
        showToast(replyText, 'success');
        await fetchDashboard();
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Connection timeout—Render may be waking up. Try again in a moment.' },
      ]);
      showToast('Connection error', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleChatSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const msg = input.trim();
    setInput('');
    runAgentCommand(msg, false);
  };

  const handleQuickBookSubmit = (e) => {
    e.preventDefault();
    if (!bookingRoom || !guestInput.trim()) return;
    const cmd = `Book Room ${bookingRoom} for ${guestInput.trim()}`;
    setBookingRoom(null);
    setGuestInput('');
    runAgentCommand(cmd, false);
  };

  // KPI Metrics
  const kpis = useMemo(() => {
    const totalRooms = data.rooms.length;
    const occupiedRooms = data.rooms.filter((r) => !r.is_available).length;
    const occupancyRate = totalRooms ? Math.round((occupiedRooms / totalRooms) * 100) : 0;
    const inStockItems = data.menu.filter((m) => m.in_stock).length;
    const openTickets = data.services.filter((s) => s.status !== 'Completed').length;
    return { totalRooms, occupiedRooms, occupancyRate, inStockItems, openTickets };
  }, [data]);

  // Filtered Views
  const filteredRooms = useMemo(() => {
    return data.rooms.filter((r) => {
      const matchesStatus =
        roomFilter === 'all' ||
        (roomFilter === 'available' && r.is_available) ||
        (roomFilter === 'occupied' && !r.is_available);
      const q = searchQuery.toLowerCase();
      const matchesQuery =
        !q ||
        String(r.room_number).toLowerCase().includes(q) ||
        (r.room_type || '').toLowerCase().includes(q) ||
        (r.guest_name || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [data.rooms, roomFilter, searchQuery]);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return data.menu.filter(
      (m) =>
        !q ||
        (m.name || '').toLowerCase().includes(q) ||
        (m.category || '').toLowerCase().includes(q)
    );
  }, [data.menu, searchQuery]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return data.services.filter(
      (s) =>
        !q ||
        String(s.room_number).toLowerCase().includes(q) ||
        (s.service_type || '').toLowerCase().includes(q) ||
        (s.status || '').toLowerCase().includes(q)
    );
  }, [data.services, searchQuery]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row font-sans selection:bg-indigo-500/30">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 left-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl border text-sm font-medium transition-all ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-700/70 text-rose-200'
              : 'bg-slate-900/95 border-indigo-500/50 text-slate-100'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span className="max-w-sm truncate">{toast.message}</span>
        </div>
      )}

      {/* Left Main Operations Workspace */}
      <div className="flex-1 p-5 md:p-8 overflow-y-auto">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-white">HotelOps AI</h1>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-800/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live
                </span>
              </div>
              <p className="text-xs text-slate-400">Autonomous Hospitality Command Center</p>
            </div>
          </div>

          <button
            onClick={() => fetchDashboard(true)}
            disabled={syncing}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-sm text-slate-200 transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 text-indigo-400 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync Data'}
          </button>
        </header>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 mb-7">
          <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
              <span>Occupancy Rate</span>
              <TrendingUp className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-2xl font-bold text-white">{kpis.occupancyRate}%</div>
            <div className="text-xs text-slate-500 mt-0.5">
              {kpis.occupiedRooms} of {kpis.totalRooms} rooms occupied
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
              <span>Available Rooms</span>
              <BedDouble className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-emerald-400">
              {kpis.totalRooms - kpis.occupiedRooms}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Ready for immediate check-in</div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
              <span>Menu Availability</span>
              <Utensils className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-bold text-white">
              {kpis.inStockItems}/{data.menu.length}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Dishes currently in stock</div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
              <span>Open Service Tickets</span>
              <BellRing className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-2xl font-bold text-white">{kpis.openTickets}</div>
            <div className="text-xs text-slate-500 mt-0.5">Pending or in-progress tasks</div>
          </div>
        </div>

        {/* Navigation Tabs + Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800/80 w-fit">
            <button
              onClick={() => setActiveTab('rooms')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                activeTab === 'rooms'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BedDouble className="w-4 h-4" /> Rooms ({data.rooms.length})
            </button>
            <button
              onClick={() => setActiveTab('restaurant')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                activeTab === 'restaurant'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Utensils className="w-4 h-4" /> Restaurant ({data.menu.length})
            </button>
            <button
              onClick={() => setActiveTab('services')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                activeTab === 'services'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BellRing className="w-4 h-4" /> Services ({data.services.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'rooms' && (
              <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
                {['all', 'available', 'occupied'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setRoomFilter(f)}
                    className={`px-2.5 py-1 rounded-lg capitalize transition cursor-pointer ${
                      roomFilter === f
                        ? 'bg-slate-800 text-white font-medium'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}

            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter..."
                className="bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 w-40 sm:w-52"
              />
            </div>
          </div>
        </div>

        {/* Loading Skeleton */}
        {initialLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-32 bg-slate-900/60 border border-slate-800/60 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {/* ROOMS TAB */}
            {activeTab === 'rooms' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredRooms.map((room) => (
                  <div
                    key={room.id}
                    className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 p-5 rounded-2xl flex flex-col justify-between gap-4 transition"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-bold text-white">Room {room.room_number}</span>
                          <span className="text-xs px-2.5 py-0.5 bg-slate-800 border border-slate-700/70 rounded-md text-slate-300">
                            {room.room_type}
                          </span>
                        </div>
                        <p className="text-sm text-slate-400 mt-1">${room.price}/night</p>
                      </div>

                      {room.is_available ? (
                        <span className="flex items-center gap-1 text-emerald-400 text-xs font-semibold bg-emerald-950/70 border border-emerald-800/60 px-3 py-1 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Available
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-rose-400 text-xs font-semibold bg-rose-950/70 border border-rose-800/60 px-3 py-1 rounded-full">
                          <XCircle className="w-3.5 h-3.5" /> Occupied
                        </span>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                      <div className="text-sm text-slate-400">
                        Guest:{' '}
                        <span className="font-medium text-indigo-300">
                          {room.guest_name || 'Vacant'}
                        </span>
                      </div>

                      {room.is_available ? (
                        bookingRoom === room.room_number ? (
                          <form onSubmit={handleQuickBookSubmit} className="flex items-center gap-1.5">
                            <input
                              type="text"
                              autoFocus
                              value={guestInput}
                              onChange={(e) => setGuestInput(e.target.value)}
                              placeholder="Guest name"
                              className="bg-slate-950 border border-indigo-500/60 rounded-lg px-2.5 py-1 text-xs text-white w-28 focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={loading}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-2.5 py-1 rounded-lg font-medium cursor-pointer"
                            >
                              Book
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setBookingRoom(null);
                                setGuestInput('');
                              }}
                              className="text-slate-400 hover:text-slate-200 text-xs px-1.5 py-1 cursor-pointer"
                            >
                              ✕
                            </button>
                          </form>
                        ) : (
                          <button
                            onClick={() => {
                              setBookingRoom(room.room_number);
                              setGuestInput('');
                            }}
                            disabled={loading}
                            className="flex items-center gap-1.5 text-xs font-medium bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/40 px-3 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            <LogIn className="w-3.5 h-3.5" /> Check In
                          </button>
                        )
                      ) : (
                        <button
                          onClick={() =>
                            runAgentCommand(`Check out guest from Room ${room.room_number}`, false)
                          }
                          disabled={loading}
                          className="flex items-center gap-1.5 text-xs font-medium bg-rose-500/10 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 px-3 py-1.5 rounded-lg transition cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" /> Check Out
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* RESTAURANT TAB */}
            {activeTab === 'restaurant' && (
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase tracking-wider bg-slate-900">
                      <th className="p-4">Dish Name</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Price</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Quick Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMenu.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-slate-800/60 hover:bg-slate-800/30 transition"
                      >
                        <td className="p-4 font-medium text-white">{item.name}</td>
                        <td className="p-4">
                          <span className="text-xs px-2.5 py-1 rounded-md bg-slate-800 text-slate-300">
                            {item.category}
                          </span>
                        </td>
                        <td className="p-4 font-mono text-sm text-slate-200">
                          ${item.price.toFixed(2)}
                        </td>
                        <td className="p-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              item.in_stock
                                ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/60'
                                : 'bg-rose-950/80 text-rose-400 border border-rose-800/60'
                            }`}
                          >
                            {item.in_stock ? 'In Stock' : 'Out of Stock'}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() =>
                              runAgentCommand(
                                `Mark ${item.name} as ${item.in_stock ? 'out of stock' : 'in stock'}`,
                                false
                              )
                            }
                            disabled={loading}
                            className="text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
                          >
                            {item.in_stock ? 'Mark Sold Out' : 'Restock'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* SERVICES TAB */}
            {activeTab === 'services' && (
              <div className="space-y-3">
                {filteredServices.map((srv) => (
                  <div
                    key={srv.id}
                    className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 p-4 rounded-2xl flex flex-wrap justify-between items-center gap-4 transition"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-mono text-slate-500">#{srv.id}</span>
                        <span className="font-semibold text-indigo-300">
                          Room {srv.room_number}
                        </span>
                        <span className="text-xs bg-slate-800 border border-slate-700/70 px-2.5 py-0.5 rounded-md text-slate-200">
                          {srv.service_type}
                        </span>
                      </div>
                      <p className="text-sm text-slate-400 mt-1">
                        {srv.notes || 'Standard service dispatch'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          srv.status === 'Completed'
                            ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/60'
                            : srv.status === 'In Progress'
                            ? 'bg-amber-950/80 text-amber-400 border border-amber-800/60'
                            : 'bg-indigo-950/80 text-indigo-400 border border-indigo-800/60'
                        }`}
                      >
                        {srv.status}
                      </span>

                      {srv.status === 'Pending' && (
                        <button
                          onClick={() =>
                            runAgentCommand(
                              `Update service request #${srv.id} status to In Progress`,
                              false
                            )
                          }
                          disabled={loading}
                          className="flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 transition cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" /> Start
                        </button>
                      )}

                      {srv.status !== 'Completed' && (
                        <button
                          onClick={() =>
                            runAgentCommand(
                              `Update service request #${srv.id} status to Completed`,
                              false
                            )
                          }
                          disabled={loading}
                          className="flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 transition cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Complete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Right Sidebar: Admin Operations Copilot */}
      <div className="w-full lg:w-[420px] bg-slate-900/95 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col h-[540px] lg:h-screen">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center">
              <Bot className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <h2 className="font-semibold text-sm text-white">Operations Copilot</h2>
              <p className="text-[11px] text-slate-400">Gemini 3.5 Flash-Lite + LangGraph</p>
            </div>
          </div>

          <button
            onClick={() =>
              setMessages([
                {
                  role: 'assistant',
                  text: 'Chat cleared. Ready for your next hotel operation command.',
                },
              ])
            }
            title="Clear conversation"
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Message Stream */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div className="w-7 h-7 rounded-full bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5 text-indigo-400" />
                </div>
              )}
              <div
                className={`px-3.5 py-2.5 rounded-2xl text-sm max-w-[82%] whitespace-pre-wrap leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-sm shadow-md shadow-indigo-600/10'
                    : 'bg-slate-800/90 text-slate-200 border border-slate-700/60 rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>
              {m.role === 'user' && (
                <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5 text-slate-300" />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-indigo-300 bg-indigo-950/40 border border-indigo-800/40 px-3 py-2 rounded-xl w-fit animate-pulse">
              <Sparkles className="w-3.5 h-3.5" /> Executing agent tool...
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Suggested Prompts */}
        <div className="px-4 py-2.5 flex gap-1.5 overflow-x-auto border-t border-slate-800/70 bg-slate-900/60">
          {[
            'Book Room 201 for Priya',
            'Add Truffle Pasta ($18) to Main',
            'Dispatch Housekeeping to Room 102',
          ].map((prompt) => (
            <button
              key={prompt}
              onClick={() => setInput(prompt)}
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/70 px-3 py-1 rounded-full whitespace-nowrap transition cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Chat Input */}
        <form onSubmit={handleChatSubmit} className="p-3.5 border-t border-slate-800 flex gap-2 bg-slate-900">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Command HotelOps AI..."
            className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 px-4 py-2.5 rounded-xl flex items-center justify-center transition cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
