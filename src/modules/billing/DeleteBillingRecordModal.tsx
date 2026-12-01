import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2, AlertTriangle } from 'lucide-react';
import { ResponsiveModal } from '../../components/responsive/ResponsiveModal';

export interface DeleteBillingTarget {
  kind: 'agreement' | 'payment' | 'expense';
  id: string;
  title: string;
  description: string;
}

interface DeleteBillingRecordModalProps {
  isOpen: boolean;
  target: DeleteBillingTarget | null;
  onClose: () => void;
  onConfirm: (target: DeleteBillingTarget) => Promise<void>;
}

export const DeleteBillingRecordModal: React.FC<DeleteBillingRecordModalProps> = ({
  isOpen,
  target,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!target) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    setErrorMsg(null);
    try {
      await onConfirm(target);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t('common.error', 'Failed to delete record'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={() => {
        if (!deleting) {
          setErrorMsg(null);
          onClose();
        }
      }}
      title={target.title}
      subtitle={t('billing.deleteOwnerSubtitle', 'Owner-only permanent removal from Billing Ledger')}
      icon={Trash2}
      maxWidth="md"
      footer={
        <>
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg min-h-[44px]"
          >
            {t('common.cancel', 'Cancel')}
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleConfirm}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm disabled:opacity-50 min-h-[44px]"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {deleting ? t('common.loading', 'Deleting...') : t('billing.confirmDeleteRecord', 'Confirm Delete')}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="text-xs font-semibold text-slate-900">{target.description}</div>
        </div>

        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl space-y-2 text-xs text-rose-900">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{t('billing.deleteWhatHappensTitle', 'What happens when you delete this record:')}</span>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-rose-800">
            <li>{t('billing.deleteEffectLedger', 'Removed from the Billing ledger, Client/Case dossiers, and all balance calculations immediately.')}</li>
            {target.kind === 'agreement' && (
              <li>{t('billing.deleteEffectAgreementPayments', 'Any linked payments will remain in the ledger as unassigned (detached from this agreement).')}</li>
            )}
            {target.kind === 'payment' && (
              <li>{t('billing.deleteEffectReceiptNumber', 'Its sequential receipt number will remain retired and will not be reused.')}</li>
            )}
            <li>{t('billing.deleteEffectAuditLog', 'A permanent DELETE record (who, when, amount, and snapshot) is preserved in the Audit Log.')}</li>
          </ul>
        </div>

        {errorMsg && (
          <div className="p-2.5 bg-rose-100 border border-rose-300 rounded-lg text-xs text-rose-900">
            {errorMsg}
          </div>
        )}
      </div>
    </ResponsiveModal>
  );
};
