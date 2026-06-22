"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Article } from "@/types";
import { renderNewsletterEmail } from "@/lib/newsletter-renderer";

interface NewsletterPreviewModalProps {
  articles: Article[];
  isOpen: boolean;
  onClose: () => void;
  onPublish: () => Promise<void>;
}

export default function NewsletterPreviewModal({
  articles,
  isOpen,
  onClose,
  onPublish,
}: NewsletterPreviewModalProps) {
  const [isPublishing, setIsPublishing] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const rendered = useMemo(
    () => (isOpen ? renderNewsletterEmail(articles) : null),
    [articles, isOpen]
  );

  useEffect(() => {
    if (!isOpen || !rendered || !iframeRef.current) return;
    const doc = iframeRef.current.contentDocument;
    if (!doc) return;
    doc.open();
    doc.write(rendered.full_html);
    doc.close();
  }, [isOpen, rendered]);

  useEffect(() => {
    if (!isOpen) {
      setShowConfirm(false);
      setIsPublishing(false);
    }
  }, [isOpen]);

  if (!isOpen || !rendered) return null;

  async function handleConfirmPublish() {
    setIsPublishing(true);
    try {
      await onPublish();
    } finally {
      setIsPublishing(false);
      setShowConfirm(false);
    }
  }

  return (
    <>
      <div
        onClick={isPublishing ? undefined : onClose}
        className="fixed inset-0 bg-black/50 z-[1900]"
      />
      <div className="fixed inset-4 md:inset-10 bg-white rounded-2xl shadow-2xl z-[1901] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
          <div>
            <p className="text-xs font-semibold uppercase text-gray-500 tracking-wide">
              Newsletter preview
            </p>
            <h2 className="text-base font-bold text-gray-900 mt-0.5">
              {rendered.subject_line}
            </h2>
          </div>
          <button
            onClick={onClose}
            disabled={isPublishing}
            className="text-gray-400 hover:text-gray-700 disabled:opacity-50 text-2xl leading-none px-2"
            aria-label="Close preview"
          >
            ×
          </button>
        </div>

        {/* Email body */}
        <div className="flex-1 bg-gray-100 p-4 overflow-hidden">
          <iframe
            ref={iframeRef}
            title="Newsletter preview"
            className="w-full h-full bg-white rounded-lg shadow-sm border border-gray-200"
            sandbox="allow-same-origin"
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-white">
          <p className="text-sm text-gray-500">
            {articles.length} article{articles.length !== 1 ? "s" : ""} selected
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={isPublishing}
              className="px-5 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Back to selection
            </button>
            <button
              onClick={() => setShowConfirm(true)}
              disabled={isPublishing}
              className="px-7 py-2 rounded-lg text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-blue-600/30"
            >
              {isPublishing ? "Publishing..." : "Publish Newsletter"}
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation dialog (above the preview) */}
      {showConfirm && (
        <>
          <div
            onClick={() => !isPublishing && setShowConfirm(false)}
            className="fixed inset-0 bg-black/40 z-[2000]"
          />
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-2xl p-7 z-[2001] w-[420px] shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900 mb-2">
              Confirm publish
            </h3>
            <p className="text-sm text-gray-500 leading-relaxed mb-6">
              Send{" "}
              <strong className="text-gray-900">
                {articles.length} article{articles.length !== 1 ? "s" : ""}
              </strong>{" "}
              to the newsletter via n8n?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowConfirm(false)}
                disabled={isPublishing}
                className="px-5 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmPublish}
                disabled={isPublishing}
                className="px-5 py-2 text-sm font-bold text-white bg-blue-600 border-none rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {isPublishing ? "Publishing..." : "Confirm"}
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
