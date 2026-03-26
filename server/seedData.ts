import mongoose from 'mongoose';
import Location from './models/Location';
import Asset from './models/Asset';

const seedBaseData = async () => {
  try {
    const locations = await Location.insertMany([
      { name: 'Headquarters', description: 'Main office building', building: 'Building A', floor: '4th' },
      { name: 'Warehouse North', description: 'Central storage facility', building: 'Storage-1', floor: 'G' },
      { name: 'Data Center', description: 'Server and IT room', building: 'Building B', floor: 'Basement' }
    ]);
    
    console.log('Seeded 3 Locations');
    
    await Asset.insertMany([
      { name: 'MacBook Pro 16', model: 'M3 Max', serialNo: 'SN-0001', category: 'Laptop', locationId: locations[0]._id, status: 'available' },
      { name: 'Dell UltraSharp', model: 'U2723QE', serialNo: 'SN-0002', category: 'Monitor', locationId: locations[0]._id, status: 'available' },
      { name: 'Cisco Router', model: 'ISR 4000', serialNo: 'SN-0003', category: 'Network', locationId: locations[2]._id, status: 'available' },
      { name: 'ThinkPad Z13', model: 'Gen 1', serialNo: 'SN-0004', category: 'Laptop', locationId: locations[1]._id, status: 'maintenance' }
    ]);
    
    console.log('Seeded 4 Assets');
  } catch (error) {
    console.error('Seeding error:', error);
  }
};

export { seedBaseData };
