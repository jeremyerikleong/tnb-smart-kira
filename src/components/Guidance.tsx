import { Info } from 'lucide-react';

export default function Guidance() {
    return (
        <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center space-x-3 text-yellow-400 mb-2">
                <Info className="w-6 h-6" />
                <h2 className="text-lg font-bold text-white">How TNB Smart Kira Works</h2>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
                When flatmates travel back to their hometowns, go on vacation, or stay elsewhere for work trips during the month, they use less electricity (no aircon usage, less lighting, fewer appliance charges).
            </p>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700 text-xs text-slate-300 space-y-2">
                <p className="font-semibold text-yellow-400">Formula Used:</p>
                <p>1. <strong>Present Days</strong> = Total Days in Month minus Days Absent.</p>
                <p>2. Each roommate&apos;s share ratio = <code className="bg-slate-800 px-1.5 py-0.5 rounded text-yellow-300">Their Present Days / Total House Present Days Sum</code>.</p>
                <p>3. Final Amount = Ratio × Net TNB Bill.</p>
            </div>
            <p className="text-xs text-slate-400">
                This ensures nobody pays for electricity while they weren&apos;t even physically sleeping in the house!
            </p>
        </div>
    )
}