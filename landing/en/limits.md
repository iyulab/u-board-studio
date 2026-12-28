---
id: limits
order: 8
locale: en
title: "What it does not do"
claims: [not-hmi, not-data, not-bi]
---

## Not an HMI/SCADA package

There is no symbol library, alarm handling or control output. An action that goes from one board to another only asks the host to move there. U-Board draws status views; the system around them keeps those jobs.

## It does not collect your data

A board remembers which value to read and where. The values stay in the systems that own them.

## Not a business-intelligence tool

Charts and pivot tables over a data warehouse are out of scope.
