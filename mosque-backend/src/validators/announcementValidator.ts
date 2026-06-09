import Joi from 'joi'

export const createAnnouncementSchema = {
  body: Joi.object({
    title: Joi.string().trim().min(1).max(200).required(),
    content: Joi.string().trim().min(1).required(),
    targetRole: Joi.string()
      .valid('admin', 'finance', 'imam', 'member', 'guest')
      .allow(null)
      .optional(),
  }),
}

export const listAnnouncementsSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
}

export const registerDeviceSchema = {
  body: Joi.object({
    fcmToken: Joi.string().trim().min(1).required(),
    platform: Joi.string().valid('ios', 'android', 'web').required(),
  }),
}
