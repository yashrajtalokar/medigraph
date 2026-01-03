import { db } from './db';
import { canonicalBiomarkers } from './db/schema';

const COMMON_BIOMARKERS = [
    {
        name: 'Hemoglobin',
        aliases: ['Hgb', 'Hb', 'Hemoglobin (Hgb)', 'Haemoglobin'],
        defaultUnit: 'g/dL',
    },
    {
        name: 'Hemoglobin A1c',
        aliases: ['HbA1c', 'A1c', 'Glycated Hemoglobin', 'Hgb A1c'],
        defaultUnit: '%',
    },
    {
        name: 'Total Cholesterol',
        aliases: ['Cholesterol, Total', 'Cholesterol'],
        defaultUnit: 'mg/dL',
    },
    {
        name: 'LDL Cholesterol',
        aliases: ['LDL-C', 'Low Density Lipoprotein', 'LDL Calc'],
        defaultUnit: 'mg/dL',
    },
    {
        name: 'HDL Cholesterol',
        aliases: ['HDL-C', 'High Density Lipoprotein', 'HDL'],
        defaultUnit: 'mg/dL',
    },
    {
        name: 'Triglycerides',
        aliases: ['Trigs', 'TGL'],
        defaultUnit: 'mg/dL',
    },
    {
        name: 'Glucose',
        aliases: ['Fasting Glucose', 'Blood Sugar', 'Glucose, Serum'],
        defaultUnit: 'mg/dL',
    },
    {
        name: 'Vitamin D',
        aliases: ['Vit D', '25-Hydroxy Vitamin D', 'Vitamin D, 25-OH, Total'],
        defaultUnit: 'ng/mL',
    },
    {
        name: 'TSH',
        aliases: ['Thyroid Stimulating Hormone', 'Thyrotropin'],
        defaultUnit: 'uIU/mL',
    },
    {
        name: 'White Blood Cell Count',
        aliases: ['WBC', 'Leukocytes', 'WBC Count'],
        defaultUnit: 'K/uL',
    },
];

async function seed() {
    console.log('Seeding canonical biomarkers...');

    for (const marker of COMMON_BIOMARKERS) {
        await db.insert(canonicalBiomarkers).values(marker).onConflictDoNothing();
    }

    console.log('Seeding complete!');
    process.exit(0);
}

seed().catch((err) => {
    console.error('Seeding failed:', err);
    process.exit(1);
});
