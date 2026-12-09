/** Link absoluto para abrir em nova aba (funciona na prévia com # e na Vercel) */
export const appUrl = (path: string) => (import.meta.env.MODE === 'preview' ? `${window.location.pathname}#${path}` : path);
