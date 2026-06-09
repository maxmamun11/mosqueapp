import Joi from 'joi'

export const updateMeSchema = {
  body: Joi.object({
    full_name: Joi.string().trim().min(1),
    phone: Joi.string().trim().allow(null, ''),
    address: Joi.string().trim().allow(null, ''),
  }).min(1),
}

export const updateRoleSchema = {
  body: Joi.object({
    role: Joi.string()
      .valid('admin', 'finance', 'imam', 'member', 'guest')
      .required(),
  }),
}
