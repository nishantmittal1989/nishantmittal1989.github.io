---
title: "Your LLM is just another flaky dependency"
description: "Treat model calls like any remote service: timeouts, retries, fallbacks, backpressure and observability still decide whether your AI feature holds up in production."
pubDate: 2027-01-06
tags: ["ai", "reliability", "distributed-systems"]
draft: true
---

<!--
OUTLINE (delete this block when you publish)
Hook: an LLM call is a remote call with seconds of latency, rate limits and output you can't predict.
1. Set deadlines, not just timeouts (time to first token vs total time).
2. Retry carefully (which errors, backoff with jitter, Retry-After, idempotency for tool calls).
3. Plan the fallback before you need it (smaller model, cache, degrade the feature).
4. Rate limits are measured in tokens (quotas per caller, queues, shed load early).
5. Validate output like untrusted input (schema checks, bounded repair retries).
6. Measure what matters (p50/p99, tokens and cost per request, error mix).
Takeaway: the six-question checklist at the end.
-->

The first time you put a model call in a request path, it feels like magic. The second time, it feels like a pager.

That's because an LLM API is a remote dependency with some unusual traits. Latency is measured in seconds, not milliseconds. Capacity is rationed by tokens. And the response can be well formed, confident and still wrong. None of the patterns we use for distributed systems go away. They matter more.

Here are six I'd put in place before an AI feature takes real traffic.

## 1. Set deadlines, not just timeouts

A single timeout isn't enough for a call that can stream for twenty seconds. Track two numbers: time to first token, which tells you the provider is alive, and total time, which tells you whether the answer is still useful.

Give each request a deadline that fits the user experience, and pass it down. If a chat reply is worthless after eight seconds, stop waiting at eight seconds and do something else.

## 2. Retry, but carefully

Retries can save you, or they can turn a slow provider into an outage. Retry only errors that are likely to pass, like rate limits and server errors. Use exponential backoff with jitter, honor any `Retry-After` header, and cap the attempts.

Watch for side effects. When the model calls tools, a retry can repeat an action. Give those tool calls idempotency keys so that running them twice has the same effect as running them once.

## 3. Plan the fallback before you need it

Decide now what happens when the model is slow or down. Good options include a smaller, faster model, a cached answer for a common question, or a version of the feature without AI. A circuit breaker that trips after repeated failures lets you switch quickly and give the provider room to recover.

The worst fallback is the one you invent during an incident.

## 4. Rate limits are measured in tokens

Providers limit requests per minute and tokens per minute, and a single long prompt can use a large share of your budget. Count tokens on your side, give each caller or feature its own quota, and queue or reject work early when you're near the limit.

Shedding load at the edge is kinder than letting every request time out deep inside your system.

## 5. Validate output like untrusted input

A model response is input from outside your system. If you expect JSON, check it against a schema. If you expect one of five labels, reject a sixth. When parsing fails, a bounded retry with the error message often fixes it, but set a limit so a bad prompt can't loop forever.

Never pass model output straight into a query, a shell or an action that can't be undone.

## 6. Measure what matters

Standard service metrics still apply: latency at p50 and p99, error rates by type, and saturation. Add the AI-specific ones: tokens in and out, cost per request, cache hit rate and how often you fall back.

Cost belongs on the same dashboard as latency. With LLMs, a performance problem and a billing problem are often the same problem.

## The takeaway

Before your next AI feature ships, ask six questions:

1. What is the deadline for each call, and what happens when it passes?
2. Which errors do we retry, and are tool calls idempotent?
3. What is the fallback, and what trips it?
4. How do we budget tokens per caller?
5. How do we validate what comes back?
6. Can we see latency, errors and cost per request?

If you can answer all six, your model is just another dependency, and that's exactly what you want it to be.
