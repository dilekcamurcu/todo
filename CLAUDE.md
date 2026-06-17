# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A single-page "Yapılacaklar" (Turkish for "To-do") app built with plain HTML, CSS, and vanilla JavaScript. No frameworks, no build step, no dependencies, no package manager, and no test suite. The UI strings are in Turkish.

## Running

Open `index.html` directly in a browser, or serve the directory statically (e.g. `python3 -m http.server` then visit the printed URL). There is nothing to build or compile — edits to the files take effect on page reload.

## Architecture

Three files, loaded in this order by `index.html`: `style.css` (head) and `script.js` (end of body).

- `index.html` — static markup. Key element IDs that `script.js` depends on: `todo-form`, `todo-input`, `todo-list`, `count`, `clear-done`, and the `.filter` buttons carrying `data-filter` values (`all` / `active` / `done`).
- `script.js` — all behavior. Module-level state is two variables: `todos` (array of `{ id, text, done }`) and `filter` (current filter string). State changes follow a consistent pattern: a mutator (`addTodo`, `toggle`, `remove`, clear-done) updates `todos`, calls `save()` to persist, then `render()`. `render()` is the single source of truth for the DOM — it clears `#todo-list` and rebuilds it from the filtered `todos`. New IDs are `Date.now()`.
- `style.css` — styling keyed off the class names that `render()` produces (`.todo-item`, `.todo-item.done`, `.empty`, `.filter.active`, etc.). The indigo accent (`#6366f1` / `#4f46e5`) is repeated throughout.

Persistence is `localStorage` under the key `todos`, read on load and written by `save()`.

When changing the data shape, the DOM structure, or element IDs/classes, keep `index.html`, `script.js`, and `style.css` in sync — they are coupled by these string contracts rather than by imports.
