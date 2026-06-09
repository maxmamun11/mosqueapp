import Joi from 'joi'

export const createDonationSchema = {
  body: Joi.object({
    amount: Joi.number().positive().precision(2).required(),
    purpose: Joi.string().trim().min(1).required(),
    paymentMethod: Joi.string()
      .valid('bkash', 'nagad', 'cash', 'bank')
      .required(),
  }),
}
