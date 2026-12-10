import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Course title is required'],
      trim: true,
      minlength: 5,
      maxlength: 150,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Course description is required'],
    },
    thumbnail: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    thumbnailAlt: {
      type: String,
      trim: true,
      default: '',
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    discountPrice: {
      type: Number,
      min: 0,
      default: null,
      validate: {
        validator(val) {
          if (val === null || val === undefined) return true;
          return val < this.price;
        },
        message: 'Discount price must be less than regular price',
      },
    },
    language: {
      type: String,
      default: 'English',
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'all'],
      default: 'beginner',
    },
    learningObjectives: {
      type: [String],
      default: [],
    },
    requirements: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['draft', 'pending', 'published', 'rejected', 'unpublished', 'suspended'],
      default: 'draft',
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    totalDuration: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalLessons: {
      type: Number,
      default: 0,
      min: 0,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalEnrollments: {
      type: Number,
      default: 0,
      min: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    isExternal: {
      type: Boolean,
      default: false,
    },
    sourceChannelName: {
      type: String,
      trim: true,
      default: '',
    },
    sourceChannelUrl: {
      type: String,
      trim: true,
      default: '',
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: '',
    },
    sourcePlaylistId: {
      type: String,
      trim: true,
      default: undefined,
    },
  },
  { timestamps: true }
);

courseSchema.index({ status: 1, category: 1, averageRating: -1 });
courseSchema.index({ instructor: 1, status: 1 });
courseSchema.index(
  { title: 'text', subtitle: 'text', description: 'text' },
  { language_override: 'textSearchLanguage' }
);
courseSchema.index({ sourcePlaylistId: 1 }, { unique: true, sparse: true });

export const Course = mongoose.model('Course', courseSchema);
