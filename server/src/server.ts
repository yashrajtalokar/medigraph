import express from 'express';
import cors from 'cors';
import multer from 'multer';
import morgan from 'morgan';
import { db } from './db';
import { users, uploads, labRecords, canonicalBiomarkers } from './db/schema';
import { reportQueue } from './queue';
import { eq, desc } from 'drizzle-orm';
import * as dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config();

const app = express();
app.use(morgan('dev'));
app.use(cors());
app.use(express.json());

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir)
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        cb(null, uniqueSuffix + '-' + file.originalname)
    }
})

const upload = multer({ storage: storage });

// GET /health - Health check endpoint
app.get('/health', async (req, res) => {
    try {
        // Check database connectivity
        await db.select().from(users).limit(1);

        res.json({
            status: 'ok',
            database: 'connected',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Health check failed:', error);
        res.status(503).json({
            status: 'error',
            database: 'disconnected',
            timestamp: new Date().toISOString()
        });
    }
});

// POST /upload
app.post('/upload', upload.single('file'), async (req, res) => {
    try {
        const file = req.file;
        // TODO: Get userId from auth middleware. Hardcoding for now.
        // Ensure we have a user first
        let user = await db.query.users.findFirst();
        if (!user) {
            [user] = await db.insert(users).values({ email: 'demo@example.com' }).returning();
        }
        const userId = user!.id;

        if (!file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        // 1. Create Upload Record
        const [newUpload] = await db.insert(uploads).values({
            userId,
            fileUrl: file.path, // In prod, this would be S3 URL
            status: 'processing',
        }).returning();

        // 2. Add to Queue
        await reportQueue.add('process-lab-report', {
            uploadId: newUpload.id,
            fileUrl: file.path,
        });

        res.json({ message: 'Upload started', uploadId: newUpload.id });

    } catch (error) {
        console.error('Upload failed:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /uploads/:id - Check upload status
app.get('/uploads/:id', async (req, res) => {
    try {
        const uploadId = parseInt(req.params.id);
        const upload = await db.query.uploads.findFirst({
            where: eq(uploads.id, uploadId)
        });

        if (!upload) {
            return res.status(404).json({ error: 'Upload not found' });
        }

        res.json({
            id: upload.id,
            status: upload.status,
            errorMessage: upload.errorMessage
        });

    } catch (error) {
        console.error('Status check failed:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /reports/:userId
app.get('/reports/:userId', async (req, res) => {
    try {
        const userId = parseInt(req.params.userId);

        const records = await db.select({
            id: labRecords.id,
            test_name: canonicalBiomarkers.name,
            value: labRecords.value,
            unit: labRecords.unit,
            date: labRecords.recordedAt,
            ref_low: labRecords.refRangeLow,
            ref_high: labRecords.refRangeHigh,
            is_abnormal: labRecords.isAbnormal,
            upload_status: uploads.status,
            summary: uploads.summary
        })
            .from(labRecords)
            .innerJoin(canonicalBiomarkers, eq(labRecords.biomarkerId, canonicalBiomarkers.id))
            .innerJoin(uploads, eq(labRecords.uploadId, uploads.id))
            .where(eq(uploads.userId, userId))
            .orderBy(desc(labRecords.recordedAt));

        res.json(records);

    } catch (error) {
        console.error('Fetch failed:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
