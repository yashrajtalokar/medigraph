"use client"

import { useEffect, useState } from "react"
import { HealthTrendChart } from "@/components/HealthTrendChart"
import { UploadComponent } from "@/components/UploadComponent"

interface LabRecord {
    id: number
    test_name: string
    value: number
    unit: string
    date: string
    ref_low: number | null
    ref_high: number | null
    is_abnormal: boolean
    summary: string | null
}

export default function Dashboard() {
    const [data, setData] = useState<LabRecord[]>([])
    const [loading, setLoading] = useState(true)

    const fetchData = async () => {
        try {
            // Hardcoded userId 1 for demo
            const res = await fetch("http://localhost:3001/reports/1")
            if (res.ok) {
                const json = await res.json()
                setData(json)
            }
        } catch (error) {
            console.error("Failed to fetch data", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchData()
    }, [])

    // Group data by biomarker
    const groupedData = data.reduce((acc, record) => {
        if (!acc[record.test_name]) {
            acc[record.test_name] = []
        }
        acc[record.test_name].push(record)
        return acc
    }, {} as Record<string, LabRecord[]>)

    // Get the most recent summary (from the latest record)
    const latestSummary = data.length > 0 && data[0].summary ? data[0].summary : null

    return (
        <div className="min-h-screen bg-background">
            <div className="container mx-auto p-8 space-y-8">
                <div className="flex justify-between items-center">
                    <h1 className="text-3xl font-bold tracking-tight">MediGraph Dashboard</h1>
                </div>

                <div className="grid gap-8 lg:grid-cols-3">
                    <div className="lg:col-span-1">
                        <UploadComponent onUploadComplete={fetchData} />
                    </div>

                    <div className="lg:col-span-2">
                        {loading ? (
                            <div>Loading trends...</div>
                        ) : Object.keys(groupedData).length === 0 ? (
                            <div className="text-muted-foreground">No data yet. Upload a report to get started.</div>
                        ) : (
                            <div className="space-y-6">
                                {/* Summary Section */}
                                {latestSummary && (
                                    <div className="rounded-lg border bg-card p-6 shadow-sm">
                                        <h2 className="text-xl font-semibold mb-3">Summary of Findings</h2>
                                        <p className="text-muted-foreground leading-relaxed">
                                            {latestSummary}
                                        </p>
                                    </div>
                                )}

                                {/* Charts Grid */}
                                <div className="space-y-4">
                                    <h2 className="text-xl font-semibold">Health Trends</h2>
                                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                                        {Object.entries(groupedData).map(([name, records]) => (
                                            <HealthTrendChart key={name} biomarkerName={name} data={records} />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
