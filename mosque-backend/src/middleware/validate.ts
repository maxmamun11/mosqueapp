import type { Request, Response, NextFunction } from 'express'
import type Joi from 'joi'

interface ValidationSchema {
  body?: Joi.ObjectSchema
  params?: Joi.ObjectSchema
  query?: Joi.ObjectSchema
}

interface FieldError {
  field: string
  message: string
}

export function validate(schema: ValidationSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const errors: Record<string, FieldError[]> = {}
      let hasErrors = false

      if (schema.body) {
        const { error, value } = schema.body.validate(req.body, {
          abortEarly: false,
          stripUnknown: true,
        })
        if (error) {
          errors.body = error.details.map((d) => ({ field: d.path.join('.'), message: d.message }))
          hasErrors = true
        } else {
          req.body = value
        }
      }

      if (schema.params) {
        const { error, value } = schema.params.validate(req.params, {
          abortEarly: false,
          stripUnknown: true,
        })
        if (error) {
          errors.params = error.details.map((d) => ({
            field: d.path.join('.'),
            message: d.message,
          }))
          hasErrors = true
        } else {
          req.params = value
        }
      }

      if (schema.query) {
        const { error, value } = schema.query.validate(req.query, {
          abortEarly: false,
          stripUnknown: true,
        })
        if (error) {
          errors.query = error.details.map((d) => ({ field: d.path.join('.'), message: d.message }))
          hasErrors = true
        } else {
          req.query = value as Record<string, string>
        }
      }

      if (hasErrors) {
        res.status(400).json({ error: 'Validation failed', details: errors })
        return
      }

      next()
    } catch (error) {
      const err = error as Error
      res.status(500).json({ error: 'Validation error occurred', message: err.message })
    }
  }
}
