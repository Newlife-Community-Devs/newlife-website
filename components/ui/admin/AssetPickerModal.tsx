"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import CustomModal from "@/components/common/CustomModal";
import { adminFetch, buildQuery } from "@/services/api";
import type { MediaAsset, PagedResult } from "@/models";

interface AssetPickerModalProps {
  show: boolean;
  onHide: () => void;
  token: string;
  onSelect: (asset: MediaAsset) => void;
}

const AssetPickerModal = ({
  show,
  onHide,
  token,
  onSelect,
}: AssetPickerModalProps) => {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async (searchTerm: string) => {
    setLoading(true);
    try {
      const data = await adminFetch<PagedResult<MediaAsset>>(
        `/api/v1/admin/media${buildQuery({
          page: 1,
          pageSize: 24,
          search: searchTerm || undefined,
        })}`,
        token,
      );
      setAssets(data.items);
    } catch {
      setAssets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (show) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      load("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  return (
    <CustomModal
      show={show}
      onHide={onHide}
      size="xl"
      backdrop="static"
    >
      <div className="p-6">
        <h2 className="font-heading text-xl font-bold text-ink mb-4">
          Choose banner image
        </h2>

        <form
          onSubmit={(formEvent) => {
            formEvent.preventDefault();
            load(search);
          }}
          className="flex gap-2 mb-4 max-w-md"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(inputEvent) => setSearch(inputEvent.target.value)}
              placeholder="Search media..."
              aria-label="Search media"
              className="w-full rounded-xl border border-gray-200 pl-9 pr-3 py-2 text-sm text-ink bg-gray-50 focus:outline-none focus:border-gold"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl px-4 py-2 text-sm font-medium text-ink bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            Search
          </button>
        </form>

        {loading ? (
          <div
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
            aria-busy="true"
            aria-label="Loading media"
          >
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="aspect-video rounded-xl bg-gray-100 animate-pulse"
              />
            ))}
          </div>
        ) : assets.length === 0 ? (
          <p className="text-sm text-muted py-8 text-center">
            No media found. Upload images in the Media Library first.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[55vh] overflow-y-auto">
            {assets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => onSelect(asset)}
                className="border border-gray-200 rounded-xl overflow-hidden bg-gray-50 hover:border-gold transition-colors text-left"
              >
                <div className="aspect-video bg-gray-100 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset.url}
                    alt={asset.altText ?? asset.title ?? asset.fileName}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <p
                  className="text-xs font-medium text-ink truncate px-2 py-1.5 bg-white"
                  title={asset.fileName}
                >
                  {asset.title ?? asset.fileName}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </CustomModal>
  );
};

export default AssetPickerModal;
