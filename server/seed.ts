import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User';
import Role from './models/Role';
import Asset from './models/Asset';
import Location from './models/Location';

// Load variables from your .env file
dotenv.config({ path: '.env' });

const seedDB = async () => {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      throw new Error("MONGO_URI environment variable is not defined");
    }
    await mongoose.connect(uri);
    console.log("MongoDB Connected for Seeding");

    // 1. Seed Roles
    await Role.deleteMany({});
    const allPermissions = [
      'CREATE_ASSET', 'EDIT_ASSET', 'DELETE_ASSET', 'VIEW_ASSET', 'SCAN_ASSET', 'ASSIGN_ASSET', 'EXPORT_ASSET',
      'CREATE_LOCATION', 'EDIT_LOCATION', 'DELETE_LOCATION', 'VIEW_LOCATION',
      'CREATE_USER', 'EDIT_USER', 'DELETE_USER', 'VIEW_USER', 'TOGGLE_USER_STATUS', 'ASSIGN_ROLE',
      'VIEW_REPORT', 'EXPORT_REPORT', 'VIEW_AUDIT_LOG', 'MANAGE_SETTINGS'
    ];

    const roles = await Role.insertMany([
      { role: 'admin', permissions: allPermissions },
      { role: 'manager', permissions: ['CREATE_ASSET', 'EDIT_ASSET', 'VIEW_ASSET', 'ASSIGN_ASSET', 'SCAN_ASSET', 'CREATE_LOCATION', 'EDIT_LOCATION', 'VIEW_LOCATION', 'VIEW_REPORT', 'EXPORT_REPORT', 'VIEW_USER'] },
      { role: 'staff', permissions: ['SCAN_ASSET', 'VIEW_ASSET', 'CREATE_ASSET', 'EDIT_ASSET', 'CREATE_LOCATION', 'EDIT_LOCATION', 'VIEW_LOCATION', 'VIEW_REPORT'] }
    ]);
    console.log("✅ Roles Successfully Seeded!");

    // 2. Seed Locations
    await Location.deleteMany({});
    const loc1 = await Location.create({ name: 'Headquarters', type: 'Building' });
    const loc2 = await Location.create({ name: 'Warehouse North', type: 'Building' });
    const loc3 = await Location.create({ name: 'Data Center', type: 'Room' });
    const locations = [loc1, loc2, loc3];
    console.log("✅ 3 Locations Seeded!");

    // 3. Seed Users (Exactly 3 Users: Admin, Manager, Staff)
    await User.deleteMany({});
    
    // Admin User
    const adminUser = new User({
      name: "Admin User",
      email: "admin@ats.com",
      password: "password123",
      role: "admin",
      isActive: true,
      permissions: allPermissions
    });
    await adminUser.save();

    // Manager User
    const managerUser = new User({
      name: "Manager User",
      email: "manager@ats.com",
      password: "password123",
      role: "manager",
      isActive: true,
      permissions: roles.find(r => r.role === 'manager')?.permissions || []
    });
    await managerUser.save();

    // Staff User
    const staffUser = new User({
      name: "Staff User",
      email: "staff@ats.com",
      password: "password123",
      role: "staff",
      isActive: true,
      permissions: roles.find(r => r.role === 'staff')?.permissions || []
    });
    await staffUser.save();

    console.log("✅ 3 Users Seeded: Admin, Manager, Staff (All passwords: password123)");

    // 4. Seed Assets
    await Asset.deleteMany({});
    await Asset.insertMany([
      { name: 'MacBook Pro 16', model: 'M3 Max', serialNo: 'SN-0001', category: 'Laptop', location: locations[0]._id, status: 'available', createdBy: adminUser._id, qrCode: 'demo-qr-1' },
      { name: 'Dell UltraSharp', model: 'U2723QE', serialNo: 'SN-0002', category: 'Monitor', location: locations[0]._id, status: 'available', createdBy: adminUser._id, qrCode: 'demo-qr-2' },
      { name: 'Cisco Router', model: 'ISR 4000', serialNo: 'SN-0003', category: 'Network', location: locations[2]._id, status: 'available', createdBy: adminUser._id, qrCode: 'demo-qr-3' },
      { name: 'ThinkPad Z13', model: 'Gen 1', serialNo: 'SN-0004', category: 'Laptop', location: locations[1]._id, status: 'maintenance', createdBy: adminUser._id, qrCode: 'demo-qr-4' },
      { name: 'iPad Pro', model: '12.9 Inch', serialNo: 'SN-0005', category: 'Tablet', location: locations[0]._id, status: 'in use', assignedTo: adminUser._id, createdBy: adminUser._id, qrCode: 'demo-qr-5' }
    ]);
    console.log("✅ 5 Assets Seeded!");

    console.log("-----------------------------------------");
    console.log("✅ Database Seed Successful (3 Users Only)!");
    console.log("-----------------------------------------");

    process.exit(0);
  } catch (error) {
    console.error("Error connecting or saving:", error);
    process.exit(1);
  }
};

seedDB();
