"use client"

import { Line, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceArea } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { format } from "date-fns"

interface ChartDataPoint {
    date: string
    value: number
    unit: string
    ref_low: number | null
    ref_high: number | null
    is_abnormal: boolean
}

interface HealthTrendChartProps {
    biomarkerName: string
    data: ChartDataPoint[]
}

export function HealthTrendChart({ biomarkerName, data }: HealthTrendChartProps) {
    // Sort data by date
    const sortedData = [...data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

    // Get reference range from the latest record (assuming it's consistent or we want the latest context)
    // Or better, use the range from the data if it's constant. 
    // If ranges change over time, ReferenceArea might need to be dynamic or just show the latest.
    // For simplicity, we'll use the first available range found in the data.
    const refLow = data.find(d => d.ref_low !== null)?.ref_low
    const refHigh = data.find(d => d.ref_high !== null)?.ref_high

    return (
        <Card className="w-full">
            <CardHeader>
                <CardTitle>{biomarkerName}</CardTitle>
                <CardDescription>
                    Latest: {sortedData[sortedData.length - 1]?.value} {sortedData[0]?.unit}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={sortedData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                            <XAxis
                                dataKey="date"
                                tickFormatter={(value) => format(new Date(value), "MMM d, yyyy")}
                                className="text-xs text-muted-foreground"
                            />
                            <YAxis className="text-xs text-muted-foreground" />
                            <Tooltip
                                content={({ active, payload, label }) => {
                                    if (active && payload && payload.length) {
                                        return (
                                            <div className="rounded-lg border bg-background p-2 shadow-sm">
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div className="flex flex-col">
                                                        <span className="text-[0.70rem] uppercase text-muted-foreground">
                                                            Date
                                                        </span>
                                                        <span className="font-bold text-muted-foreground">
                                                            {label ? format(new Date(label), "MMM d, yyyy") : "N/A"}
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-[0.70rem] uppercase text-muted-foreground">
                                                            Value
                                                        </span>
                                                        <span className="font-bold">
                                                            {payload[0].value} {payload[0].payload.unit}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    }
                                    return null
                                }}
                            />

                            {/* Reference Range Area */}
                            {refLow !== undefined && refHigh !== undefined && (
                                <ReferenceArea
                                    y1={refLow!}
                                    y2={refHigh!}
                                    fill="hsl(var(--primary))"
                                    fillOpacity={0.1}
                                    label={{ value: "Normal Range", position: "insideTopRight", fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                                />
                            )}

                            <Line
                                type="monotone"
                                dataKey="value"
                                stroke="hsl(var(--primary))"
                                strokeWidth={2}
                                dot={{ r: 4, fill: "hsl(var(--primary))" }}
                                activeDot={{ r: 6 }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </CardContent>
        </Card >
    )
}
