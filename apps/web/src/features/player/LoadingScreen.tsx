interface LoadingScreenProps {
  message: string;
}

export function LoadingScreen({ message }: LoadingScreenProps) {
  return (
    <div className="min-h-screen bg-[#1a1a2e] text-amber-200 font-mono flex items-center justify-center">
      <div className="border-2 border-amber-400/60 bg-[#121224] px-6 py-4 rounded shadow-lg">
        {message}
      </div>
    </div>
  );
}
