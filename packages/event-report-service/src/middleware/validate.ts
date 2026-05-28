import type { Request, Response, NextFunction } from 'express';
import { z, ZodSchema } from 'zod';

const idfaRegex = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/i;
const gaidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const oaidRegex = /^[0-9a-f]{32}$/i;

export const gameEventSchema = z.object({
  game_id: z.number().int().positive(),
  event_name: z.string().min(1).max(255),
  device_idfa: z.string().regex(idfaRegex).optional(),
  device_gaid: z.string().regex(gaidRegex).optional(),
  device_oaid: z.string().regex(oaidRegex).optional(),
  device_ip: z.string().ip().optional(),
  user_id: z.string().max(255).optional(),
  event_value: z.number().optional(),
  raw_data: z.record(z.unknown()).optional(),
  occurred_at: z.string().datetime(),
}).refine(
  data => data.device_idfa || data.device_gaid || data.device_oaid,
  { message: 'At least one device identifier is required' }
);

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = result.error.flatten();
      return res.status(422).json({
        code: 422,
        message: 'Validation failed',
        errors: errors.fieldErrors,
      });
    }
    req.body = result.data;
    next();
  };
}
