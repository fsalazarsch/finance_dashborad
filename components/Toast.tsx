
import React, { useEffect } from 'react';

interface ToastProps {
  message: string;
  onUndo: () => void;
  onClose: () => void;
  duration?: number;
}

const Toast: React.FC<ToastProps> = ({ message, onUndo, onClose, duration = 5000 }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-4 bg-text-primary text-bg-primary px-4 py-3 rounded-lg shadow-lg animate-slide-up">
      <span className="text-sm font-medium">{message}</span>
      <div className="flex items-center gap-3">
        <button
          onClick={onUndo}
          className="text-accent-foreground font-bold text-sm hover:underline focus:outline-none"
        >
          Deshacer
        </button>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white focus:outline-none"
          aria-label="Cerrar notificación"
        >
          &times;
        </button>
      </div>
    </div>
  );
};

export default Toast;
