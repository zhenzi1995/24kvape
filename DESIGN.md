---
version: alpha
name: 24kvape
description: 24kvape storefront visual identity
colors:
  brand: "#c2410c"
  brand-hover: "#9a3412"
  paper: "#12100e"
  ink: "#f4f0ea"
  muted: "#9c948b"
  line: "#3a3734"
typography:
  h1:
    fontFamily: system-ui
    fontSize: 2.5rem
    fontWeight: 700
    lineHeight: 1.1
  body:
    fontFamily: system-ui
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.6
  price:
    fontFamily: system-ui
    fontSize: 1.5rem
    fontWeight: 700
    lineHeight: 1.2
rounded:
  sm: 6px
  md: 12px
  lg: 18px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 12px
  button-primary-hover:
    backgroundColor: "{colors.brand-hover}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 12px
  nav-header:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
  pdp-buy-box:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 16px
---

## Overview

24kvape storefront. Dark-first commerce surface with a single brand accent,
clear product imagery, and a fast path from product page to cart.

## Colors

- **Brand (#c2410c)**: primary actions, price accents, focus and active states.
- **Paper (#12100e)**: page background.
- **Ink (#f4f0ea)**: primary text and headings.
- **Muted (#9c948b)**: metadata, helper copy and secondary labels.
- **Line (#3a3734)**: borders and dividers.

## Typography

System UI for speed and multilingual coverage. Headings are tight; body is
comfortable; prices stay bold and high contrast.

## Layout

Use the spacing scale. Page padding is 40px desktop and 16px mobile. Product
content uses a two-column layout on desktop and stacks on mobile.

## Shapes

Small controls use `rounded.sm`, cards use `rounded.md`, buy box and trust
surfaces use `rounded.lg`.

## Components

- **button-primary** → `@components/button.html`
- **nav-header** → `@components/nav.html`
- **pdp-buy-box** → `@components/pdp.html`

## Do's and Don'ts

- Do keep the brand accent for actions and price emphasis.
- Do preserve readable contrast on dark surfaces.
- Don't introduce new accent colors per page.
- Don't use unverified review or order claims.
