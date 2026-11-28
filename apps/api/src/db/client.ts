import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { config } from "../config.js";
import * as schema from "./schema.js";

export const client = createClient({ url: config.databaseUrl });
export const db = drizzle(client, { schema });
export type DB = typeof db;
