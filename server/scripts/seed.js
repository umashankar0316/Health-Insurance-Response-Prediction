// Run once:  npm run seed
// Loads the 10,177 held-out customers (with their predicted probability) into MongoDB.
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Customer from '../models/Customer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.join(__dirname, '..', 'model', 'test_customers.json');

const run = async () => {
  const customers = JSON.parse(fs.readFileSync(FILE, 'utf-8'));
  console.log(`Read ${customers.length} customers`);

  await connectDB();
  await Customer.deleteMany({});
  const BATCH = 2500;
  for (let i = 0; i < customers.length; i += BATCH) {
    await Customer.insertMany(customers.slice(i, i + BATCH), { ordered: false });
    console.log(`Inserted ${Math.min(i + BATCH, customers.length)} / ${customers.length}`);
  }
  console.log('Seeding complete');
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
