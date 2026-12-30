# Window Echo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** Inherit a normal window's geometry from a live reference window.
**Architecture:** Pure selection/geometry functions, a GJS Shell adapter with focus/map lifecycle, and native Adwaita preferences.
**Tech Stack:** GJS, Mutter, GLib/GSettings, GTK4, Adwaita, Node test runner.
**Spec:** docs/superpowers/specs/2026-12-30-window-echo-design.md

## Global Constraints
GNOME 50 only; no root or external background service; no forced focus/workspace switches; no telemetry; GPL-3.0-or-later.

## Review Focus
- No source, same-app mismatch, excluded windows and invalid geometry.
- Secondary monitor with negative coordinates; different-sized monitor work areas.
- Independent switches; client constraints; maximized windows.
- Pending windows must not replace reference windows; disable cancels pending work.
- Install only current account; refuse incompatible GNOME; safely uninstall.

## Tasks
- [ ] Write Node tests for selection and placement; run red; create src/policy.js and run green.
- [ ] Implement Shell adapter extension.js; snapshot existing live windows at creation, apply once after map, disconnect on disable.
- [ ] Define schema and prefs.js; compile schema strictly; check all JS syntax.
- [ ] Build safe install/uninstall scripts and release archive; shell syntax and archive inspection.
- [ ] Add README, license, changelog, manual QA matrix, CI and issue templates; run full checks; commit.
- [ ] Publish only to verified account if repository creation is available; mark real GNOME validation outstanding.
