"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { Loader2, UploadCloud } from "lucide-react"

export function UploadComponent({ onUploadComplete }: { onUploadComplete: () => void }) {
    const [file, setFile] = useState<File | null>(null)
    const [isUploading, setIsUploading] = useState(false)

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0])
        }
    }

    const handleUpload = async () => {
        if (!file) return

        setIsUploading(true)
        const formData = new FormData()
        formData.append("file", file)

        try {
            // 1. Upload File
            const response = await fetch("http://localhost:3001/upload", {
                method: "POST",
                body: formData,
            })

            if (!response.ok) throw new Error("Upload failed")

            const data = await response.json()
            const uploadId = data.uploadId

            toast.success("Upload started", { description: "Processing your lab report..." })

            // 2. Poll for Status
            const pollStatus = async () => {
                try {
                    const statusRes = await fetch(`http://localhost:3001/uploads/${uploadId}`)
                    if (!statusRes.ok) throw new Error("Failed to check status")

                    const statusData = await statusRes.json()

                    if (statusData.status === 'completed') {
                        setIsUploading(false)
                        setFile(null)
                        toast.success("Processing complete!", { description: "Your dashboard has been updated." })
                        onUploadComplete()
                    } else if (statusData.status === 'failed') {
                        throw new Error(statusData.errorMessage || "Processing failed")
                    } else {
                        // Still processing, poll again in 2s
                        setTimeout(pollStatus, 2000)
                    }
                } catch (error) {
                    console.error(error)
                    toast.error("Error", { description: "Failed to process file." })
                    setIsUploading(false)
                }
            }

            // Start polling
            pollStatus()

        } catch (error) {
            console.error(error)
            toast.error("Error", { description: "Failed to upload file." })
            setIsUploading(false)
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Upload Lab Report</CardTitle>
                <CardDescription>Upload a PDF or Image of your blood test results.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid w-full max-w-sm items-center gap-1.5">
                    <Label htmlFor="file">Report File</Label>
                    <Input id="file" type="file" onChange={handleFileChange} accept="image/*,application/pdf" />
                </div>
                <Button onClick={handleUpload} disabled={!file || isUploading} className="w-full">
                    {isUploading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Processing...
                        </>
                    ) : (
                        <>
                            <UploadCloud className="mr-2 h-4 w-4" />
                            Upload & Process
                        </>
                    )}
                </Button>
            </CardContent>
        </Card>
    )
}
