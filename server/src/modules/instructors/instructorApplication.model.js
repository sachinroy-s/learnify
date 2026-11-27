import mongoose from 'mongoose';

const instructorApplicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    headline: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    bio: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    expertise: {
      type: [String],
      required: true,
      validate: [(v) => v.length > 0, 'At least one expertise area is required'],
    },
    experienceYears: {
      type: Number,
      required: true,
      min: 0,
      max: 60,
    },
    portfolioUrl: { type: String, trim: true, default: '' },
    sampleVideoUrl: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    rejectionReason: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
  },
  { timestamps: true }
);

instructorApplicationSchema.index({ status: 1, createdAt: -1 });

export const InstructorApplication = mongoose.model(
  'InstructorApplication',
  instructorApplicationSchema
);
