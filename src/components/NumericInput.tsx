import { useState, useEffect } from 'react';
import type { KeyboardEvent } from 'react';

interface NumericInputProps {
  id: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  showZero?: boolean;
  placeholder?: string;
}

const BLOCKED_KEYS = new Set(['-', '+', 'e', 'E']);

const formatDraft = (val: number, showZero: boolean): string => {
  if (!Number.isFinite(val) || val < 0) return '';
  if (val === 0 && !showZero) return '';
  return String(val);
};

const NumericInput = ({
  id,
  value,
  onChange,
  disabled = false,
  showZero = false,
  placeholder = '0',
}: NumericInputProps) => {
  const [draft, setDraft] = useState<string>(() => formatDraft(value, showZero));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setDraft(formatDraft(value, showZero));
    }
  }, [value, showZero, isFocused]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (BLOCKED_KEYS.has(e.key)) {
      e.preventDefault();
    }
  };

  const handleChange = (raw: string) => {
    setDraft(raw);
    if (raw.trim() === '') {
      onChange(0);
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = draft.trim() === '' ? 0 : Number(draft);
    const normalized = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    setDraft(formatDraft(normalized, showZero));
    if (normalized !== value) {
      onChange(normalized);
    }
  };

  return (
    <input
      id={id}
      type="number"
      inputMode="decimal"
      min="0"
      step="any"
      placeholder={placeholder}
      value={draft}
      disabled={disabled}
      onFocus={() => setIsFocused(true)}
      onKeyDown={handleKeyDown}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={handleBlur}
      style={{ width: '100%' }}
    />
  );
};

export default NumericInput;
