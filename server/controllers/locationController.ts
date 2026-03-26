import { Request, Response } from 'express';
import Location from '../models/Location';

// @desc    Get all locations for a tenant (returns flat list)
// @route   GET /api/locations
// @access  Private
export const getLocations = async (req: Request, res: Response): Promise<void> => {
    try {
        const tenantId = (req as any).user?.tenantId;
        const query: any = tenantId ? { tenantId } : {};
        // The frontend will build the tree using parentId
        const locations = await Location.find(query).sort({ parentId: 1, name: 1 });
        res.status(200).json(locations);
    } catch (error) {
        res.status(500).json({ success: false, error: "Server Error" });
    }
};

// @desc    Create new location (Folder/File model)
// @route   POST /api/locations
// @access  Private
export const createLocation = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, type, parentId } = req.body;
        const tenantId = (req as any).user?.tenantId;

        if (!name || !type) {
            res.status(400).json({ success: false, error: "Name and type are required" });
            return;
        }

        const locationData: any = { 
            name: name.trim(), 
            type: type.trim(), 
            parentId: parentId || null 
        };
        
        if (tenantId) locationData.tenantId = tenantId;

        // Check if there is already a sibling with the exact same name
        const query: any = { 
            name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
            parentId: parentId || null
        };
        if (tenantId) query.tenantId = tenantId;
        
        const existingLocation = await Location.findOne(query);
        if (existingLocation) {
            res.status(400).json({ success: false, error: "A location with this name already exists in this folder" });
            return;
        }

        const location = await Location.create(locationData);
        res.status(201).json({ success: true, data: location });
    } catch (error: any) {
        if (error.code === 11000) {
            res.status(400).json({ success: false, error: "A location with this name already exists here" });
            return;
        }
        res.status(500).json({ success: false, error: error.message || "Server Error" });
    }
};

// @desc    Update a location
// @route   PUT /api/locations/:id
// @access  Private
export const updateLocation = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, type, parentId } = req.body;
        const tenantId = (req as any).user?.tenantId;
        const locationId = req.params.id;

        // Prevent self-parenting
        if (parentId === locationId) {
            res.status(400).json({ success: false, error: "A location cannot be its own parent" });
            return;
        }

        const location = await Location.findById(locationId);
        if (!location) {
            res.status(404).json({ success: false, error: "Location not found" });
            return;
        }

        // Check name collision if name or parent changes
        const checkName = name ? name.trim() : location.name;
        const checkParent = parentId !== undefined ? (parentId || null) : location.parentId;

        if (name || parentId !== undefined) {
            const query: any = { 
                _id: { $ne: locationId }, 
                name: { $regex: new RegExp(`^${checkName}$`, 'i') },
                parentId: checkParent
            };
            if (tenantId) query.tenantId = tenantId;
            
            const existingLocation = await Location.findOne(query);
            if (existingLocation) {
                res.status(400).json({ success: false, error: "A location with this name already exists in that folder" });
                return;
            }
        }

        if (name) location.name = name.trim();
        if (type) location.type = type.trim();
        if (parentId !== undefined) location.parentId = parentId || null;

        await location.save();
        res.status(200).json({ success: true, data: location });
    } catch (error) {
        res.status(500).json({ success: false, error: "Server Error" });
    }
};

// @desc    Delete a location and all its sub-locations recursively
// @route   DELETE /api/locations/:id
// @access  Private
export const deleteLocation = async (req: Request, res: Response): Promise<void> => {
    try {
        const locationId = req.params.id;
        
        // Helper function for recursive deletion
        const deleteRecursive = async (id: string) => {
            const children = await Location.find({ parentId: id });
            for (const child of children) {
                await deleteRecursive(child._id.toString());
            }
            return await Location.findByIdAndDelete(id);
        };

        const location = await Location.findById(locationId);
        if (!location) {
            res.status(404).json({ success: false, error: "Location not found" });
            return;
        }

        await deleteRecursive(locationId as string);
        res.status(200).json({ success: true, message: "Location and its hierarchy deleted successfully" });
    } catch (error) {
        res.status(500).json({ success: false, error: "Server Error during recursive deletion" });
    }
};
