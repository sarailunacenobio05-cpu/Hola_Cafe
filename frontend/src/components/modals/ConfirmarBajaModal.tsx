import React from 'react';
import { useApp } from '../../context/AppContext';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export const ConfirmarBajaModal: React.FC = () => {
  const { isConfirmBajaModalOpen, cerrarConfirmBajaModal, confirmarBajaUser, usuarioBaja } =
    useApp();

  if (!usuarioBaja) return null;

  return (
    <ConfirmDialog
      isOpen={isConfirmBajaModalOpen}
      title="Eliminar cuenta definitivamente"
      description={
        <>
          Se eliminará permanentemente la cuenta de <strong>{usuarioBaja.name}</strong> (
          {usuarioBaja.username}) del sistema. Esta acción <strong>no se puede deshacer</strong>.
        </>
      }
      confirmLabel="Eliminar cuenta"
      onCancel={cerrarConfirmBajaModal}
      onConfirm={confirmarBajaUser}
    />
  );
};
