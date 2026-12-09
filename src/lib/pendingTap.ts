// A touchpoint tap that arrived before the person was signed in.
// We hold on to it, send them to sign in, then finish the tap afterwards,
// so the first tap on a sticker still checks them in.
let pending: string | null = null;

export const rememberTap = (path: string) => {
  pending = path;
};

export const takeTap = () => {
  const path = pending;
  pending = null;
  return path;
};
