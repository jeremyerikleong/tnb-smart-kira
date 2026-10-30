import { AlertTriangle, X } from 'lucide-react';
import type { ConfirmModalProps } from '../types';

export default function ConfirmModal({ isOpen, title, message, roommateName, warningText = 'This action cannot be undone', confirmText = 'Confirm', cancelText = 'Cancel', onConfirm, onClose }: ConfirmModalProps) {
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fadeIn cursor-pointer"
            onClick={onClose}
        >
            <div
                className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-5"
                onClick={(evt) => evt.stopPropagation()}
            >
                <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                        <div className="p-2.5 bg-yellow-500/10 border border-yellow-500/20 rounded-xl text-yellow-400">
                            <AlertTriangle className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-white">{title}</h3>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="space-y-1.5">
                    <p className="text-sm text-slate-300 leading-relaxed">
                        {message}{' '}
                        {roommateName && (
                            <span className="font-bold text-white">
                                {roommateName}
                            </span>
                        )}
                        {roommateName ? ' from the list?' : ''}
                    </p>
                    {warningText && (
                        <p className="text-xs font-medium text-amber-400/90">
                            {warningText}
                        </p>
                    )}
                </div>

                <div className="flex items-center justify-end space-x-3 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl text-xs transition"
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onConfirm();
                            onClose();
                        }}
                        className="px-4 py-2 bg-red-500 hover:bg-red-400 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-red-500/20"
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}