/** Reduz a foto no navegador antes de guardar (lado maior = max px, JPEG) */
export function resizeImage(file: File, max = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) { reject(new Error('Envie uma imagem (JPG ou PNG)')); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Não foi possível abrir a imagem')); };
    img.src = url;
  });
}

/** Link do WhatsApp com mensagem pronta */
export const waLink = (phone: string, text?: string) =>
  `https://wa.me/55${phone.replace(/\D/g, '').replace(/^55/, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
