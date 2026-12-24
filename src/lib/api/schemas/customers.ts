import { z } from "zod";
import type { ActivityType, DoctorRank } from "@/server/domain/types";

export const doctorBodySchema = z.object({
  id: z.string().optional(),
  intent: z.string().optional(),
  firstName: z.string().optional().default(""),
  lastName: z.string().optional().default(""),
  mobile: z.string().optional().default(""),
  email: z.string().optional().default(""),
  activityType: z.enum(["PRIVATE", "PUBLIC"]).optional(),
  clinicAddress: z.string().optional().default(""),
  city: z.string().optional().default(""),
  postalCode: z.string().optional().default(""),
  hospitals: z.array(z.object({ id: z.string(), name: z.string() })).optional().default([]),
  afm: z.string().optional().default(""),
  rank: z.enum(["RESIDENT", "CURATOR", "DIRECTOR", "PROFESSOR"]).optional(),
  salesmanId: z.string().optional().default(""),
});

export type DoctorBody = z.infer<typeof doctorBodySchema>;

export function doctorInputFromBody(b: DoctorBody) {
  return {
    firstName: b.firstName,
    lastName: b.lastName,
    mobile: b.mobile,
    email: b.email,
    activityType: b.activityType as ActivityType | undefined,
    clinicAddress: b.clinicAddress,
    city: b.city,
    postalCode: b.postalCode,
    hospitals: b.hospitals,
    afm: b.afm,
    rank: b.rank as DoctorRank | undefined,
    salesmanId: /^\d+$/.test(b.salesmanId) ? b.salesmanId : "",
  };
}

export const consentBodySchema = z.object({
  doctorId: z.string(),
  signerName: z.string(),
  signature: z.string(),
  channels: z.object({
    email: z.boolean(),
    sms: z.boolean(),
    phone: z.boolean(),
    viber: z.boolean(),
  }),
});

export const equipmentBodySchema = z.object({
  doctorId: z.string(),
  rows: z.array(
    z.object({
      category: z.string(),
      manufacturer: z.string(),
      model: z.string(),
      purchaseYear: z.union([z.number(), z.null()]),
      serviceContract: z.boolean(),
      serialNumber: z.string().optional(),
      price: z.union([z.number().nonnegative(), z.null()]).optional(),
      categoryId: z.string().optional(),
      markId: z.string().optional(),
      modelId: z.string().optional(),
      lineNum: z.number().optional(),
    }),
  ),
});