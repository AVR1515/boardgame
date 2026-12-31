// Versión de la app (formato v1.0.0). Se cambia en `package.json` y aquí se lee al compilar.
declare const __VERSION__: string;
export const VERSION = `v${typeof __VERSION__ === 'string' ? __VERSION__ : '0.0.0'}`;
