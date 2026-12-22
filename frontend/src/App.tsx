import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES, USER_ROLES } from './constants';
import { LoginView } from './views/LoginView';
import { RecuperarPasswordView } from './views/RecuperarPasswordView';
import { MapaMesasView } from './views/MapaMesasView';
import { ComanderoView } from './views/ComanderoView';
import { CocinaKDSView } from './views/CocinaKDSView';
import { CajaView } from './views/CajaView';
import { RevisionTicketsView } from './views/RevisionTicketsView';
import { ActividadBitacoraView } from './views/ActividadBitacoraView';
import { ConfiguracionMenuView } from './views/ConfiguracionMenuView';
import { ConfiguracionDescuentosView } from './views/ConfiguracionDescuentosView';
import { ConfiguracionUsuariosView } from './views/ConfiguracionUsuariosView';
import { ConfiguracionMesasView } from './views/ConfiguracionMesasView';
import { BotonesAvisoView } from './views/BotonesAvisoView';
import { EstadisticasView } from './views/EstadisticasView';
import { ProtegerRuta } from './routes/ProtegerRuta';

import { CobroRapidoModal } from './components/modals/CobroRapidoModal';
import { ProductoModal } from './components/modals/ProductoModal';
import { UsuarioModal } from './components/modals/UsuarioModal';
import { BotonModal } from './components/modals/BotonModal';
import { MesaModal } from './components/modals/MesaModal';
import { ConfirmarBajaModal } from './components/modals/ConfirmarBajaModal';
import { ConfirmarEliminarModal } from './components/modals/ConfirmarEliminarModal';
import { useApp } from './context/AppContext';
import { usePrintStation } from './hooks';

export const App: React.FC = () => {
  const { currentUser } = useApp();
  usePrintStation(currentUser);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#2C1810]">
      <Routes>
        <Route path={ROUTES.LOGIN} element={<LoginView />} />
        <Route path={ROUTES.RECUPERAR_PASSWORD} element={<RecuperarPasswordView />} />

        <Route
          path={ROUTES.MESAS}
          element={
            <ProtegerRuta rolesPermitidos={[USER_ROLES.MESERO, USER_ROLES.ADMIN]}>
              <MapaMesasView />
            </ProtegerRuta>
          }
        />
        <Route
          path={ROUTES.COMANDERO}
          element={
            <ProtegerRuta rolesPermitidos={[USER_ROLES.MESERO, USER_ROLES.ADMIN]}>
              <ComanderoView />
            </ProtegerRuta>
          }
        />
        <Route
          path={ROUTES.COCINA}
          element={
            <ProtegerRuta rolesPermitidos={[USER_ROLES.COCINERO, USER_ROLES.ADMIN]}>
              <CocinaKDSView />
            </ProtegerRuta>
          }
        />

        <Route
          path={ROUTES.ADMIN_CAJA}
          element={
            <ProtegerRuta rolesPermitidos={[USER_ROLES.ADMIN]}>
              <CajaView />
            </ProtegerRuta>
          }
        />
        <Route
          path={ROUTES.ADMIN_TICKETS}
          element={
            <ProtegerRuta rolesPermitidos={[USER_ROLES.ADMIN]}>
              <RevisionTicketsView />
            </ProtegerRuta>
          }
        />
        <Route
          path={ROUTES.ADMIN_ACTIVIDAD}
          element={
            <ProtegerRuta rolesPermitidos={[USER_ROLES.ADMIN]}>
              <ActividadBitacoraView />
            </ProtegerRuta>
          }
        />
        <Route
          path={ROUTES.ADMIN_MENU}
          element={
            <ProtegerRuta rolesPermitidos={[USER_ROLES.ADMIN]}>
              <ConfiguracionMenuView />
            </ProtegerRuta>
          }
        />
        <Route
          path={ROUTES.ADMIN_DESCUENTOS}
          element={
            <ProtegerRuta rolesPermitidos={[USER_ROLES.ADMIN]}>
              <ConfiguracionDescuentosView />
            </ProtegerRuta>
          }
        />
        <Route
          path={ROUTES.ADMIN_USUARIOS}
          element={
            <ProtegerRuta rolesPermitidos={[USER_ROLES.ADMIN]}>
              <ConfiguracionUsuariosView />
            </ProtegerRuta>
          }
        />
        <Route
          path={ROUTES.ADMIN_MESAS}
          element={
            <ProtegerRuta rolesPermitidos={[USER_ROLES.ADMIN]}>
              <ConfiguracionMesasView />
            </ProtegerRuta>
          }
        />
        <Route
          path={ROUTES.ADMIN_BOTONES}
          element={
            <ProtegerRuta rolesPermitidos={[USER_ROLES.ADMIN]}>
              <BotonesAvisoView />
            </ProtegerRuta>
          }
        />
        <Route
          path={ROUTES.ADMIN_ESTADISTICAS}
          element={
            <ProtegerRuta rolesPermitidos={[USER_ROLES.ADMIN]}>
              <EstadisticasView />
            </ProtegerRuta>
          }
        />

        <Route path="*" element={<Navigate to={ROUTES.LOGIN} replace />} />
      </Routes>

      <CobroRapidoModal />
      <ProductoModal />
      <UsuarioModal />
      <BotonModal />
      <MesaModal />
      <ConfirmarBajaModal />
      <ConfirmarEliminarModal />
    </div>
  );
};

export default App;
