import { z } from "zod";

export interface CheckoutValidationMessages {
  customerNameMin: string;
  customerPhoneMin: string;
  customerPhoneMax: string;
  customerPhoneFormat: string;
  customerEmailInvalid: string;
  identificationMin: string;
  addressStreetMin: string;
}

const DEFAULT_ES_MESSAGES: CheckoutValidationMessages = {
  customerNameMin: "El nombre completo debe tener al menos 3 caracteres.",
  customerPhoneMin: "El número de teléfono debe tener al menos 7 dígitos.",
  customerPhoneMax: "Número de teléfono no válido.",
  customerPhoneFormat: "Formato de teléfono no válido.",
  customerEmailInvalid: "Correo electrónico no válido.",
  identificationMin: "Mínimo 10 dígitos para identificación.",
  addressStreetMin: "La dirección de entrega es obligatoria para el reparto.",
};

export function createCheckoutSchema(
  messages: CheckoutValidationMessages = DEFAULT_ES_MESSAGES
) {
  return z.object({
    customerName: z.string().min(3, messages.customerNameMin).max(100),
    customerPhone: z
      .string()
      .trim()
      .min(7, messages.customerPhoneMin)
      .max(20, messages.customerPhoneMax)
      .regex(/^[0-9+\s-]{7,20}$/, messages.customerPhoneFormat),
    customerEmail: z
      .string()
      .email(messages.customerEmailInvalid)
      .optional()
      .or(z.literal("")),
    identificationType: z.enum(["CONSUMIDOR_FINAL", "CEDULA", "RUC"]),
    identificationNumber: z.string().min(10, messages.identificationMin).max(13),
    addressStreet: z.string().min(5, messages.addressStreetMin).max(300),
    addressReference: z.string().max(300).optional(),
    deliveryLatitude: z.number().optional(),
    deliveryLongitude: z.number().optional(),
    deliveryType: z.number().int().min(1).max(2), // 1: Delivery, 2: Takeout
    paymentMethod: z.number().int().min(1).max(3), // 1: Cash, 2: Transfer, 3: Card
    cashAmountPaid: z.number().positive().optional(),
  });
}

export const checkoutSchema = createCheckoutSchema();

export type CheckoutFormData = z.infer<typeof checkoutSchema>;
