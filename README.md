# Kilima Coffee weekly sales report (n8n + Slack)

Every Monday at 8am this n8n workflow pulls the last two weeks of orders, compares this week with last week and posts a summary to Slack. The week's order lines go with it as a CSV. If total or regional revenue drops by 20% or more, the message says so.

Kilima Coffee is a made-up coffee roaster used for this demo (the same shop as my [support agent demo](https://github.com/Ramadhanpembe/n8n-shop-support-agent)). The orders are generated sample data.

## What the Slack message shows

- Revenue, orders and average order value, each with the change on last week
- Wholesale share of revenue
- Revenue by region with week-on-week change
- Top 3 products by revenue, with units
- Biggest customer of the week
- A "Worth a look" section when revenue drops past the alert level
- The week's order lines as a CSV file in the same channel

On the demo data it reads like this:

```
Kilima Coffee weekly sales
21 Nov to 27 Nov, compared with the week before

Revenue         $3,961.50  ▲ 11%      Orders           45  ▲ 41%
Average order   $88.03  ▼ 21%         Wholesale share  56% of revenue

By region
• Tanzania: $1,407.50  ▲ 50%
• Kenya: $1,240.00  ▼ 25%
• North America: $783.00  ▲ 200%
• Europe: $531.00  ▼ 26%

Top products
1. Green beans 5kg: $1,155.00 (21 units)
2. Arusha Espresso Blend 1kg: $1,054.50 (37 units)
3. Holiday gift box: $630.00 (14 units)

Biggest customer
Zanzibar Sunrise Hotel: $524.50

⚠ Worth a look
• Kenya revenue is down 25% ($1,240.00 this week).
• Europe revenue is down 26% ($531.00 this week).
```

## How it's built

```mermaid
flowchart TD
    schedule["Every Monday 8am<br/><i>Schedule Trigger</i>"] --> config
    manual["Run now<br/><i>Manual Trigger</i>"] --> config
    config["Config<br/>shop name, Slack channel, alert level"] --> orders["Get order lines<br/>sales_orders table"]
    config --> customers["Get customers<br/>sales_customers table"]
    orders --> join["Join customer details<br/><i>Merge on customer_id</i>"]
    customers --> join
    join --> total["Add line total"]

    subgraph summary ["Summary"]
        numbers["Weekly numbers<br/><i>Code: this week vs last week, alerts</i>"] --> post["Post summary to Slack<br/><i>Block Kit message</i>"]
    end

    subgraph csv ["CSV export"]
        week["This week only<br/><i>Filter</i>"] --> sort["Sort by date"] --> cols["Keep report columns"] --> file["Make CSV"] --> upload["Upload CSV to Slack"]
    end

    total --> numbers
    total --> week

    subgraph errwf ["Report failures to Slack (separate error workflow)"]
        trigger["When a workflow fails<br/><i>Error Trigger</i>"] --> alert["Alert in Slack<br/>failed node, error, link to the run"]
    end
```

- **Config** holds the shop name, Slack channel ID and alert level, so a client changes settings in one place.
- **Join customer details** is a Merge on customer_id, which adds region and segment to each order line.
- **Weekly numbers** is one Code node that does the comparison and builds a Slack Block Kit message. The same code is in `code/weekly-numbers.js` so it can be read and tested outside n8n.
- **Report failures to Slack** is a separate error workflow. If any step fails, the alerts channel gets the workflow name, the failed node, the error and a link to the execution. A report that stops sending without anyone noticing is worse than no report.

The data lives in n8n data tables for the demo. For a real shop, the two "Get" nodes would read from Shopify, WooCommerce, a Google Sheet or a database. Everything after the join stays the same.

## Files

| Path | What it is |
|---|---|
| `workflow/weekly-sales-report.json` | The report workflow |
| `workflow/error-alert-to-slack.json` | Error workflow that posts failures to Slack |
| `workflow/seed-sales-data.json` | One-off workflow that fills the tables with 14 days of orders ending yesterday |
| `code/*.js` | The Code node scripts as plain files |
| `docs/test-checklist.md` | How to check the numbers and the failure alert |

## Setup

1. Create two data tables in n8n:
   - `sales_customers`: customer_id, name, region, segment (all text)
   - `sales_orders`: order_id, order_date, customer_id, product (text), quantity, unit_price_usd (number)
2. Import `workflow/seed-sales-data.json`, pick the two tables in the insert nodes and run it once. It makes about 77 orders dated over the 14 days before today. Running it twice doubles the data, so clear the table before re-running.
3. Create a Slack app with the `chat:write` and `files:write` scopes, install it to your workspace and invite it to the channel (`/invite @your-app`). Add it as a Slack credential in n8n.
4. Import `workflow/error-alert-to-slack.json`, set the alerts channel ID and save.
5. Import `workflow/weekly-sales-report.json`. Pick the tables in the two Get nodes, set the Slack credential on both Slack nodes and put the channel ID in **Config**.
6. In the report's Settings, set the error workflow to "Report failures to Slack".
7. Click **Run now** to test, then activate it for the Monday schedule. (Error workflows only run for scheduled runs, not for Run now. The test checklist shows how to test the alert.)

Dates are handled in UTC. "This week" is the 7 full days before the run, so on a Monday it covers Monday to Sunday.

## Limits

- The seed data is relative to the day you run it. If you seed now and run the report a week later, the numbers will be off, so re-seed before a demo.
- The alert level is a flat percentage. Small regions swing a lot week to week, so a real version would also need a minimum revenue before alerting.
- Two weeks of data is pulled every time. For a big store I'd filter in the source query instead of pulling everything.

## More

- [n8n-shop-support-agent](https://github.com/Ramadhanpembe/n8n-shop-support-agent): an AI support chat agent for the same shop
- [invoice-intake](https://github.com/Ramadhanpembe/invoice-intake): reads invoice and receipt PDFs with Claude and turns them into validated JSON

If you want something like this built for your business, [book a 30-minute call](https://cal.com/ramadhanpembe) or see more at [viniralabs.com](https://viniralabs.com).
