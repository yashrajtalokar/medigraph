import OpenAI from "openai";
import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";
import * as dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { PDFParse } from "pdf-parse";

dotenv.config();

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

// Step 1: The Zod Schema Definition
export const LabReportSchema = z.object({
    // We prioritize Collection Date (when blood was drawn) over Report Date (when PDF was printed)
    collection_date: z.string().describe("The date the sample was collected/drawn in YYYY-MM-DD format. If missing, use report date."),

    lab_name: z.string().nullable().describe("Name of the lab/hospital issuing the report."),

    patient_name: z.string().nullable().describe("Patient name if visible, for verification."),

    summary: z.string().describe("A plain-language summary (2-3 sentences) explaining the key findings. Mention any abnormal values and what they might indicate about overall health status. Use simple, non-technical language that a patient can understand."),

    results: z.array(z.object({
        test_name: z.string().describe("The raw name of the test as it appears on the paper (e.g. 'Hemoglobin', 'WBC', 'TSH')."),

        value: z.number().describe("The numeric value of the result. If the result is '< 0.5', return 0.5. If result is 'Negative', return 0."),

        unit: z.string().describe("The unit of measurement (e.g. 'mg/dL', 'mmol/L', '%'). Normalise 'uIU/mL' to 'µIU/mL' if possible."),

        // Critical for the graph visualization
        ref_range_low: z.number().nullable().describe("The lower bound of the reference range. Extract '10' from '10-20'."),
        ref_range_high: z.number().nullable().describe("The upper bound of the reference range. Extract '20' from '10-20'."),

        is_abnormal: z.boolean().describe("True if the report visually flags this result (e.g. Bold, Red color, 'H' or 'L' flag)."),
    }))
});

export type LabReportData = z.infer<typeof LabReportSchema>;

// Step 2: The System Prompt
const SYSTEM_PROMPT = `You are a specialized Medical OCR Assistant. Your job is to extract structured data from blood test reports.

CRITICAL RULES:

Date Selection: You must find the 'Collection Date' or 'Sample Date'. Do NOT use the 'Print Date' or 'Report Date' unless strictly necessary.

Visual Layout: Lab reports often have multiple columns. Read line-by-line carefully. Ensure the 'Value' aligns with the correct 'Test Name' in the same row.

Reference Ranges: These often appear as '13.5 - 17.5'. You must split this into ref_range_low: 13.5 and ref_range_high: 17.5.

If range is '< 200', set ref_range_high: 200 and ref_range_low: null.

If range is '> 60', set ref_range_low: 60 and ref_range_high: null.

Flags: If a value is marked with an asterisk (*), bold text, or a flag column ('H', 'L'), set is_abnormal: true.

Summary: After extracting all test results, generate a 2-3 sentence plain-language summary. Explain any abnormal values and what they might indicate. Use simple language that a patient can understand, avoiding medical jargon.

Noise: Ignore page numbers, footer legal text, and doctor signatures.`;

// Step 3: The Implementation
export async function extractDataFromOpenAI(filePath: string): Promise<LabReportData> {
    console.log(`[AI] Extracting data from ${filePath}...`);

    try {
        const fileExtension = path.extname(filePath).toLowerCase();
        let userContent: any[] = [];

        if (fileExtension === '.pdf') {
            console.log("Processing PDF file...");
            const dataBuffer = fs.readFileSync(filePath);
            const pdfParser = new PDFParse({ data: dataBuffer });
            const pdfData = await pdfParser.getText();
            const text = pdfData.text;
            await pdfParser.destroy();

            // Truncate text if too long (unlikely for lab reports but good practice)
            const truncatedText = text.substring(0, 100000);

            userContent = [
                { type: "text", text: "Extract data from this lab report text:" },
                { type: "text", text: truncatedText }
            ];
        } else {
            console.log("Processing Image file...");
            // Assume image
            const imageBuffer = fs.readFileSync(filePath);
            const base64Image = imageBuffer.toString('base64');
            const dataUrl = `data:image/${fileExtension.replace('.', '')};base64,${base64Image}`;

            userContent = [
                { type: "text", text: "Extract data from this lab report image." },
                {
                    type: "image_url",
                    image_url: {
                        url: dataUrl,
                    },
                },
            ];
        }

        const completion = await openai.chat.completions.parse({
            model: "gpt-4o-mini",
            messages: [
                { role: "system", content: SYSTEM_PROMPT },
                {
                    role: "user",
                    content: userContent,
                },
            ],
            response_format: zodResponseFormat(LabReportSchema, "lab_report"),
        });

        const result = completion.choices[0].message.parsed;

        if (!result) {
            throw new Error("Failed to parse AI response");
        }

        return result;
    } catch (error) {
        console.error("[AI] Extraction failed:", error);
        throw error;
    }
}
