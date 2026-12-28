/** Shown only when running `npm run dev`: signs in without sending an email. */
export function DevSignIn({ next, defaultEmail }: { next: string; defaultEmail: string }) {
  if (process.env.NODE_ENV !== "development") return null;
  return (
    <div className="notice">
      <strong>Local testing · quick sign-in</strong>
      <br />
      Skips the email and signs you straight in. Only available in development.
      <form action="/dev/login" method="get" style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <input type="hidden" name="next" value={next} />
        <input name="email" type="email" required defaultValue={defaultEmail} style={{ flex: 1, padding: 10, border: "1px solid #ecd9d6", borderRadius: 8 }} />
        <button className="outline">Sign in →</button>
      </form>
    </div>
  );
}
