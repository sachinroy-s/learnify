import { connectDB, disconnectDB } from '../config/db.js';
import { Course } from '../modules/courses/course.model.js';
import '../modules/users/user.model.js';

async function listCourses() {
  await connectDB();

  const courses = await Course.find({})
    .populate('instructor', 'name email')
    .select('title instructor status totalLessons createdAt isDemo isExternal price')
    .sort({ createdAt: -1 })
    .lean();

  console.log(`Total courses found: ${courses.length}`);
  if (courses.length > 0) {
    console.table(
      courses.map((c) => ({
        title: c.title,
        instructor: c.instructor?.name || c.instructor?.email || 'Unknown',
        status: c.status,
        totalLessons: c.totalLessons ?? 0,
        createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : '',
      }))
    );
  }

  await disconnectDB();
}

listCourses().catch(async (err) => {
  console.error('[listCourses] Error:', err);
  await disconnectDB();
  process.exit(1);
});
