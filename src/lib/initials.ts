export function initialsOf(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter((ch) => /[a-zA-Z]/.test(ch ?? ""))
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
