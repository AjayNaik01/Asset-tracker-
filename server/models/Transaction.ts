import mongoose, { Document, Schema } from 'mongoose';

export interface ITransaction extends Document {
  asset: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  fromLocation?: mongoose.Types.ObjectId;
  toLocation?: mongoose.Types.ObjectId;
  assignee?: mongoose.Types.ObjectId;
  type: 'check-in' | 'check-out' | 'move' | 'audit';
  scanMethod?: 'qr' | 'barcode';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    asset: {
      type: Schema.Types.ObjectId,
      ref: 'Asset',
      required: true
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    fromLocation: {
      type: Schema.Types.ObjectId,
      ref: 'Location'
    },
    toLocation: {
      type: Schema.Types.ObjectId,
      ref: 'Location'
    },
    type: {
      type: String,
      enum: {
        values: ['check-in', 'check-out', 'move', 'audit'],
        message: '{VALUE} is not a valid transaction type'
      },
      required: true
    },
    scanMethod: {
      type: String,
      enum: {
        values: ['qr', 'barcode'],
        message: '{VALUE} is not a valid scan method'
      }
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    notes: {
      type: String,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model<ITransaction>('Transaction', transactionSchema);
