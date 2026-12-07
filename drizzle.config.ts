import "dotenv/config";
import { type Config } from "drizzle-kit";

// Konfiguracija za drizzle-kit: gde je sema, gde se cuvaju migracije i kako se povezuje na bazu.
export default {
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
} satisfies Config;
