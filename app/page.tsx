"use client"
import { AlgorithmInfo } from "@/components/algorithm-info"
import { Grid } from "@/components/grid"
import { ControlPanel } from "@/components/control-panel"
import { Header } from "@/components/header"
import { GridProvider } from "@/contexts/grid-context"

export default function PathfindingVisualizer() {
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <GridProvider>
        <div className="container mx-auto px-4 py-6">
          <Header />
          <main className="mt-8 space-y-6">
            <ControlPanel />
            <Grid />
            <AlgorithmInfo />
          </main>
        </div>
      </GridProvider>
    </div>
  )
}
