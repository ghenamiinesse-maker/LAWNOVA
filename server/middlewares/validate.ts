import { z, ZodSchema } from 'zod';
import { Request, Response, NextFunction } from 'express';

/**
 * Factory de Validation Zod
 * Valide le corps de la requête par rapport à un schéma défini.
 */
export const validate = (schema: ZodSchema) => 
  (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: 'Données invalides',
        details: result.error.flatten().fieldErrors,
      });
    }
    req.body = result.data; // Remplace par les données validées/nettoyées
    next();
  };

/**
 * Schémas de base pour l'application
 */
export const Schemas = {
  auth: {
    login: z.object({
      username: z.string().optional(),
      password: z.string().optional(),
      nom: z.string().optional(),
      prenom: z.string().optional()
    })
  },
  payroll: {
    calculate: z.object({
      month: z.number().int().min(1).max(12),
      year: z.number().int().min(2020).max(2030),
      folio: z.string().optional()
    })
  },
  employees: {
    full: z.object({
      matricule: z.string().min(1),
      first_name: z.string().min(1),
      last_name: z.string().min(1),
      category: z.string(),
      grade: z.string(),
      recruitment_date: z.string(),
      birth_date: z.string(),
      family_status: z.string(),
      bank_account: z.string().optional(),
      payment_method: z.string().optional(),
      folio: z.string().optional()
      // ... à étendre au besoin
    })
  }
};
