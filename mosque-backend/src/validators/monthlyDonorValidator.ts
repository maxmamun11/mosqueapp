import Joi from 'joi'

const CURRENT_YEAR = new Date().getFullYear()

export const payMonthSchema = {
  body: Joi.object({
    year: Joi.number()
      .integer()
      .min(2020)
      .max(CURRENT_YEAR + 1)
      .required(),
    month: Joi.number().integer().min(1).max(12).required(),
    amount: Joi.number().positive().precision(2).required(),
    paymentMethod: Joi.string()
      .valid('bkash', 'nagad', 'cash', 'bank')
      .required(),
  }),
}
