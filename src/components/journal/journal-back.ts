let stack: string[] = [];

export function resetJournalPaths() {
  stack = [];
}

export function noteJournalPath(pathname: string) {
  if (stack[stack.length - 1] === pathname) return;
  if (stack.length >= 2 && stack[stack.length - 2] === pathname) {
    stack.pop();
    return;
  }
  stack.push(pathname);
}

export function previousJournalPath(pathname: string) {
  const prior =
    stack[stack.length - 1] === pathname
      ? stack[stack.length - 2]
      : stack[stack.length - 1];
  if (!prior || prior === pathname || prior === "/login" || prior === "/sign-up") {
    return "/";
  }
  return prior;
}
