import { Queue } from 'bullmq';
import * as dotenv from 'dotenv';

dotenv.config();

export const reportQueue = new Queue('lab-reports', {
    connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
    }
});
