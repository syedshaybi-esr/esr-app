export function SignOutButton({ next = "/login", className = "outline", label = "Sign out" }: { next?: string; className?: string; label?: string }) {
  return (
    <form action="/auth/signout" method="post" className="inline-form">
      <input type="hidden" name="next" value={next} />
      <button className={className}>{label}</button>
    </form>
  );
}
