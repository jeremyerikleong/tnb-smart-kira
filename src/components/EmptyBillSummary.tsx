import { Users } from 'lucide-react';

export default function EmptyBillSummary() {
    return (
        <div className="text-center py-8 text-slate-400 text-xs space-y-2">
            <Users className="w-8 h-8 mx-auto opacity-40 text-yellow-400" />
            <p>No housemates added yet</p>
            <p className="text-[10px]">
                Click <span className="hidden md:inline">"Add Person"</span><span className="inline md:hidden">"+"</span> on the left to start splitting the bill
            </p>
        </div>
    )
}