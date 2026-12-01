"use client";

import CustomModal from "@/components/common/CustomModal";
import { AlertTriangle } from "lucide-react";

interface ConfirmDialogProps {
  show: boolean;
  onHide: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
}

const ConfirmDialog = ({
  show,
  onHide,
  title,
  message,
  confirmLabel = "Confirm",
  loading = false,
  onConfirm,
}: ConfirmDialogProps) => (
  <CustomModal show={show} onHide={onHide} size="sm" backdrop="static">
    <div className="p-6">
      <div className="flex items-center gap-3 mb-3">
        <span className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-red-50">
          <AlertTriangle className="w-5 h-5 text-red-600" />
        </span>
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
      </div>
      <p className="text-sm text-muted mb-6">{message}</p>
      <div className="flex justify-end gap-3">
        <button
          onClick={onHide}
          disabled={loading}
          className="rounded-xl px-4 py-2 text-sm font-medium text-ink bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={loading}
          className="rounded-xl px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 transition-colors disabled:opacity-50"
        >
          {loading ? "Working..." : confirmLabel}
        </button>
      </div>
    </div>
  </CustomModal>
);

export default ConfirmDialog;
