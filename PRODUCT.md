# Product

## Platform

Library: a plugin for Docusaurus.

## Users

People who write documentation in Docusaurus and want their manuals to be available offline, as a company product manual.

## Purpose

`docusaurus build` also produces the manuals, looking like the printed documentation of a company product (cover, document information, contents, contacts). They never drift from the site and nobody prints them by hand.

## Positioning

One PDF per docs folder, with covers and pages written by the site itself, printed during the build. It has no design of its own, and it is not a service that converts a published website.

## Operating context

A laptop or a CI pipeline that runs `docusaurus build`. The plugin downloads its own headless Chrome.

## Capabilities and constraints

The list is in `README.md`. Limits: latest docs version only, nothing is printed with `docusaurus start`.

## Principles

- The look belongs to the site: the plugin only adds what paper needs.
- A wrong or incomplete PDF is reported, not silently produced.
- Nothing to install by hand on a laptop.
