"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { Sex } from "@/lib/types";

const SEX_OPTIONS = [
  { value: "M", label: "남성" },
  { value: "F", label: "여성" },
] as const;

const MIN_AGE = 20;

export function InputForm() {
  const router = useRouter();
  const [age, setAge] = React.useState("");
  const [sex, setSex] = React.useState<Sex | null>(null);

  const ageNum = Number(age);
  const ageValid =
    age !== "" &&
    !Number.isNaN(ageNum) &&
    Number.isInteger(ageNum) &&
    ageNum >= MIN_AGE;
  const showAgeHint = age !== "" && !ageValid;
  const showAge99Hint = ageValid && ageNum >= 99;
  const canSubmit = ageValid && sex !== null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    router.push(`/result?age=${ageNum}&sex=${sex}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[20px] border bg-white p-6"
      style={{ borderWidth: "0.5px", borderColor: "rgba(0,0,0,0.08)" }}
    >
      <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.08em] text-hint">
        내 정보 입력
      </p>

      <div className="flex gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor="age" className="text-[13px] font-medium">
            나이
          </Label>
          <div className="relative">
            <Input
              id="age"
              type="number"
              inputMode="numeric"
              min={MIN_AGE}
              placeholder="20"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="h-11 pr-9"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              세
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-[13px] font-medium">성별</Label>
          <div className="flex gap-1.5">
            {SEX_OPTIONS.map((opt) => {
              const active = sex === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSex(opt.value)}
                  aria-pressed={active}
                  className={cn(
                    "h-11 rounded-xl border px-3.5 text-[13px] font-medium transition-colors",
                    active
                      ? "border-teal bg-teal text-white"
                      : "border-border bg-surface text-muted-foreground hover:bg-muted"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {showAgeHint && (
        <p className="mt-2 text-xs text-destructive">
          20세 이상으로 입력해 주세요.
        </p>
      )}
      {showAge99Hint && (
        <p className="mt-2 text-xs text-muted-foreground">
          99세 이상은 85세 이상 통합 구간 값을 기준으로 표시됩니다.
        </p>
      )}

      <button
        type="submit"
        disabled={!canSubmit}
        className="mt-4 w-full rounded-[14px] bg-teal py-3.5 text-[15px] font-bold text-white transition-opacity disabled:opacity-40"
      >
        내 암 위험도 확인하기 →
      </button>
    </form>
  );
}
