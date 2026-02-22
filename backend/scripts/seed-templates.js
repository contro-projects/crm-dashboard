import { connectDB } from "../lib/db.js";
import { seedTemplates } from "../services/template-service.js";

await connectDB();
await seedTemplates();
console.log("Template seeding complete");
process.exit(0);