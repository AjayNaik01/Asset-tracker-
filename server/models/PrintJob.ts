import mongoose, { Document, Schema } from 'mongoose';

export interface IPrintJob extends Document {
  user: mongoose.Types.ObjectId;
  asset?: mongoose.Types.ObjectId;
  status: 'pending' | 'completed' | 'failed' | 'retrying';
  documentType: 'label' | 'report';
  errorLogs?: string;
  printedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const printJobSchema = new Schema<IPrintJob>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    asset: {
      type: Schema.Types.ObjectId,
      ref: 'Asset'
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'completed', 'failed', 'retrying'],
        message: '{VALUE} is not a valid print job status'
      },
      default: 'pending'
    },
    documentType: {
      type: String,
      enum: {
        values: ['label', 'report'],
        message: '{VALUE} is not a valid document type'
      },
      required: true
    },
    errorLogs: {
      type: String
    },
    printedAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model<IPrintJob>('PrintJob', printJobSchema);
