
import { useState, useCallback } from 'react';

export const useAdminConfirm = () => {
  const [isAdminPasswordModalOpen, setIsAdminPasswordModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const confirmAdmin = useCallback((action: () => void) => {
    setPendingAction(() => action);
    setIsAdminPasswordModalOpen(true);
  }, []);

  const onConfirm = useCallback(() => {
    if (pendingAction) {
      pendingAction();
    }
    setIsAdminPasswordModalOpen(false);
    setPendingAction(null);
  }, [pendingAction]);

  const onClose = useCallback(() => {
    setIsAdminPasswordModalOpen(false);
    setPendingAction(null);
  }, []);

  return {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  };
};
