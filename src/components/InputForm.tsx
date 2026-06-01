"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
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
      className="rounded-[20px] border border-border bg-surface p-7 sm:p-8"
    >
      <div className="space-y-7">
        <div className="space-y-2.5">
          <Label htmlFor="age" className="text-[15px]">
            나이
          </Label>
          <div className="relative">
            <Input
              id="age"
              type="number"
              inputMode="numeric"
              min={MIN_AGE}
              placeholder="20세 이상"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="h-12 pr-9 text-lg"
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              세
            </span>
          </div>
          {showAgeHint && (
            <p className="text-xs text-destructive">
              {MIN_AGE}세 이상으로 입력해 주세요.
            </p>
          )}
          {showAge99Hint && (
            <p className="text-xs text-muted-foreground">
              99세 이상도 85세 이상과 동일한 값으로 계산됩니다.
            </p>
          )}
        </div>

        <div className="space-y-2.5">
          <Label className="text-[15px]">성별</Label>
          <div className="grid grid-cols-2 gap-3">
            {SEX_OPTIONS.map((opt) => {
              const active = sex === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSex(opt.value)}
                  aria-pressed={active}
                  className={cn(
                    "flex h-12 items-center justify-center rounded-xl border text-[15px] font-medium transition-colors",
                    active
                      ? "border-teal bg-teal-lt text-teal"
                      : "border-border bg-surface text-muted-foreground hover:bg-muted"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={!canSubmit}
          className="h-12 w-full rounded-xl text-base"
        >
          인포시트 생성
        </Button>
      </div>
    </form>
  );
}
