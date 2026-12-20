import { useState, type FormEvent } from "react";
import type { CharacterPreset } from "@/shared/api/endpoints";
import type { JoinSessionInput } from "./hooks/useSessionBoot";

interface JoinScreenProps {
  error: string | null;
  isSubmitting: boolean;
  onSubmit: (input: JoinSessionInput) => Promise<void>;
}

export function JoinScreen({ error, isSubmitting, onSubmit }: JoinScreenProps) {
  const [displayName, setDisplayName] = useState("");
  const [admissionId, setAdmissionId] = useState("");
  const [characterPreset, setCharacterPreset] =
    useState<CharacterPreset>("student_a");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onSubmit({ displayName, admissionId, characterPreset });
  };

  return (
    <div className="min-h-screen bg-[#1a1a2e] text-slate-100 font-mono flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md border-2 border-amber-400 bg-[#121224] p-6 rounded shadow-2xl space-y-4"
      >
        <h1 className="text-xl font-bold text-amber-300 tracking-wide">
          CAMPUS RPG — FRESHERS WELCOME
        </h1>
        <p className="text-xs text-slate-300">
          Enter your name to join the live campus treasure hunt.
        </p>

        {error && (
          <div className="border border-red-500 bg-red-950/70 text-red-200 text-xs px-3 py-2 rounded">
            {error}
          </div>
        )}

        <div className="space-y-1">
          <label
            className="block text-xs text-amber-200"
            htmlFor="displayName"
          >
            Display Name *
          </label>
          <input
            id="displayName"
            type="text"
            maxLength={30}
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. NyiNyi"
            className="w-full bg-[#0b0b18] border border-slate-600 focus:border-amber-400 outline-none px-3 py-2 text-sm rounded"
          />
        </div>

        <div className="space-y-1">
          <label
            className="block text-xs text-amber-200"
            htmlFor="admissionId"
          >
            Student / Admission ID (Optional)
          </label>
          <input
            id="admissionId"
            type="text"
            maxLength={50}
            value={admissionId}
            onChange={(e) => setAdmissionId(e.target.value)}
            placeholder="Optional for prize verification"
            className="w-full bg-[#0b0b18] border border-slate-600 focus:border-amber-400 outline-none px-3 py-2 text-sm rounded"
          />
        </div>

        <div className="space-y-1">
          <span className="block text-xs text-amber-200">
            Character Preset
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(["student_a", "student_b"] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setCharacterPreset(preset)}
                className={`py-2 px-3 text-xs border rounded transition ${
                  characterPreset === preset
                    ? "border-amber-400 bg-amber-400/20 text-amber-200 font-bold"
                    : "border-slate-700 bg-[#0b0b18] text-slate-400 hover:border-slate-500"
                }`}
              >
                {preset === "student_a" ? "Student A" : "Student B"}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold py-2.5 rounded text-sm transition cursor-pointer"
        >
          {isSubmitting ? "Entering Campus..." : "Start Adventure"}
        </button>
      </form>
    </div>
  );
}
