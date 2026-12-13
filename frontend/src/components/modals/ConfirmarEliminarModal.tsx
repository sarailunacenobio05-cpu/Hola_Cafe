import React from 'react';
import { useApp } from '../../context/AppContext';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export const ConfirmarEliminarModal: React.FC = () => {
  const {
    isConfirmEliminarModalOpen,
    cerrarConfirmEliminarModal,
    confirmarBorrarProducto,
    productoAEliminar,
  } = useApp();

  if (!productoAEliminar) return null;

  return (
    <ConfirmDialog
      isOpen={isConfirmEliminarModalOpen}
      title="Eliminar producto"
      description={
        <>
          El producto <strong>{productoAEliminar.name}</strong> se quitará del menú, del comandero
          y de la cocina. Las comandas y tickets anteriores no cambian. Si solo quieres dejar de
          venderlo por ahora, márcalo como Agotado u Oculto.
        </>
      }
      confirmLabel="Eliminar"
      onCancel={cerrarConfirmEliminarModal}
      onConfirm={confirmarBorrarProducto}
    />
  );
};
