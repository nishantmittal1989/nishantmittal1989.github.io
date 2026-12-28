---
title: "Your next API client is an AI agent"
description: "AI agents read your docs literally, retry often and pay for every byte. A few API design habits make them far more reliable, and help human developers too."
pubDate: 2027-01-13
tags: ["ai", "agents", "api-design"]
draft: true
---

<!--
OUTLINE (delete this block when you publish)
Hook: agents call APIs for users now; they read docs literally and act fast.
1. Names and descriptions are the interface (consistent naming, OpenAPI descriptions).
2. Errors should say how to recover (machine-readable codes, what to do next).
3. Expect retries (idempotency keys on every write).
4. Keep responses small and predictable (pagination, field selection, context cost).
5. Put guardrails in the platform (scoped tokens, per-agent limits, confirm risky actions, audit).
Takeaway: a good API style guide is now part of your AI strategy.
-->

For years, our API clients were apps written by developers who read the docs, asked questions in Slack and learned our quirks. That's changing. More and more calls now come from AI agents acting for a user.

An agent is a very literal client. It reads your descriptions word for word, tries things quickly and retries when it's unsure. It has no colleague to ask. The APIs that work well for agents are the ones that were consistent and well documented to begin with, and that's good news for anyone who has invested in an API style guide.

Here's what I'd focus on.

## 1. Names and descriptions are the interface

An agent chooses an endpoint from its name, its description and its parameters. If one service says `user_id`, another says `uid` and a third says `memberId`, the agent has to guess, and sometimes it guesses wrong.

Consistent naming, clear resource models and a real description on every field in your OpenAPI spec do more for agent reliability than any prompt. Write descriptions for a reader with no context, because that's exactly who's reading.

## 2. Errors should say how to recover

`400 Bad Request` tells a person to go read the logs. It tells an agent nothing. Return a stable, machine-readable error code, a plain message about what went wrong and, where you can, what to do next: which field was invalid, what the allowed values are, or how long to wait.

A good error turns a failed call into a corrected one on the next try.

## 3. Expect retries

Agents retry when a call times out, when a response looks odd, or when they lose track of what they already did. Without protection, that means duplicate orders, duplicate messages and duplicate charges.

Accept an idempotency key on every write, and return the original result when you see the same key twice. It's a small change that removes a whole class of incidents.

## 4. Keep responses small and predictable

Every byte you return lands in the agent's context window, where it costs tokens and pushes out other information. Paginate lists, let callers choose fields, and keep response shapes the same across endpoints.

Predictable shapes also mean fewer surprises for the code that sits between the agent and your API.

## 5. Put guardrails in the platform

Don't rely on the agent to behave. Enforce rules where every call passes through, such as the API gateway. Use scoped tokens so an agent can only do what the user allowed, set rate limits for each agent, require a confirmation step for actions that can't be undone, and log every call with who it acted for.

These controls protect you from bugs in an agent as much as from bad actors.

## The takeaway

Designing for agents isn't a new discipline. It's the discipline we already knew, applied with less room for error: consistent names, helpful errors, safe retries, lean responses and guardrails at the edge.

If your company has an API style guide, it just became part of your AI strategy. If it doesn't, this is a good time to write one.
