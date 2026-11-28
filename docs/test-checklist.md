# Test checklist

Run these after setup and before recording.

1. **It posts.** Click Run now. The channel gets the summary message and the CSV file.
2. **Numbers match the CSV.** Open the CSV in a spreadsheet and sum `line_total`. It should equal the Revenue figure. Count unique `order_id` values. It should equal Orders.
3. **Region totals add up.** The four region figures should sum to the Revenue figure.
4. **Alerts work both ways.** Set `alert_drop_pct` in Config to 50 and run again. The "Worth a look" section should disappear. Set it back to 20.
5. **Failure alert fires.** n8n only runs error workflows for automatic runs, not for Run now. So: put a wrong channel ID in Config (for example C000000000), change the schedule trigger to every minute and activate the workflow. Within a minute the alerts channel should get a message naming the "Post summary to Slack" node. Then put the right ID and the Monday schedule back.
6. **Schedule is right.** Check the trigger shows Mondays at 8am in your n8n instance's timezone (Settings > timezone).
