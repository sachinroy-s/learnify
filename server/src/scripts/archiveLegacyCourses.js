import { connectDB, disconnectDB } from '../config/db.js';
import { Course } from '../modules/courses/course.model.js';
import { User } from '../modules/users/user.model.js';

/**
 * Admin-only maintenance script to archive legacy courses that have no status.
 * Defaults to --dry-run (read-only). Pass --apply to set status = "unpublished".
 * Never deletes courses and never touches courses owned by "Learnify Library".
 */
async function archiveLegacyCourses() {
  const apply = process.argv.includes('--apply');
  await connectDB();

  const libraryUser = await User.findOne({ name: 'Learnify Library' }).select('_id').lean();
  const filter = {
    $or: [{ status: { $exists: false } }, { status: null }, { status: '' }],
    ...(libraryUser ? { instructor: { $ne: libraryUser._id } } : {}),
  };

  const legacyCourses = await Course.find(filter)
    .populate('instructor', 'name email')
    .select('title instructor totalLessons status createdAt')
    .sort({ createdAt: -1 })
    .lean();

  console.log(
    `[archiveLegacyCourses] Mode: ${apply ? 'APPLY' : 'DRY-RUN'} | Found ${legacyCourses.length} course(s) with no status.`
  );

  if (legacyCourses.length > 0) {
    console.table(
      legacyCourses.map((c) => ({
        title: c.title,
        instructor: c.instructor?.name || c.instructor?.email || 'Unknown',
        totalLessons: c.totalLessons ?? 0,
        status: String(c.status),
        createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : '',
      }))
    );
  }

  if (apply && legacyCourses.length > 0) {
    const ids = legacyCourses.map((c) => c._id);
    const res = await Course.updateMany({ _id: { $in: ids } }, { $set: { status: 'unpublished' } });
    console.log(`[archiveLegacyCourses] Updated ${res.modifiedCount} course(s) to status "unpublished".`);
  } else if (!apply) {
    console.log('[archiveLegacyCourses] Dry-run complete. Re-run with --apply to set status="unpublished".');
  }

  await disconnectDB();
}

archiveLegacyCourses().catch(async (err) => {
  console.error('[archiveLegacyCourses] Error:', err);
  await disconnectDB();
  process.exit(1);
});
