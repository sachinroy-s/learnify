import { connectDB, disconnectDB } from '../config/db.js';
import { Course } from '../modules/courses/course.model.js';

async function backfillCourseFlags() {
  await connectDB();

  const [demoRes, externalRes] = await Promise.all([
    Course.updateMany({ isDemo: { $exists: false } }, { $set: { isDemo: false } }),
    Course.updateMany({ isExternal: { $exists: false } }, { $set: { isExternal: false } }),
  ]);

  console.log(
    `Backfill complete: isDemo updated on ${demoRes.modifiedCount} course(s), isExternal updated on ${externalRes.modifiedCount} course(s).`
  );
  await disconnectDB();
}

backfillCourseFlags().catch(async (err) => {
  console.error('Backfill failed:', err);
  await disconnectDB();
  process.exit(1);
});
