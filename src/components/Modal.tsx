import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  position?: 'top' | 'center';
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  title,
  onClose,
  position = 'top',
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const alignmentClasses =
    position === 'top'
      ? 'items-start justify-center pt-[max(3.75rem,calc(env(safe-area-inset-top,0px)+3.5rem))] pb-24 sm:pt-20'
      : 'items-center justify-center py-8';

  const modalContent = (
    <div
      className={`animate-backdrop-fade fixed inset-0 z-50 flex overflow-y-auto overscroll-contain bg-black/70 px-4 backdrop-blur-sm ${alignmentClasses}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="arcana-modal-title"
      data-modal-position={position}
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-md rounded-2xl border border-[#77718D]/30 bg-[#222438] p-6 text-[#F5F1F5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3 id="arcana-modal-title" className="font-display text-2xl font-semibold text-[#F5F1F5]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#C9C5D0] transition-colors hover:bg-[#303044] hover:text-[#F5F1F5] focus-visible:outline-2 focus-visible:outline-[#D2B982]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalContent, document.body);
  }

  return modalContent;
};
