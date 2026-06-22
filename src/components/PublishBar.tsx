"use client";

interface PublishBarProps {
  selectedCount: number;
  onPreview: () => void;
}

export default function PublishBar({ selectedCount, onPreview }: PublishBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-gray-200 shadow-lg">
      <div className="max-w-5xl mx-auto px-8 h-16 flex items-center justify-between">
        <p className="text-sm text-gray-600">
          <span className="font-semibold text-blue-600">{selectedCount}</span>{" "}
          article{selectedCount !== 1 ? "s" : ""} selected
        </p>
        <button
          onClick={onPreview}
          className="px-7 py-2.5 rounded-lg text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-md shadow-blue-600/30"
        >
          Preview Newsletter
        </button>
      </div>
    </div>
  );
}
