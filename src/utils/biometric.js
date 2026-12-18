const STORAGE_CRED_KEY = 'finova_biometric_cred_id';

export function bufferToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlToBuffer(base64url) {
  const padLength = (4 - (base64url.length % 4)) % 4;
  const base64 = (base64url + '='.repeat(padLength)).replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function getStoredBiometricCredentialId() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(STORAGE_CRED_KEY) || null;
}

export function isWebAuthnSupported() {
  return Boolean(
    typeof window !== 'undefined' &&
      window.PublicKeyCredential &&
      navigator.credentials &&
      window.isSecureContext
  );
}

export async function checkBiometricAvailability() {
  if (typeof window === 'undefined') {
    return { available: false, reason: 'Entorno no compatible.' };
  }
  if (!window.isSecureContext) {
    return {
      available: false,
      reason: 'La biometría WebAuthn requiere conexión segura (HTTPS o localhost).',
    };
  }
  if (!window.PublicKeyCredential || !navigator.credentials) {
    return {
      available: false,
      reason: 'Tu navegador no soporta autenticación biométrica (WebAuthn).',
    };
  }
  try {
    if (
      typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable ===
      'function'
    ) {
      const ok = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (!ok) {
        return {
          available: false,
          reason:
            'No se detectó un sensor biométrico o Windows Hello configurado en este dispositivo.',
        };
      }
    }
    return { available: true };
  } catch {
    return {
      available: false,
      reason: 'No fue posible comprobar la disponibilidad biométrica en este dispositivo.',
    };
  }
}

export async function registerBiometricCredential({ uid, email, displayName } = {}) {
  const availability = await checkBiometricAvailability();
  if (!availability.available) {
    return { success: false, error: availability.reason };
  }

  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userIdSource = `${uid || 'finova-user'}:${Date.now()}`;
    const userIdBytes = new TextEncoder().encode(userIdSource.slice(0, 64));

    const credential = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'Finova',
          ...(window.location.hostname ? { id: window.location.hostname } : {}),
        },
        user: {
          id: userIdBytes,
          name: email || 'usuario@finova.app',
          displayName: displayName || 'Usuario Finova',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          residentKey: 'preferred',
          userVerification: 'required',
        },
        timeout: 60000,
        attestation: 'none',
      },
    });

    if (!credential || !credential.rawId) {
      return {
        success: false,
        error: 'El dispositivo no devolvió una credencial biométrica válida.',
      };
    }

    const credentialId = bufferToBase64Url(credential.rawId);
    return { success: true, credentialId };
  } catch (err) {
    if (err?.name === 'NotAllowedError') {
      return {
        success: false,
        cancelled: true,
        error: 'Registro biométrico cancelado o tiempo de espera agotado.',
      };
    }
    if (err?.name === 'SecurityError') {
      return {
        success: false,
        error: 'Error de seguridad del dominio al registrar biometría.',
      };
    }
    return {
      success: false,
      error: err?.message || 'No se pudo registrar la huella digital en este dispositivo.',
    };
  }
}

export async function verifyBiometricCredential(credentialId) {
  if (!isWebAuthnSupported()) {
    return {
      success: false,
      error: 'WebAuthn no está disponible en este navegador o contexto.',
    };
  }
  if (!credentialId) {
    return {
      success: false,
      error: 'No hay una huella registrada en este navegador.',
    };
  }

  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        ...(window.location.hostname ? { rpId: window.location.hostname } : {}),
        allowCredentials: [
          {
            id: base64UrlToBuffer(credentialId),
            type: 'public-key',
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    });

    if (!assertion) {
      return { success: false, error: 'No se completó la verificación biométrica.' };
    }
    return { success: true };
  } catch (err) {
    if (err?.name === 'NotAllowedError') {
      return {
        success: false,
        cancelled: true,
        error: 'Verificación cancelada. Toca el botón para intentar con tu huella.',
      };
    }
    return {
      success: false,
      error: err?.message || 'No se pudo verificar la huella digital.',
    };
  }
}

