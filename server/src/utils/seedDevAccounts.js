import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { Category } from '../modules/categories/category.model.js';
import { User } from '../modules/users/user.model.js';

const DEV_ACCOUNTS = [
  {
    name: 'Learnify Admin',
    email: env.DEV_ADMIN_EMAIL,
    password: env.DEV_ADMIN_PASSWORD,
    role: 'admin',
    headline: 'Platform Administrator',
  },
  {
    name: 'Priya Nair (Teacher)',
    email: env.DEV_TEACHER_EMAIL,
    password: env.DEV_TEACHER_PASSWORD,
    role: 'teacher',
    headline: 'Senior Full-Stack Engineer & Teacher',
    bio: 'Teaching production MERN stack architecture, React, and system design.',
  },
  {
    name: 'Aarav Sharma (Student)',
    email: env.DEV_STUDENT_EMAIL,
    password: env.DEV_STUDENT_PASSWORD,
    role: 'student',
    headline: 'Lifelong Learner',
  },
];

const DEFAULT_CATEGORIES = [
  { name: 'Web Development', slug: 'web-development', description: 'Full-stack React, Node.js, and modern web engineering.' },
  { name: 'UI/UX Design', slug: 'ui-ux-design', description: 'Design systems, typography, Figma, and product craft.' },
  { name: 'Data Science', slug: 'data-science', description: 'Python, machine learning, and data analytics.' },
];

/**
 * Seed default demo accounts (Admin, Teacher, Student) and categories
 * in development mode (or when invoked from the standalone seed script).
 */
export async function seedDevAccounts({ force = false } = {}) {
  if (!force && env.NODE_ENV !== 'development') return;

  // Migrate any legacy 'instructor' users to 'teacher'
  await User.updateMany({ role: 'instructor' }, { $set: { role: 'teacher' } });

  for (const acc of DEV_ACCOUNTS) {
    const existing = await User.findOne({ email: acc.email }).select('_id role name');
    if (!existing) {
      const passwordHash = await bcrypt.hash(acc.password, 10);
      await User.create({
        name: acc.name,
        email: acc.email,
        passwordHash,
        role: acc.role,
        headline: acc.headline,
        bio: acc.bio || '',
        emailVerified: true,
        accountStatus: 'active',
        isActive: true,
      });
    } else if (existing.role !== acc.role || existing.name !== acc.name) {
      await User.updateOne({ _id: existing._id }, { $set: { role: acc.role, name: acc.name } });
    }
  }

  for (const cat of DEFAULT_CATEGORIES) {
    await Category.updateOne({ slug: cat.slug }, { $setOnInsert: cat }, { upsert: true });
  }
}
