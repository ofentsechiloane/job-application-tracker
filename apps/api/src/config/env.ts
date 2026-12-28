import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  CLIENT_URL: z.string().default("http://localhost:5173"),
  PORT: z.coerce.number().default(4000),
});

export const env = schema.parse(process.env);
