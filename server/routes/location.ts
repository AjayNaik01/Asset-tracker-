import { Router } from 'express';
import { getLocations, createLocation, updateLocation, deleteLocation } from '../controllers/locationController';
import { protect, hasPermission } from '../middleware/auth';

const router = Router();

// Protect all routes and allow access to admin, manager, staff
router.use(protect);

router.route('/')
  .get(hasPermission('VIEW_LOCATION'), getLocations)
  .post(hasPermission('CREATE_LOCATION'), createLocation);

router.route('/:id')
  .put(hasPermission('EDIT_LOCATION'), updateLocation)
  .delete(hasPermission('DELETE_LOCATION'), deleteLocation);

export default router;
