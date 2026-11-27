const API_URL = import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_URL || '/api');
const TOKEN_KEY = 'ewarga_token';

function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export const generateAnnouncement = async (topic: string): Promise<string> => {
  try {
    const token = getToken();
    const response = await fetch(`${API_URL}/ai/generate-announcement`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ topic }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Gagal membuat pengumuman secara otomatis.');
    }

    return data.text || 'Gagal membuat pengumuman secara otomatis.';
  } catch (error: any) {
    console.error('Gemini Error:', error);
    return error?.message || 'Terjadi kesalahan saat menghubungi asisten AI.';
  }
};
