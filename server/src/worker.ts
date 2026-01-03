import { Worker, Job } from 'bullmq';
import { db } from './db';
import { uploads, labRecords, canonicalBiomarkers } from './db/schema';
import { eq, sql } from 'drizzle-orm';
import * as dotenv from 'dotenv';

dotenv.config();

import { extractDataFromOpenAI } from './ai-extractor';

const worker = new Worker('lab-reports', async (job: Job) => {
    const { uploadId, fileUrl } = job.data;
    console.log(`Processing job ${job.id} for upload ${uploadId}`);

    try {
        // 1. Extract Data
        const extractedData = await extractDataFromOpenAI(fileUrl);

        // 2. Normalize and Insert
        const allBiomarkers = await db.select().from(canonicalBiomarkers);

        for (const result of extractedData.results) {
            // Find matching biomarker by name or alias
            const match = allBiomarkers.find(b =>
                b.name.toLowerCase() === result.test_name.toLowerCase() ||
                (b.aliases as string[]).some(alias => alias.toLowerCase() === result.test_name.toLowerCase())
            );

            if (match) {
                await db.insert(labRecords).values({
                    uploadId,
                    biomarkerId: match.id,
                    value: result.value,
                    unit: result.unit,
                    recordedAt: new Date(extractedData.collection_date),
                    refRangeLow: result.ref_range_low,
                    refRangeHigh: result.ref_range_high,
                    isAbnormal: result.is_abnormal || false,
                });
                console.log(`Saved record for ${match.name}`);
            } else {
                console.warn(`Could not find match for biomarker: ${result.test_name}`);
            }
        }

        // 3. Update Upload Status
        await db.update(uploads)
            .set({ status: 'completed', summary: extractedData.summary })
            .where(eq(uploads.id, uploadId));

        console.log(`Upload ${uploadId} processing complete.`);

    } catch (error: any) {
        console.error(`Job ${job.id} failed:`, error);
        await db.update(uploads)
            .set({ status: 'failed', errorMessage: error.message })
            .where(eq(uploads.id, uploadId));
        throw error;
    }
}, {
    connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
    }
});

console.log('Worker started listening for jobs...');
