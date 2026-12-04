import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    platformFee: {
      type: Number,
      default: 0,
    },
    instructorEarnings: {
      type: Number,
      default: 0,
    },
    provider: {
      type: String,
      enum: ['razorpay', 'mock', 'free'],
      default: 'razorpay',
    },
    providerOrderId: {
      type: String,
      sparse: true,
      unique: true,
    },
    providerPaymentId: {
      type: String,
      sparse: true,
    },
    providerSignature: {
      type: String,
      default: '',
    },
    paymentStatus: {
      type: String,
      enum: ['created', 'paid', 'failed', 'refunded'],
      default: 'created',
    },
    failureReason: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

paymentSchema.index({ student: 1, createdAt: -1 });
paymentSchema.index({ course: 1, paymentStatus: 1 });

export const Payment = mongoose.model('Payment', paymentSchema);
