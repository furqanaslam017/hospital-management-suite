const { body, validationResult } = require('express-validator');

/**
 * Input validation middleware
 * Apply to routes to validate request data
 */

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

// Common validation rules
const validationRules = {
  username: body('username')
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be 3-50 characters'),
  
  password: body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  
  email: body('email')
    .trim()
    .isEmail()
    .withMessage('Invalid email address'),
  
  phone: body('phone')
    .trim()
    .optional()
    .matches(/^\+?[\d\s-]{10,20}$/)
    .withMessage('Invalid phone number'),
  
  name: body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be 2-100 characters'),
  
  patientName: body('patientName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Patient name must be 2-100 characters'),
  
  mrn: body('mrn')
    .trim()
    .optional()
    .matches(/^[A-Z0-9-]+$/)
    .withMessage('MRN must contain only letters, numbers, and hyphens'),
};

module.exports = {
  validateRequest,
  validationRules,
};
