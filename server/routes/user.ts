import { Router } from 'express';
import { getUsers, createUser, updateUserRole, updateUserStatus, updateUser, deleteUser } from '../controllers/userController';
import { protect, hasPermission } from '../middleware/auth';

const router = Router();

// Protect all routes
router.use(protect);

router.route('/')
  .get(hasPermission('VIEW_USER'), getUsers)
  .post(hasPermission('CREATE_USER'), createUser);

router.route('/:id')
  .put(hasPermission('EDIT_USER'), updateUser)
  .delete(hasPermission('DELETE_USER'), deleteUser);

router.route('/:id/role')
  .put(hasPermission('ASSIGN_ROLE'), updateUserRole);

router.route('/:id/status')
  .put(hasPermission('TOGGLE_USER_STATUS'), updateUserStatus);

export default router;
