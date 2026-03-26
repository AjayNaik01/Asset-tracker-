import mongoose, { Schema, Document } from 'mongoose';

export interface IAsset extends Document {
  name: string;
  assetModel?: string;
  serialNo?: string;
  category?: string;
  location: mongoose.Types.ObjectId;
  status: 'available' | 'in use' | 'maintenance' | 'retired';
  qrCode: string;
  assignedTo?: mongoose.Types.ObjectId;
  lastScannedAt?: Date;
  tenantId?: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
}

const assetSchema: Schema = new Schema({
  name: {
    type: String,
    required: [true, 'Asset name is required'],
    trim: true
  },
  model: {
    type: String,
    alias: 'assetModel',
    trim: true
  },
  serialNo: {
    type: String,
    trim: true,
    unique: true,
    sparse: true
  },
  category: {
    type: String,
    trim: true
  },
  location: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location',
    required: [true, 'Location is required']
  },
  status: {
    type: String,
    enum: ['available', 'in use', 'maintenance', 'retired'],
    default: 'available'
  },
  qrCode: {
    type: String,
    unique: true,
    trim: true,
    required: true
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastScannedAt: {
    type: Date
  },
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

assetSchema.index({ name: 'text', model: 'text', serialNo: 'text', qrCode: 'text' });

export default mongoose.model<IAsset>('Asset', assetSchema);