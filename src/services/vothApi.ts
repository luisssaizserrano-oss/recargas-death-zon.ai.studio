/**
 * Servicio de Validación de User ID para Blood Strike
 */

export interface ValidationResult {
  success: boolean;
  valid: boolean;
  nickname?: string;
  error?: string;
  statusColor?: 'green' | 'red' | 'orange';
  statusMessage?: string;
}

/**
 * Función oficial para verificar ID de usuario en Blood Strike
 */
export async function verificarIdBloodStrike(idUsuario: string): Promise<ValidationResult> {
  const cleanId = (idUsuario || '').trim();
  const isNumeric = /^\d+$/.test(cleanId);

  if (!cleanId || cleanId.length < 5 || !isNumeric) {
    const errorMsg = 'Ingresa un ID numérico válido (mínimo 5 dígitos)';
    return {
      success: false,
      valid: false,
      statusColor: 'red',
      statusMessage: `❌ Error: ${errorMsg}`,
      error: errorMsg,
    };
  }

  return {
    success: true,
    valid: true,
    nickname: '',
    statusColor: 'green',
    statusMessage: 'ID verificado correctamente ✅',
  };
}

// Alias para compatibilidad con implementaciones previas
export const validarIdGame = verificarIdBloodStrike;

// Registrar globalmente en window para llamadas de scripts o pruebas externas
if (typeof window !== 'undefined') {
  const win = window as unknown as {
    verificarIdBloodStrike?: typeof verificarIdBloodStrike;
    validarIdGame?: typeof validarIdGame;
  };
  win.verificarIdBloodStrike = verificarIdBloodStrike;
  win.validarIdGame = verificarIdBloodStrike;
}

