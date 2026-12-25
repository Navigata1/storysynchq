"use client";

/**
 * After a delete that may have left a copy: what may be left, and a way to try again
 * (PRIVACY.md rule 2). It floats over the Stage's top edge. Hiding it lasts for this visit; the
 * ids stay on this device (src/lib/left-copies.ts) and the next visit offers them again.
 */

import * as React from "react";
import { BigButton } from "@/components/studio-kit/kit";

const FIELD = "sk-focus mt-1 h-11 w-full rounded-xl border border-white/12 bg-black/40 px-3 text-sm text-white";

export default function LeftCopies({
  message,
  signInFirst,
  busy,
  error,
  onRetry,
  onSignIn,
  onHide,
}: {
  message: string;
  /** Nobody is signed in: the next try starts with a sign-in. */
  signInFirst: boolean;
  busy: boolean;
  error: string | null;
  onRetry: () => void;
  onSignIn: (email: string, password: string) => void;
  onHide: () => void;
}) {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  return (
    <section
      data-studio="left-copies"
      aria-label="A copy may be left"
      className="absolute inset-x-3 top-3 z-[46] mx-auto max-h-[calc(100%-24px)] max-w-lg overflow-y-auto rounded-xl border border-amber-400/45 bg-[#1a1508]/95 p-3 shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:inset-x-4 sm:top-4"
    >
      <div className="flex items-start gap-3">
        <p className="m-0 min-w-0 flex-1 text-[14px] leading-snug text-amber-50">{message}</p>
        <button
          type="button"
          onClick={onHide}
          aria-label="Hide this message"
          className="sk-focus flex h-11 w-11 flex-none items-center justify-center rounded-lg text-lg text-white/70 hover:bg-white/10"
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>
      {signInFirst ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy && email.trim() && password) onSignIn(email.trim(), password);
          }}
        >
          <label className="mt-2 block text-xs text-white/75">
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={FIELD}
            />
          </label>
          <label className="mt-2 block text-xs text-white/75">
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={FIELD}
            />
          </label>
          <BigButton
            icon="→"
            label={busy ? "One moment…" : "Sign in and try again"}
            variant="gold"
            type="submit"
            aria-disabled={busy}
            className="mt-3 w-full justify-center"
          />
        </form>
      ) : (
        <BigButton
          icon="↻"
          label={busy ? "One moment…" : "Try again"}
          variant="gold"
          aria-disabled={busy}
          onClick={() => {
            if (!busy) onRetry();
          }}
          className="mt-3 w-full justify-center"
        />
      )}
      {error ? (
        <p role="alert" className="m-0 mt-2 text-sm text-[#FFD9D2]">
          {error}
        </p>
      ) : null}
    </section>
  );
}
