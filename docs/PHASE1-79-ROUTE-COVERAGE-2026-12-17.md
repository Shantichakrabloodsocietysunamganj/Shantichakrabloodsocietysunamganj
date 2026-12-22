# 79-route offline full-body SSR observations

Scope: anonymous, external fetch blocked, no live data. Dynamic examples are synthetic/invalid. Each row consumes the entire SSR body to EOF under a 20-second deadline. A 200 shell is not a successful workflow. A 500 is an unavailable path, not a pass. Authenticated role/valid-record/browser/manual acceptance remains open.

| Route | Example | HTTP | Observation |
|---|---|---:|---|
| `/` | `/` | 200 | SSR stream completed; functional workflow NOT verified |
| `/about` | `/about` | 200 | SSR stream completed; functional workflow NOT verified |
| `/admin` | `/admin` | 307 | anonymous auth redirect verified |
| `/admin/activity` | `/admin/activity` | 307 | anonymous auth redirect verified |
| `/admin/blog` | `/admin/blog` | 307 | anonymous auth redirect verified |
| `/admin/broadcast` | `/admin/broadcast` | 307 | anonymous auth redirect verified |
| `/admin/campaigns` | `/admin/campaigns` | 307 | anonymous auth redirect verified |
| `/admin/committee` | `/admin/committee` | 307 | anonymous auth redirect verified |
| `/admin/contact-requests` | `/admin/contact-requests` | 307 | anonymous auth redirect verified |
| `/admin/donation-methods` | `/admin/donation-methods` | 307 | anonymous auth redirect verified |
| `/admin/donations` | `/admin/donations` | 307 | anonymous auth redirect verified |
| `/admin/donor-requests` | `/admin/donor-requests` | 307 | anonymous auth redirect verified |
| `/admin/events` | `/admin/events` | 307 | anonymous auth redirect verified |
| `/admin/faq` | `/admin/faq` | 307 | anonymous auth redirect verified |
| `/admin/import` | `/admin/import` | 307 | anonymous auth redirect verified |
| `/admin/media` | `/admin/media` | 307 | anonymous auth redirect verified |
| `/admin/media-coverage` | `/admin/media-coverage` | 307 | anonymous auth redirect verified |
| `/admin/partners` | `/admin/partners` | 307 | anonymous auth redirect verified |
| `/admin/reports` | `/admin/reports` | 307 | anonymous auth redirect verified |
| `/admin/roster` | `/admin/roster` | 307 | anonymous auth redirect verified |
| `/admin/seo` | `/admin/seo` | 307 | anonymous auth redirect verified |
| `/admin/settings` | `/admin/settings` | 307 | anonymous auth redirect verified |
| `/admin/testimonials` | `/admin/testimonials` | 307 | anonymous auth redirect verified |
| `/admin/trash` | `/admin/trash` | 307 | anonymous auth redirect verified |
| `/admin/users` | `/admin/users` | 307 | anonymous auth redirect verified |
| `/admin/volunteers` | `/admin/volunteers` | 307 | anonymous auth redirect verified |
| `/become-donor` | `/become-donor` | 200 | SSR stream completed; functional workflow NOT verified |
| `/blog` | `/blog` | 200 | SSR stream completed; functional workflow NOT verified |
| `/blog/[slug]` | `/blog/synthetic-unknown-slug` | 200 | SSR stream completed; invalid-record semantics NOT verified |
| `/blood-seekers` | `/blood-seekers` | 200 | SSR stream completed; functional workflow NOT verified |
| `/campaigns` | `/campaigns` | 200 | SSR stream completed; functional workflow NOT verified |
| `/certificate` | `/certificate` | 200 | SSR stream completed; functional workflow NOT verified |
| `/compatibility` | `/compatibility` | 200 | SSR stream completed; functional workflow NOT verified |
| `/contact` | `/contact` | 200 | SSR stream completed; functional workflow NOT verified |
| `/dashboard` | `/dashboard` | 307 | anonymous auth redirect verified |
| `/dashboard/approvals` | `/dashboard/approvals` | 307 | anonymous auth redirect verified |
| `/dashboard/campaigns` | `/dashboard/campaigns` | 307 | anonymous auth redirect verified |
| `/dashboard/donors` | `/dashboard/donors` | 307 | anonymous auth redirect verified |
| `/dashboard/donors/consent` | `/dashboard/donors/consent` | 307 | anonymous auth redirect verified |
| `/dashboard/dues` | `/dashboard/dues` | 307 | anonymous auth redirect verified |
| `/dashboard/dues/receipts` | `/dashboard/dues/receipts` | 307 | anonymous auth redirect verified |
| `/dashboard/dues/receipts/[id]` | `/dashboard/dues/receipts/10000000-0000-4000-8000-000000000099` | 307 | anonymous auth redirect verified |
| `/dashboard/finance` | `/dashboard/finance` | 307 | anonymous auth redirect verified |
| `/dashboard/invitations` | `/dashboard/invitations` | 307 | anonymous auth redirect verified |
| `/dashboard/members` | `/dashboard/members` | 307 | anonymous auth redirect verified |
| `/dashboard/settings` | `/dashboard/settings` | 307 | anonymous auth redirect verified |
| `/donate` | `/donate` | 200 | SSR stream completed; functional workflow NOT verified |
| `/donor-contact` | `/donor-contact` | 200 | SSR stream completed; functional workflow NOT verified |
| `/donor/[id]` | `/donor/10000000-0000-4000-8000-000000000099` | 200 | SSR stream completed; invalid-record semantics NOT verified |
| `/donors` | `/donors` | 200 | SSR stream completed; functional workflow NOT verified |
| `/donors-roster` | `/donors-roster` | 200 | SSR stream completed; functional workflow NOT verified |
| `/eligibility` | `/eligibility` | 200 | SSR stream completed; functional workflow NOT verified |
| `/emergency` | `/emergency` | 200 | SSR stream completed; functional workflow NOT verified |
| `/events` | `/events` | 200 | SSR stream completed; functional workflow NOT verified |
| `/faq` | `/faq` | 200 | SSR stream completed; functional workflow NOT verified |
| `/forgot-password` | `/forgot-password` | 200 | SSR stream completed; functional workflow NOT verified |
| `/gallery` | `/gallery` | 200 | SSR stream completed; functional workflow NOT verified |
| `/guide` | `/guide` | 200 | SSR stream completed; functional workflow NOT verified |
| `/impact` | `/impact` | 200 | SSR stream completed; functional workflow NOT verified |
| `/invite/[token]` | `/invite/synthetic-invalid-token` | 200 | SSR stream completed; invalid-record semantics NOT verified |
| `/login` | `/login` | 200 | SSR stream completed; functional workflow NOT verified |
| `/match` | `/match` | 200 | SSR stream completed; functional workflow NOT verified |
| `/media` | `/media` | 200 | SSR stream completed; functional workflow NOT verified |
| `/notifications` | `/notifications` | 200 | SSR stream completed; functional workflow NOT verified |
| `/organizations` | `/organizations` | 500 | offline dependency unavailable; success NOT verified |
| `/organizations/[slug]` | `/organizations/synthetic-unknown-slug` | 500 | offline dependency unavailable; success NOT verified |
| `/privacy` | `/privacy` | 200 | SSR stream completed; functional workflow NOT verified |
| `/register` | `/register` | 200 | SSR stream completed; functional workflow NOT verified |
| `/request-blood` | `/request-blood` | 200 | SSR stream completed; functional workflow NOT verified |
| `/requests` | `/requests` | 200 | SSR stream completed; functional workflow NOT verified |
| `/requests/[id]` | `/requests/10000000-0000-4000-8000-000000000099` | 200 | SSR stream completed; invalid-record semantics NOT verified |
| `/reset-password` | `/reset-password` | 200 | SSR stream completed; functional workflow NOT verified |
| `/reveal/[token]` | `/reveal/synthetic-invalid-token` | 200 | SSR stream completed; invalid-record semantics NOT verified |
| `/services` | `/services` | 200 | SSR stream completed; functional workflow NOT verified |
| `/sos` | `/sos` | 200 | SSR stream completed; functional workflow NOT verified |
| `/terms` | `/terms` | 200 | SSR stream completed; functional workflow NOT verified |
| `/track` | `/track` | 200 | SSR stream completed; functional workflow NOT verified |
| `/transparency` | `/transparency` | 200 | SSR stream completed; functional workflow NOT verified |
| `/volunteer` | `/volunteer` | 200 | SSR stream completed; functional workflow NOT verified |

Unexpected failures: 0
