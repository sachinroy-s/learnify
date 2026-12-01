import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { Category } from '../modules/categories/category.model.js';
import { User } from '../modules/users/user.model.js';

const DEV_ACCOUNTS = [
  {
    name: 'Learnify Staff Admin',
    email: 'admin@learnify.dev',
    password: 'Admin@12345',
    role: 'admin',
    headline: 'Platform Administrator',
  },
  {
    name: 'Priya Nair (Teacher)',
    email: 'teacher@learnify.dev',
    password: 'Teacher@12345',
    role: 'instructor',
    headline: 'Senior Full-Stack Engineer & Instructor',
    bio: 'Teaching production MERN stack architecture, React, and system design.',
  },
  {
    name: 'Aarav Sharma (Student)',
    email: 'student@learnify.dev',
    password: 'Student@12345',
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
 * Seed default dev accounts (Admin/Staff, Instructor/Teacher, Student) and categories
 * in development mode only. Never runs in production.
 */
export async function seedDevAccounts() {
  if (env.NODE_ENV !== 'development') return;

  for (const acc of DEV_ACCOUNTS) {
    const existing = await User.findOne({ email: acc.email }).select('_id');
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
      });
    }
  }

  for (const cat of DEFAULT_CATEGORIES) {
    await Category.updateOne({ slug: cat.slug }, { $setOnInsert: cat }, { upsert: true });
  }
}
