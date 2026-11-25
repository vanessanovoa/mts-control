export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function errorClave(c) {
  if (!c || c.length < 10) return "La contraseña debe tener al menos 10 caracteres.";
  return null;
}

export function generarClave(longitud = 12) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
  let pass = "";
  const arr = new Uint32Array(longitud);
  crypto.getRandomValues(arr);
  for (let i = 0; i < longitud; i++) {
    pass += chars[arr[i] % chars.length];
  }
  return pass;
}
