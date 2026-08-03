import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import * as categoryController from './category.controller.js';
import {
  categoryCreateValidation,
  categoryUpdateValidation,
  categoryIdParamValidation,
} from './category.validation.js';

const router = Router();

router.get('/', categoryController.listCategories);

router.use(authenticate, authorize('admin'));
router.post('/', categoryCreateValidation, validate, categoryController.createCategory);
router.patch(
  '/:categoryId',
  categoryIdParamValidation,
  categoryUpdateValidation,
  validate,
  categoryController.updateCategory
);
router.delete('/:categoryId', categoryIdParamValidation, validate, categoryController.deleteCategory);

export default router;
