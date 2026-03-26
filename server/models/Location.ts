import mongoose, { Document, Schema } from 'mongoose';

export interface ILocation extends Document {
  tenantId?: mongoose.Types.ObjectId;
  name: string;
  type: string;
  parentId: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const locationSchema = new Schema<ILocation>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      required: false,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Location name is required'],
      trim: true
    },
    type: {
      type: String,
      required: [true, 'Location type is required'],
      trim: true
    },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: 'Location',
      default: null,
      index: true
    }
  },
  { timestamps: true }
);

locationSchema.index(
  { tenantId: 1, parentId: 1, name: 1 }, 
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

export default mongoose.model<ILocation>('Location', locationSchema);