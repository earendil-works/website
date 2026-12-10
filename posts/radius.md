---
title: Radius
description: Today Earendil is excited to move Radius out of alpha and launch Radius memberships.
template: updates
aria_label: Earendil posts
from: Earendil <rfc@earendil.com>
to: You
date: Thu, 10 Dec 2026 12:00:00 -0500
subject: Radius
---

Today Earendil is excited to move [Radius](https://radius.earendil.com) out of alpha and launch Radius [memberships](https://radius.earendil.com/pricing).

Radius extends Pi, beginning with inference. Today, Pi users can become Radius members for between $15 and $195 per month, getting access to a curated set of frontier and open-source language, image and decision models within Pi. Radius members get $1 of free usage for every $5 they spend.

## What is Radius?

Before we answer that, it might be helpful to talk a little about Pi. At Earendil, we are building Pi to be an open harness that everyone is free to make their own. Ensuring freedom of choice for Pi users is an important component of that. Pi users are free to choose and shape their inference providers, their models, their tools, their context and their extensions.

Increasingly however, we have at Earendil seen ways to extend Pi that are win-win for Pi users. Some of these, like codemode and MCP, are better embedded directly into open-source Pi. Others, like Pi-native inference, artifact storage, or remote device management, cost money to run. To make services like these sustainable to provide, Earendil will sell them through Radius.

Pi is known for being cost-efficient. Overall, our goal is to keep driving down cost per successful task. Part of that engineering is in Radius: choosing the right models, providers, and getting efficient performance out of them. Part of it is scale: by pooling the demand of Pi users across different products, we can get better prices and pass those savings on to Radius members.

So that is what Radius is. Radius extends Pi with optional paid products and services that exist to improve the Pi experience and increase efficiency.

## Radius Inference

The first Radius product we have built is Radius Inference. Radius is a unique inference engine because it speaks Pi natively. It brings the supermalleability of Pi into the inference layer, allowing users to create virtual models, routing rules, analytics and budgets directly from the Pi interface.

When you select Radius as your inference provider within Pi, you get access to a curated list of language, decision and image models that are in turn served by a set of providers that have been handpicked by the Earendil engineering team. Radius also comes with its own MCP server within Pi that plugs into the Radius API. The Radius API adds functionality like web search (powered by Parallel), artifact management and admin controls directly into your Pi sessions.

We have been testing Radius Inference in alpha for the past few months, and today we are making it generally available. Thank you to everyone who has taken the time to share feedback with us. Radius Inference is powered with the help of OpenRouter, with whom we work closely to deliver a great experience for Pi users.

## Paying for Radius

Up until now users have paid for Radius by topping up balances Pay-As-You-Go (PAYG). Today, we are launching Radius memberships that come with $1 of free usage for every $5 you spend. Radius memberships range from $15 to $195 per month. For example, $15 memberships come with $3 of free usage each month, for a total of $18. The free usage terms and amounts are subject to change.

Radius memberships are built for people who live in Pi day-to-day. Others are building agentic experiences with Pi and Pi Durable. For these use cases, PAYG may be the better fit. Radius provides service accounts and API keys to improve this experience. PAYG members also benefit from free usage. PAYG members will get $100 of free usage for every $1,000 spent on Radius via PAYG.

You are free to mix subscriptions with PAYG and top up your balance after your membership and free credits are depleted.

We know that many users get great mileage out of the generous subscriptions offered by the labs themselves and other providers. We work hard to ensure that those subscriptions work well within Pi. Just yesterday we shipped an integration to allow the use of Google AI Ultra subscription usage within Pi. Radius memberships were built to offer a different kind of subscription, one that offers maximum choice across the frontier and open source stack, but that still delivers material effective savings.

## Organizations

Radius was built to work for both individuals and organizations. Individuals can set up Personal organizations or they can add teammates, family members or friends to a shared Radius organization. Many Radius features and the Radius API were built with the day-to-day management of organizations in mind.

## Examples of Radius in practice

### A team provisioning Pi through Radius

Every team member gets a Radius subscription at the tier they need. Engineering shares one budget on top, and internal agents get their own, so admins can see and cap what they spend. A team can also set up a "default" virtual model for everyone and swap what runs behind it, say Opus 5.5, Gemini 4 Neon or GPT 5.6 Sol. Nobody touches their Pi setup: they keep picking "default" and get whichever model is behind it. Radius rules can also slim down context. On a big change, git diff can return thousands of lines the model doesn't need. Custom rules trim this before the model sees it, so it reads less and they pay for less.

### Building an agent with Pi Durable powered by Radius

Triagent is an internal agent Earendil built on Pi Durable to help triage Pi's GitHub issues. It has its own service account in Radius, with a daily budget. That way we always know what it costs, and if someone opens a flood of issues to keep it busy, the budget stops the spend before it gets out of hand.

## Final Thoughts

We’re just getting started with Radius, and inference is only the first layer. We are hard at work building more ways for Radius to extend Pi. Next on the roadmap is infrastructure to help make Pi more durable, remote, and multiplayer. Stay tuned.

Join Radius [here](https://radius.earendil.com/pricing).

For more on Radius, visit [radius.earendil.com](http://radius.earendil.com) and Radius documentation at [docs.earendil.com/radius](http://docs.earendil.com/radius)
