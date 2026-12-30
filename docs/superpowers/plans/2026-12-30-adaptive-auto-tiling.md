# Adaptive Auto Tiling Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development.

**Goal:** Opt-in count-aware tiling per application.
**Architecture:** Pure geometry and grouping policy shared by runtime and native preview; map/destroy events schedule bounded reflow.
**Tech Stack:** GJS, Mutter, GTK4, Adwaita, GSettings, Node.
**Spec:** docs/superpowers/specs/2026-12-30-adaptive-auto-tiling-design.md

## Global Constraints
GNOME 50; opt-in; no root, workspace moves, continuous enforcement or unrelated window changes.

## Review Focus
Negative monitor coordinates and odd dimensions; excessive gap; >4 and 1 windows; exact app matching; minimize/fullscreen/closing/pending isolation; packaging includes shared module.

## Tasks
- [ ] Red/green tests for layoutRectangles(area, layout, gap), matchingRule(identity, rules), tilePlan(windows, layout, gap).
- [ ] Extend schema, introduce opt-in and presets; integrate debounced reflow on map/destroy and settings; cancel all timers on disable.
- [ ] Add native previews using same policy; document behavior and QA.
- [ ] Validate tests, syntax, schema and package; publish branch, PR, CI, merge, close RFC.
