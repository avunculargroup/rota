# OfferCard

One open shift on the worker's phone, ordered by what decides it: when, pay, where, then why.

- Order: time (`offer-time`), pay (`body-strong`), site · role · travel (`meta`), source chip, reason line (`body`), then Decline and Accept.
- The reason line is one sentence from the rules engine. Never list several checks.
- States: default, seen, pending (spinner in Accept), accepted (moves to My shifts), just filled (Accept disabled, "Just filled by someone else"), withdrawn.
- The whole card opens details; the buttons act directly. Accept shows the UndoToast for 10 seconds.
