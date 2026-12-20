import React, { useEffect, useState } from 'react';
import { AlertCircle, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  generarPasswordSugerida,
  validarCorreo,
  validarNombreCompleto,
  validarPassword,
} from '../../utils/validaciones';
import { ModalShell } from '../ui/ModalShell';

export const UsuarioModal: React.FC = () => {
  const {
    isUsuarioModalOpen,
    usuarioEditando,
    currentUser,
    cerrarAddUserModal,
    guardarUser,
  } = useApp();

  const isEditing = Boolean(usuarioEditando);
  const esCuentaPropia = Boolean(
    usuarioEditando &&
      (currentUser?.id === usuarioEditando.id ||
        currentUser?.username?.toLowerCase() === usuarioEditando.username.toLowerCase()),
  );

  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [username, setUsername] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [role, setRole] = useState<'Mesero' | 'Administrador' | 'Cocinero'>('Mesero');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isUsuarioModalOpen) return;
    if (usuarioEditando) {
      setName(usuarioEditando.name || '');
      setUsername(usuarioEditando.username || '');
      const rolNormalizado: 'Mesero' | 'Administrador' | 'Cocinero' =
        usuarioEditando.role === 'Administrador' || usuarioEditando.role === 'Cocinero'
          ? usuarioEditando.role
          : 'Mesero';
      setRole(rolNormalizado);
    } else {
      setName('');
      setUsername('');
      setRole('Mesero');
    }
    setPassword('');
    setConfirmPassword('');
    setNameError('');
    setUsernameError('');
    setPasswordError('');
    setConfirmError('');
    setFormError('');
    setIsSubmitting(false);
  }, [isUsuarioModalOpen, usuarioEditando]);

  const handleGeneratePassword = () => {
    const res = generarPasswordSugerida();
    setPassword(res);
    setConfirmPassword(res);
    setPasswordError('');
    setConfirmError('');
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errName = validarNombreCompleto(name);
    const errUser = validarCorreo(username);

    const quiereCambiarPassword = !isEditing || password.trim().length > 0 || confirmPassword.trim().length > 0;
    const errPass = quiereCambiarPassword ? validarPassword(password) : '';
    const errConfirm = quiereCambiarPassword
      ? !confirmPassword
        ? 'Confirma la contraseña.'
        : password !== confirmPassword
          ? 'Las contraseñas no coinciden.'
          : ''
      : '';

    setNameError(errName);
    setUsernameError(errUser);
    setPasswordError(errPass);
    setConfirmError(errConfirm);

    const errores = [errName, errUser, errPass, errConfirm].filter(Boolean);
    if (errores.length > 0) {
      setFormError(
        `Revisa los campos marcados (${errores.length} error${errores.length > 1 ? 'es' : ''}).`,
      );
      return;
    }

    setFormError('');
    setIsSubmitting(true);
    try {
      await guardarUser({
        name: name.trim(),
        username: username.trim().toLowerCase(),
        role: esCuentaPropia ? 'Administrador' : role,
        password: quiereCambiarPassword ? password : undefined,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalShell
      isOpen={isUsuarioModalOpen}
      title={isEditing ? 'Editar usuario' : 'Alta de usuario'}
      subtitle={
        isEditing
          ? 'Modifica el nombre, correo electrónico, rol o contraseña de la cuenta'
          : 'Registra al personal y asigna sus credenciales de acceso'
      }
      onClose={cerrarAddUserModal}
    >
      <form onSubmit={handleSubmit} noValidate className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
        {formError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="font-semibold">{formError}</span>
          </div>
        )}

        <div>
          <h4 className="font-extrabold text-[10px] text-stone-400 uppercase tracking-wider mb-2">
            Datos del usuario
          </h4>
          <div>
            <label className="block font-bold text-stone-700 mb-1">Nombre completo *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                const val = e.target.value;
                setName(val);
                setNameError(validarNombreCompleto(val));
              }}
              placeholder="Ej. Fernanda Ruiz"
              className={`w-full px-3 py-2 bg-stone-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium ${
                nameError ? 'border-red-400 bg-red-50/40' : 'border-stone-200'
              }`}
            />
            {nameError ? (
              <span className="text-xs text-red-600 font-semibold mt-1 block">{nameError}</span>
            ) : (
              <span className="text-[10px] text-stone-400 mt-0.5 block">Mínimo 3 caracteres.</span>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-stone-100">
          <h4 className="font-extrabold text-[10px] text-stone-400 uppercase tracking-wider mb-2">
            Credenciales de acceso
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2">
            <div>
              <label className="block font-bold text-stone-700 mb-1">Correo electrónico *</label>
              <input
                type="email"
                value={username}
                onChange={(e) => {
                  const val = e.target.value;
                  setUsername(val);
                  setUsernameError(validarCorreo(val));
                }}
                placeholder="Ej. usuario@correo.com"
                className={`w-full px-3 py-2 bg-stone-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium font-mono ${
                  usernameError ? 'border-red-400 bg-red-50/40' : 'border-stone-200'
                }`}
              />
              {usernameError ? (
                <span className="text-xs text-red-600 font-semibold mt-1 block">
                  {usernameError}
                </span>
              ) : (
                <span className="text-[10px] text-stone-400 mt-0.5 block">
                  Debe ser un correo válido y único.
                </span>
              )}
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">Rol *</label>
              <select
                value={role}
                disabled={esCuentaPropia}
                onChange={(e) =>
                  setRole(e.target.value as 'Mesero' | 'Administrador' | 'Cocinero')
                }
                className={`w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-800 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30 ${
                  esCuentaPropia ? 'opacity-65 cursor-not-allowed bg-stone-100' : ''
                }`}
              >
                <option value="Mesero">Mesero</option>
                <option value="Cocinero">Cocinero</option>
                <option value="Administrador">Administrador</option>
              </select>
              {esCuentaPropia && (
                <span className="text-[10px] text-[#DF7B1B] font-semibold mt-1 inline-flex items-center gap-1">
                  <Info className="w-3 h-3 shrink-0" />
                  Tu cuenta activa mantiene el rol de Administrador.
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-stone-700">
                  {isEditing ? 'Nueva contraseña (opcional)' : 'Contraseña *'}
                </label>
                <button
                  type="button"
                  onClick={handleGeneratePassword}
                  className="text-[11px] font-bold text-amber-700 hover:text-amber-800"
                >
                  Generar segura
                </button>
              </div>
              <input
                type="text"
                value={password}
                onChange={(e) => {
                  const val = e.target.value;
                  setPassword(val);
                  if (!isEditing || val.trim().length > 0) {
                    setPasswordError(validarPassword(val));
                  } else {
                    setPasswordError('');
                  }
                  if (confirmPassword || val) {
                    setConfirmError(val !== confirmPassword ? 'Las contraseñas no coinciden.' : '');
                  } else {
                    setConfirmError('');
                  }
                }}
                placeholder={isEditing ? 'Dejar vacío para conservar actual' : 'Ej. Cafe2026!'}
                className={`w-full px-3 py-2 bg-stone-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-mono text-stone-800 ${
                  passwordError ? 'border-red-400 bg-red-50/40' : 'border-stone-200'
                }`}
              />
              {passwordError ? (
                <span className="text-xs text-red-600 font-semibold mt-1 block">
                  {passwordError}
                </span>
              ) : (
                <span className="text-[10px] text-stone-400 mt-0.5 block">
                  {isEditing
                    ? 'Si la cambias: mín. 8 caracteres, 1 mayúscula, 1 número y 1 símbolo.'
                    : 'Mín. 8 caracteres, 1 mayúscula, 1 número y 1 símbolo (!@#$).'}
                </span>
              )}
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">
                {isEditing ? 'Confirmar nueva contraseña' : 'Confirmar contraseña *'}
              </label>
              <input
                type="text"
                value={confirmPassword}
                onChange={(e) => {
                  const val = e.target.value;
                  setConfirmPassword(val);
                  if (!isEditing || password.trim().length > 0 || val.trim().length > 0) {
                    setConfirmError(password !== val ? 'Las contraseñas no coinciden.' : '');
                  } else {
                    setConfirmError('');
                  }
                }}
                placeholder="Repite la contraseña"
                className={`w-full px-3 py-2 bg-stone-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-mono text-stone-800 ${
                  confirmError ? 'border-red-400 bg-red-50/40' : 'border-stone-200'
                }`}
              />
              {confirmError && (
                <span className="text-xs text-red-600 font-semibold mt-1 block">
                  {confirmError}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-stone-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={cerrarAddUserModal}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900 rounded-xl"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-98"
          >
            {isSubmitting ? 'Guardando...' : isEditing ? 'Guardar cambios' : 'Dar de alta'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
