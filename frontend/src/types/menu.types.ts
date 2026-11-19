export interface Category {
  id: string;
  name: string;
  slug: string;
  _count?: {
    menus: number;
  };
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  imageUrl?: string | null;
  isAvailable: boolean;
  categoryId: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
}