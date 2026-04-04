import PipelineBoard from "@/components/PipelineBoard";
import RateLimitBadge from "@/components/RateLimitBadge";

export default function Home() {
  return (
    <div>
      <div className="flex justify-end mb-4">
        <RateLimitBadge />
      </div>
      <PipelineBoard />
    </div>
  );
}
