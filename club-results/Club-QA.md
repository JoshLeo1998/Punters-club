# The Soldiers | Pre-publication QA
16 December 2026 · Release decision **Hold for staging**

The independent agent exercised 19 scenarios at 390 and 1200 px in Chromium with touch emulation. The first run passed 30 of 38 checks. Four issues occurred at both widths. The same suite passed 38 of 38 after fixes. Additional tests below are outside that count. No club data was written, no alerts were sent and no public site was deployed.

## What changed

| Initial failure | Expected behaviour after the fix | Rerun |
|---|---|---|
| Names on one line and 100 below left two fields blank | Leo and Roo appear separately, each with a $100 stake. Enter a title manually. | Passed before independent run and on rerun |
| $300 prize became the stake | Leave the stake empty. Prefer an explicit $35 each when provided. | Passed |
| Switching to Quaddie copied Joker text | Start with an empty Quaddie draft. Keep the Joker draft separate. | Passed |
| Leo appeared twice | Keep the form open and ask for unique names. | Passed |
| Same round could be published twice in preview | Stop the second publication for the same type and title. | Passed |

## Repeatable test plan

Run the preview from a fresh browser tab with sample data. Use the organiser and member controls separately. Refresh the page to reset the preview. For staging, use an isolated copy of the spreadsheet, separate Apps Script properties, a test-only alert topic and two independent browser sessions. Keep the original spreadsheet and live GitHub site unchanged.

| ID | Action and expected result | Evidence |
|---|---|---|
| A1 | Under Manage rounds, choose Joker. Paste the two lines below. Check names and stake, supply a title, then review before publishing. | Paste and prefill passed. Title remains manual. |
| A2 | Paste two conflicting amounts, $30 or $40. The stake stays blank. Try a numbered player list and a separate 100 line. Both players are recognised. | Passed |
| A3 | Create Saturday Test in Teams mode with North and South and $100 total. Expect $50 per team. Verify two outstanding. North submits zero, sees −$50 and disappears from selection. | Passed |
| A4 | South enters $20 only. Save stays disabled. Add $30 and returns of $50 and $40.55. Net is +$40.55. Verify completion and removal from active rounds. | Passed |
| A5 | Complete both demo Joker entries with returns of $0 and $42. Check the tab disappears and lock the completed round. | Passed |
| A6 | Enter $123.45, close, open Manage rounds with browser confirmations disabled, publish another round and reopen the result. The amount remains. | Passed at 320, 390, 768 and 1200 px |
| A7 | Upload the synthetic two-bet slip. $25 + $75 staked, $85 returned, net −$15. Upload the same image again and a synthetic pending slip. Neither adds a row. | Passed with locally cached OCR assets |
| B1 | Try an invalid organiser key, a repeated title, duplicate names and an invalid spreadsheet-style name. Reject without writing. | Passed with mock sheet |
| B2 | Submit zero to an open $100 weekly row. Store zero in F and the addition formula in G. Reject a second submission and an already settled row. | Passed with mock sheet |
| B3 | Lock and unlock special rounds. Reject writes while locked and reused screenshot hashes. Check the event subtraction formula. | Passed with mock sheet |
| B4 | Advance to Leo and Roo, attempt to advance again while pending, then settle both and advance to Joel and Smithy. Reject negative or fractional cents. | Passed with mock sheet |

### Exact paste test

```text
Leo, Roo
100
```

## Quaddie format regression

The original agent suite was adapted to use the flat amount and rerun after the format change. The final 38 results are below. Separate tests in formats.py passed at 320, 390 and 1200 px.

| Scenario | Expected and observed |
|---|---|
| One entry with Leo and Roo mentioned in the text | One Club entry at $100. A $145 combined return shows $45 net and closes the round. |
| Teams with three names and $100 total | Shares are $33.34, $33.33 and $33.33. |
| Custom shares | Changing the first share to $60 blocks publication until the others are adjusted. $60, $20 and $20 succeeds and East sees $60. |
| Mock server | Reject three $100 stakes against one $100 round. Save only one row for the club format. |

## Release checklist

All items below are **untested in a connected deployment**. Record the tester, date, device, observed result and redacted evidence for each. Stop release on a wrong total, duplicate write, missing submission, unintended disclosure or organiser permission failure.

| Gate | Owner | Procedure and acceptance criteria |
|---|---|---|
| G1 · Access | Organiser | Open the member link in a private window. Manage rounds must be absent. Check the separate organiser link can publish and that revoking its key disables writes. Confirm the club accepts that any holder of the member link can submit for any open name. |
| G2 · Reconciliation | Treasurer | On the test copy record $135.99 gross against a $100 stake. Confirm $35.99 net in G, correct individual and club totals after refresh and no other row changes. Repeat with a loss and a break-even result. |
| G3 · Concurrent writes | Two testers | Open the same pending row on two devices. Submit different amounts together. Exactly one must persist with one audit record. Reload after a lost connection before retrying. |
| G4 · Special rounds | CEO | First reconcile a $100 single club entry with $145 returned. Then publish a $100 two-team round, settle both from member links and verify one completed round, correct net per team and no duplicate entry. Agree how team results affect individual rankings before launch. New events currently remain separate from original PC 5 rankings. |
| G5 · Devices and OCR | Members | Use Safari on iPhone and Chrome on Android. Try redacted real winning, losing, mixed and unsettled slips. Check the photo picker, decimals, scrolling, manual corrections and rejected duplicates. Ambiguous values require human review. |
| G6 · Notifications | CEO | With consenting testers only, verify opt-in, one generic alert per publish and the member link. Test unsubscribe. Anyone with the ntfy topic can post. Keep alerts disabled until verified. |
| G7 · Rotation and history | Organiser | Approve roster order, bank and trigger timing. Run on the copy with one pending row, then with all settled. Check next pair, existing formulas and prior seasons. The main dashboard remains tied to PC 5. |
| G8 · Recovery | Treasurer | Back up before go-live. Rehearse disabling the test deployment and trigger, correcting a wrong gross amount, checking dependent totals and restoring the copy. Confirm manual tracking still works. |

## Evidence and reruns

The source archive includes the before and after result tables, browser scenarios and Node checks. Run node checks.js and python qa_agent.py from the extracted directory with Node 24, Python Playwright and CHROME pointing to Chromium. Some extra test harnesses use /tmp/chromium and local OCR assets. Test cases use synthetic data. OCR relies on text labels and cannot guarantee accuracy on unfamiliar bookmaker layouts.

# Independent preview QA

38 of 38 checks passed in the local preview. Both viewport widths used Chromium touch emulation. No external requests, live saves, notifications or physical devices.

| Width | Scenario | Result | Expected | Actual |
|---|---|---|---|---|
| 390 | Paste Leo, Roo followed by 100 | PASS | ['', '100', 'Leo, Roo'] | ['', '100', 'Leo, Roo'] |
| 390 | Conflicting amounts | PASS | '' | '' |
| 390 | Prize alone does not imply stake | PASS | '' | '' |
| 390 | Buy-in and prize | PASS | '35' | '35' |
| 390 | Stake on opening line alone | PASS | ['', '100', 'Leo, Roo'] | ['', '100', 'Leo, Roo'] |
| 390 | Joker with numbered players | PASS | ['Joker 21', '100', 'Leo, Roo'] | ['Joker 21', '100', 'Leo, Roo'] |
| 390 | Fresh Quaddie after drafting Joker | PASS | '' | '' |
| 390 | Duplicate member blocked | PASS | True | True |
| 390 | Publish two team entries | PASS | True | True |
| 390 | Same title cannot publish twice | PASS | True | True |
| 390 | Team stake | PASS | '50.00' | '50.00' |
| 390 | Require settlement check | PASS | True | True |
| 390 | Loss net | PASS | 'Net −$50.00' | 'Net −$50.00' |
| 390 | Submitted team removed | PASS | False | False |
| 390 | Stake mismatch blocks save | PASS | True | True |
| 390 | Split entry net | PASS | 'Net $40.55' | 'Net $40.55' |
| 390 | No horizontal scroll | PASS | True | True |
| 390 | Settled round removed from active list | PASS | False | False |
| 390 | Completed state | PASS | True | True |
| 1200 | Paste Leo, Roo followed by 100 | PASS | ['', '100', 'Leo, Roo'] | ['', '100', 'Leo, Roo'] |
| 1200 | Conflicting amounts | PASS | '' | '' |
| 1200 | Prize alone does not imply stake | PASS | '' | '' |
| 1200 | Buy-in and prize | PASS | '35' | '35' |
| 1200 | Stake on opening line alone | PASS | ['', '100', 'Leo, Roo'] | ['', '100', 'Leo, Roo'] |
| 1200 | Joker with numbered players | PASS | ['Joker 21', '100', 'Leo, Roo'] | ['Joker 21', '100', 'Leo, Roo'] |
| 1200 | Fresh Quaddie after drafting Joker | PASS | '' | '' |
| 1200 | Duplicate member blocked | PASS | True | True |
| 1200 | Publish two team entries | PASS | True | True |
| 1200 | Same title cannot publish twice | PASS | True | True |
| 1200 | Team stake | PASS | '50.00' | '50.00' |
| 1200 | Require settlement check | PASS | True | True |
| 1200 | Loss net | PASS | 'Net −$50.00' | 'Net −$50.00' |
| 1200 | Submitted team removed | PASS | False | False |
| 1200 | Stake mismatch blocks save | PASS | True | True |
| 1200 | Split entry net | PASS | 'Net $40.55' | 'Net $40.55' |
| 1200 | No horizontal scroll | PASS | True | True |
| 1200 | Settled round removed from active list | PASS | False | False |
| 1200 | Completed state | PASS | True | True |
