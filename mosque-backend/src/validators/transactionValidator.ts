import Joi from 'joi'

export const createTransactionSchema = {
  body: Joi.object({
    type: Joi.string().valid('income', 'expense').required(),
    category: Joi.string().trim().min(1).max(100).required(),
    amount: Joi.number().positive().precision(2).required(),
    description: Joi.string().trim().allow('', null).optional(),
    transactionDate: Joi.date().iso().required(),
    receiptUrl: Joi.string().uri().allow('', null).optional(),
  }),
}

export const listTransactionsSchema = {
  query: Joi.object({
    type: Joi.string().valid('income', 'expense').optional(),
    from: Joi.date().iso().optional(),
    to: Joi.date().iso().optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
}

export const summarySchema = {
  query: Joi.object({
    from: Joi.date().iso().optional(),
    to: Joi.date().iso().optional(),
  }),
}
