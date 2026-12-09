# NFC touchpoints

A touchpoint is just an NFC sticker with **one web link** written on it.
When a phone touches it, the phone opens that link, and the app lands on
`src/app/tap/[spot].tsx`: the first tap checks you in, the next tap at the same spot checks you out.

## Why a web link (https) and not `outsideoffice://`

iPhones only read stickers on their own (without opening an app first) when the sticker holds a normal
`https://` link. Links like `outsideoffice://…` or `exp://…` are ignored by iPhones
([Apple docs](https://developer.apple.com/documentation/corenfc/adding-support-for-background-tag-reading)).
Android reads both, but one link for both phones keeps it simple.

## The links to write on the stickers

Today the link opens the web version of the app (GitHub Pages), signed in to the same Supabase account:

| Spot | Link |
|---|---|
| Terrace (deep work) | `https://kapendjennifer-lgtm.github.io/Living-Outside-CABFAB/tap/terrace-deep-work` |
| Table 1 (team session) | `https://kapendjennifer-lgtm.github.io/Living-Outside-CABFAB/tap/table-1` |
| Park (walk) | `https://kapendjennifer-lgtm.github.io/Living-Outside-CABFAB/tap/park-walk` |
| Break zone | `https://kapendjennifer-lgtm.github.io/Living-Outside-CABFAB/tap/break-zone` |
| Meeting table | `https://kapendjennifer-lgtm.github.io/Living-Outside-CABFAB/tap/meeting-table` |

The spot names come from `src/lib/spots.ts`. A new touchpoint = a new line there + a new sticker.

## Writing a sticker (NFC Tools, free, iPhone or Android)

1. Open NFC Tools > **Write** > **Add a record** > **URL / URI**.
2. Paste the link (leave the `https://` that the app puts in front out of the box, so it isn't doubled).
3. Tap **Write**, hold the top of the phone on the sticker until it says done.
4. Optional: **Other** > **Lock tag** so nobody can overwrite it. Only do this once the link is final: it can't be undone.

## Later: open the real app instead of the browser

Same stickers, no rewrite needed, if the link's domain is tied to the app ("universal links" on iPhone, "App Links" on Android).
That needs a development build of the app (not Expo Go), a paid Apple Developer account for iPhone, and a small
file on the root of the link's domain. Custom hardware (Arduino + Adafruit NFC reader + light) plugs in the same way:
it hands the phone the same link.
