import Card from "@/components/Card";

export default function CreatorPage() {
  return (
    <div className="grid gap-4">
      <h2 className="text-2xl font-semibold">Creator Studio</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card><div className="font-semibold">Templates</div><ul className="mt-2 list-disc pl-5 text-sm"><li>TikTok script (educational)</li><li>LinkedIn deep-dive post</li><li>Sales page outline</li></ul></Card>
        <Card className="md:col-span-2">
          <div className="font-semibold">Editor</div>
          <p className="mt-2 text-sm">Generated content appears here with tone controls and length slider.</p>
        </Card>
      </div>
    </div>
  );
}
