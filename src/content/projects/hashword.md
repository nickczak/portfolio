---
name: "Hashword"
title: "Hashword: An Offline Password and Wallet Vault"
description: "An offline-first terminal vault that keeps passwords and wallet details in one encrypted local file. The goal is to share that vault across Linux and GrapheneOS without an account or hosted server."
status: "Terminal Application · In Progress"
stack: ["Rust", "TypeScript", "React / Ink", "dryoc", "Node.js 22+"]
href: "https://github.com/nickczak/Hashword-Wallet-Password-Manager"
gif: "hashword-demo.gif"
readingTime: 2
date: "10.27.2026"
---

## Overview

Hashword is designed to keep passwords and wallet details in one locally encrypted vault, unlocked with a master password. The CLI works offline and needs no account, server, or cloud service. The website is a separate demo with fictional data; it cannot access the local vault.

## Terminal vault

The CLI uses a React and Ink interface with a Rust vault core for creating, unlocking, and reading the encrypted file. The long-term goal is to use that same vault format in Linux and GrapheneOS apps, so the vault can move between devices without relying on a hosted service.
