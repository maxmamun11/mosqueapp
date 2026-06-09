import Joi from 'joi'

const currentYear = new Date().getFullYear()

export const createSalarySchema = {
  body: Joi.object({
    imamId: Joi.string().uuid().required(),
    month: Joi.number().integer().min(1).max(12).required(),
    year: Joi.number().integer().min(2020).max(currentYear + 1).required(),
    baseAmount: Joi.number().positive().precision(2).required(),
    deductions: Joi.number().min(0).precision(2).default(0),
    bonuses: Joi.number().min(0).precision(2).default(0),
    paymentDate: Joi.date().iso().required(),
    paymentMethod: Joi.string().valid('bkash', 'nagad', 'cash', 'bank').required(),
    transactionId: Joi.string().trim().allow('', null).optional(),
  }),
}

export const listSalariesSchema = {
  query: Joi.object({
    imamId: Joi.string().uuid().optional(),
    month: Joi.number().integer().min(1).max(12).optional(),
    year: Joi.number().integer().min(2020).optional(),
    status: Joi.string()
      .valid('pending', 'paid', 'confirmed_by_imam', 'disputed')
      .optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
}

export const myHistorySchema = {
  query: Joi.object({
    year: Joi.number().integer().min(2020).optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
}
