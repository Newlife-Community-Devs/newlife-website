import { Inbox } from "lucide-react";

interface EmptyStateProps {
  title: string;
  message?: string;
}

const EmptyState = ({ title, message }: EmptyStateProps) => (
  <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
    <span className="flex items-center justify-center w-12 h-12 rounded-full bg-gray-100 mb-2">
      <Inbox className="w-6 h-6 text-muted" />
    </span>
    <p className="font-medium text-ink">{title}</p>
    {message && <p className="text-sm text-muted max-w-sm">{message}</p>}
  </div>
);

export default EmptyState;
