# Promptioo Deals
1. Upload all files (including .github) to a public GitHub repository.
2. Settings > Secrets and variables > Actions: add CUELINKS_KEY, CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID.
3. Actions > Update deals > Run workflow.
Optional: in Cloudflare, open the promptioo-deals Worker and add the custom domain deals.promptioo.com.

config.json: premium brands and minimum discount.
manual.json: your own deals, for example
[{"id":"m1","title":"Offer title","campaign_name":"Store","tracking_url":"https://your-affiliate-link","percent_off":40,"end_date":"2027-01-31"}]
