const Joi = require('joi');

const schemas = {
  signup: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    name: Joi.string().min(2).max(255).required(),
    phone: Joi.string().optional()
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  updateProfile: Joi.object({
    name: Joi.string().min(2).max(255).optional(),
    phone: Joi.string().optional()
  }),

  createGroup: Joi.object({
    name: Joi.string().min(1).max(255).required(),
    description: Joi.string().optional()
  }),

  addMember: Joi.object({
    userId: Joi.number().integer().positive().required()
  }),

  createExpense: Joi.object({
    amount: Joi.number().positive().precision(2).required(),
    description: Joi.string().optional(),
    splitType: Joi.string().valid('equal', 'exact', 'percentage').required(),
    splits: Joi.array().items(
      Joi.object({
        userId: Joi.number().integer().positive().required(),
        amount: Joi.number().precision(2).when('splitType', {
          is: 'exact',
          then: Joi.required(),
          otherwise: Joi.optional()
        }),
        percentage: Joi.number().min(0).max(100).precision(2).when('splitType', {
          is: 'percentage',
          then: Joi.required(),
          otherwise: Joi.optional()
        })
      })
    ).min(1).required()
  }),

  createSettlement: Joi.object({
    groupId: Joi.number().integer().positive().required(),
    paidTo: Joi.number().integer().positive().required(),
    amount: Joi.number().positive().precision(2).required(),
    description: Joi.string().optional()
  })
};

const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }
    next();
  };
};

module.exports = { schemas, validate };

