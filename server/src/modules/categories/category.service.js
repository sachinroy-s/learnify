import { Category } from './category.model.js';

export async function listActiveCategories() {
  return Category.find({ isActive: true }).sort({ name: 1 }).lean();
}
