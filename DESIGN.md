---
name: Expense Tracker
description: Budget dashboard and shared bottom navigation.
colors:
  canvas: "#0C1418"
  surface: "#16242A"
  navigation: "#131E23"
  divider: "#2B3C42"
  text: "#EFF5F3"
  muted: "#A4B8B7"
  accent: "#A9E0CE"
  selection: "#29473F"
  on-accent: "#10251F"
  warning: "#F3CB8B"
  overage: "#F3AAA2"
typography:
  page-title:
    fontFamily: Google Sans Flex
    fontSize: "30px"
    fontWeight: 700
  budget-amount:
    fontFamily: Google Sans Flex
    fontSize: "24px"
    fontWeight: 600
  tab-label:
    fontFamily: Google Sans Flex
    fontSize: "11px"
    fontWeight: 500
rounded:
  monthly-panel: "16px"
  navigation-top: "18px"
  add-button: "24px"
  active-pill: "13px"
spacing:
  dashboard-gutter: "20px"
components:
  add-expense:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.add-button}"
    size: "48px"
  active-tab:
    backgroundColor: "{colors.selection}"
    textColor: "{colors.accent}"
    rounded: "{rounded.active-pill}"
---
## Overview

Use this system for the Budget dashboard and shared bottom navigation. Dark teal surfaces carry a mint accent for primary actions, weekly spending, and selected tabs.

## Typography

Use Google Sans Flex. The monthly remaining, monthly spending, and daily remaining amounts use 24-unit Semibold with tabular figures. The page title uses 30-unit Bold, and selected tab labels use 11-unit Bold.

## Layout

Use a 20-unit dashboard gutter. Show monthly remaining and monthly spending together in a single tonal panel. Stack the figures when available width or text scaling requires it. Follow with the daily balance, the weekly chart, and then recent expenses.

## Components

- Put a five-unit meter beneath each configured budget. Use four vertical bars for the weekly spending chart and right-align currency amounts in recent expenses.
- Arrange Budget and Expenses to the left of the center action, with Lend and Profile to its right. The dashboard gear opens Settings.
- Float the 48-unit Add expense button halfway above the navigation surface. Round both top corners and curve the upper edge around the plus.
- Move the active pill between the four destination icons in 220 ms. Update it immediately when reduced motion is enabled.
