import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Activity } from "lucide-react"

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background text-foreground">
      <main className="flex flex-col items-center justify-center gap-8 px-4 text-center">
        <div className="flex items-center justify-center gap-3 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary ring-1 ring-inset ring-primary/20">
          <Activity className="h-4 w-4" />
          <span>MediGraph Health Tracker</span>
        </div>

        <h1 className="max-w-4xl text-5xl font-bold tracking-tight sm:text-7xl">
          Visualize Your <span className="text-primary">Health Journey</span>
        </h1>

        <p className="max-w-2xl text-lg leading-8 text-muted-foreground">
          Upload your lab reports and instantly visualize your health trends over time.
          Track biomarkers, identify patterns, and take control of your well-being with MediGraph.
        </p>

        <div className="flex items-center justify-center gap-x-6">
          <Link href="/dashboard">
            <Button size="lg" className="gap-2">
              Go to Dashboard <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="https://github.com/yashrajtalokar/medigraph" target="_blank" className="text-sm font-semibold leading-6 text-foreground hover:text-primary transition-colors">
            View on GitHub <span aria-hidden="true">→</span>
          </Link>
        </div>
      </main>
    </div>
  )
}
