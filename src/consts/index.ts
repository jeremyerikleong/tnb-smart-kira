import type { Roommate, BillState } from '../types';

export const DEFAULT_ROOMMATES: Roommate[] = [
    { id: '1', name: 'Joe Doe', absentDays: 5 },
    { id: '2', name: 'Jane Doe', absentDays: 0 },
    { id: '3', name: 'Johnny Doe', absentDays: 10 },
    { id: '4', name: 'Jenny Doe', absentDays: 2 },
];

export const DEFAULT_STATE: BillState = {
    totalBillAmount: 0,
    totalDaysInMonth: 30,
    roommates: [],
    nextRoommateNumber: 1
};