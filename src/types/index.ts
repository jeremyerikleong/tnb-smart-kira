export interface Roommate {
    id: string;
    name: string;
    absentDays: number;
}
export interface BillState {
    totalBillAmount: number;
    totalDaysInMonth: number;
    roommates: Roommate[];
}