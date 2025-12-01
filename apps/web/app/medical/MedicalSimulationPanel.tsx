// apps/web/components/medical/MedicalSimulationPanel.tsx
"use client";

import MedicalScene3D from "./MedicalScene3D";

interface MedicalSimulationPanelProps {
  simulationScript?: string;
}

export default function MedicalSimulationPanel({
  simulationScript,
}: MedicalSimulationPanelProps) {
  return (
    <div className="mt-3 grid gap-4 md:grid-cols-2">
      {/* 3D viewer */}
      <div className="rounded-xl border bg-white shadow-sm overflow-hidden h-64 md:h-72">
        <div className="px-3 py-2 border-b flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-700">
            3D Simulation (prototype)
          </span>
          <span className="text-[10px] text-gray-400">
            Future: detailed organs &amp; physiology
          </span>
        </div>
        <div className="h-full">
          <MedicalScene3D />
        </div>
      </div>

      {/* Script / explanation for the engine */}
      <div className="rounded-xl border bg-white shadow-sm p-3 flex flex-col">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-gray-700">
            Simulation script (engine feed)
          </span>
          <span className="text-[10px] text-gray-400">
            Text that a future 3D engine will parse.
          </span>
        </div>

        {simulationScript ? (
          <pre className="flex-1 text-[11px] text-gray-700 whitespace-pre-wrap bg-slate-50 rounded-md p-2 overflow-y-auto">
            {simulationScript}
          </pre>
        ) : (
          <p className="text-[11px] text-gray-500">
            Run a case analysis to generate a simulation script. G-Intellect
            will describe steps and mechanisms that the 3D engine can later
            transform into a rich 3D video.
          </p>
        )}
      </div>
    </div>
  );
}
