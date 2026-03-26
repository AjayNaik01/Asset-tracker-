import express, { Request, Response } from 'express';
import Asset from '../models/Asset';
import Transaction from '../models/Transaction';
import { protect, hasPermission } from '../middleware/auth';

const router = express.Router();

// Get all assets (Paginated)
router.get('/', protect, hasPermission('VIEW_ASSET'), async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string || '';
    const skip = (page - 1) * limit;

    const query: any = search ? {
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { model: { $regex: search, $options: 'i' } },
        { serialNo: { $regex: search, $options: 'i' } },
        { qrCode: { $regex: search, $options: 'i' } }
      ]
    } : {};

    const assets = await Asset.find(query)
      .populate('location', 'name')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const count = await Asset.countDocuments(query);

    res.json({
      assets,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      count
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create Asset
router.post('/', protect, hasPermission('CREATE_ASSET'), async (req, res) => {
  try {
    const { name, model, serialNo, category, location, status } = req.body;
    let { qrCode } = req.body;
    const userId = (req as any).user?._id;

    if (!name || !location) {
      return res.status(400).json({ error: 'Name and Location are required' });
    }

    // Auto-generate QR if missing
    if (!qrCode) {
      const timestamp = Date.now().toString().slice(-6);
      const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
      qrCode = `AT-${timestamp}-${random}`;
    }

    const asset = new Asset({
      name, model, serialNo, category, location, qrCode,
      status: status || 'available',
      createdBy: userId
    });

    await asset.save();
    const populatedAsset = await Asset.findById(asset._id)
      .populate('location', 'name');

    res.status(201).json(populatedAsset);
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Serial Number or QR Code already exists' });
    }
    res.status(500).json({ error: 'Error creating asset' });
  }
});

// Update Asset (Handles Moves & Status Changes)
router.put('/:id', protect, hasPermission('EDIT_ASSET'), async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?._id;
    const oldAsset = await Asset.findById(req.params.id);
    if (!oldAsset) return res.status(404).json({ error: 'Asset not found' });

    const updateData = { ...req.body };

    const asset = await Asset.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).populate('location', 'name');

    if (!asset) return res.status(404).json({ error: 'Asset not found' });

    // Check if location or status changed to log a transaction
    const locationChanged = updateData.location && oldAsset.location.toString() !== updateData.location.toString();
    const statusChanged = updateData.status && oldAsset.status !== updateData.status;
    const assigneeChanged = updateData.assignedTo && (!oldAsset.assignedTo || oldAsset.assignedTo.toString() !== updateData.assignedTo.toString());

    if (locationChanged || statusChanged || assigneeChanged) {
      let transactionType: 'move' | 'check-in' | 'check-out' | 'audit' = 'move';
      
      if (statusChanged) {
        if (updateData.status === 'in use') transactionType = 'check-out';
        else if (updateData.status === 'available') transactionType = 'check-in';
      }

      await Transaction.create({
        asset: asset._id,
        user: userId,
        fromLocation: oldAsset.location,
        toLocation: asset.location,
        type: transactionType,
        assignee: updateData.assignedTo || asset.assignedTo,
        notes: updateData.transactionNotes || 'Updated via system'
      });
    }

    res.json(asset);
  } catch (error) {
    res.status(500).json({ error: 'Error updating asset' });
  }
});

// Scan Asset
router.get('/scan/:qrCode', protect, hasPermission('SCAN_ASSET'), async (req, res) => {
  try {
    const asset = await Asset.findOne({ qrCode: req.params.qrCode })
      .populate('location', 'name')
      .populate('createdBy', 'name')
      .populate('assignedTo', 'name');

    if (!asset) return res.status(404).json({ error: 'Asset not found' });

    // Get latest transaction for context
    const lastTransaction = await Transaction.findOne({ asset: asset._id })
      .sort({ createdAt: -1 })
      .populate('user', 'name')
      .populate('fromLocation', 'name')
      .populate('toLocation', 'name');

    // Update scan metadata
    asset.lastScannedAt = new Date();
    await asset.save();

    res.json({
      ...asset.toObject(),
      lastTransaction
    });
  } catch (error) {
    res.status(500).json({ error: 'Scanning error' });
  }
});

// Delete Asset
router.delete('/:id', protect, async (req: Request, res: Response) => {
  try {
    const asset = await Asset.findByIdAndDelete(req.params.id);
    if (!asset) return res.status(404).json({ error: 'Asset not found' });
    res.json({ message: 'Asset deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Error deleting asset' });
  }
});

// Get Asset History
router.get('/:id/history', protect, async (req: Request, res: Response) => {
  try {
    const history = await Transaction.find({ asset: req.params.id })
      .populate('user', 'name')
      .populate('fromLocation', 'name')
      .populate('toLocation', 'name')
      .populate('assignee', 'name')
      .sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching history' });
  }
});

export default router;
