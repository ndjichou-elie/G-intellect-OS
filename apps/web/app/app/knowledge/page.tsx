import Card from "@/components/Card";

export default function KnowledgePage() {
  return (
    <div className="grid gap-4">
      <h2 className="text-2xl font-semibold">Knowledge Vault</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card><div className="font-semibold">Collections</div><ul className="mt-2 list-disc pl-5 text-sm"><li>Company Docs (128)</li><li>Market Reports (63)</li><li>Legal & Policy (24)</li></ul></Card>
        <Card className="md:col-span-2">
          <div className="flex items-center justify-between">
            <div className="font-semibold">Files</div>
            <button className="rounded-md border px-3 py-1 text-sm">+ Upload</button>
          </div>
          <ul className="mt-3 text-sm">
            <li>✔ solar_report.pdf — Indexed — Used 2h ago</li>
            <li>✔ client_notes.docx — Indexed — Used 1d ago</li>
          </ul>
          <div className="mt-4">
            <div className="font-semibold">Ask your Vault</div>
            <div className="mt-2 flex gap-2">
              <input placeholder="e.g. Summarize all solar incentives in Europe" className="flex-1 rounded-md border px-3 py-2" />
              <button className="rounded-md bg-blue-600 px-4 py-2 text-white">Ask</button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
