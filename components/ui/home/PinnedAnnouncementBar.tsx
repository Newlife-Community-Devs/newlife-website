"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Megaphone, X } from "lucide-react";
import { apiFetch } from "@/services/api";
import type { Announcement } from "@/models";

const DISMISS_KEY = "nlcbc-dismissed-announcement";

const PinnedAnnouncementBar = () => {
  const [pinned, setPinned] = useState<Announcement | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<{ items: Announcement[] }>("/api/v1/announcements?pageSize=5")
      .then((data) => {
        if (!active) return;
        const match = data.items.find((item) => item.isPinned);
        if (!match) return;
        if (localStorage.getItem(DISMISS_KEY) === match.id) return;
        setPinned(match);
      })
      .catch(() => {
        // announcements are non-critical; hide on failure
      });
    return () => {
      active = false;
    };
  }, []);

  if (!pinned) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, pinned.id);
    setPinned(null);
  };

  return (
    <div className="bg-gold-soft border-b border-gold/30">
      <div className="max-w-7xl mx-auto flex items-center gap-3 px-4 sm:px-6 lg:px-8 py-2.5">
        <Megaphone className="w-4 h-4 flex-shrink-0 text-gold-hover" />
        <Link
          href="/announcements"
          className="text-sm font-medium text-ink hover:text-gold-hover transition-colors truncate"
        >
          {pinned.title}
        </Link>
        <button
          onClick={dismiss}
          aria-label="Dismiss announcement"
          className="ml-auto p-1 rounded-lg text-muted hover:text-ink hover:bg-gold/10 transition-colors flex-shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default PinnedAnnouncementBar;
