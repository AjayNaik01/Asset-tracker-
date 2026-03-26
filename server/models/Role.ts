import mongoose, { Document, Schema } from 'mongoose';

export interface IRole extends Document {
  role: 'admin' | 'manager' | 'staff';
  permissions: string[];
  createdAt: Date;
  updatedAt: Date;
}

const roleSchema = new Schema<IRole>(
  {
    role: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      enum: ['admin', 'manager', 'staff']
    },
    permissions: [
      {
        type: String,
        trim: true
      }
    ]
  },
  {
    timestamps: true
  }
);

export default mongoose.model<IRole>('Role', roleSchema);
