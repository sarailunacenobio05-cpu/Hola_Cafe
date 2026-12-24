import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES, USER_ROLES } from './constants';
import { LoginView } from './views/LoginView';
import { ProtegerRuta } from './routes/ProtegerRuta';

const RecuperarPasswordView = lazy(() =>
  import('./views/RecuperarPasswordView').then((m) => ({ default: m.RecuperarPasswordView })),
);
const MapaMesasView = lazy(() =>
  import('./views/MapaMesasView').then((m) => ({ default: m.MapaMesasView })),
);
const ComanderoView = lazy(() =>
  import('./views/ComanderoView').then((m) => ({ default: m.ComanderoView })),
);
const CocinaKDSView = lazy(() =>
  import('./views/CocinaKDSView').then((m) => ({ default: m.CocinaKDSView })),
);
const CajaView = lazy(() =>
  import('./views/CajaView').then((m) => ({ default: m.CajaView })),
);
const RevisionTicketsView = lazy(() =>
  import('./views/RevisionTicketsView').then((m) => ({ default: m.RevisionTicketsView })),
);
const ActividadBitacoraView = lazy(() =>
  import('./views/ActividadBitacoraView').then((m) => ({ default: m.ActividadBitacoraView })),
);
const ConfiguracionMenuView = lazy(() =>
  import('./views/ConfiguracionMenuView').then((m) => ({ default: m.ConfiguracionMenuView })),
);
const ConfiguracionDescuentosView = lazy(() =>
  import('./views/ConfiguracionDescuentosView').then((m) => ({
    default: m.ConfiguracionDescuentosView,
  })),
);
const ConfiguracionUsuariosView = lazy(() =>
  import('./views/ConfiguracionUsuariosView').then((m) => ({
    default: m.ConfiguracionUsuariosView,
  })),
);
const ConfiguracionMesasView = lazy(() =>
  import('./views/ConfiguracionMesasView').then((m) => ({
    default: m.ConfiguracionMesasView,
  })),
);
const BotonesAvisoView = lazy(() =>
  import('./views/BotonesAvisoView').then((m) => ({ default: m.BotonesAvisoView })),
);
const EstadisticasView = lazy(() =>
  import('./views/EstadisticasView').then((m) => ({ default: m.EstadisticasView })),
);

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
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] text-xs font-bold text-[#786B63]">
            Cargando ¡Hola, Café!...
          </div>
        }
      >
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
      </Suspense>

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
