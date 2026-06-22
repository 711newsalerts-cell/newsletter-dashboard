interface CredibilityDotsProps {
  score: number; // 1-3
}

export default function CredibilityDots({ score }: CredibilityDotsProps) {
  return (
    <span className="inline-flex gap-0.5" title={`Credibility: ${score}/3`}>
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={`w-1.5 h-1.5 rounded-full ${
            i <= score ? "bg-blue-500" : "bg-gray-200"
          }`}
        />
      ))}
    </span>
  );
}
