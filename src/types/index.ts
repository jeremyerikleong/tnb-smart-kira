export interface Roommate {
    id: string;
    name: string;
    absentDays: number;
}
export interface BillState {
    totalBillAmount: number;
    totalDaysInMonth: number;
    roommates: Roommate[];
    nextRoommateNumber: number;
}

export interface ConfirmModalProps {
    isOpen: boolean;
    title: string;
    message: string;
    roommateName?: string;
    warningText?: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    onClose: () => void;
}