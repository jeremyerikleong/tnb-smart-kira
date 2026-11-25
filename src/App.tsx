import { useState, useEffect, useMemo, useRef } from 'react';
import { toPng } from 'html-to-image';
import { Users, FileText, Share2, Check, Plus, Trash2, HelpCircle, Camera, RotateCcw, Calendar, Moon, ChevronDown } from 'lucide-react';

import type { BillState, Roommate } from './types';
import { DEFAULT_STATE } from './consts';
import Guidance from './components/Guidance';
import EmptyBillSummary from './components/EmptyBillSummary';
import ConfirmModal from './components/ConfirmModal';
import Footer from './components/Footer';
import AppLogo from './components/AppLogo';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export default function App() {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();

  const [state, setState] = useState<BillState & { billingMonth?: number; billingYear?: number }>(() => {
    try {
      const saved = localStorage.getItem('tnb_bill_days_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_STATE,
          billingMonth: currentMonth,
          billingYear: currentYear,
          ...parsed,
        };
      }
    } catch (evt) {
      console.error(evt);
    }
    return {
      ...DEFAULT_STATE,
      billingMonth: currentMonth,
      billingYear: currentYear,
    };
  });

  const [copied, setCopied] = useState(false);
  const [snapshotToast, setSnapshotToast] = useState<{ message: string; visible: boolean } | null>(null);
  const [activeTab, setActiveTab] = useState<'calculator' | 'guide'>('calculator');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const hideToastTimerRef = useRef<number | null>(null);
  const removeToastTimerRef = useRef<number | null>(null);

  const selectedMonth = state.billingMonth ?? currentMonth;
  const selectedYear = state.billingYear ?? currentYear;

  const yearOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = currentYear - 5; y <= currentYear + 2; y++) {
      years.push(y);
    }
    return years;
  }, [currentYear]);

  useEffect(() => {
    try {
      localStorage.setItem('tnb_bill_days_v1', JSON.stringify(state));
    } catch (evt) {
      console.error(evt);
    }
  }, [state]);

  useEffect(() => {
    return () => {
      if (hideToastTimerRef.current) window.clearTimeout(hideToastTimerRef.current);
      if (removeToastTimerRef.current) window.clearTimeout(removeToastTimerRef.current);
    };
  }, []);

  const calculationResults = useMemo(() => {
    const parsedDays = Number(state.totalDaysInMonth);
    const totalDays = Number.isFinite(parsedDays) && parsedDays > 0 ? parsedDays : 1;

    const parsedBill = parseFloat(String(state.totalBillAmount));
    const netBill = Number.isFinite(parsedBill) && parsedBill > 0 ? parsedBill : 0;

    const roommatesWithPresence = state.roommates.map(r => {
      const safeAbsent = Math.min(totalDays, Math.max(0, Number(r.absentDays) || 0));
      const presentDays = totalDays - safeAbsent;

      return { ...r, presentDays, safeAbsent };
    });

    const totalPresentDaysSum = roommatesWithPresence.reduce((sum, r) => sum + r.presentDays, 0);
    const perDayRate = totalPresentDaysSum > 0 ? netBill / totalPresentDaysSum : 0;

    const detailedRoommates = roommatesWithPresence.map(r => {
      let shareAmount = 0;
      let ratio = 0;

      if (totalPresentDaysSum > 0) {
        ratio = r.presentDays / totalPresentDaysSum;
        shareAmount = ratio * netBill;
      } else if (state.roommates.length > 0) {
        ratio = 1 / state.roommates.length;
        shareAmount = ratio * netBill;
      }

      const displayName = r.name.trim() !== '' ? r.name : 'Unnamed Roommate';

      return { ...r, name: displayName, ratio, shareAmount };
    });

    return { netBill, perDayRate, totalPresentDaysSum, detailedRoommates };
  }, [state]);

  function showSnapshotToast(message: string) {
    if (hideToastTimerRef.current) window.clearTimeout(hideToastTimerRef.current);
    if (removeToastTimerRef.current) window.clearTimeout(removeToastTimerRef.current);

    setSnapshotToast({ message, visible: false });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setSnapshotToast(prev => (prev ? { ...prev, visible: true } : null));
      });
    });

    hideToastTimerRef.current = window.setTimeout(() => {
      setSnapshotToast(prev => (prev ? { ...prev, visible: false } : null));

      removeToastTimerRef.current = window.setTimeout(() => {
        setSnapshotToast(null);
      }, 450);
    }, 2600);
  }

  function handleMonthOrYearChange(newMonth: number, newYear: number) {
    const daysInSelectedMonth = new Date(newYear, newMonth + 1, 0).getDate();
    setState(prev => ({
      ...prev,
      billingMonth: newMonth,
      billingYear: newYear,
      totalDaysInMonth: daysInSelectedMonth,
    }));
  }

  function updateRoommate(id: string, field: keyof Roommate, value: any) {
    setState(prev => ({
      ...prev,
      roommates: prev.roommates.map(r => r.id === id ? { ...r, [field]: value } : r)
    }));
  }

  function addRoommate() {
    setState(prev => ({
      ...prev,
      roommates: [
        ...prev.roommates,
        {
          id: Date.now().toString(),
          name: `Roommate ${prev.nextRoommateNumber}`,
          absentDays: 0,
        }
      ],
      nextRoommateNumber: prev.nextRoommateNumber + 1
    }));
  }

  function confirmReset() {
    setResetModalOpen(true);
  }

  function removeRoommate(id: string, name: string) {
    setDeleteTarget({ id, name });
  }

  function generateSummary() {
    const dateStr = `${SHORT_MONTHS[selectedMonth]} ${selectedYear}`;
    let text = `⚡ *TNB Smart Kira - ${dateStr}* ⚡\n`;
    text += `━━━━━━━━━━━━━━━━━━━\n`;
    text += `📄 *Total Bill:* RM ${Number(state.totalBillAmount).toFixed(2)}\n`;
    text += `📅 *Billing Cycle:* ${state.totalDaysInMonth} Days\n`;
    text += `💡 *Per Day Rate:* RM ${calculationResults.perDayRate.toFixed(2)}/day\n`;
    text += `━━━━━━━━━━━━━━━━━━━\n\n`;
    text += `*Individual Breakdown:* \n`;

    calculationResults.detailedRoommates.forEach((r, idx) => {
      text += `${idx + 1}. *${r.name}*\n`;
      text += `   • Present: ${r.presentDays} days (${r.safeAbsent} days away)\n`;
      text += `   • *Pay: RM ${r.shareAmount.toFixed(2)}*\n\n`;
    });

    text += `Calculated via TNB Smart Kira`;
    return text;
  }

  async function copyToClipboard() {
    const text = generateSummary();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  }

  async function handleCaptureSnapshot() {
    if (!exportRef.current) return;

    try {
      const dataUrl = await toPng(exportRef.current, {
        cacheBust: true,
        quality: 0.95,
      });

      const monthSlug = SHORT_MONTHS[selectedMonth].toLowerCase();
      const shortYear = selectedYear.toString().slice(-2);
      const dateString = `${monthSlug}-${shortYear}`;
      const filename = `tnb-smart-kira-summary-${dateString}.png`;

      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      link.click();

      showSnapshotToast(`Saved ${filename}`);
    } catch (err) {
      console.error('Failed to capture bill summary screenshot:', err);
    }
  }

  return (
    <>
      <div className="min-h-screen flex flex-col bg-slate-900 text-slate-100 font-sans antialiased selection:bg-yellow-500 selection:text-slate-950">
        <header className="bg-slate-950 border-b border-slate-800 sticky top-0 z-30 shadow-md">
          <div className="max-w-5xl mx-auto px-4 py-3 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <AppLogo />
              <div>
                <h1 className="text-lg sm:text-xl font-bold tracking-tight bg-linear-to-r from-yellow-400 via-amber-200 to-white bg-clip-text text-transparent">
                  TNB Smart Kira
                </h1>
                <p className="text-xs text-slate-400">Prorate utility bills based on nights slept at home</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setActiveTab('calculator')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${activeTab === 'calculator'
                  ? 'bg-yellow-500 text-slate-950 font-semibold shadow'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
              >
                Calculator
              </button>
              <button
                onClick={() => setActiveTab('guide')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition flex items-center space-x-1 ${activeTab === 'guide'
                  ? 'bg-yellow-500 text-slate-950 font-semibold shadow'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>How it Works</span>
              </button>

              {activeTab !== 'guide' && (
                <button
                  onClick={confirmReset}
                  title="Reset data"
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-slate-700 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-6">
          {activeTab === 'guide' ? <Guidance /> : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-5 shadow-xl backdrop-blur-sm">
                  <div className="flex items-center space-x-2.5 mb-4">
                    <div className="p-2 bg-yellow-500/10 rounded-lg text-yellow-400">
                      <FileText className="w-5 h-5" />
                    </div>
                    <h2 className="font-bold text-base text-white">Bill & Billing Cycle Details</h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="billing-month" className="block text-xs font-medium text-slate-300 mb-1.5">
                        Billing Month
                      </label>
                      <div className="relative">
                        <select
                          id="billing-month"
                          value={selectedMonth}
                          onChange={evt => handleMonthOrYearChange(Number(evt.target.value), selectedYear)}
                          className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-xl pl-3.5 pr-9 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500 transition cursor-pointer"
                        >
                          {MONTHS.map((month, idx) => (
                            <option key={month} value={idx}>
                              {month}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="billing-year" className="block text-xs font-medium text-slate-300 mb-1.5">
                        Billing Year
                      </label>
                      <div className="relative">
                        <select
                          id="billing-year"
                          value={selectedYear}
                          onChange={evt => handleMonthOrYearChange(selectedMonth, Number(evt.target.value))}
                          className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-xl pl-3.5 pr-9 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500 transition cursor-pointer"
                        >
                          {yearOptions.map(year => (
                            <option key={year} value={year}>
                              {year}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="total-bill-amount" className="block text-xs font-medium text-slate-300 mb-1.5">
                        Total TNB Bill Amount (RM) *
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 text-sm font-semibold">RM</span>
                        <input
                          id="total-bill-amount"
                          type="text"
                          inputMode="decimal"
                          value={state.totalBillAmount === 0 ? '' : state.totalBillAmount}
                          onChange={evt => {
                            let val = evt.target.value;
                            val = val.replace(/[^0-9.]/g, '');

                            const parts = val.split('.');
                            if (parts.length > 2) {
                              val = parts[0] + '.' + parts.slice(1).join('');
                            }

                            setState(s => ({
                              ...s,
                              totalBillAmount: val === '' ? 0 : (val.endsWith('.') ? val as any : parseFloat(val) || 0)
                            }));
                          }}
                          onFocus={evt => evt.target.select()}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-11 pr-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:border-yellow-500 transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          placeholder="0.00"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="total-days-in-month" className="block text-xs font-medium text-slate-300 mb-1.5">
                        Total Days in This Month / Cycle
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 text-sm">
                          <Calendar className="w-4 h-4 text-slate-400" />
                        </span>
                        <input
                          id="total-days-in-month"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={state.totalDaysInMonth === 0 ? '' : state.totalDaysInMonth}
                          onChange={evt => {
                            const val = evt.target.value.replace(/\D/g, '');
                            setState(s => ({ ...s, totalDaysInMonth: parseInt(val, 10) || 0 }));
                          }}
                          onFocus={evt => evt.target.select()}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500 transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          placeholder="30"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="estimated-per-day-rate" className="block text-xs font-medium text-slate-300 mb-1.5">
                        Estimated Per-Day Rate (RM)
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-yellow-400 text-sm font-bold">RM</span>
                        <input
                          id="estimated-per-day-rate"
                          type="text"
                          readOnly
                          tabIndex={-1}
                          value={calculationResults.perDayRate.toFixed(2)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-11 pr-4 py-2.5 text-sm font-extrabold text-yellow-400 focus:outline-none focus:ring-0 focus:border-slate-700 cursor-default select-none pointer-events-none opacity-90"
                        />
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">Calculated automatically based on net bill divided by total house present days.</p>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-5 shadow-xl backdrop-blur-sm">
                  <div className={`flex items-center justify-between ${state.roommates.length === 0 ? 'mb-0' : 'mb-4'}`}>
                    <div className="flex items-center space-x-2.5">
                      <div className="p-2 bg-yellow-500/10 rounded-lg text-yellow-400">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="font-bold text-base text-white">2. Housemates & Days Away</h2>
                        <p className="text-xs text-slate-400">Enter how many days each person was away</p>
                      </div>
                    </div>

                    <button
                      onClick={addRoommate}
                      className="flex items-center px-3 py-1.5 bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-semibold rounded-xl text-xs transition shadow"
                    >
                      <Plus className="w-4 h-4" />
                      <span className="hidden md:flex md:ml-1">Add Person</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {state.roommates.map((room, index) => {
                      const presentDays = Math.max(0, state.totalDaysInMonth - room.absentDays);
                      return (
                        <div
                          key={room.id}
                          className="bg-slate-900/90 border border-slate-700/80 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center space-x-3 w-full sm:w-1/3">
                            <span className="w-6 h-6 rounded-full bg-slate-800 text-yellow-400 font-bold text-xs flex items-center justify-center border border-slate-700 shrink-0">
                              {index + 1}
                            </span>
                            <input
                              type="text"
                              value={room.name}
                              onChange={evt => updateRoommate(room.id, 'name', evt.target.value)}
                              className="bg-transparent border-b border-slate-700 focus:border-yellow-500 text-sm font-semibold text-white px-1 py-0.5 w-full focus:outline-none"
                              placeholder="Name"
                            />
                          </div>

                          <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-0.5">Days Away</label>
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                value={room.absentDays === 0 ? '' : room.absentDays}
                                onChange={evt => {
                                  const val = evt.target.value.replace(/\D/g, '');
                                  updateRoommate(room.id, 'absentDays', val === '' ? 0 : parseInt(val, 10));
                                }}
                                onFocus={evt => evt.target.select()}
                                className="w-24 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-yellow-500 text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                placeholder="0"
                              />
                            </div>

                            <div className="text-right pl-2">
                              <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                                <Moon className="w-3 h-3 text-yellow-400" />
                                <span>Present</span>
                              </span>
                              <span className="text-xs font-bold text-yellow-400">{presentDays} days</span>
                            </div>
                          </div>

                          <button
                            onClick={() => removeRoommate(room.id, room.name)}
                            className="text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-800 transition disabled:opacity-30 self-end sm:self-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div className="bg-linear-to-br from-slate-800 via-slate-800 to-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl sticky top-20"
                  ref={summaryRef}>
                  <div className="flex items-start justify-between pb-4 border-b border-slate-700 mb-5">
                    <div>
                      <h2 className="text-base font-bold text-white">Prorated Bill Summary</h2>
                      <p className="text-xs text-slate-400">
                        {MONTHS[selectedMonth]} {selectedYear}
                      </p>
                      <p className="text-xs text-slate-400">
                        Deducted for absent days
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-4">
                      {state.roommates.length > 0 && (
                        <button
                          onClick={handleCaptureSnapshot}
                          title="Save as Image Snapshot"
                          className="snapshot-exclude p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-yellow-400 hover:text-yellow-300 transition cursor-pointer shadow-sm"
                        >
                          <Camera className="w-4 h-4" />
                        </button>
                      )}

                      <div className="text-right">
                        <span className="block text-[10px] text-slate-400 uppercase tracking-wider">Net Bill</span>
                        <span className="text-xl font-extrabold text-yellow-400">
                          RM {calculationResults.netBill.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {state.roommates.length === 0 ? <EmptyBillSummary /> : (
                    <>
                      <div className="space-y-3 mb-6 max-h-95 overflow-y-auto">
                        {calculationResults.detailedRoommates.map(r => (
                          <div
                            key={r.id}
                            className="bg-slate-900/80 border border-slate-700 rounded-xl p-4 flex items-center justify-between"
                          >
                            <div className="space-y-1">
                              <h3 className="text-sm font-bold text-white">{r.name}</h3>
                              <p className="text-xs text-slate-400">
                                {r.presentDays} days present ({r.safeAbsent} days away)
                              </p>
                            </div>

                            <div className="text-right">
                              <span className="text-xs text-slate-400 block">To Pay</span>
                              <span className="text-base font-extrabold text-yellow-400">
                                RM {r.shareAmount.toFixed(2)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <button
                        onClick={copyToClipboard}
                        className="snapshot-exclude w-full flex items-center justify-center space-x-2 py-3 px-4 bg-linear-to-r from-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-yellow-500/20 transition text-sm"
                      >
                        {copied ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Copied Summary!</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-4 h-4" />
                            <span>Copy Summary</span>
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div style={{ position: 'absolute', left: '-9999px', top: '-9999px', width: '450px' }}>
                <div
                  ref={exportRef}
                  className="bg-slate-900 border border-slate-700 rounded-2xl p-6 text-slate-100 shadow-2xl space-y-5"
                >
                  <div className="flex items-center space-x-2">
                    <AppLogo />
                    <span className="font-bold text-sm bg-linear-to-r from-yellow-400 via-amber-200 to-white bg-clip-text text-transparent">
                      TNB Smart Kira
                    </span>
                  </div>

                  <div className="flex items-start justify-between pb-4 border-b border-slate-700">
                    <div>
                      <h2 className="text-base font-bold text-white">Prorated Bill Summary</h2>
                      <p className="text-xs text-slate-400">
                        {MONTHS[selectedMonth]} {selectedYear}
                      </p>
                      <p className="text-xs text-slate-400">
                        Deducted for absent days
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase tracking-wider">Net Bill</span>
                        <span className="text-xl font-extrabold text-yellow-400">
                          RM {calculationResults.netBill.toFixed(2)}
                        </span>
                      </div>

                      <div className="pt-1">
                        <span className="block text-[10px] text-slate-400 uppercase tracking-wider">Per-Day Rate</span>
                        <span className="text-xs font-bold text-slate-300">
                          RM {calculationResults.perDayRate.toFixed(2)} / day
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {calculationResults.detailedRoommates.map(r => (
                      <div
                        key={r.id}
                        className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 flex items-center justify-between"
                      >
                        <div className="space-y-1">
                          <h3 className="text-sm font-bold text-white">{r.name}</h3>
                          <p className="text-xs text-slate-400">
                            {r.presentDays} days present ({r.safeAbsent} days away)
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-slate-400 block">To Pay</span>
                          <span className="text-base font-extrabold text-yellow-400">
                            RM {r.shareAmount.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          )}
        </main>

        <Footer />

        {snapshotToast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed bottom-5 right-5 z-50 flex items-center space-x-2.5 bg-slate-950 border border-yellow-500/50 text-slate-100 px-4 py-3 rounded-xl shadow-2xl text-xs font-medium transition-all duration-450 ease-out pointer-events-none ${snapshotToast.visible
              ? 'opacity-100 translate-x-0'
              : 'opacity-0 translate-x-12'
              }`}
          >
            <span className="w-5 h-5 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" />
            </span>
            <span>{snapshotToast.message}</span>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={resetModalOpen}
        title="Reset Form"
        message="Are you sure you want to reset all data? This will clear all bill details, cycle days, and housemate records back to default."
        confirmText="Reset"
        onConfirm={() =>
          setState({
            ...DEFAULT_STATE,
            billingMonth: currentMonth,
            billingYear: currentYear,
          })
        }
        onClose={() => setResetModalOpen(false)}
      />

      <ConfirmModal
        isOpen={deleteTarget !== null}
        title="Remove Housemate"
        message="Are you sure you want to remove"
        roommateName={deleteTarget?.name}
        confirmText="Confirm"
        onConfirm={() => {
          if (deleteTarget) {
            setState(prev => ({
              ...prev,
              roommates: prev.roommates.filter(r => r.id !== deleteTarget.id)
            }));
            setDeleteTarget(null);
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}