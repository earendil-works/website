---
title: Pi Goes Roaming
description: Today we're releasing Pi Roam as a public alpha, a small operating system for agents built on the same foundations as the Pi coding agent CLI.
template: updates
aria_label: Earendil posts
from: Earendil <rfc@earendil.com>
to: You
date: Mon, 21 Dec 2026 12:00:01 -0500
subject: Pi Goes Roaming
---

Today we're releasing Pi Roam as a public alpha.  It's built on the same foundations as the Pi coding agent CLI but it's a different product experience altogether.

Think of Pi Roam as a small operating system for agents.  You run it on a machine you control.  It comes with a desktop app that lets you connect to it but you can also reach it from a web browser and you can bring other people along.

Out of the box it's a coding agent but everything in it is built on plugins, including the coding agent app itself.  The agent can write those plugins and there are no limits to that experience.  A plugin can be anything: an issue tracker, a calendar, a reading list, a plant tracker, or really anything else.

<figure class="post-figure">
  <picture>
    <source
      type="image/avif"
      srcset="/static/posts/pi-roam/pi-roam-demo.avif 800w, /static/posts/pi-roam/pi-roam-demo@2x.avif 1600w"
      sizes="(max-width: 520px) calc(100vw - 56px), (max-width: 800px) calc(100vw - 80px), 760px">
    <img
      src="/static/posts/pi-roam/pi-roam-demo.webp"
      srcset="/static/posts/pi-roam/pi-roam-demo.webp 800w, /static/posts/pi-roam/pi-roam-demo@2x.webp 1600w"
      sizes="(max-width: 520px) calc(100vw - 56px), (max-width: 800px) calc(100vw - 80px), 760px"
      width="1600"
      height="1047"
      alt="The Pi Roam desktop app with a session open: the chat in the middle, where the agent resizes a Pi logo tile to 4 × 4 cm, and a 3D model of the tile beside it with sliders for its size, height and backing plate."
      decoding="async">
  </picture>
  <figcaption>A 3D printing plugin the agent built in Roam.</figcaption>
</figure>

## The Pi Family

You probably are familiar with the Pi CLI already.  It's known and loved for being minimal and token efficient and that you can make it your own.  Roam builds on those ideas but applies them to an experience for multiple participants and on the web.

The family of Pi products today is the following:

* **Pi AI**: a low-level TypeScript library for talking to inference providers.
* **Pi Durable**: a harness as library for building agents that survive crashes for anyone to build on top.
* **Pi CLI**: the terminal coding agent you know.
* **Pi Roam**: our new agent platform, built on Durable and Chord.

Roam does not replace the Pi CLI.  The two don't map perfectly onto each other yet, and Roam does not yet offer a good terminal interface, though we also want to provide that further down the line.

## Why Roam Exists

We believe that agentic interactions will be the foundation of most of our applications and we want to explore that space with Roam.  Roam is a place to build and host these agentic applications.  It's built on these foundations:

**Your data under your control.**  Roam runs on a machine under your control.  Your conversations, documents, and credentials live on it and not in someone else's cloud.  The agents work on machines you pick and we help you facilitate this via Radius behind the scenes.

**More than one person.**  Roam is built as a multiplayer experience at the core.  You can bring a colleague into a coding session or an entire project.  You can mention people and things in the conversations and the agent knows what to do with it.  Everyone watching a session can see the same thing live including the applications that are built while still retaining their own control over the UI. People can have fine-grained roles and both access rights and UIs can be tailored to specific users.

**More than code.**  We all have seen the power of agents for programming but we want Roam to be the home for interactions that go beyond coding.  Roam is meant to be a small garden that can become an important part in your day.

## Pi Roam Builds Itself

Roam, like Pi, understands enough about itself to extend itself.  You can be in a session and ask it to build a Kanban board that then becomes a way to orchestrate Roam.  

Roam is built in a way where the harness can build on top of strong foundations that remain robust even as you change what sits on top.  For example, ensuring the data does not corrupt and access controls are upheld when multiple people are involved.  Even the built-in coding app is written against the internal Chord system which facilitates this.  This means that Roam itself is a small base that is mostly made of these plugins.  You could disable them all and start from scratch and build Roam into something we never thought of.

## Why the Web

There's a trend right now to build agent tools as native apps.  We intentionally went the other way and built Roam on open web protocols and as a result our desktop apps are just thin wrappers around the same pages.

* **It works without an app.**  It was important for us that you just need a browser and you're in.  We ensured that is also true for the people you invite: send them a link and they can join in seconds, even without an account.
* **It works everywhere.**  The same pages run on your desktop and your phone with minimal differences in behavior.
* **Links everywhere.**  Everything has an address which means you can paste a link to a session or object into a chat and it opens for anyone who has the right permissions.
* **It's open.**  No app store or mediator sits between you and the people you share them with.  We provide Radius as a convenient facilitator, but you can run this entirely on your own.

## Available as an Alpha

Roam is an alpha and we know things are missing.  We have a whole list of things we want to ship including sandboxes, the ability to store backups, schedule tasks, and much more.

* **Sandboxing.**  We don't ship sandboxing yet.  Agents run with full access to the machines they work on, the same yolo mode you know from the CLI. Roles decide what agents can do with things in Roam, not what they can do in a shell.  Sandboxing is coming.
* **Windows.**  The Windows build is experimental and behind the Mac app.
* **Linux.**  No desktop app yet but you can use the web app.

## Built With You

Most importantly, Pi Roam was built to be shaped by you. We don't know all the ways you are going to use it, but are excited to see them and will work hard to help make them work better for you. Drop us a line at [feedback@earendil.com](mailto:feedback@earendil.com), or find us on Discord, X, or at a random coffee house in Vienna.
