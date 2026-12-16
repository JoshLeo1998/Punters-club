# Independent preview QA

30 of 38 checks passed in the local preview. Both viewport widths used Chromium touch emulation. No external requests, live saves, notifications or physical devices.

| Width | Scenario | Result | Expected | Actual |
|---|---|---|---|---|
| 390 | Paste Leo, Roo followed by 100 | PASS | ['', '100', 'Leo, Roo'] | ['', '100', 'Leo, Roo'] |
| 390 | Conflicting amounts | PASS | '' | '' |
| 390 | Prize alone does not imply stake | FAIL | '' | '300' |
| 390 | Buy-in and prize | PASS | '35' | '35' |
| 390 | Stake on opening line alone | PASS | ['', '100', 'Leo, Roo'] | ['', '100', 'Leo, Roo'] |
| 390 | Joker with numbered players | PASS | ['Joker 21', '100', 'Leo, Roo'] | ['Joker 21', '100', 'Leo, Roo'] |
| 390 | Fresh Quaddie after drafting Joker | FAIL | '' | 'Joker 21\nPlayers:\n1. Leo\n2. Roo\n100' |
| 390 | Duplicate member blocked | FAIL | True | False |
| 390 | Publish two team entries | PASS | True | True |
| 390 | Same title cannot publish twice | FAIL | True | False |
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
| 1200 | Prize alone does not imply stake | FAIL | '' | '300' |
| 1200 | Buy-in and prize | PASS | '35' | '35' |
| 1200 | Stake on opening line alone | PASS | ['', '100', 'Leo, Roo'] | ['', '100', 'Leo, Roo'] |
| 1200 | Joker with numbered players | PASS | ['Joker 21', '100', 'Leo, Roo'] | ['Joker 21', '100', 'Leo, Roo'] |
| 1200 | Fresh Quaddie after drafting Joker | FAIL | '' | 'Joker 21\nPlayers:\n1. Leo\n2. Roo\n100' |
| 1200 | Duplicate member blocked | FAIL | True | False |
| 1200 | Publish two team entries | PASS | True | True |
| 1200 | Same title cannot publish twice | FAIL | True | False |
| 1200 | Team stake | PASS | '50.00' | '50.00' |
| 1200 | Require settlement check | PASS | True | True |
| 1200 | Loss net | PASS | 'Net −$50.00' | 'Net −$50.00' |
| 1200 | Submitted team removed | PASS | False | False |
| 1200 | Stake mismatch blocks save | PASS | True | True |
| 1200 | Split entry net | PASS | 'Net $40.55' | 'Net $40.55' |
| 1200 | No horizontal scroll | PASS | True | True |
| 1200 | Settled round removed from active list | PASS | False | False |
| 1200 | Completed state | PASS | True | True |
