// Shrinks a meal photo on the phone and sends it to the photo server.
(function (root) {
  const ERRORS = { 401: 'הקוד המשפחתי שגוי. אפשר לתקן אותו ב"פרטים"', 413: 'התמונה גדולה מדי' };

  async function shrink(file, max = 1024) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function analyze(file, note, code) {
    const image = await shrink(file);
    const res = await fetch(root.PHOTO_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-family-code': encodeURIComponent(code) },
      body: JSON.stringify({ image, note }),
      signal: AbortSignal.timeout(60000),
    });
    if (!res.ok) throw new Error(ERRORS[res.status] || 'לא הצלחתי לנתח את התמונה. נסו שוב');
    const { items } = await res.json();
    const sum = (key) => Math.round(items.reduce((a, i) => a + i[key], 0));
    return { items, kcal: sum('kcal'), protein: sum('protein') };
  }

  root.Photo = { analyze };
})(window);
