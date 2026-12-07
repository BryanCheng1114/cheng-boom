export const FAVORITES_STORAGE_KEY = 'cheng-boom-favorite-products';
export const FAVORITES_UPDATED_EVENT = 'favorites-updated';

export type FavoriteProduct = Record<string, any> & { id: string };

export function getFavoriteProducts(): FavoriteProduct[] {
  if (typeof window === 'undefined') return [];
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter((product) => product && typeof product.id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavoriteProducts(products: FavoriteProduct[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(products));
  window.dispatchEvent(new Event(FAVORITES_UPDATED_EVENT));
}
