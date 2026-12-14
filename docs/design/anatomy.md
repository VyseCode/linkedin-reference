# ProfBridge — Design Anatomy

Systematic observation of LinkedIn web (desktop) mapped to ProfBridge tokens and components.
Fictional brand, original SVG icons, no copied assets.

## Layout anatomy

| Region | LinkedIn web | ProfBridge |
|--------|--------------|------------|
| Top nav | Fixed white bar, 52px, logo + search left, icon nav right (Home, My Network, Jobs, Messaging, Notifications, Me ▾, For Business, Premium) | Identical structure; `TopNav.tsx`; active item gets 2px bottom bar |
| Page container | Max ~1128px centered, 16px gutters | `max-w-[1128px] px-4` |
| Left rail (225px) | Profile card (banner + avatar overlap), then news/groups card | `LeftProfileCard` + `NewsPanel` |
| Center column | Composer card, sort divider, post cards stacked with 8px gaps | `Composer` + `PostCard` list |
| Right rail (300px) | Premium promo, "Add to your feed", footer links | `PremiumPanel`, `AddToFeedPanel`, `FooterLinks` |
| Profile page | Banner 158px+, avatar overlapping, name/headline/location, action pills, About/Experience/Education/Skills/Activity cards | Same anatomy in `ProfileView` |
| Jobs page | Left list + right detail pane, filter pills | Same in `JobsView` |
| Messaging | Two-pane: conversation list + thread | Same in `MessagingView` (full-height, own scroll) |

Fixed vs scrollable: top nav fixed; page scrolls; messaging panes scroll independently (`pb-scroll`).

## Dimensions (measured rhythm)

- Nav height: 52px. Container: 1128px. Rails: 225px / 300px. Gap: 20px (grid) / 8px (card stack).
- Cards: radius 8px, 1px border `rgba(0,0,0,.12)`, no shadow (separation by border + surface step).
- Avatars: 48px post header, 64px left card, 128px profile, 24px nav.
- Composer input: pill (full radius), 48px tall.
- Action bar buttons: 36px tall, icon 20px + 13px label.
- Spacing scale: 4px base — 4/8/12/16/20/24/32.

## Typography

- Font: system stack (`-apple-system, Segoe UI, Roboto, Helvetica, Arial`) — matches LinkedIn's native feel without loading proprietary fonts.
- Scale: 12px meta, 13px actions, 14px body, 16px card titles, 20px page titles, 24px profile name.
- Weights: 400 body, 500 medium, 600 semibold (names), 700 bold (page titles).
- Line-height: 1.4 body.

## Color tokens (CSS vars → Tailwind theme)

| Token | Value | Use |
|-------|-------|-----|
| `--bg-app` | `#f4f2ee` | Page background (warm gray) |
| `--bg-panel` | `#ffffff` | Cards/nav |
| `--bg-hover` | `#ebebeb` | Hover fills, comment bubbles |
| `--bg-active` | `#e2e2e2` | Progress tracks |
| `--bg-input` | `#eef3f8` | Search fields |
| `--text-primary` | `rgba(0,0,0,.9)` | Headings/body |
| `--text-secondary` | `rgba(0,0,0,.6)` | Meta text |
| `--text-muted` | `rgba(0,0,0,.45)` | Timestamps |
| `--border-subtle` | `rgba(0,0,0,.12)` | Card borders/dividers |
| `--accent` | `#0a66c2` | LinkedIn-style blue: links, primary buttons, active states |
| `--accent-hover` | `#004182` | Primary hover |
| `--accent-soft` | `#e8f3fd` | Selected rows, soft badges |
| `--danger` / `--success` / `--warning` / `--gold` | `#cc1016` / `#057642` / `#b7791f` / `#c37d16` | Semantic + premium |

Separation mechanism: lightness steps + 1px borders (no drop shadows except menus/modals/toasts).

## Iconography

Inline SVG set (`components/icons/`), 24px grid, 1.8px stroke, round caps, `currentColor`.
Sizes: 16px inline, 20px actions, 24px nav. No emoji as UI icons (one exception: none — the
saved-items bookmark uses an SVG; emoji appear only inside fictional post/comment text).
Logo: original geometric "P-bridge" mark in a rounded square — not the LinkedIn "in" glyph.

## Radius / shadow scale

- Cards/inputs: 8px (`--radius-md`); large cards/modals: 12px (`--radius-lg`); pills: full.
- Shadows: menus/modals/toasts only (`shadow-xl/2xl`).

## Signature micro-interactions

- Nav active indicator: 2px bar grows under the active icon.
- Hover: exactly one token step (`bg-hover`), 150ms color transitions.
- Reaction buttons tint per type when active (blue/green/amber/red/gold).
- Comment bubbles: square top-left corner (grouped-thread feel).
- Modal/popover enter: 160ms `pb-pop` (opacity + 4px rise); `prefers-reduced-motion` collapses to instant.
- Press feedback: `active:scale-[0.98]` on buttons.

## Responsive behavior

- ≥1024px: full 3-column rails.
- 768–1023px: rails hidden (stacked single column with composer/feed first); messaging keeps two panes ≥768px.
- <768px: single pane; messaging list/thread switch via route; touch targets ≥40px on primary actions; nav labels hidden, icons remain.

## Fidelity checklist

- [x] Rail widths/header height/density match anatomy (225/300px, 52px nav, 8px card gaps)
- [x] Token audit: no raw hex in components (all colors via CSS vars; `accent-[#0a66c2]` range inputs are the single documented exception for native range styling)
- [x] Skeletons mirror final geometry (CardSkeleton = post card shape)
- [x] Keyboard: focus-visible rings, Escape closes topmost layer, aria-labels on icon buttons, aria-pressed/expanded/selected states
- [x] Brand audit: fictional name/logo/people/companies throughout; disclaimer on auth screens + README
