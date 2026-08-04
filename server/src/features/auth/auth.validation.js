import { body } from 'express-validator';

const PASSWORD_RULES = {
  minLength: 8,
  regex: /^(?=.*[A-Za-z])(?=.*\d)/,
};

export const registerValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .isLength({ min: PASSWORD_RULES.minLength })
    .withMessage('Password must be at least 8 characters')
    .matches(PASSWORD_RULES.regex)
    .withMessage('Password must contain at least one letter and one number'),
  body('role')
    .optional()
    .isIn(['student'])
    .withMessage('Accounts start as students. Instructor access is granted after admin approval'),
];

export const loginValidation = [
  body('email').trim().isEmail().withMessage('Please provide a valid email address'),
  body('password').notEmpty().withMessage('Password is required'),
];

export const verifyEmailValidation = [
  body('token').trim().notEmpty().withMessage('Token is required'),
  body('email').trim().isEmail().withMessage('Please provide a valid email address'),
];

export const forgotPasswordValidation = [
  body('email').trim().isEmail().withMessage('Please provide a valid email address'),
];

export const resetPasswordValidation = [
  body('token').trim().notEmpty().withMessage('Token is required'),
  body('email').trim().isEmail().withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: PASSWORD_RULES.minLength })
    .withMessage('Password must be at least 8 characters')
    .matches(PASSWORD_RULES.regex)
    .withMessage('Password must contain at least one letter and one number'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match'),
];

export const changePasswordValidation = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: PASSWORD_RULES.minLength })
    .withMessage('Password must be at least 8 characters')
    .matches(PASSWORD_RULES.regex)
    .withMessage('Password must contain at least one letter and one number'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('Passwords do not match'),
];

export const updateProfileValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
];
