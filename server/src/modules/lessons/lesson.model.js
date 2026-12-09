import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    fileType: { type: String, default: '' },
    fileSize: { type: Number, default: 0 },
  },
  { _id: true }
);

const lessonSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Lesson title is required'],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: '',
    },
    videoUrl: {
      type: String,
      default: '',
    },
    videoPublicId: {
      type: String,
      default: '',
    },
    videoProvider: {
      type: String,
      enum: ['youtube', 'upload'],
      default: 'upload',
    },
    youtubeVideoId: {
      type: String,
      trim: true,
      default: '',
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
    startSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    endSeconds: {
      type: Number,
      default: null,
      min: 0,
    },
    duration: {
      type: Number,
      default: 0,
      min: 0,
    },
    resources: {
      type: [resourceSchema],
      default: [],
    },
    order: {
      type: Number,
      required: true,
      min: 0,
    },
    isPreview: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

lessonSchema.index({ section: 1, order: 1 });
lessonSchema.index({ course: 1 });

export const Lesson = mongoose.model('Lesson', lessonSchema);
