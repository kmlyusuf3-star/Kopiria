import { api } from "./api";
import { Category, MenuItem } from "@/types/menu.types";
import { MenuFormValues } from "@/schemas/menu.schema";

export const menuService = {
  async getCategories(): Promise<Category[]> {
    const res = await api.get("/categories");
    return res.data.data;
  },

  async createCategory(name: string): Promise<Category> {
    const res = await api.post("/categories", { name });
    return res.data.data;
  },

  async getMenus(params?: {
    search?: string;
    categoryId?: string;
    availableOnly?: boolean;
  }): Promise<MenuItem[]> {
    const res = await api.get("/menus", { params });
    return res.data.data;
  },

  async createMenu(payload: MenuFormValues): Promise<MenuItem> {
    const res = await api.post("/menus", payload);
    return res.data.data;
  },

  async updateMenu(id: string, payload: Partial<MenuFormValues>): Promise<MenuItem> {
    const res = await api.put(`/menus/${id}`, payload);
    return res.data.data;
  },

  async toggleAvailability(id: string, isAvailable: boolean): Promise<MenuItem> {
    const res = await api.patch(`/menus/${id}/availability`, { isAvailable });
    return res.data.data;
  },

  async deleteMenu(id: string): Promise<void> {
    await api.delete(`/menus/${id}`);
  },
};