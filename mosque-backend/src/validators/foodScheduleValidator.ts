import Joi from 'joi'

export const createScheduleSchema = {
  body: Joi.object({
    scheduledDate: Joi.date()
      .iso()
      .min(new Date(new Date().setHours(0, 0, 0, 0))) // today or later
      .required(),
    mealType: Joi.string().valid('breakfast', 'lunch', 'dinner').required(),
    imamId: Joi.string().uuid().required(),
    notes: Joi.string().trim().allow('', null).optional(),
  }),
}

export const bookMealSchema = {
  body: Joi.object({
    paymentMethod: Joi.string().valid('bkash', 'nagad').required(),
  }),
}
