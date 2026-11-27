import { Category } from './category.model.js';
import { Course } from '../courses/course.model.js';
import { AppError } from '../../middleware/error.middleware.js';

function slugifyCategory(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function listActiveCategories() {
  return Category.find({ isActive: true }).sort({ name: 1 }).lean();
}

export async function listAllCategories() {
  return Category.find().sort({ name: 1 }).lean();
}

export async function createCategory({ name, description, icon }) {
  const slug = slugifyCategory(name);
  const existing = await Category.findOne({ $or: [{ slug }, { name }] });
  if (existing) {
    throw new AppError('Category already exists', 409, 'CATEGORY_EXISTS');
  }
  return Category.create({ name, slug, description, icon });
}

export async function updateCategory(id, payload) {
  const category = await Category.findById(id);
  if (!category) throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  if (payload.name) {
    category.slug = slugifyCategory(payload.name);
  }
  Object.assign(category, payload);
  await category.save();
  return category;
}

export async function deleteCategory(id) {
  const courseCount = await Course.countDocuments({ category: id });
  if (courseCount > 0) {
    throw new AppError('Cannot delete category with assigned courses', 400, 'CATEGORY_IN_USE');
  }
  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
}
