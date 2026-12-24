# Campaigns snapshot

The campaigns screen reads one JSON file. It does not call Meta, Google, TikTok, or Monday.
A later adapter only has to POST this shape. The file is machine state. Do not commit it.

## Ingest

`POST /api/snapshot/campaigns`

`Authorization: Bearer <SNAPSHOT_INGEST_TOKEN>`

Missing token env returns 404. A wrong bearer returns 401. A body with a phone, email, id number, or bank account is refused.

## Schema

```json
{
  "generatedAt": "2026-12-24T10:00:00+02:00",
  "source": "adapter-name",
  "campaigns": [
    {
      "id": "c1",
      "name": "קמפיין חורף",
      "platform": "meta",
      "company": "מ.ר.ק ביצוע",
      "status": "active",
      "startDate": "2026-12-01",
      "endDate": null,
      "budget": 8000,
      "spend": 1200,
      "impressions": 40000,
      "clicks": 900,
      "leads": 30,
      "costPerLead": 40,
      "wonDeals": 2,
      "revenue": 18000,
      "updatedAt": "2026-12-24T09:00:00+02:00",
      "source": "meta"
    }
  ]
}
```

- `platform`: `meta`, `google`, `tiktok`, or `other`
- `company`: `מ.ר.ק ביצוע`, `סופרווד ישראל`, `דגל העתיד`, or `other`
- `status`: free text, for example `active`, `paused`, `ended`
- dates are `YYYY-MM-DD` or null
- money and counts are numbers. `costPerLead`, `wonDeals`, and `revenue` may be null
- no phone, email, id number, or bank account

Until a file arrives, the screen says the campaigns source is not connected, and the briefing marks campaigns as missing.
