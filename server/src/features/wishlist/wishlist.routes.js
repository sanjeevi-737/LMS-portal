import { Router } from 'express';
import { param } from 'express-validator';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import * as wishlistController from './wishlist.controller.js';

const courseIdParam = [param('courseId').isMongoId().withMessage('Invalid course id')];

const router = Router();

router.use(authenticate);

router.get('/', wishlistController.listWishlist);
router.post('/:courseId', courseIdParam, validate, wishlistController.addToWishlist);
router.delete('/:courseId', courseIdParam, validate, wishlistController.removeFromWishlist);

export default router;
